import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Film,
  Globe,
  HardHat,
  Loader2,
  MessageSquare,
  Play,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { InspectionRequestPayload } from '../App';
import { apiUrl, isCrossOriginApi } from '../config/api';
import { COUNTRY_SAFETY_RULES, findCountryRule } from '../data/countries';
import { SCENARIO_PRESETS } from '../data/standards';
import type {
  FollowUpMessage,
  HazardItem,
  HazardSeverity,
  InspectionInputMode,
  InspectionReport,
  ResolutionStatus,
} from '../types/safety';
import { downloadInspectionPdf } from '../utils/pdfReport';

const COUNTRY_STORAGE_KEY = 'siteguard_selected_country_v1';

const COUNTRY_REGIONS: Array<'Asia-Pacific & Americas' | 'Europe & UK' | 'Middle East'> = [
  'Asia-Pacific & Americas',
  'Europe & UK',
  'Middle East',
];

function loadSavedCountry(): string {
  try {
    const saved = localStorage.getItem(COUNTRY_STORAGE_KEY);
    return findCountryRule(saved)?.name || '';
  } catch {
    return '';
  }
}

interface InspectionWorkspaceProps {
  activeReport: InspectionReport | null;
  isAnalyzing: boolean;
  analyzingMode: InspectionInputMode | null;
  analysisError: string | null;
  isSessionAuthError: boolean;
  onReconnectSession: () => void;
  onClearAnalysisError: () => void;
  onStartInspection: (payload: InspectionRequestPayload) => Promise<InspectionReport | null>;
  onUpdateHazardStatus: (reportId: string, hazardId: string, status: ResolutionStatus) => void;
  resetSignal: number;
  profileCountry?: string;
  profileRole?: string;
}

async function compressImageIfNeeded(file: File): Promise<File> {
  const isLikelyImage =
    file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name);
  if (!isLikelyImage) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    let settled = false;

    const finish = (result: File) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(guardTimer);
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    };

    const guardTimer = window.setTimeout(() => finish(file), 6000);

    img.onload = () => {
      try {
        const maxDim = 1280;
        let { width, height } = img;
        if (!width || !height) {
          finish(file);
          return;
        }
        const needsResize = width > maxDim || height > maxDim;
        const needsReencode = file.size > 300 * 1024 || file.type !== 'image/jpeg';

        if (!needsResize && !needsReencode) {
          finish(file);
          return;
        }

        if (needsResize) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              finish(file);
              return;
            }
            const cleanName = file.name.replace(/\.[^.]+$/, '') || 'site-photo';
            finish(new File([blob], `${cleanName}.jpg`, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.82
        );
      } catch {
        finish(file);
      }
    };
    img.onerror = () => finish(file);
    img.src = objectUrl;
  });
}

function getSimpleRiskLabel(severity: HazardSeverity): string {
  if (severity === 'Critical') return 'High Risk · Stop Work';
  if (severity === 'High') return 'Medium Risk · Fix Today';
  return 'Low Risk · Caution';
}

function getOverallRiskLabel(report: InspectionReport): string {
  if (report.stopWorkRequired || report.overallRisk === 'Critical') {
    return 'STOP WORK · HIGH RISK';
  }
  if (report.overallRisk === 'High') {
    return 'FIX TODAY · MEDIUM RISK';
  }
  return report.hazards.length === 0 ? 'SAFE · NO ISSUES FOUND' : 'CAUTION · LOW RISK';
}

