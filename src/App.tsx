import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { MotionConfig } from 'motion/react';
import { AlertOctagon, CheckCircle2, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { auth } from './firebase';
import { apiUrl, isCrossOriginApi } from './config/api';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import type { AppView } from './components/TopBar';
import { InspectionWorkspace } from './components/InspectionWorkspace';
import { StandardsGuide } from './components/StandardsGuide';
import { SiteLogView } from './components/SiteLogView';
import { ProfileSheet } from './components/ProfileSheet';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  deleteCloudInspection,
  saveInspectionToCloud,
  subscribeToUserInspections,
  subscribeToUserProfile,
  updateCloudInspectionHazards,
} from './services/userStore';
import type {
  InspectionInputMode,
  InspectionReport,
  ResolutionStatus,
  UserProfile,
} from './types/safety';

const STORAGE_KEY = 'siteguard_em385_reports_v1';

export interface InspectionRequestPayload {
  mode: InspectionInputMode;
  country: string;
  inspectorRole?: string;
  siteZone: string;
  engineerNotes: string;
  useCaseText: string;
  file: File | null;
  mediaPreviewUrl?: string;
}

interface ParsedResponse {
  parsed: Record<string, unknown> | null;
  isHtml: boolean;
  isAuthInterstitial: boolean;
  htmlTitle: string;
  rawText: string;
}

function loadStoredReports(): InspectionReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function parseJsonSafe(response: Response): Promise<ParsedResponse> {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawText = await response.text();
  if (!rawText.trim()) {
    return {
      parsed: null,
      isHtml: false,
      isAuthInterstitial: false,
      htmlTitle: '',
      rawText,
    };
  }
  try {
    return {
      parsed: JSON.parse(rawText) as Record<string, unknown>,
      isHtml: false,
      isAuthInterstitial: false,
      htmlTitle: '',
      rawText,
    };
  } catch {
    const isHtml =
      contentType.includes('text/html') || /^\s*<!doctype|^\s*<html/i.test(rawText);
    const titleMatch = rawText.match(/<title[^>]*>([^<]+)<\/title>/i);
    const htmlTitle = titleMatch ? titleMatch[1].trim() : '';
    const isAuthInterstitial =
      isHtml &&
      (response.url.includes('__cookie_check') ||
        response.url.includes('accounts.google.com') ||
        /cookie check|_aistudio-iframe|__SECURE-aistudio|grant permission/i.test(rawText));

    return { parsed: null, isHtml, isAuthInterstitial, htmlTitle, rawText };
  }
}

