import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { NoticeBanner } from '../components/NoticeBanner';

export function ProfilePage() {
  const { currentUser, isAdmin, updateUserProfile } = usePlatform();
  const [photoFailed, setPhotoFailed] = useState(false);

  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [username, setUsername] = useState(currentUser?.username ?? '');
  const [freeFireUid, setFreeFireUid] = useState(currentUser?.freeFireUid ?? '');
  const [bgmiId, setBgmiId] = useState(currentUser?.bgmiId ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [country, setCountry] = useState(currentUser?.country ?? 'India');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName);
      setUsername(currentUser.username);
      setFreeFireUid(currentUser.freeFireUid);
      setBgmiId(currentUser.bgmiId);
      setPhone(currentUser.phone);
      setCountry(currentUser.country || 'India');
      setPhotoFailed(false);
    }
  }, [currentUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile({
        fullName,
        username,
        freeFireUid,
        bgmiId,
        phone,
        country,
      });
    } finally {
      setSaving(false);
    }
  };

  const avatarInitial = (currentUser?.fullName || currentUser?.email || 'G')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-[1040px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
            Player Profile
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#e5b143]/40 bg-[#e5b143]/10 px-4 text-xs font-semibold text-[#e5b143] hover:bg-[#e5b143]/20 transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Panel</span>
            </Link>
          )}
          <Link
            to="/settings"
            className="text-sm font-medium text-[#e5b143] hover:text-[#f0c15a] transition-colors whitespace-nowrap"
          >
            Account Settings
          </Link>
        </div>
      </div>

      {!currentUser && (
        <div className="mt-6">
          <NoticeBanner
            tone="warning"
            title="Not Signed In"
            description="Sign in to view your account and linked game IDs."
            action={
              <Link
                to="/login"
                className="inline-flex min-h-[38px] items-center rounded-lg border border-[#e5b143]/40 bg-[#e5b143]/10 px-4 text-xs font-semibold text-[#e5b143]"
              >
                Sign In
              </Link>
            }
          />
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#111317] p-6">
          <div className="flex flex-col items-center text-center">
            <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-white/[0.12] bg-[#e5b143]/15">
              {currentUser?.photoUrl && !photoFailed ? (
                <img
                  src={currentUser.photoUrl}
                  alt={currentUser.fullName || 'Player profile photo'}
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display text-4xl font-bold text-[#e5b143] select-none">
                  {avatarInitial}
                </span>
              )}
            </div>

            <h2 className="mt-3 font-display text-2xl font-semibold text-white">
              {currentUser?.fullName || 'Guest Player'}
            </h2>
            <p className="text-sm text-zinc-400">
              {currentUser ? `@${currentUser.username}` : 'Not signed in'}
            </p>
            <p className="mt-1 font-mono text-xs text-zinc-500">
              {currentUser?.email || 'No email linked'}
            </p>

            <div className="mt-6 w-full space-y-3 border-t border-white/[0.08] pt-5 text-left text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Role</span>
                <span className="text-zinc-200 font-medium capitalize">
                  {currentUser?.role || 'Player'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Free Fire UID</span>
                <span className="font-mono text-zinc-200">{currentUser?.freeFireUid || 'Unlinked'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">BGMI ID</span>
                <span className="font-mono text-zinc-200">{currentUser?.bgmiId || 'Unlinked'}</span>
              </div>
            </div>
          </div>
        </aside>

        <section className="lg:col-span-8 rounded-xl border border-white/[0.08] bg-[#111317] p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-white">Profile &amp; Game IDs</h2>
          <p className="mt-1 text-xs text-zinc-400">
            Used for room verification.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fullName" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="username" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Unique handle"
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="freeFireUid" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Free Fire UID
                </label>
                <input
                  id="freeFireUid"
                  type="text"
                  value={freeFireUid}
                  onChange={(e) => setFreeFireUid(e.target.value)}
                  placeholder="e.g. 1234567890"
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="bgmiId" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  BGMI Character ID
                </label>
                <input
                  id="bgmiId"
                  type="text"
                  value={bgmiId}
                  onChange={(e) => setBgmiId(e.target.value)}
                  placeholder="e.g. 5123456789"
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="phone" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91"
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="country" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Country
                </label>
                <input
                  id="country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white focus:border-[#e5b143] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] rounded-lg bg-[#e5b143] px-6 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
