import React from 'react';
import type { User } from 'firebase/auth';
import { BookOpen, ClipboardList, Loader2, Plus, ShieldCheck, UserCircle2 } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export type AppView = 'inspection' | 'standards' | 'log';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewInspection: () => void;
  logCount: number;
  isAnalyzing?: boolean;
  authReady?: boolean;
  firebaseUser?: User | null;
  onOpenProfile?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onNewInspection,
  logCount,
  isAnalyzing = false,
  authReady = true,
  firebaseUser = null,
  onOpenProfile,
}) => {
  const userInitial = (
    firebaseUser?.displayName?.[0] ||
    firebaseUser?.email?.[0] ||
    'S'
  ).toUpperCase();

  // Never show the user's role on the home page; show name/account only
  const shortAccountLabel = firebaseUser
    ? firebaseUser.displayName?.split(' ')[0] || firebaseUser.email?.split('@')[0] || 'Account'
    : 'Sign In';

  return (
    <>
      <header className="sticky top-0 z-30 apple-chrome border-b border-slate-200/85 no-print">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-8">
          {/* Zone 1: SYNCDD Labs company logo + banner */}
          <button
            type="button"
            onClick={() => onNavigate('inspection')}
            className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-600"
          >
            <span className="w-8 h-8 md:w-9 md:h-9 rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-2xs">
              <img
                src="/assets/aistudio/SYNCDD_labs_logo2_3f68fa53.png"
                alt="SYNCDD Labs"
                className="w-full h-full object-contain scale-125"
              />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                SYNCDD Labs
              </span>
              <span className="text-sm md:text-base font-display font-bold tracking-tight text-slate-900">
                SiteGuard
              </span>
            </span>
          </button>

          {/* Zone 2: Desktop single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <button
              type="button"
              onClick={() => onNavigate('inspection')}
              className={`py-1 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeView === 'inspection'
                  ? 'text-slate-900 border-amber-600'
                  : 'text-slate-600 border-transparent hover:text-slate-900'
              }`}
            >
              {isAnalyzing && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" aria-hidden="true" />
              )}
              <span>Inspection</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('standards')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeView === 'standards'
                  ? 'text-slate-900 border-amber-600'
                  : 'text-slate-600 border-transparent hover:text-slate-900'
              }`}
            >
              Safety Rules
            </button>
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tabular-nums ${
                activeView === 'log'
                  ? 'text-slate-900 border-amber-600'
                  : 'text-slate-600 border-transparent hover:text-slate-900'
              }`}
            >
              Site Log ({logCount})
            </button>
          </nav>

          {/* Zone 3: Install App + Account trigger + primary New Inspection action */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton compact />

            {onOpenProfile && authReady && (
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label={firebaseUser ? 'Open profile settings' : 'Sign in with Google'}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 min-h-[38px] md:min-h-[40px] text-xs font-semibold text-slate-700 bg-white/90 hover:bg-slate-100 border border-slate-200 rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              >
                {firebaseUser ? (
                  firebaseUser.photoURL ? (
                    <img
                      src={firebaseUser.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {userInitial}
                    </span>
                  )
                ) : (
                  <UserCircle2 className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                )}
                <span className="max-w-[84px] sm:max-w-[130px] truncate">{shortAccountLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onNewInspection}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 md:px-4 md:py-2 min-h-[38px] md:min-h-[40px] text-xs md:text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 md:w-4 md:h-4" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">New Inspection</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Zone Navigation) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 min-h-14 pb-safe apple-chrome border-t border-slate-200/85 grid grid-cols-3 items-center no-print"
      >
        <button
          type="button"
          onClick={() => onNavigate('inspection')}
          className={`h-full min-h-[48px] flex flex-col items-center justify-center gap-0.5 active:scale-[0.95] transition-all cursor-pointer ${
            activeView === 'inspection' ? 'text-amber-700' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          {isAnalyzing ? (
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          )}
          <span className="text-[11px] font-semibold tracking-tight leading-none">
            {isAnalyzing ? 'Checking' : 'Inspect'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('standards')}
          className={`h-full min-h-[48px] flex flex-col items-center justify-center gap-0.5 active:scale-[0.95] transition-all cursor-pointer ${
            activeView === 'standards' ? 'text-amber-700' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-semibold tracking-tight leading-none">Rules</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('log')}
          className={`h-full min-h-[48px] flex flex-col items-center justify-center gap-0.5 active:scale-[0.95] transition-all cursor-pointer tabular-nums ${
            activeView === 'log' ? 'text-amber-700' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-semibold tracking-tight leading-none">
            Site Log ({logCount})
          </span>
        </button>
      </nav>
    </>
  );
};
