import { Box, Camera, FileText, Home, LogIn, LogOut, MapPin, ShieldAlert } from 'lucide-react';
import type { User } from 'firebase/auth';
import { getNavbarFirstName } from '../lib/userDisplay';
import type { PageId } from '../types/hazard';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const DESKTOP_NAV_ITEMS: Array<{
  id: PageId;
  desktopLabel: string;
  compactLabel: string;
}> = [
  { id: 'home', desktopLabel: 'Overview', compactLabel: 'Overview' },
  { id: 'analysis', desktopLabel: 'AI Analysis', compactLabel: 'Analysis' },
  { id: 'letter', desktopLabel: 'Complaint Letter', compactLabel: 'Letter' },
  { id: 'map', desktopLabel: 'Hazard Map', compactLabel: 'Map' },
  { id: 'scene3d', desktopLabel: '3D Inspector', compactLabel: '3D' },
];

const MOBILE_NAV_ITEMS: Array<{
  id: PageId;
  mobileLabel: string;
  icon: typeof Home;
}> = [
  { id: 'home', mobileLabel: 'Home', icon: Home },
  { id: 'report', mobileLabel: 'Report', icon: Camera },
  { id: 'analysis', mobileLabel: 'Analysis', icon: ShieldAlert },
  { id: 'letter', mobileLabel: 'Letter', icon: FileText },
  { id: 'map', mobileLabel: 'Map', icon: MapPin },
  { id: 'scene3d', mobileLabel: '3D', icon: Box },
];

/**
 * Compact 3-zone civic-editorial navigation:
 * - Zone 1: Clean single-line CivicEye wordmark
 * - Zone 2: 5 concise text navigation routes (Report Hazard lives cleanly as the primary CTA)
 * - Zone 3: Google Sign-In/Out + primary Report Hazard CTA
 * - Mobile: Compact top header + 6-tab bottom thumb navigation bar
 */
export function Navbar({
  currentPage,
  onNavigate,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: NavbarProps) {
  const firstName = getNavbarFirstName(user);
  const isReportActive = currentPage === 'report';

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FCFBF8]/95 backdrop-blur-md border-b border-[#E2DDD3] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-lg md:text-[1.2rem] font-extrabold tracking-[-0.03em] text-[#14181F] whitespace-nowrap shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9481E]"
          >
            CivicEye
          </button>

          {/* Zone 2: Desktop concise text routes */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-4 lg:gap-7 text-[13px] lg:text-sm font-medium min-w-0"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 px-0.5 whitespace-nowrap shrink-0 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9481E] ${
                    isActive
                      ? 'text-[#14181F] font-semibold'
                      : 'text-[#464E5B] hover:text-[#14181F]'
                  }`}
                >
                  <span className="hidden lg:inline">{item.desktopLabel}</span>
                  <span className="lg:hidden">{item.compactLabel}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#D9481E]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account & Primary Report Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`Signed in as ${user.email || user.displayName || 'Citizen'} (click to sign out)`}
                className="min-h-[38px] px-2.5 md:px-3 py-1.5 text-xs font-medium text-[#14181F] bg-[#EFECE4] hover:bg-[#E4DFD5] border border-[#E2DDD3] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <span className="max-w-[84px] truncate">{firstName}</span>
                <LogOut className="w-3.5 h-3.5 text-[#464E5B] shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="min-h-[38px] px-2.5 md:px-3 py-1.5 text-xs font-semibold text-[#14181F] bg-[#FFFFFF] hover:bg-[#EFECE4] border border-[#C9C2B4] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5 text-[#464E5B] shrink-0" aria-hidden="true" />
                <span>Sign in</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('report')}
              aria-current={isReportActive ? 'page' : undefined}
              className={`min-h-[38px] px-3.5 md:px-4 py-1.5 text-xs md:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D9481E] ${
                isReportActive
                  ? 'bg-[#14181F] text-white'
                  : 'bg-[#D9481E] hover:bg-[#B83914] text-white'
              }`}
            >
              Report Hazard
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom thumb-zone tab navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FCFBF8]/95 backdrop-blur-md border-t border-[#E2DDD3] no-print"
      >
        <div className="grid grid-cols-6 h-16">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[44px] px-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D9481E] ${
                  isActive ? 'text-[#D9481E]' : 'text-[#464E5B] hover:text-[#14181F]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-2 h-[2px] bg-[#D9481E]"
                  />
                )}
                <Icon
                  className="w-[18px] h-[18px] shrink-0"
                  strokeWidth={isActive ? 2.25 : 1.75}
                  aria-hidden="true"
                />
                <span
                  className={`text-[10px] tracking-tight mt-1 whitespace-nowrap truncate max-w-full ${
                    isActive ? 'font-semibold' : 'font-medium'
                  }`}
                >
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