function formatNetworkError(err: unknown): string {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return 'Inspection request timed out. Please retry or use a smaller media file.';
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg === 'Load failed' ||
    msg === 'Failed to fetch' ||
    msg.includes('NetworkError') ||
    msg.includes('network connection was lost')
  ) {
    return 'Connection interrupted while communicating with the inspection server. Please check your connection and try again.';
  }
  return msg || 'Unable to complete safety inspection.';
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('inspection');
  const [localReports, setLocalReports] = useState<InspectionReport[]>(() => loadStoredReports());
  const [cloudReports, setCloudReports] = useState<InspectionReport[]>([]);
  const [pendingCloudReport, setPendingCloudReport] = useState<InspectionReport | null>(null);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  // Firebase Auth & Profile state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [autoPromptedUid, setAutoPromptedUid] = useState<string | null>(null);

  // Background inspection state held at App level so navigating between pages never interrupts analysis
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingMode, setAnalyzingMode] = useState<InspectionInputMode | null>(null);
  const [analyzingZone, setAnalyzingZone] = useState<string>('');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isSessionAuthError, setIsSessionAuthError] = useState(false);
  const [sessionBlockedNotice, setSessionBlockedNotice] = useState(false);
  const [readyBannerReport, setReadyBannerReport] = useState<InspectionReport | null>(null);

  const activeViewRef = useRef<AppView>(activeView);
  activeViewRef.current = activeView;
  const mediaPreviewMapRef = useRef<Record<string, string>>({});

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setUserProfile(null);
        setProfileLoaded(false);
        setCloudReports([]);
        setPendingCloudReport(null);
        setAutoPromptedUid(null);
      }
    });
    return () => unsub();
  }, []);

  // Firestore Profile + Inspections subscriptions (strictly gated on authReady && firebaseUser)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    setProfileLoaded(false);
    const unsubProfile = subscribeToUserProfile(
      firebaseUser.uid,
      (profile) => {
        setUserProfile(profile);
        setProfileLoaded(true);
      },
      (err) => {
        console.error('Profile listener error:', err);
        setProfileLoaded(true);
      }
    );

    const unsubInspections = subscribeToUserInspections(
      firebaseUser.uid,
      (list) => {
        setCloudReports(list);
      },
      (err) => {
        console.error('Inspections listener error:', err);
      }
    );

    return () => {
      unsubProfile();
      unsubInspections();
    };
  }, [authReady, firebaseUser]);

  // Prompt first-time signed-in users to pick their Role & Default Country
  useEffect(() => {
    if (
      authReady &&
      firebaseUser &&
      profileLoaded &&
      !userProfile &&
      autoPromptedUid !== firebaseUser.uid
    ) {
      setAutoPromptedUid(firebaseUser.uid);
      setIsProfileOpen(true);
    }
  }, [authReady, firebaseUser, profileLoaded, userProfile, autoPromptedUid]);

  // Persist guest reports to localStorage
  useEffect(() => {
    try {
      const serializable = localReports.map((r) => ({
        ...r,
        mediaPreviewUrl:
          r.mediaPreviewUrl && r.mediaPreviewUrl.startsWith('blob:')
            ? undefined
            : r.mediaPreviewUrl,
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable.slice(0, 30)));
    } catch {
      // Ignore storage quota issues
    }
  }, [localReports]);

  // Pre-check whether the preview proxy session cookie is accepted by this browser/iframe
  useEffect(() => {
    let cancelled = false;
    const checkSessionHealth = async () => {
      try {
        const res = await fetch(apiUrl(`/api/health?t=${Date.now()}`), {
          method: 'GET',
          cache: 'no-store',
          credentials: isCrossOriginApi() ? 'omit' : 'same-origin',
        });
        const body = await parseJsonSafe(res);
        if (cancelled) return;
        if (res.status === 401 || (res.status === 403 && !body.parsed) || body.isAuthInterstitial) {
          setSessionBlockedNotice(true);
        } else if (res.ok && body.parsed?.ok) {
          setSessionBlockedNotice(false);
        }
      } catch {
        // Ignore transient offline probe errors
      }
    };

    void checkSessionHealth();
    const onFocus = () => {
      void checkSessionHealth();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const isCloudSynced = Boolean(authReady && firebaseUser && userProfile);
  const effectiveProfileRole =
    userProfile?.role === 'Others'
      ? userProfile.customRole?.trim() || 'Others'
      : userProfile?.role;

  const reports = useMemo(() => {
    const hydratePreview = (r: InspectionReport): InspectionReport => {
      const cachedUrl = mediaPreviewMapRef.current[r.id];
      if (!r.mediaPreviewUrl && cachedUrl) {
        return { ...r, mediaPreviewUrl: cachedUrl };
      }
      return r;
    };

    if (!isCloudSynced) {
      return localReports.map(hydratePreview);
    }

    const combined = [...cloudReports];
    if (pendingCloudReport && !combined.some((r) => r.id === pendingCloudReport.id)) {
      combined.unshift(pendingCloudReport);
    }
    return combined.map(hydratePreview);
  }, [isCloudSynced, cloudReports, pendingCloudReport, localReports]);

  const handleReconnectSession = async () => {
    try {
      if (typeof document.requestStorageAccess === 'function') {
        await document.requestStorageAccess().catch(() => undefined);
      }
    } catch {
      // Proceed to proxy cookie check navigation
    }

    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.set('_reauth', String(Date.now()));
    const targetReturnUrl = cleanUrl.toString();

    if (window.location.hostname.includes('ais-dev-')) {
      window.location.assign(
        `/__cookie_check.html?return_url=${encodeURIComponent(targetReturnUrl)}`
      );
      return;
    }
    window.location.assign(targetReturnUrl);
  };

  const activeReport = reports.find((r) => r.id === activeReportId) ?? null;

  const handleStartInspection = async (
    payload: InspectionRequestPayload
  ): Promise<InspectionReport | null> => {
    if (isAnalyzing) return null;

    setAnalysisError(null);
    setIsSessionAuthError(false);
    setReadyBannerReport(null);
    setIsAnalyzing(true);
    setAnalyzingMode(payload.mode);
    setAnalyzingZone(payload.siteZone || 'Active Construction Zone');

    const effectiveRole = payload.inspectorRole || effectiveProfileRole || '';

    const startUploadController = new AbortController();
    const startTimeoutId = window.setTimeout(() => startUploadController.abort(), 45000);

    const startRequest = async (): Promise<Response> => {
      if (payload.file && (payload.mode === 'image' || payload.mode === 'video')) {
        const formData = new FormData();
        formData.append('media', payload.file);
        formData.append('mode', payload.mode);
        formData.append('country', payload.country);
        if (effectiveRole) {
          formData.append('inspectorRole', effectiveRole);
        }
        formData.append('siteZone', payload.siteZone || 'Active Construction Zone');
        formData.append('engineerNotes', payload.engineerNotes);
        if (payload.useCaseText) {
          formData.append('useCaseText', payload.useCaseText);
        }
        return fetch(apiUrl('/api/inspect/start'), {
          method: 'POST',
          body: formData,
          cache: 'no-store',
          credentials: isCrossOriginApi() ? 'omit' : 'same-origin',
          signal: startUploadController.signal,
        });
      }
      return fetch(apiUrl('/api/inspect/start'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        credentials: isCrossOriginApi() ? 'omit' : 'same-origin',
        signal: startUploadController.signal,
        body: JSON.stringify({
          mode: payload.mode,
          country: payload.country,
          inspectorRole: effectiveRole || undefined,
          siteZone: payload.siteZone || 'Field Scenario',
          useCaseText: payload.useCaseText,
          engineerNotes: payload.engineerNotes,
        }),
      });
    };

    try {
      let startRes = await startRequest();
      if (startRes.status === 503 || startRes.status === 504) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        startRes = await startRequest();
      }
      window.clearTimeout(startTimeoutId);

      const startBody = await parseJsonSafe(startRes);
      if (startRes.status === 401 || (startRes.status === 403 && !startBody.parsed)) {
        setIsSessionAuthError(true);
        setSessionBlockedNotice(true);
        throw new Error(
          `Preview session authorization expired (HTTP ${startRes.status}). Tap Reconnect Session below or Open in New Tab to continue.`
        );
      }
      if (!startBody.parsed) {
        if (startBody.isAuthInterstitial) {
          setIsSessionAuthError(true);
          setSessionBlockedNotice(true);
          throw new Error(
            'Your browser blocked or expired the preview session cookie for API requests. Tap Reconnect Session below, or Open in New Tab on mobile Safari.'
          );
        }
        if (startBody.isHtml) {
          const detail = startBody.htmlTitle ? ` (${startBody.htmlTitle})` : '';
          if (startRes.status === 404) {
            throw new Error(
              'Inspection backend API (/api/inspect/start) returned 404. Static hosting (such as Netlify dist/ alone) cannot run AI inspections—host the Node server (server.ts) and proxy /api/* or set VITE_API_BASE_URL.'
            );
          }
          if (!startRes.ok) {
            throw new Error(
              `Server proxy returned HTTP ${startRes.status}${detail}. Please wait a moment and try again.`
            );
          }
          setIsSessionAuthError(true);
          setSessionBlockedNotice(true);
          throw new Error(
            `Preview proxy returned an unexpected web page${detail} instead of the API. Tap Reconnect Session or Open in New Tab.`
          );
        }
        throw new Error(
          startRes.ok
            ? 'Server returned an empty or invalid response when starting inspection. Please try again.'
            : `Server returned status ${startRes.status}. Please try again.`
        );
      }

      if (!startRes.ok) {
        throw new Error(
          typeof startBody.parsed.error === 'string'
            ? startBody.parsed.error
            : 'Inspection request failed.'
        );
      }

      setSessionBlockedNotice(false);

      const jobId = typeof startBody.parsed.jobId === 'string' ? startBody.parsed.jobId : '';
      if (!jobId) {
        throw new Error('Could not start background inspection job. Please try again.');
      }

      const maxWaitMs = payload.mode === 'video' ? 200000 : 160000;
      const pollStart = Date.now();
      let consecutivePollFailures = 0;

      while (Date.now() - pollStart < maxWaitMs) {
        await new Promise((resolve) => setTimeout(resolve, 1400));

        const pollController = new AbortController();
        const pollTimer = window.setTimeout(() => pollController.abort(), 15000);
        try {
          const statusRes = await fetch(
            apiUrl(`/api/inspect/status/${encodeURIComponent(jobId)}`),
            {
              method: 'GET',
              cache: 'no-store',
              credentials: isCrossOriginApi() ? 'omit' : 'same-origin',
              signal: pollController.signal,
            }
          );
          window.clearTimeout(pollTimer);

          const statusBody = await parseJsonSafe(statusRes);
          if (statusRes.status === 401 || (statusRes.status === 403 && !statusBody.parsed)) {
            setIsSessionAuthError(true);
            setSessionBlockedNotice(true);
            throw new Error(
              `Preview session authorization expired while checking status (HTTP ${statusRes.status}). Tap Reconnect Session or Open in New Tab.`
            );
          }
          if (!statusBody.parsed) {
            consecutivePollFailures += 1;
            if (consecutivePollFailures >= 5) {
              if (statusBody.isAuthInterstitial || statusBody.isHtml) {
                setIsSessionAuthError(true);
                setSessionBlockedNotice(true);
                throw new Error(
                  'Your preview session expired while checking status. Tap Reconnect Session or Open in New Tab.'
                );
              }
              throw new Error(
                'Lost contact with the inspection server while checking progress. Please try again.'
              );
            }
            continue;
          }

          consecutivePollFailures = 0;

          if (statusBody.parsed.status === 'processing') {
            continue;
          }

          if (statusBody.parsed.status === 'completed' && statusBody.parsed.report) {
            const reportData = statusBody.parsed.report as unknown as InspectionReport;
            const mediaUrl =
              payload.mode === 'image' || payload.mode === 'video'
                ? payload.mediaPreviewUrl || undefined
                : undefined;

            const hydratedReport: InspectionReport = {
              ...reportData,
              inspectorRole: reportData.inspectorRole || (effectiveRole || undefined),
              mediaPreviewUrl: mediaUrl,
            };

            if (mediaUrl) {
              mediaPreviewMapRef.current[hydratedReport.id] = mediaUrl;
            }

            if (isCloudSynced && firebaseUser) {
              setPendingCloudReport(hydratedReport);
              void saveInspectionToCloud(firebaseUser.uid, hydratedReport).catch((err) => {
                console.error('Failed to sync report to cloud:', err);
              });
            } else {
              setLocalReports((prev) => [hydratedReport, ...prev]);
            }

            setActiveReportId(hydratedReport.id);

            if (activeViewRef.current !== 'inspection') {
              setReadyBannerReport(hydratedReport);
            }

            return hydratedReport;
          }

          const errMsg =
            typeof statusBody.parsed.error === 'string'
              ? statusBody.parsed.error
              : 'Safety inspection failed. Please try again.';
          throw new Error(errMsg);
        } catch (pollErr) {
          window.clearTimeout(pollTimer);
          const isAbortOrNetwork =
            (pollErr instanceof DOMException && pollErr.name === 'AbortError') ||
            pollErr instanceof TypeError;
          if (isAbortOrNetwork && consecutivePollFailures < 4) {
            consecutivePollFailures += 1;
            continue;
          }
          throw pollErr;
        }
      }

      throw new Error('Inspection took too long to finish. Please try again.');
    } catch (err) {
      setAnalysisError(formatNetworkError(err));
      return null;
    } finally {
      window.clearTimeout(startTimeoutId);
      setIsAnalyzing(false);
      setAnalyzingMode(null);
    }
  };

  const handleUpdateHazardStatus = (
    reportId: string,
    hazardId: string,
    status: ResolutionStatus
  ) => {
    const target = reports.find((r) => r.id === reportId);
    if (!target) return;

    const updatedHazards = target.hazards.map((h) =>
      h.id === hazardId ? { ...h, status } : h
    );

    if (pendingCloudReport?.id === reportId) {
      setPendingCloudReport({ ...pendingCloudReport, hazards: updatedHazards });
    }

    if (isCloudSynced && firebaseUser) {
      void updateCloudInspectionHazards(firebaseUser.uid, reportId, updatedHazards).catch((err) => {
        console.error('Failed to update hazard status in cloud:', err);
      });
    }

    setLocalReports((prev) =>
      prev.map((report) =>
        report.id !== reportId
          ? report
          : {
              ...report,
              hazards: updatedHazards,
            }
      )
    );
  };

  const handleDeleteReport = (id: string) => {
    if (pendingCloudReport?.id === id) {
      setPendingCloudReport(null);
    }
    if (isCloudSynced && firebaseUser) {
      void deleteCloudInspection(firebaseUser.uid, id).catch((err) => {
        console.error('Failed to delete report from cloud:', err);
      });
    }
    setLocalReports((prev) => prev.filter((r) => r.id !== id));
    if (activeReportId === id) {
      setActiveReportId(null);
    }
    if (readyBannerReport?.id === id) {
      setReadyBannerReport(null);
    }
  };

  const handleNewInspection = () => {
    setActiveReportId(null);
    setAnalysisError(null);
    setIsSessionAuthError(false);
    setReadyBannerReport(null);
    setResetSignal((n) => n + 1);
    setActiveView('inspection');
  };

  const handleOpenArchivedReport = (report: InspectionReport) => {
    setActiveReportId(report.id);
    setReadyBannerReport(null);
    setActiveView('inspection');
  };

  const handleNavigate = (view: AppView) => {
    if (view === 'inspection') {
      setReadyBannerReport(null);
    }
    setActiveView(view);
  };

  const handleProfileSaved = (saved: UserProfile) => {
    setUserProfile(saved);
    setProfileLoaded(true);

      // If user created their profile right after inspecting an active local report, sync it to their account
    if (firebaseUser && activeReport && !cloudReports.some((r) => r.id === activeReport.id)) {
      const savedEffectiveRole =
        saved.role === 'Others' ? saved.customRole?.trim() || 'Others' : saved.role;
      const enriched: InspectionReport = {
        ...activeReport,
        inspectorRole: activeReport.inspectorRole || savedEffectiveRole,
      };
      setPendingCloudReport(enriched);
      void saveInspectionToCloud(firebaseUser.uid, enriched).catch((err) => {
        console.error('Failed to sync active report after profile setup:', err);
      });
    }
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
          <TopBar
            activeView={activeView}
            onNavigate={handleNavigate}
            onNewInspection={handleNewInspection}
            logCount={reports.length}
            isAnalyzing={isAnalyzing}
            authReady={authReady}
            firebaseUser={firebaseUser}
            onOpenProfile={() => setIsProfileOpen(true)}
          />

          <main className="flex-1 pb-16 md:pb-0">
            {/* Session Reconnect Notice when iframe cookies are blocked or expired */}
            {sessionBlockedNotice && !isAnalyzing && (
              <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 no-print">
                <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs sm:text-sm text-amber-950">
                    <strong className="font-semibold">Session reconnect needed:</strong> Your
                    browser needs a fresh security cookie before running AI inspections.
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleReconnectSession}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Reconnect Session
                    </button>
                    <a
                      href={typeof window !== 'undefined' ? window.location.href : '/'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      Open in New Tab
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Background Processing / Completion Banner when viewing Safety Rules or Site Log */}
            {activeView !== 'inspection' && isAnalyzing && (
              <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 no-print">
                <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-amber-950">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-700 shrink-0" aria-hidden="true" />
                    <span>
                      Checking <strong className="font-semibold">{analyzingZone}</strong> in the
                      background — you can keep browsing Safety Rules.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavigate('inspection')}
                    className="min-h-[36px] px-3 py-1 text-xs font-semibold text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    View Progress
                  </button>
                </div>
              </div>
            )}

            {activeView !== 'inspection' && !isAnalyzing && readyBannerReport && (
              <div className="bg-emerald-50 border-b border-emerald-200 px-4 sm:px-6 py-2.5 no-print">
                <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-emerald-950">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>
                      Safety report ready for{' '}
                      <strong className="font-semibold">
                        {readyBannerReport.siteZone}
                        {readyBannerReport.country ? ` (${readyBannerReport.country})` : ''}
                      </strong>{' '}
                      ({readyBannerReport.hazards.length} issues found).
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleNavigate('inspection')}
                      className="min-h-[36px] px-3 py-1 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
                    >
                      View Report
                    </button>
                    <button
                      type="button"
                      onClick={() => setReadyBannerReport(null)}
                      className="min-h-[36px] px-2.5 py-1 text-xs font-medium text-emerald-800 hover:text-emerald-950 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeView !== 'inspection' && !isAnalyzing && analysisError && (
              <div className="bg-red-50 border-b border-red-200 px-4 sm:px-6 py-2.5 no-print">
                <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-red-900">
                    <AlertOctagon className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    <span>Background inspection error: {analysisError}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleNavigate('inspection')}
                      className="min-h-[36px] px-3 py-1 text-xs font-semibold text-red-800 bg-white border border-red-200 hover:bg-red-100 rounded-lg cursor-pointer"
                    >
                      Back to Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAnalysisError(null);
                        setIsSessionAuthError(false);
                      }}
                      className="min-h-[36px] px-2.5 py-1 text-xs font-medium text-red-700 hover:text-red-950 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Keep InspectionWorkspace mounted while hidden so media previews & inputs stay intact */}
            <div className={activeView === 'inspection' ? 'block' : 'hidden'}>
              <InspectionWorkspace
                activeReport={activeReport}
                isAnalyzing={isAnalyzing}
                analyzingMode={analyzingMode}
                analysisError={analysisError}
                isSessionAuthError={isSessionAuthError}
                onReconnectSession={handleReconnectSession}
                onClearAnalysisError={() => {
                  setAnalysisError(null);
                  setIsSessionAuthError(false);
                }}
                onStartInspection={handleStartInspection}
                onUpdateHazardStatus={handleUpdateHazardStatus}
                resetSignal={resetSignal}
                profileCountry={userProfile?.country}
                profileRole={effectiveProfileRole}
              />
            </div>

            {activeView === 'standards' && <StandardsGuide />}

            {activeView === 'log' && (
              <SiteLogView
                reports={reports}
                onOpenReport={handleOpenArchivedReport}
                onDeleteReport={handleDeleteReport}
                onStartNew={handleNewInspection}
                isCloudSynced={isCloudSynced}
              />
            )}
          </main>

          <footer className="border-t border-slate-200 bg-white py-4 px-4 sm:px-6 pb-20 md:pb-4 text-xs text-slate-500 no-print">
            <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <img
                  src="/assets/aistudio/SYNCDD_labs_logo2_3f68fa53.png"
                  alt="SYNCDD Labs"
                  className="w-4 h-4 object-contain"
                />
                <span>
                  <strong className="font-semibold text-slate-700">SYNCDD Labs</strong> · SiteGuard
                  Safety Inspection
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span>26 Supported Jurisdictions</span>
                <span aria-hidden="true">·</span>
                <a
                  href="https://syncddlabs.netlify.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-slate-800 underline underline-offset-2"
                >
                  syncddlabs.netlify.app
                </a>
              </div>
            </div>
          </footer>

          <OfflineIndicator />

          <ProfileSheet
            isOpen={isProfileOpen}
            onClose={() => setIsProfileOpen(false)}
            firebaseUser={firebaseUser}
            userProfile={userProfile}
            needsProfileSetup={Boolean(firebaseUser && profileLoaded && !userProfile)}
            onProfileSaved={handleProfileSaved}
          />
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
