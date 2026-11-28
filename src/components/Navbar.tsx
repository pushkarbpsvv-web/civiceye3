import { Box, Camera, FileText, Home, LogIn, LogOut, MapPin, ShieldAlert } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { PageId } from '../types/hazard';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: PageId; desktopLabel: string; mobileLabel: string; icon: typeof Home }> = [
  { id: 'home', desktopLabel: 'Home', mobileLabel: 'Home', icon: Home },
  { id: 'report', desktopLabel: 'Report Hazard', mobileLabel: 'Report', icon: Camera },
  { id: 'analysis', desktopLabel: 'AI Analysis', mobileLabel: 'Analysis', icon: ShieldAlert },
  { id: 'letter', desktopLabel: 'Complaint Letter', mobileLabel: 'Letter', icon: FileText },
  { id: 'map', desktopLabel: 'Hazard Map', mobileLabel: 'Map', icon: MapPin },
  { id: 'scene3d', desktopLabel: '3D Inspector', mobileLabel: '3D', icon: Box },
];

/**
 * Responsive navigation:
 * - Desktop: 3-zone top bar (Wordmark — 6 nav links — Auth + Primary CTA)
 * - Mobile: Compact top bar (56px) + thumb-friendly bottom tab bar (56px)
 */
export function Navbar({
  currentPage,
  onNavigate,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: NavbarProps) {
  const firstName = user?.displayName?.split(' ')[0] || 'Account';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-lg md:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 rounded"
          >
            CivicEye
          </button>

          {/* Zone 2: Desktop single-line text links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-4 lg:gap-6 text-sm font-medium text-slate-600"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 rounded ${
                    isActive
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{item.desktopLabel}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-orange-600 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Compact Google Auth + Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`Signed in as ${user.email || user.displayName || 'Citizen'} (click to sign out)`}
                className="min-h-[38px] md:min-h-[40px] px-2.5 md:px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span className="max-w-[90px] truncate">{firstName}</span>
                <LogOut className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="min-h-[38px] md:min-h-[40px] px-2.5 md:px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sign in</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="min-h-[38px] md:min-h-[42px] px-3.5 md:px-4 py-2 text-xs md:text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-orange-600"
            >
              Report Hazard
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom thumb-zone tab navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 no-print"
      >
        <div className="grid grid-cols-6 h-14">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-600 ${
                  isActive ? 'text-orange-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
                <span className="text-[10px] font-medium tracking-tight mt-0.5 whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
