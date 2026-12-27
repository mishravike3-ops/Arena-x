import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  Trophy,
  Swords,
  Wallet,
  User,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  BRAND_LOGO_URL,
  BRAND_NAME,
  formatCoinNumber,
} from '../services/config';
import { CoinIcon } from './CoinBadge';
import { NotificationsMenu } from './NotificationsMenu';
import { LocalNotificationRunner } from './LocalNotificationRunner';

const DESKTOP_NAV = [
  { to: '/', label: 'Home' },
  { to: '/tournaments', label: 'Tournaments' },
  { to: '/matches', label: 'My Matches' },
  { to: '/wallet', label: 'Wallet' },
  { to: '/admin', label: 'Admin' },
];

const MOBILE_BOTTOM_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/tournaments', label: 'Events', icon: Trophy },
  { to: '/matches', label: 'Matches', icon: Swords },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/profile', label: 'Profile', icon: User },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { currentUser, isAdmin, wallet, toasts, dismissToast } = usePlatform();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const desktopItems = isAdmin
    ? DESKTOP_NAV
    : DESKTOP_NAV.filter((item) => item.to !== '/admin');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#090a0c] text-zinc-100">
      <header className="sticky top-0 z-40 h-14 sm:h-16 border-b border-white/[0.08] bg-[#090a0c]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 sm:gap-8 px-3 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-base sm:text-xl font-bold tracking-[0.02em] text-white whitespace-nowrap shrink-0 hover:text-[#f0c15a] transition-colors"
          >
            <img
              src={BRAND_LOGO_URL}
              alt={`${BRAND_NAME} logo`}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg object-cover border border-white/[0.08] shrink-0"
            />
            <span className="hidden sm:inline">{BRAND_NAME}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {desktopItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-white after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-[#e5b143]'
                      : 'text-zinc-400 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Zone 3 */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {currentUser ? (
              <>
                <Link
                  to="/wallet"
                  className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111317] px-3 py-2 text-xs font-mono font-medium text-[#e5b143] tabular-nums hover:border-[#e5b143]/40 transition-colors whitespace-nowrap shrink-0"
                  aria-label="Open wallet"
                >
                  <CoinIcon size="sm" />
                  <span>{formatCoinNumber(wallet.availableBalance, false)}</span>
                  <span className="font-sans text-[11px] text-zinc-400">
                    {wallet.availableBalance === 1 ? 'Coin' : 'Coins'}
                  </span>
                </Link>
                <NotificationsMenu />
                <Link
                  to="/profile"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#111317] text-zinc-300 hover:text-white hover:border-white/25 transition-colors"
                  aria-label="Profile"
                >
                  <User className="h-4 w-4" />
                </Link>
                <Link
                  to="/settings"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#111317] text-zinc-300 hover:text-white hover:border-white/25 transition-colors"
                  aria-label="Settings"
                >
                  <Settings className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/settings"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#111317] text-zinc-300 hover:text-white hover:border-white/25 transition-colors"
                  aria-label="Settings"
                >
                  <Settings className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="rounded-lg bg-[#e5b143] px-5 py-2 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>

          {/* Mobile Top Right: Balance (if signed in) + Settings icon (replacing hamburger menu) */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            {currentUser ? (
              <Link
                to="/wallet"
                className="flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#111317] px-2.5 text-xs font-mono font-medium text-[#e5b143] tabular-nums whitespace-nowrap"
                aria-label="Open wallet"
              >
                <CoinIcon size="xs" />
                <span>{formatCoinNumber(wallet.availableBalance, false)}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="flex h-9 items-center rounded-lg bg-[#e5b143] px-3.5 text-xs font-semibold text-[#090a0c] whitespace-nowrap"
              >
                Sign In
              </Link>
            )}
            <NotificationsMenu />
            {isAdmin && (
              <Link
                to="/admin"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5b143]/40 bg-[#e5b143]/10 text-[#e5b143] hover:bg-[#e5b143]/20 transition-colors"
                aria-label="Admin Panel"
              >
                <ShieldCheck className="h-[18px] w-[18px]" />
              </Link>
            )}
            <Link
              to="/settings"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#111317] text-zinc-200 hover:text-white transition-colors"
              aria-label="Settings"
            >
              <Settings className="h-[18px] w-[18px]" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-0">
        <div key={location.pathname} className="animate-view-in">
          {children}
        </div>
      </main>

      {!isAdminRoute && (
        <footer className="border-t border-white/[0.08] bg-[#090a0c]">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div className="flex items-center gap-3">
                <img
                  src={BRAND_LOGO_URL}
                  alt={`${BRAND_NAME} logo`}
                  className="h-11 w-11 rounded-lg object-cover border border-white/[0.08] shrink-0"
                />
                <div>
                  <p className="font-display text-xl sm:text-2xl font-bold tracking-[0.02em] text-white">
                    {BRAND_NAME}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Free Fire &amp; BGMI Tournaments
                  </p>
                </div>
              </div>
              <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-400">
                <Link to="/tournaments" className="hover:text-white transition-colors">Tournaments</Link>
                <Link to="/matches" className="hover:text-white transition-colors">My Matches</Link>
                <Link to="/wallet" className="hover:text-white transition-colors">Wallet</Link>
                <Link to="/profile" className="hover:text-white transition-colors">Profile</Link>
                <Link to="/settings" className="hover:text-white transition-colors">Settings</Link>
                <Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
                <Link to="/refund" className="hover:text-white transition-colors">Refund Policy</Link>
                <Link to="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link>
                <Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link>
                {isAdmin && (
                  <Link to="/admin" className="text-[#e5b143] hover:text-[#f0c15a] transition-colors">
                    Admin Panel
                  </Link>
                )}
              </nav>
            </div>
            <div className="mt-8 pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-zinc-500">
              <span>© {new Date().getFullYear()} {BRAND_NAME}</span>
              <span>18+ · Skill-based esports tournaments · Play responsibly.</span>
            </div>
          </div>
        </footer>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-white/[0.08] bg-[#0c0e12]/95 backdrop-blur-md"
        aria-label="Bottom navigation"
      >
        <div className="grid h-full grid-cols-5">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 min-h-[44px] transition-all duration-150 active:scale-95 ${
                    isActive ? 'text-[#e5b143]' : 'text-zinc-400 hover:text-zinc-200'
                  }`
                }
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />
                <span className="text-[11px] font-medium leading-none">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-20 md:bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`animate-toast-in rounded-lg border px-4 py-3 text-sm flex items-start justify-between gap-3 bg-[#14171d] shadow-lg ${
                toast.tone === 'error'
                  ? 'border-red-500/40 text-red-200'
                  : toast.tone === 'success'
                    ? 'border-emerald-500/40 text-emerald-200'
                    : 'border-[#e5b143]/35 text-zinc-100'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-zinc-400 hover:text-white shrink-0"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      <LocalNotificationRunner />
    </div>
  );
}