export const InspectionWorkspace: React.FC<InspectionWorkspaceProps> = ({
  activeReport,
  isAnalyzing,
  analyzingMode,
  analysisError,
  isSessionAuthError,
  onReconnectSession,
  onClearAnalysisError,
  onStartInspection,
  onUpdateHazardStatus,
  resetSignal,
  profileCountry,
  profileRole,
}) => {
  const [mode, setMode] = useState<InspectionInputMode>('image');
  const [selectedCountry, setSelectedCountry] = useState<string>(() => loadSavedCountry());
  const [pendingCountryPrompt, setPendingCountryPrompt] = useState(false);
  const [siteZone, setSiteZone] = useState('');
  const [engineerNotes, setEngineerNotes] = useState('');
  const [useCaseText, setUseCaseText] = useState('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string>('');
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [showOverlayPins, setShowOverlayPins] = useState(true);
  const [selectedHazardId, setSelectedHazardId] = useState<string | null>(null);
  const [followUpMessages, setFollowUpMessages] = useState<FollowUpMessage[]>([]);
  const [followUpInput, setFollowUpInput] = useState('');
  const [isFollowUpLoading, setIsFollowUpLoading] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const reportSectionRef = useRef<HTMLElement | null>(null);
  const hazardCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const objectUrlRef = useRef<string | null>(null);
  const prevReportIdRef = useRef<string | null>(null);
  const lastProfileCountryRef = useRef<string>('');

  useEffect(() => {
    const validProfileCountry = findCountryRule(profileCountry)?.name || '';
    if (validProfileCountry && validProfileCountry !== lastProfileCountryRef.current) {
      lastProfileCountryRef.current = validProfileCountry;
      setSelectedCountry(validProfileCountry);
      setPendingCountryPrompt(false);
      try {
        localStorage.setItem(COUNTRY_STORAGE_KEY, validProfileCountry);
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [profileCountry]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isAnalyzing) {
      setElapsedSeconds(0);
      return;
    }
    setElapsedSeconds(0);
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isAnalyzing]);

  useEffect(() => {
    if (!activeReport) {
      prevReportIdRef.current = null;
      return;
    }
    if (prevReportIdRef.current === activeReport.id) {
      return;
    }
    prevReportIdRef.current = activeReport.id;

    setMode(activeReport.mode);
    if (activeReport.country && findCountryRule(activeReport.country)) {
      setSelectedCountry(activeReport.country);
      setPendingCountryPrompt(false);
    }
    setSiteZone(activeReport.siteZone);
    setEngineerNotes(activeReport.engineerNotes ?? '');
    if (activeReport.useCaseText) {
      setUseCaseText(activeReport.useCaseText);
    }
    if (activeReport.mediaPreviewUrl) {
      setMediaPreviewUrl(activeReport.mediaPreviewUrl);
      setImageLoadFailed(false);
    } else if (!selectedFile) {
      setMediaPreviewUrl('');
    }
    setSelectedHazardId(activeReport.hazards[0]?.id ?? null);
    setFollowUpMessages([]);
    setFollowUpInput('');
    setFollowUpError(null);
  }, [activeReport, selectedFile]);

  useEffect(() => {
    if (resetSignal === 0) return;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    prevReportIdRef.current = null;
    setMode('image');
    setSiteZone('');
    setEngineerNotes('');
    setUseCaseText('');
    setSelectedFile(null);
    setMediaPreviewUrl('');
    setImageLoadFailed(false);
    setLocalError(null);
    setPendingCountryPrompt(false);
    setSelectedHazardId(null);
    setFollowUpMessages([]);
    setFollowUpInput('');
    setFollowUpError(null);
  }, [resetSignal]);

  const clearErrors = () => {
    setLocalError(null);
    if (analysisError) onClearAnalysisError();
  };

  const handleClearMedia = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setSelectedFile(null);
    setMediaPreviewUrl('');
    setImageLoadFailed(false);
    setPendingCountryPrompt(false);
    clearErrors();
  };

  const handleModeChange = (nextMode: InspectionInputMode) => {
    setMode(nextMode);
    setPendingCountryPrompt(false);
    clearErrors();
    if (nextMode === 'image' && selectedFile && !selectedFile.type.startsWith('image/')) {
      handleClearMedia();
    }
    if (nextMode === 'video' && selectedFile && !selectedFile.type.startsWith('video/')) {
      handleClearMedia();
    }
  };

  const runCheckWith = async (
    runMode: InspectionInputMode,
    fileToSend: File | null,
    previewUrl: string,
    zoneLabel: string,
    countryName: string
  ) => {
    setPendingCountryPrompt(false);
    const created = await onStartInspection({
      mode: runMode,
      country: countryName,
      inspectorRole: profileRole || undefined,
      siteZone:
        zoneLabel.trim() || (runMode === 'use-case' ? 'Field Scenario' : 'Site Photo Check'),
      engineerNotes: engineerNotes.trim(),
      useCaseText: useCaseText.trim(),
      file: runMode === 'use-case' ? null : fileToSend,
      mediaPreviewUrl:
        runMode === 'image' || runMode === 'video' ? previewUrl || undefined : undefined,
    });

    if (created && window.innerWidth < 1024) {
      window.setTimeout(() => {
        reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  const handleCountryChange = (nextCountry: string) => {
    const valid = findCountryRule(nextCountry)?.name || '';
    setSelectedCountry(valid);
    setPendingCountryPrompt(false);
    clearErrors();
    try {
      if (valid) {
        localStorage.setItem(COUNTRY_STORAGE_KEY, valid);
      } else {
        localStorage.removeItem(COUNTRY_STORAGE_KEY);
      }
    } catch {
      // Ignore localStorage quota issues
    }

    if (
      valid &&
      mode === 'image' &&
      selectedFile &&
      !isAnalyzing &&
      (!activeReport || activeReport.mediaPreviewUrl !== mediaPreviewUrl)
    ) {
      void runCheckWith('image', selectedFile, mediaPreviewUrl, siteZone, valid);
    }
  };

  const handleFileSelected = async (rawFile: File) => {
    clearErrors();
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    const lowerName = rawFile.name.toLowerCase();
    const isImage =
      rawFile.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(lowerName);
    const isVideo =
      rawFile.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|avi|mpeg)$/i.test(lowerName);

    if (mode === 'image' && !isImage) {
      setLocalError('Please select a JPG, PNG, WEBP, or HEIC site photograph.');
      return;
    }
    if (mode === 'video' && !isVideo) {
      setLocalError('Please select an MP4, WebM, or MOV site walkthrough video.');
      return;
    }
    if (rawFile.size > 45 * 1024 * 1024) {
      setLocalError('File exceeds the 45 MB upload limit. Please compress or trim the media.');
      return;
    }

    const processedFile = mode === 'image' ? await compressImageIfNeeded(rawFile) : rawFile;

    const url = URL.createObjectURL(processedFile);
    objectUrlRef.current = url;
    setSelectedFile(processedFile);
    setMediaPreviewUrl(url);
    setImageLoadFailed(false);

    const inferredZone =
      siteZone.trim() || rawFile.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    if (!siteZone.trim()) {
      setSiteZone(inferredZone);
    }

    const activeCountry = findCountryRule(selectedCountry);
    if (mode === 'image' && !isAnalyzing) {
      if (activeCountry) {
        await runCheckWith('image', processedFile, url, inferredZone, activeCountry.name);
      } else {
        setPendingCountryPrompt(true);
      }
    }
  };

  const handleSelectPin = (hazardId: string) => {
    setSelectedHazardId(hazardId);
    window.setTimeout(() => {
      hazardCardRefs.current[hazardId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 60);
  };

  const handleRunInspection = async (e?: React.FormEvent) => {
    e?.preventDefault();
    clearErrors();

    const activeCountry = findCountryRule(selectedCountry);
    if (!activeCountry) {
      setLocalError('Please select the country your site belongs to before running a check.');
      return;
    }
    if (mode === 'image' && !selectedFile) {
      setLocalError('Please drop or upload a site photo first.');
      return;
    }
    if (mode === 'video' && !selectedFile) {
      setLocalError('Please upload a site video (MP4, WebM, or MOV).');
      return;
    }
    if (mode === 'use-case' && useCaseText.trim().length < 15) {
      setLocalError('Enter at least 15 characters describing the work scenario.');
      return;
    }

    await runCheckWith(mode, selectedFile, mediaPreviewUrl, siteZone, activeCountry.name);
  };

  const handleSeekVideo = (seconds: number, hazardId: string) => {
    setSelectedHazardId(hazardId);
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(0, seconds);
      videoRef.current.play().catch(() => undefined);
      if (window.innerWidth < 1024) {
        videoRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  const handleDownloadPdf = async () => {
    if (!activeReport || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await downloadInspectionPdf(activeReport);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleAskFollowUp = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!activeReport || !question || isFollowUpLoading) return;

    setFollowUpError(null);
    const userMsg: FollowUpMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'engineer',
      content: question,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...followUpMessages, userMsg];
    setFollowUpMessages(nextHistory);
    setFollowUpInput('');
    setIsFollowUpLoading(true);

    try {
      const res = await fetch(apiUrl('/api/inspect/followup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: isCrossOriginApi() ? 'omit' : 'same-origin',
        cache: 'no-store',
        body: JSON.stringify({
          question,
          country: activeReport.country,
          reportSummary: {
            country: activeReport.country,
            siteZone: activeReport.siteZone,
            overallRisk: activeReport.overallRisk,
            stopWorkRequired: activeReport.stopWorkRequired,
            executiveSummary: activeReport.executiveSummary,
            compliantObservations: activeReport.compliantObservations,
            requiredPpe: activeReport.requiredPpe,
            hazards: activeReport.hazards.map((h) => ({
              title: h.title,
              severity: h.severity,
              category: h.category,
              description: h.description,
              correctiveAction: h.correctiveAction,
              regulationRef: h.regulationRef,
              status: h.status,
            })),
          },
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const rawText = await res.text();
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
      } catch {
        parsed = null;
      }

      if (res.status === 401 || !parsed) {
        if (res.status === 404) {
          throw new Error(
            'AI Safety Advisor endpoint (/api/inspect/followup) returned 404. Static hosting alone cannot run AI calls—host server.ts or set VITE_API_BASE_URL.'
          );
        }
        throw new Error(
          res.status === 401
            ? 'Session expired. Tap Reconnect Session at the top to refresh.'
            : 'Unable to reach AI Safety Advisor right now. Please try again.'
        );
      }

      if (!res.ok || typeof parsed.answer !== 'string') {
        throw new Error(
          typeof parsed.error === 'string' ? parsed.error : 'AI Safety Advisor request failed.'
        );
      }

      const advisorMsg: FollowUpMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'advisor',
        content: parsed.answer,
        createdAt: new Date().toISOString(),
      };
      setFollowUpMessages((prev) => [...prev, advisorMsg]);
    } catch (err) {
      setFollowUpError(err instanceof Error ? err.message : 'Unable to get AI guidance.');
    } finally {
      setIsFollowUpLoading(false);
    }
  };

  const displayError = localError || analysisError;

  const canShowReportPins =
    Boolean(activeReport) &&
    activeReport?.mode === 'image' &&
    mode === 'image' &&
    showOverlayPins &&
    Boolean(mediaPreviewUrl) &&
    !imageLoadFailed &&
    activeReport?.mediaPreviewUrl === mediaPreviewUrl;

  const hasPins =
    canShowReportPins && Boolean(activeReport?.hazards.some((h) => Boolean(h.boundingBox)));

  const scenarioCharCount = useCaseText.trim().length;
  const activeStepIndex = elapsedSeconds < 2 ? 0 : elapsedSeconds < 10 ? 1 : 2;

  return (
    <div className="max-w-[1400px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Mode Switcher & Site Country Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="grid grid-cols-3 sm:inline-flex items-center p-1 bg-white rounded-xl border border-slate-200 w-full sm:w-auto shadow-2xs">
          <button
            type="button"
            onClick={() => handleModeChange('image')}
            className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 text-xs font-semibold rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'image'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Photo</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('video')}
            className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 text-xs font-semibold rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'video'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Film className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Video</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('use-case')}
            className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 text-xs font-semibold rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'use-case'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Scenario</span>
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label
            htmlFor="site-country-select"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Site Country</span>
          </label>
          <select
            id="site-country-select"
            value={selectedCountry}
            onChange={(e) => handleCountryChange(e.target.value)}
            aria-required="true"
            className={`flex-1 sm:w-56 min-h-[42px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md border focus:outline-none focus:border-amber-600 transition-colors cursor-pointer ${
              !selectedCountry
                ? 'bg-amber-50/60 border-amber-400 text-slate-900'
                : 'bg-white border-slate-200 text-slate-900 shadow-2xs'
            }`}
          >
            <option value="">Select site country...</option>
            {COUNTRY_REGIONS.map((region) => (
              <optgroup key={region} label={region}>
                {COUNTRY_SAFETY_RULES.filter((c) => c.region === region).map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left Column: Simple Dropzone & Media */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4 shadow-2xs no-print">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-base font-display font-semibold text-slate-900">
                {mode === 'image'
                  ? 'Drop or Upload Photo'
                  : mode === 'video'
                    ? 'Site Video'
                    : 'Work Scenario'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {mode === 'image'
                  ? selectedCountry
                    ? `Checked against ${selectedCountry} rules as soon as you drop a photo.`
                    : 'Select your site country above, then drop a photo.'
                  : mode === 'video'
                    ? 'Upload an MP4, WebM, or MOV video (up to 45 MB).'
                    : 'Pick a scenario or describe what the crew is doing.'}
              </p>
            </div>
            {mode === 'image' && activeReport?.mode === 'image' && mediaPreviewUrl && (
              <button
                type="button"
                onClick={() => setShowOverlayPins((v) => !v)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showOverlayPins ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    Hide Pins
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    Show Pins
                  </>
                )}
              </button>
            )}
          </div>

          {/* Photo Mode */}
          {mode === 'image' && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileSelected(f);
                  e.target.value = '';
                }}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileSelected(f);
                  e.target.value = '';
                }}
              />

              {mediaPreviewUrl ? (
                <div className="space-y-2.5">
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const f = e.dataTransfer.files?.[0];
                      if (f) void handleFileSelected(f);
                    }}
                    className="bg-slate-900 rounded-md p-2 flex justify-center overflow-hidden border border-slate-200"
                  >
                    {imageLoadFailed ? (
                      <div className="py-12 px-6 text-center text-slate-300 space-y-2">
                        <Camera className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
                        <p className="text-sm font-medium">Preview unavailable</p>
                      </div>
                    ) : (
                      <div className="relative inline-block max-w-full">
                        <img
                          src={mediaPreviewUrl}
                          alt={siteZone || 'Site inspection photo'}
                          referrerPolicy="no-referrer"
                          onError={() => setImageLoadFailed(true)}
                          className="block max-h-[340px] sm:max-h-[460px] w-auto max-w-full rounded-sm select-none"
                        />

                        {canShowReportPins &&
                          activeReport?.hazards.map((hazard, index) => {
                            if (!hazard.boundingBox) return null;
                            const { ymin, xmin, ymax, xmax } = hazard.boundingBox;
                            const isSelected = selectedHazardId === hazard.id;
                            const boxColor =
                              hazard.severity === 'Critical'
                                ? 'border-red-500 bg-red-500/10'
                                : hazard.severity === 'High'
                                  ? 'border-orange-500 bg-orange-500/10'
                                  : 'border-amber-400 bg-amber-400/10';
                            const tagBg =
                              hazard.severity === 'Critical'
                                ? 'bg-red-600 text-white'
                                : hazard.severity === 'High'
                                  ? 'bg-orange-600 text-white'
                                  : 'bg-amber-600 text-white';

                            return (
                              <button
                                key={hazard.id}
                                type="button"
                                onClick={() => handleSelectPin(hazard.id)}
                                title={`${index + 1}. ${hazard.title}`}
                                style={{
                                  top: `${ymin / 10}%`,
                                  left: `${xmin / 10}%`,
                                  height: `${(ymax - ymin) / 10}%`,
                                  width: `${(xmax - xmin) / 10}%`,
                                }}
                                className={`absolute border-2 rounded-xs transition-all cursor-pointer ${boxColor} ${
                                  isSelected
                                    ? 'ring-2 ring-white shadow-lg z-20'
                                    : 'opacity-85 hover:opacity-100 z-10'
                                }`}
                              >
                                <span
                                  className={`absolute -top-3 -left-1 px-1.5 py-0.5 text-[11px] font-mono font-semibold rounded-xs shadow-xs tabular-nums ${tagBg}`}
                                >
                                  {String(index + 1).padStart(2, '0')}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {hasPins && (
                    <p className="text-[11px] text-slate-500">
                      Tap a numbered box on the photo to jump to that issue.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600 truncate max-w-[180px]">
                      {selectedFile?.name || activeReport?.sourceLabel || 'Site Photo'}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="sm:hidden min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                        Take Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                      >
                        New Photo
                      </button>
                      <button
                        type="button"
                        onClick={handleClearMedia}
                        aria-label="Remove photo"
                        className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-red-600 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) void handleFileSelected(f);
                  }}
                  className="border-2 border-dashed border-slate-200 hover:border-amber-500 rounded-lg p-8 sm:p-10 text-center space-y-4 bg-slate-50/70 transition-colors"
                >
                  <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center mx-auto shadow-2xs">
                    <Upload className="w-5 h-5 text-slate-500" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      Drop your site photo here
                    </p>
                    <p className="text-xs text-slate-500">
                      JPG, PNG, WEBP, or HEIC — check starts automatically
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="sm:hidden min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md cursor-pointer"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      Take Site Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[44px] px-5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer shadow-2xs"
                    >
                      Choose Photo
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Video Mode */}
          {mode === 'video' && (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileSelected(f);
                  e.target.value = '';
                }}
              />

              {mediaPreviewUrl ? (
                <div className="space-y-2.5">
                  <div className="bg-slate-900 rounded-md overflow-hidden border border-slate-200">
                    <video
                      ref={videoRef}
                      src={mediaPreviewUrl}
                      controls
                      playsInline
                      className="w-full max-h-[320px] sm:max-h-[400px]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
                    <span className="truncate">
                      {selectedFile
                        ? `${selectedFile.name} · ${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
                        : 'Site walkthrough video'}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[38px] px-3 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={handleClearMedia}
                        aria-label="Remove video"
                        className="min-h-[38px] inline-flex items-center gap-1 px-2.5 font-medium text-slate-500 hover:text-red-600 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) void handleFileSelected(f);
                  }}
                  className="border-2 border-dashed border-slate-200 hover:border-amber-500 rounded-lg p-8 text-center space-y-4 bg-slate-50/70 transition-colors"
                >
                  <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center mx-auto shadow-2xs">
                    <Film className="w-5 h-5 text-slate-500" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      Select a site video
                    </p>
                    <p className="text-xs text-slate-500">MP4, WebM, or MOV up to 45 MB</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:border-slate-300 rounded-md cursor-pointer shadow-2xs"
                  >
                    Choose Video
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Scenario Mode */}
          {mode === 'use-case' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700">
                  Quick Field Scenarios
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SCENARIO_PRESETS.map((preset) => {
                    const isSelectedPreset =
                      useCaseText.trim() === preset.description.trim();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setUseCaseText(preset.description);
                          setSiteZone(preset.siteZone);
                          clearErrors();
                        }}
                        className={`min-h-[54px] text-left p-3 rounded-md border transition-all cursor-pointer ${
                          isSelectedPreset
                            ? 'border-amber-600 bg-amber-50/50 ring-1 ring-amber-500/30'
                            : 'border-slate-200 hover:border-amber-600 bg-slate-50/70 hover:bg-white'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900 line-clamp-1">
                          {preset.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                          {preset.category}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="scenario-textarea"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Describe What Workers Are Doing
                  </label>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      scenarioCharCount >= 15 ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {scenarioCharCount}/15 min
                  </span>
                </div>
                <textarea
                  id="scenario-textarea"
                  rows={4}
                  value={useCaseText}
                  onChange={(e) => setUseCaseText(e.target.value)}
                  placeholder="Describe what workers are doing, height, scaffolding, hospital area, or equipment..."
                  className="w-full p-3 text-sm bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-600 leading-relaxed transition-colors"
                />
              </div>
            </div>
          )}

          {/* Optional Location / Notes collapsed by default so screen stays simple */}
          <details className="group border-t border-slate-100 pt-3">
            <summary className="list-none flex items-center justify-between text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer select-none">
              <span>Optional: Add site location or note</span>
              <ChevronDown
                className="w-4 h-4 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="pt-3 space-y-2.5">
              <input
                id="site-zone-input"
                type="text"
                value={siteZone}
                onChange={(e) => setSiteZone(e.target.value)}
                placeholder="Site location (e.g. Level 4 Scaffold / ICU Wing)"
                className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-amber-600"
              />
              <input
                id="engineer-notes-input"
                type="text"
                value={engineerNotes}
                onChange={(e) => setEngineerNotes(e.target.value)}
                placeholder="Specific note (e.g. check harnesses or oxygen cylinders)"
                className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-amber-600"
              />
            </div>
          </details>

          {pendingCountryPrompt && !selectedCountry && !displayError && (
            <div
              role="status"
              className="p-3 rounded-md border border-amber-200 bg-amber-50 text-xs text-amber-950 flex items-start gap-2"
            >
              <Globe className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Photo loaded. Select your <strong className="font-semibold">Site Country</strong>{' '}
                above to automatically check it against that country&apos;s safety rules.
              </span>
            </div>
          )}

          {displayError && (
            <div
              role="alert"
              className="p-3 rounded-md border border-red-200 bg-red-50 text-xs text-red-800 space-y-2.5"
            >
              <div className="flex items-start gap-2">
                <AlertOctagon className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{displayError}</span>
              </div>
              {isSessionAuthError && !localError && (
                <div className="flex flex-wrap items-center gap-2 pl-6">
                  <button
                    type="button"
                    onClick={onReconnectSession}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Reconnect Session
                  </button>
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-red-900 bg-white border border-red-200 hover:bg-red-100 rounded-md transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    Open in New Tab
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Action button: needed for Video, Scenario, or re-checking Photo */}
          {(mode !== 'image' || selectedFile) && (
            <form onSubmit={(e) => void handleRunInspection(e)}>
              <button
                type="submit"
                disabled={isAnalyzing}
                className={`w-full min-h-[46px] py-2.5 px-4 text-sm font-semibold rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  mode === 'image' && activeReport?.mediaPreviewUrl === mediaPreviewUrl
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                    : 'bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white shadow-xs'
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>
                      {analyzingMode === 'video' ? 'Checking Video...' : 'Checking Safety...'}
                    </span>
                  </>
                ) : mode === 'image' && activeReport?.mediaPreviewUrl === mediaPreviewUrl ? (
                  <span>Re-check Photo</span>
                ) : (
                  <span>Check Safety Issues</span>
                )}
              </button>
            </form>
          )}
        </section>

        {/* Right Column: Simple 3-Part Result (Done Correct -> Not Done -> How To Do It) */}
        <section ref={reportSectionRef} className="lg:col-span-7 space-y-4 print-full scroll-mt-16">
          {isAnalyzing ? (
            <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-600 shrink-0" aria-hidden="true" />
                  <span>Checking photo for what is safe and what needs fixing...</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500 tabular-nums">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {elapsedSeconds}s
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {[
                  '1. Checking photo',
                  '2. Finding what is right & wrong',
                  '3. Writing simple fixes',
                ].map((label, idx) => {
                  const done = idx < activeStepIndex;
                  const current = idx === activeStepIndex;
                  return (
                    <div
                      key={label}
                      className={`px-3 py-2 rounded-md border flex items-center gap-2 ${
                        done
                          ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800 font-medium'
                          : current
                            ? 'bg-amber-50/70 border-amber-200 text-amber-900 font-semibold'
                            : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {done ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                      ) : current ? (
                        <Loader2
                          className="w-3.5 h-3.5 animate-spin text-amber-600 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" />
                      )}
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : !activeReport ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-10 space-y-4 shadow-2xs">
              <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900">
                {selectedCountry
                  ? `Drop a site photo to check ${selectedCountry} safety rules`
                  : 'Select your site country and drop a photo'}
              </h2>
              <p className="text-sm text-slate-600">
                {selectedCountry
                  ? `Checks follow ${selectedCountry} construction and healthcare rules with three simple answers:`
                  : 'Every inspection follows your selected country’s safety rules and gives three simple answers:'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-md bg-emerald-50/60 border border-emerald-200 space-y-1">
                  <div className="font-semibold text-emerald-900">1. What is done correct</div>
                  <p className="text-emerald-800/90">Safety gear and steps already in place.</p>
                </div>
                <div className="p-3.5 rounded-md bg-red-50/50 border border-red-200 space-y-1">
                  <div className="font-semibold text-red-900">2. What is not done</div>
                  <p className="text-red-800/90">Missing protection or unsafe conditions.</p>
                </div>
                <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-1">
                  <div className="font-semibold text-slate-900">3. How to do it</div>
                  <p className="text-slate-600">Clear, plain steps to fix each issue.</p>
                </div>
              </div>
            </div>
          ) : (
            <motion.div
              key={activeReport.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
              className="space-y-4"
            >
              {/* Compact Status Header + Download PDF */}
              <div
                className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs ${
                  activeReport.stopWorkRequired || activeReport.overallRisk === 'Critical'
                    ? 'bg-red-50/70 border-red-200'
                    : activeReport.overallRisk === 'High'
                      ? 'bg-orange-50/50 border-orange-200'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    {activeReport.stopWorkRequired || activeReport.overallRisk === 'Critical' ? (
                      <span className="inline-flex items-center gap-1.5 text-red-700">
                        <AlertOctagon className="w-4 h-4 text-red-600" aria-hidden="true" />
                        {getOverallRiskLabel(activeReport)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-slate-800">
                        <ShieldAlert className="w-4 h-4 text-amber-600" aria-hidden="true" />
                        {getOverallRiskLabel(activeReport)}
                      </span>
                    )}
                    {activeReport.country && (
                      <>
                        <span className="text-slate-400 font-normal">·</span>
                        <span className="font-semibold text-slate-800">{activeReport.country}</span>
                      </>
                    )}
                    <span className="text-slate-400 font-normal">·</span>
                    <span className="font-medium text-slate-600">{activeReport.siteZone}</span>
                  </div>
                  {activeReport.stopWorkRequired && activeReport.stopWorkReason && (
                    <p className="text-xs sm:text-sm text-red-900 font-medium">
                      Stop work: {activeReport.stopWorkReason}
                    </p>
                  )}
                  {activeReport.executiveSummary && (
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-0.5">
                      {activeReport.executiveSummary}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleDownloadPdf()}
                  disabled={isExportingPdf}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-500 rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer no-print"
                >
                  {isExportingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  Download PDF
                </button>
              </div>

              {/* 1. What Is Done Correct */}
              <div className="bg-emerald-50/50 border border-emerald-200 rounded-lg p-4 sm:p-5 space-y-2.5 shadow-2xs">
                <h2 className="text-sm font-display font-bold text-emerald-950 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  1. What Is Done Correct
                </h2>
                {(activeReport.compliantObservations ?? []).length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No safe practices were clearly visible in this view.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-sm text-slate-800">
                    {(activeReport.compliantObservations ?? []).map((obs, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check
                          className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{obs}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* 2. What Is Not Done & How To Do It */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
                <div className="px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-display font-bold text-slate-900">
                    2. What Is Not Done &amp; How To Do It
                  </h2>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {activeReport.hazards.length}{' '}
                    {activeReport.hazards.length === 1 ? 'issue' : 'issues'}
                  </span>
                </div>

                <div className="divide-y divide-slate-200">
                  {activeReport.hazards.length === 0 ? (
                    <div className="p-6 text-sm text-emerald-800">
                      No safety issues spotted. Keep following standard safety checks.
                    </div>
                  ) : (
                    activeReport.hazards.map((hazard: HazardItem, idx: number) => {
                      const isSelected = selectedHazardId === hazard.id;
                      const isFixed = hazard.status === 'Resolved';

                      return (
                        <div
                          key={hazard.id}
                          ref={(el) => {
                            hazardCardRefs.current[hazard.id] = el;
                          }}
                          onClick={() => setSelectedHazardId(hazard.id)}
                          className={`p-4 sm:p-5 transition-colors space-y-2.5 cursor-pointer ${
                            isSelected ? 'bg-amber-50/30' : 'hover:bg-slate-50/60'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-mono font-semibold text-slate-500 tabular-nums">
                                  {String(idx + 1).padStart(2, '0')}.
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 font-semibold ${
                                    hazard.severity === 'Critical'
                                      ? 'text-red-700'
                                      : hazard.severity === 'High'
                                        ? 'text-orange-700'
                                        : 'text-amber-700'
                                  }`}
                                >
                                  {hazard.severity === 'Critical' ? (
                                    <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                                  ) : (
                                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                  {getSimpleRiskLabel(hazard.severity)}
                                </span>
                              </div>
                              <h3
                                className={`text-base font-display font-semibold ${
                                  isFixed ? 'line-through text-slate-400' : 'text-slate-900'
                                }`}
                              >
                                {hazard.title}
                              </h3>
                            </div>

                            <div
                              className="flex items-center gap-2 shrink-0 no-print"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {activeReport.mode === 'video' &&
                                hazard.timestampSeconds !== undefined && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSeekVideo(hazard.timestampSeconds!, hazard.id)
                                    }
                                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-semibold text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-md cursor-pointer tabular-nums"
                                  >
                                    <Play className="w-3 h-3" aria-hidden="true" />
                                    {hazard.timestampLabel || `${hazard.timestampSeconds}s`}
                                  </button>
                                )}

                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateHazardStatus(
                                    activeReport.id,
                                    hazard.id,
                                    isFixed ? 'Open' : 'Resolved'
                                  )
                                }
                                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                                  isFixed
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                {isFixed ? 'Fixed' : 'Mark Fixed'}
                              </button>
                            </div>
                          </div>

                          <p className="text-sm text-slate-700 leading-relaxed">
                            <strong className="font-semibold text-red-800">What is not done:</strong>{' '}
                            {hazard.description}
                          </p>

                          <div className="p-3 rounded-md bg-slate-50 border border-slate-200/80 text-sm text-slate-900 leading-relaxed">
                            <strong className="font-semibold text-emerald-800">How to do it:</strong>{' '}
                            {hazard.correctiveAction}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Below Main Result: Collapsible Rule Reference & Details */}
              {activeReport.hazards.length > 0 && (
                <details className="group bg-white border border-slate-200 rounded-lg shadow-2xs">
                  <summary className="list-none px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 cursor-pointer select-none">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                      <span className="text-xs sm:text-sm font-semibold text-slate-800">
                        Rule References &amp; Details ({activeReport.hazards.length})
                      </span>
                    </div>
                    <ChevronDown
                      className="w-4 h-4 text-slate-500 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>

                  <div className="border-t border-slate-100 divide-y divide-slate-100">
                    {activeReport.standardFramework && (
                      <div className="px-4 sm:px-5 py-2.5 bg-slate-50/80 text-xs text-slate-600">
                        <strong className="font-semibold text-slate-800">
                          {activeReport.country
                            ? `${activeReport.country} rules:`
                            : 'Applied rules:'}
                        </strong>{' '}
                        {activeReport.standardFramework}
                      </div>
                    )}
                    {activeReport.hazards.map((hazard, index) => (
                      <div key={`ref-${hazard.id}`} className="p-4 sm:p-5 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="text-xs sm:text-sm font-semibold text-slate-900">
                            <span className="font-mono text-slate-500 mr-1.5 tabular-nums">
                              {String(index + 1).padStart(2, '0')}.
                            </span>
                            {hazard.title}
                          </div>
                          <span className="text-xs font-mono font-medium text-amber-800">
                            {hazard.regulationRef}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {hazard.regulationDetail ||
                            `Applies to ${hazard.category} under ${hazard.regulationRef}.`}
                        </p>
                      </div>
                    ))}
                  </div>
                </details>
              )}

              {/* 3. Required PPE / Gear */}
              {(activeReport.requiredPpe ?? []).length > 0 && (
                <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-2.5 shadow-2xs">
                  <h2 className="text-xs sm:text-sm font-display font-bold text-slate-900 flex items-center gap-2">
                    <HardHat className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                    Required Safety Gear (PPE)
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {(activeReport.requiredPpe ?? []).map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md"
                      >
                        <Check className="w-3 h-3 text-emerald-600 shrink-0" aria-hidden="true" />
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Safety Advisor & Quick Field Briefings */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-3.5 shadow-2xs no-print">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                    <h2 className="text-xs sm:text-sm font-display font-bold text-slate-900">
                      AI Safety Advisor
                    </h2>
                  </div>
                  {activeReport.country && (
                    <span className="text-[11px] font-medium text-slate-500">
                      {activeReport.country} rules
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      label: '2-Min Crew Toolbox Talk',
                      prompt:
                        'Give a short 2-minute crew toolbox talk covering what is safe, what needs fixing, and how to work safely today.',
                    },
                    {
                      label: 'Pre-Work & Resume Checklist',
                      prompt:
                        'Give a concise numbered checklist of controls the crew must verify before starting or resuming work here.',
                    },
                    {
                      label: 'Permits & PPE Needed',
                      prompt:
                        'List any work permits, statutory checks, and required PPE needed for this activity under the active country rules.',
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={isFollowUpLoading}
                      onClick={() => void handleAskFollowUp(preset.prompt)}
                      className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-amber-50 hover:text-amber-900 border border-slate-200 hover:border-amber-300 rounded-lg active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {followUpMessages.length > 0 && (
                  <div className="space-y-2.5 pt-1 border-t border-slate-100 max-h-80 overflow-y-auto">
                    {followUpMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3 rounded-lg text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                          msg.role === 'engineer'
                            ? 'bg-slate-900 text-white ml-6 sm:ml-12'
                            : 'bg-slate-50 border border-slate-200/80 text-slate-800 mr-2 sm:mr-6'
                        }`}
                      >
                        <div
                          className={`text-[10px] font-semibold uppercase tracking-wide mb-1 flex items-center gap-1 ${
                            msg.role === 'engineer' ? 'text-slate-300' : 'text-amber-700'
                          }`}
                        >
                          <MessageSquare className="w-3 h-3" aria-hidden="true" />
                          <span>{msg.role === 'engineer' ? 'Question' : 'AI Safety Advisor'}</span>
                        </div>
                        {msg.content}
                      </div>
                    ))}
                    {isFollowUpLoading && (
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 inline-flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" aria-hidden="true" />
                        <span>Preparing field guidance...</span>
                      </div>
                    )}
                  </div>
                )}

                {followUpError && (
                  <p role="alert" className="text-xs text-red-700">
                    {followUpError}
                  </p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAskFollowUp(followUpInput);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    placeholder="Ask AI how to fix a hazard, permit rule, or crew step..."
                    maxLength={500}
                    className="flex-1 min-h-[42px] px-3 py-1.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-amber-600"
                  />
                  <button
                    type="submit"
                    disabled={isFollowUpLoading || followUpInput.trim().length < 3}
                    aria-label="Ask AI Safety Advisor"
                    className="min-h-[42px] min-w-[42px] px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-lg active:scale-[0.97] transition-all cursor-pointer shrink-0"
                  >
                    {isFollowUpLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Ask AI</span>
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </section>
      </div>
    </div>
  );
};
