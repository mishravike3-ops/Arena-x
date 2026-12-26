import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, KeyRound, Wallet, ArrowUpRight } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyCompact } from '../services/config';

interface AlertItem {
  id: string;
  title: string;
  detail: string;
  to: string;
  icon: 'room' | 'wallet';
}

const STORAGE_KEY = 'dosti_seen_alerts_v1';

export function NotificationsMenu() {
  const { currentUser, registrations, tournaments, deposits, withdrawals } = usePlatform();
  const [open, setOpen] = useState(false);
  const [seenIds, setSeenIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const menuRef = useRef<HTMLDivElement>(null);

  const alerts = useMemo<AlertItem[]>(() => {
    if (!currentUser) return [];
    const items: AlertItem[] = [];

    registrations.forEach((reg) => {
      const match = tournaments.find((t) => t.id === reg.tournamentId);
      if (match && match.roomReleased && match.status !== 'completed') {
        items.push({
          id: `room_${match.id}`,
          title: 'Room ID is out',
          detail: `${match.title} · Slot #${reg.slotNumber}`,
          to: '/matches',
          icon: 'room',
        });
      }
    });

    deposits.slice(0, 4).forEach((dep) => {
      items.push({
        id: `dep_${dep.id}_${dep.status}_${dep.credited ? 1 : 0}`,
        title:
          dep.status === 'approved'
            ? dep.credited
              ? 'Deposit credited'
              : 'Deposit approved'
            : dep.status === 'rejected'
              ? 'Deposit rejected'
              : 'Deposit pending',
        detail: `${formatCurrencyCompact(dep.amount)} · UTR ${dep.utrNumber}`,
        to: '/wallet',
        icon: 'wallet',
      });
    });

    withdrawals.slice(0, 4).forEach((wd) => {
      items.push({
        id: `wd_${wd.id}_${wd.status}`,
        title:
          wd.status === 'approved'
            ? 'Withdrawal approved'
            : wd.status === 'rejected'
              ? 'Withdrawal rejected'
              : 'Withdrawal pending',
        detail: `${formatCurrencyCompact(wd.amount)} · ${wd.method}`,
        to: '/wallet',
        icon: 'wallet',
      });
    });

    return items.slice(0, 8);
  }, [currentUser, deposits, registrations, tournaments, withdrawals]);

  const unreadCount = useMemo(
    () => alerts.filter((a) => !seenIds.includes(a.id)).length,
    [alerts, seenIds]
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  if (!currentUser) return null;

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && alerts.length > 0) {
      const merged = Array.from(new Set([...seenIds, ...alerts.map((a) => a.id)])).slice(-60);
      setSeenIds(merged);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // Ignore storage errors
      }
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        className="relative flex h-9 w-9 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#111317] text-zinc-300 hover:text-white hover:border-white/25 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span
            className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#e5b143]"
            aria-hidden="true"
          />
        )}
      </button>

      {open && (
        <div className="animate-toast-in absolute right-0 top-11 z-50 w-72 sm:w-80 rounded-xl border border-white/[0.1] bg-[#111317] shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
            <p className="text-xs font-semibold text-white">Updates</p>
            <span className="text-[11px] text-zinc-500">{alerts.length} recent</span>
          </div>

          {alerts.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-zinc-500">
              No updates yet.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
              {alerts.map((alert) => (
                <Link
                  key={alert.id}
                  to={alert.to}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-white/[0.03] transition-colors"
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#e5b143]/10 text-[#e5b143]">
                    {alert.icon === 'room' ? (
                      <KeyRound className="h-3.5 w-3.5" />
                    ) : (
                      <Wallet className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-zinc-100">{alert.title}</p>
                    <p className="mt-0.5 text-[11px] text-zinc-400 truncate">{alert.detail}</p>
                  </div>
                  <ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-600" />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
