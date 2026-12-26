import { useEffect, useState } from 'react';
import {
  LogOut,
  LogIn,
  Lock,
  Bell,
  Eye,
  ShieldCheck,
  MessageCircle,
  FileText,
  ChevronRight,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { usePlatform } from '../context/PlatformContext';
import { SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY, SUPPORT_WHATSAPP_URL } from '../services/config';
import {
  isLocalNotifEnabled,
  setLocalNotifEnabled,
} from '../lib/localNotifications';
import { syncNativeDailyNotifications } from '../lib/nativeNotifications';

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-white/[0.06] last:border-b-0">
      <div>
        <p className="text-sm font-medium text-zinc-100">{label}</p>
        <p className="text-xs text-zinc-400 mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[#e5b143]' : 'bg-white/[0.14]'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-[#090a0c] transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { currentUser, isAdmin, changePassword, updatePreferences, logout, notify } = usePlatform();
  const navigate = useNavigate();

  const [funAlertsEnabled, setFunAlertsEnabled] = useState(() => isLocalNotifEnabled());

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [notifications, setNotifications] = useState({
    roomRelease: true,
    matchReminders: true,
    walletUpdates: true,
    tournamentAlerts: false,
  });

  const [privacy, setPrivacy] = useState({
    showGameIds: false,
    showMatchHistory: true,
  });

  useEffect(() => {
    if (currentUser) {
      setNotifications(currentUser.notifications);
      setPrivacy(currentUser.privacy);
    }
  }, [currentUser]);

  const handleToggleNotification = async (key: keyof typeof notifications) => {
    const next = { ...notifications, [key]: !notifications[key] };
    setNotifications(next);
    if (currentUser) {
      await updatePreferences({ notifications: next });
    }
  };

  const handleTogglePrivacy = async (key: keyof typeof privacy) => {
    const next = { ...privacy, [key]: !privacy[key] };
    setPrivacy(next);
    if (currentUser) {
      await updatePreferences({ privacy: next });
    }
  };

  const handleToggleFunAlerts = () => {
    const next = !funAlertsEnabled;
    setFunAlertsEnabled(next);
    setLocalNotifEnabled(next);
    void syncNativeDailyNotifications(next);
    notify(next ? 'Daily gaming reminders turned on.' : 'Daily gaming reminders turned off.', 'info');
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (!currentPassword) {
      setPasswordError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setUpdatingPassword(true);
    try {
      const ok = await changePassword(currentPassword, newPassword);
      if (ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-[920px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
        Settings
      </h1>

      <div className="mt-8 space-y-6">
        {currentUser && isAdmin && (
          <section className="rounded-xl border border-[#e5b143]/30 bg-[#111317] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#e5b143] mt-0.5 shrink-0" />
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">Admin Panel</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Tournaments, rooms, payouts &amp; QR.
                </p>
              </div>
            </div>
            <Link
              to="/admin"
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#e5b143] px-5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors whitespace-nowrap"
            >
              Open Admin Panel
            </Link>
          </section>
        )}

        {currentUser && (
          <section className="rounded-xl border border-white/[0.08] bg-[#111317] p-6">
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-[#e5b143]" />
              <h2 className="font-display text-2xl font-semibold text-white">Security &amp; Password</h2>
            </div>
            <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="currentPassword" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white focus:border-[#e5b143] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="newPassword" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    New Password
                  </label>
                  <input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white focus:border-[#e5b143] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="confirmPassword" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white focus:border-[#e5b143] focus:outline-none"
                  />
                </div>
              </div>
              {passwordError && (
                <p className="text-xs font-medium text-red-400" role="alert">
                  {passwordError}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="min-h-[42px] rounded-lg bg-[#e5b143] px-5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors disabled:opacity-50"
                >
                  {updatingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-white/[0.08] bg-[#111317] p-6">
          <div className="flex items-center gap-2.5 mb-2">
            <Bell className="h-4 w-4 text-[#e5b143]" />
            <h2 className="font-display text-2xl font-semibold text-white">Notifications</h2>
          </div>
          <ToggleRow
            label="Room Credential Releases"
            description="Alert when Room ID is posted."
            checked={notifications.roomRelease}
            onToggle={() => void handleToggleNotification('roomRelease')}
          />
          <ToggleRow
            label="Match Reminders"
            description="Reminder 15 min before start."
            checked={notifications.matchReminders}
            onToggle={() => void handleToggleNotification('matchReminders')}
          />
          <ToggleRow
            label="Wallet &amp; Payout Updates"
            description="Deposit, prize &amp; withdrawal alerts."
            checked={notifications.walletUpdates}
            onToggle={() => void handleToggleNotification('walletUpdates')}
          />
          <ToggleRow
            label="New Tournament Alerts"
            description="New tournament alerts."
            checked={notifications.tournamentAlerts}
            onToggle={() => void handleToggleNotification('tournamentAlerts')}
          />
          <ToggleRow
            label="Daily Gaming Reminders"
            description="Staggered morning-to-night gaming alerts."
            checked={funAlertsEnabled}
            onToggle={handleToggleFunAlerts}
          />
        </section>

        <section className="rounded-xl border border-white/[0.08] bg-[#111317] p-6">
          <div className="flex items-center gap-2.5 mb-2">
            <Eye className="h-4 w-4 text-[#e5b143]" />
            <h2 className="font-display text-2xl font-semibold text-white">Privacy</h2>
          </div>
          <ToggleRow
            label="Display Game IDs Publicly"
            description="Show Free Fire &amp; BGMI IDs."
            checked={privacy.showGameIds}
            onToggle={() => void handleTogglePrivacy('showGameIds')}
          />
          <ToggleRow
            label="Show Match History"
            description="Show past matches on profile."
            checked={privacy.showMatchHistory}
            onToggle={() => void handleTogglePrivacy('showMatchHistory')}
          />
        </section>

        <section className="rounded-xl border border-white/[0.08] bg-[#111317] p-6">
          <div className="flex items-center gap-2.5 mb-2">
            <FileText className="h-4 w-4 text-[#e5b143]" />
            <h2 className="font-display text-2xl font-semibold text-white">Support &amp; Policies</h2>
          </div>

          <div className="divide-y divide-white/[0.06]">
            <a
              href={SUPPORT_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-4 py-4 hover:text-white transition-colors"
            >
              <div className="flex items-center gap-3">
                <MessageCircle className="h-4 w-4 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-zinc-100">WhatsApp Support</p>
                  <p className="font-mono text-xs text-zinc-400 mt-0.5">{SUPPORT_PHONE_DISPLAY}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-500 shrink-0" />
            </a>

            <Link
              to="/privacy"
              className="flex items-center justify-between gap-4 py-4 hover:text-white transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-zinc-100">Privacy Policy</p>
                <p className="text-xs text-zinc-400 mt-0.5">How player and match data is handled.</p>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-500 shrink-0" />
            </Link>

            <Link
              to="/refund"
              className="flex items-center justify-between gap-4 py-4 hover:text-white transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-zinc-100">Refund Policy</p>
                <p className="text-xs text-zinc-400 mt-0.5">Cancellation rules and refund process.</p>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-500 shrink-0" />
            </Link>

            <Link
              to="/terms"
              className="flex items-center justify-between gap-4 py-4 hover:text-white transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-zinc-100">Terms &amp; Conditions</p>
                <p className="text-xs text-zinc-400 mt-0.5">Platform rules, wallet terms, and fair play.</p>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-500 shrink-0" />
            </Link>

            <Link
              to="/contact"
              className="flex items-center justify-between gap-4 py-4 hover:text-white transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-zinc-100">Contact Us</p>
                <p className="font-mono text-xs text-zinc-400 mt-0.5">{SUPPORT_EMAIL}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-500 shrink-0" />
            </Link>
          </div>
        </section>

        <section className="rounded-xl border border-white/[0.08] bg-[#111317] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">Account</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {currentUser
                ? `Signed in as ${currentUser.email}`
                : 'Not signed in.'}
            </p>
          </div>
          {currentUser ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-5 text-sm font-medium text-red-300 hover:bg-red-500/20 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#e5b143] px-5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In</span>
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
