import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertOctagon,
  Building2,
  Check,
  Globe,
  Loader2,
  LogOut,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { COUNTRY_SAFETY_RULES, findCountryRule } from '../data/countries';
import {
  deleteUserAccountAndData,
  normalizeRole,
  saveUserProfile,
  USER_ROLE_OPTIONS,
} from '../services/userStore';
import type { InspectorRole, UserProfile } from '../types/safety';
import { PWAInstallButton } from './PWAInstallButton';

const COUNTRY_REGIONS: Array<'Asia-Pacific & Americas' | 'Europe & UK' | 'Middle East'> = [
  'Asia-Pacific & Americas',
  'Europe & UK',
  'Middle East',
];

interface ProfileSheetProps {
  isOpen: boolean;
  onClose: () => void;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  needsProfileSetup: boolean;
  onProfileSaved: (profile: UserProfile) => void;
}

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was cancelled before finishing.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Pop-up window was blocked by your browser. Allow pop-ups for this site and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This preview domain is not authorized for Google Sign-In yet. Open in the published preview or add the domain in Firebase Authentication.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Google Sign-In. Please check your connection.';
  }
  return err instanceof Error ? err.message : 'Unable to sign in with Google right now.';
}

export const ProfileSheet: React.FC<ProfileSheetProps> = ({
  isOpen,
  onClose,
  firebaseUser,
  userProfile,
  needsProfileSetup,
  onProfileSaved,
}) => {
  const [role, setRole] = useState<InspectorRole>('Safety Engineer');
  const [customRole, setCustomRole] = useState<string>('');
  const [country, setCountry] = useState<string>('');
  const [organization, setOrganization] = useState<string>('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmDelete(false);
      setErrorMsg(null);
      return;
    }

    if (userProfile) {
      setRole(normalizeRole(userProfile.role));
      setCustomRole(userProfile.customRole || '');
      setCountry(findCountryRule(userProfile.country)?.name || userProfile.country || '');
      setOrganization(userProfile.organization || '');
    } else {
      setRole('Safety Engineer');
      setCustomRole('');
      let savedLocalCountry = '';
      try {
        const stored = localStorage.getItem('siteguard_selected_country_v1');
        savedLocalCountry = findCountryRule(stored)?.name || '';
      } catch {
        savedLocalCountry = '';
      }
      setCountry(savedLocalCountry);
      setOrganization('');
    }
  }, [isOpen, userProfile]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving && !isDeleting && !isAuthenticating) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSaving, isDeleting, isAuthenticating, onClose]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setIsAuthenticating(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMsg(null);
    setIsAuthenticating(true);
    try {
      await signOut(auth);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not sign out.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg(null);

    const validCountry = findCountryRule(country);
    if (!validCountry) {
      setErrorMsg('Please select your default site country.');
      return;
    }

    setIsSaving(true);
    try {
      const saved = await saveUserProfile(firebaseUser, {
        role,
        customRole: role === 'Others' ? customRole : '',
        country: validCountry.name,
        organization,
      });
      try {
        localStorage.setItem('siteguard_selected_country_v1', validCountry.name);
      } catch {
        // Ignore storage quota issues
      }
      onProfileSaved(saved);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!firebaseUser) return;
    setErrorMsg(null);
    setIsDeleting(true);
    try {
      await deleteUserAccountAndData(firebaseUser);
      setConfirmDelete(false);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to delete account right now. Please try signing in again first.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const displayInitial = (
    firebaseUser?.displayName?.[0] ||
    firebaseUser?.email?.[0] ||
    'S'
  ).toUpperCase();

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-sheet-title"
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              if (!isSaving && !isDeleting && !isAuthenticating) onClose();
            }}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
          />

          {/* Apple-style Sheet (bottom sheet on mobile, centered form sheet on desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
            className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden max-h-[90vh] flex flex-col"
          >
            {/* Mobile Grabber */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <div className="w-9 h-1 rounded-full bg-slate-300" aria-hidden="true" />
            </div>

            {/* Scoped Sheet Header (Cancel / Title / Done) */}
            <div className="px-4 sm:px-5 py-3 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0 bg-white/95">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving || isDeleting}
                className="min-h-[44px] px-2 -ml-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg active:scale-[0.97] transition-all cursor-pointer"
              >
                {needsProfileSetup && firebaseUser ? 'Skip for Now' : 'Close'}
              </button>

              <h2
                id="profile-sheet-title"
                className="text-sm sm:text-base font-display font-semibold text-slate-900 text-center"
              >
                {firebaseUser
                  ? needsProfileSetup
                    ? 'Set Up Your Profile'
                    : 'Profile & Account'
                  : 'Sign In · SYNCDD Labs'}
              </h2>

              {firebaseUser ? (
                <button
                  type="submit"
                  form="profile-setup-form"
                  disabled={isSaving || isDeleting}
                  className="min-h-[44px] px-2 -mr-2 text-sm font-semibold text-amber-700 hover:text-amber-800 disabled:text-slate-400 rounded-lg active:scale-[0.97] transition-all cursor-pointer"
                >
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              ) : (
                <div className="w-12" aria-hidden="true" />
              )}
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-4 sm:px-6 py-5 pb-safe space-y-5">
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-red-800 flex items-start gap-2.5"
                >
                  <AlertOctagon className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {!firebaseUser ? (
                <div className="space-y-5 py-2">
                  <div className="space-y-2.5 text-center sm:text-left">
                    <div className="w-12 h-12 rounded-xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center mx-auto sm:mx-0 shadow-2xs">
                      <img
                        src="/assets/aistudio/SYNCDD_labs_logo2_3f68fa53.png"
                        alt="SYNCDD Labs"
                        className="w-full h-full object-contain scale-125"
                      />
                    </div>
                    <h3 className="text-lg font-display font-semibold text-slate-900">
                      Sign in once to stay signed in
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Continue with Google to save your role, default country safety rules, and
                      site inspection log. Once signed in, reopening the app logs you in
                      automatically.
                    </p>
                  </div>

                  {/* Explicit Authentication Method Naming ("Continue with Google") */}
                  <button
                    type="button"
                    onClick={() => void handleGoogleSignIn()}
                    disabled={isAuthenticating}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 shadow-xs text-sm font-semibold text-slate-900 flex items-center justify-center gap-3 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isAuthenticating ? (
                      <Loader2 className="w-4 h-4 animate-spin text-slate-600" aria-hidden="true" />
                    ) : (
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                    )}
                    <span>{isAuthenticating ? 'Connecting to Google...' : 'Continue with Google'}</span>
                  </button>

                  <PWAInstallButton />

                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between gap-2">
                    <span>Published by SYNCDD Labs</span>
                    <a
                      href="https://syncddlabs.netlify.app"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-700 hover:text-amber-700 font-medium underline underline-offset-2"
                    >
                      syncddlabs.netlify.app
                    </a>
                  </div>
                </div>
              ) : (
                <form
                  id="profile-setup-form"
                  onSubmit={(e) => void handleSaveProfile(e)}
                  className="space-y-5"
                >
                  {/* Signed-in Google Account Card */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {firebaseUser.photoURL ? (
                        <img
                          src={firebaseUser.photoURL}
                          alt={firebaseUser.displayName || 'Account avatar'}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-slate-900 text-white text-sm font-semibold flex items-center justify-center shrink-0">
                          {displayInitial}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {firebaseUser.displayName || 'Google Account'}
                        </div>
                        <div className="text-xs text-slate-500 truncate">{firebaseUser.email}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      disabled={isAuthenticating || isSaving}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg active:scale-[0.97] transition-all shrink-0 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>

                  {/* Role Selection (with Others option) */}
                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <UserCheck className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      <span>Your Role</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {USER_ROLE_OPTIONS.map((opt) => {
                        const selected = role === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setRole(opt.value)}
                            aria-pressed={selected}
                            className={`min-h-[56px] text-left p-3 rounded-xl border transition-all active:scale-[0.99] cursor-pointer flex items-start justify-between gap-2 ${
                              selected
                                ? 'border-amber-600 bg-amber-50/70 ring-1 ring-amber-500/30'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="space-y-0.5">
                              <div className="text-xs font-semibold text-slate-900">
                                {opt.label}
                              </div>
                              <div className="text-[11px] text-slate-500 leading-snug">
                                {opt.description}
                              </div>
                            </div>
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                                selected
                                  ? 'bg-amber-600 border-amber-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {selected && <Check className="w-2.5 h-2.5" aria-hidden="true" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {role === 'Others' && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
                        className="pt-1"
                      >
                        <input
                          id="profile-custom-role-input"
                          type="text"
                          maxLength={60}
                          value={customRole}
                          onChange={(e) => setCustomRole(e.target.value)}
                          placeholder="Enter your role (e.g. Facility Manager, Contractor)"
                          className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-amber-400 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-600"
                        />
                      </motion.div>
                    )}
                  </div>

                  {/* Default Country Selection */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-country-select"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Globe className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      <span>Default Site Country (Safety Rules)</span>
                    </label>
                    <select
                      id="profile-country-select"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      required
                      className={`w-full min-h-[44px] px-3 py-2 text-sm font-medium rounded-xl border focus:outline-none focus:border-amber-600 transition-colors cursor-pointer ${
                        !country
                          ? 'bg-amber-50/60 border-amber-400 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    >
                      <option value="">Select default site country...</option>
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
                    <p className="text-[11px] text-slate-500">
                      Automatically selects this country&apos;s construction and healthcare rules on
                      every inspection.
                    </p>
                  </div>

                  {/* Optional Organization */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-org-input"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Building2 className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      <span>Project or Facility (Optional)</span>
                    </label>
                    <input
                      id="profile-org-input"
                      type="text"
                      maxLength={120}
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. Metro Line 4 / Apollo Hospital Wing"
                      className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  {/* Primary Save CTA */}
                  <button
                    type="submit"
                    disabled={isSaving || isDeleting}
                    className="w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                  >
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    <span>
                      {needsProfileSetup ? 'Save Profile & Continue' : 'Save Profile Changes'}
                    </span>
                  </button>

                  <PWAInstallButton />

                  {/* Account Deletion */}
                  {userProfile && (
                    <div className="pt-3 border-t border-slate-200/80">
                      {!confirmDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(true)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete Account &amp; Saved Inspections</span>
                        </button>
                      ) : (
                        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 space-y-2.5">
                          <p className="text-xs text-red-900 leading-relaxed">
                            This permanently deletes your saved profile and cloud inspection log.
                            This cannot be undone.
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleDeleteAccount()}
                              disabled={isDeleting}
                              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg active:scale-[0.98] transition-all cursor-pointer inline-flex items-center gap-1.5"
                            >
                              {isDeleting && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              )}
                              <span>Delete Permanently</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(false)}
                              disabled={isDeleting}
                              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
