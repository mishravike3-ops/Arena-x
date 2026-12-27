import { useRef, useState } from 'react';
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Copy, QrCode, Upload } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  formatCurrency,
  getStatusColorClass,
  getStatusLabel,
} from '../services/config';
import { CoinAmount } from '../components/CoinBadge';

type WalletView = 'overview' | 'deposit' | 'withdraw';
type HistoryTab = 'all' | 'deposits' | 'withdrawals';

export function WalletPage() {
  const {
    wallet,
    transactions,
    deposits,
    withdrawals,
    paymentSettings,
    submitDepositRequest,
    submitWithdrawalRequest,
    notify,
  } = usePlatform();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeView, setActiveView] = useState<WalletView>('overview');
  const [historyTab, setHistoryTab] = useState<HistoryTab>('all');

  const [depositAmount, setDepositAmount] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [depositError, setDepositError] = useState('');
  const [submittingDeposit, setSubmittingDeposit] = useState(false);

  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState<'UPI' | 'Bank Transfer'>('UPI');
  const [withdrawDestination, setWithdrawDestination] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  const pendingWithdrawalTotal = withdrawals
    .filter((w) => w.status === 'pending')
    .reduce((sum, w) => sum + w.amount, 0);
  const effectivePending = Math.max(pendingWithdrawalTotal, wallet.pendingWithdrawals);
  const withdrawableBalance = Math.max(0, wallet.winningBalance - effectivePending);
  const hasWithdrawableAmount = withdrawableBalance >= paymentSettings.minWithdrawal;

  const handleCopyUpi = async () => {
    if (!paymentSettings.upiId) return;
    try {
      await navigator.clipboard.writeText(paymentSettings.upiId);
      notify('UPI ID copied.', 'success');
    } catch {
      notify('Could not copy UPI ID.', 'error');
    }
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDepositError('');
    const value = Number(depositAmount);
    if (!Number.isFinite(value) || value < paymentSettings.minDeposit) {
      setDepositError(`Minimum deposit is ${paymentSettings.minDeposit} Coins (₹${paymentSettings.minDeposit}).`);
      return;
    }
    if (utrNumber.trim().length < 6) {
      setDepositError('Enter a valid UTR number.');
      return;
    }

    setSubmittingDeposit(true);
    try {
      const ok = await submitDepositRequest(value, utrNumber, screenshotFile);
      if (ok) {
        setDepositAmount('');
        setUtrNumber('');
        setScreenshotFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setActiveView('overview');
      }
    } finally {
      setSubmittingDeposit(false);
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');
    if (withdrawableBalance <= 0) {
      setWithdrawError('No winning balance available.');
      return;
    }
    const value = Number(withdrawAmount);
    if (!Number.isFinite(value) || value < paymentSettings.minWithdrawal) {
      setWithdrawError(`Minimum redeem is ${paymentSettings.minWithdrawal} Coins (₹${paymentSettings.minWithdrawal}).`);
      return;
    }
    if (value > withdrawableBalance) {
      setWithdrawError(`Max redeemable is ${formatCurrency(withdrawableBalance)}.`);
      return;
    }
    if (withdrawDestination.trim().length < 4) {
      setWithdrawError(
        withdrawMethod === 'UPI' ? 'Enter a valid UPI ID.' : 'Enter account number and IFSC.'
      );
      return;
    }

    setSubmittingWithdraw(true);
    try {
      const ok = await submitWithdrawalRequest(value, withdrawMethod, withdrawDestination);
      if (ok) {
        setWithdrawAmount('');
        setWithdrawDestination('');
        setActiveView('overview');
      }
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  if (activeView === 'deposit') {
    return (
      <div className="mx-auto max-w-[640px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-view-in">
        <button
          type="button"
          onClick={() => {
            setDepositError('');
            setActiveView('overview');
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Wallet</span>
        </button>

        <section className="mt-5 rounded-xl border border-white/[0.08] bg-[#111317] p-6 sm:p-7">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Add Coins</h1>
            <ArrowDownLeft className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Min {paymentSettings.minDeposit} Coins · 1 Coin = ₹1 · Credits after verification
          </p>

          <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#090a0c] p-5 flex flex-col items-center text-center">
            {paymentSettings.qrImageUrl ? (
              <img
                src={paymentSettings.qrImageUrl}
                alt="Payment QR Code"
                referrerPolicy="no-referrer"
                className="h-52 w-52 rounded-lg bg-white p-2 object-contain"
              />
            ) : (
              <div className="flex h-44 w-44 flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.15] text-zinc-500">
                <QrCode className="h-10 w-10 mb-2" strokeWidth={1.4} />
                <span className="text-xs">QR unavailable</span>
              </div>
            )}

            {paymentSettings.accountName && (
              <p className="mt-3 text-sm font-medium text-white">{paymentSettings.accountName}</p>
            )}

            {paymentSettings.upiId && (
              <button
                type="button"
                onClick={() => void handleCopyUpi()}
                className="mt-2 inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111317] px-3.5 text-xs text-zinc-200 hover:border-[#e5b143]/40"
              >
                <span className="font-mono">{paymentSettings.upiId}</span>
                <Copy className="h-3.5 w-3.5 text-zinc-400" />
              </button>
            )}

            {paymentSettings.note && (
              <p className="mt-3 max-w-sm text-xs text-zinc-400 leading-relaxed">
                {paymentSettings.note}
              </p>
            )}
          </div>

          <form onSubmit={handleDepositSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="depositAmount" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Amount (Coins / ₹)
                </label>
                <input
                  id="depositAmount"
                  type="number"
                  min={paymentSettings.minDeposit}
                  step="1"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder={`Min ${paymentSettings.minDeposit} Coins`}
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="utrNumber" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  UTR Number
                </label>
                <input
                  id="utrNumber"
                  type="text"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="12-digit UTR"
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => setScreenshotFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-white/[0.15] bg-[#090a0c] px-4 text-xs text-zinc-300 hover:border-[#e5b143]/40"
              >
                <Upload className="h-3.5 w-3.5 text-zinc-400" />
                <span>{screenshotFile ? screenshotFile.name : 'Payment Screenshot (Optional)'}</span>
              </button>
            </div>

            {depositError && (
              <p className="text-xs font-medium text-red-400" role="alert">
                {depositError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingDeposit}
              className="w-full min-h-[46px] rounded-lg bg-[#e5b143] px-5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] disabled:opacity-50"
            >
              {submittingDeposit ? 'Submitting...' : 'Submit Deposit'}
            </button>
          </form>
        </section>
      </div>
    );
  }

  if (activeView === 'withdraw') {
    return (
      <div className="mx-auto max-w-[640px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-view-in">
        <button
          type="button"
          onClick={() => {
            setWithdrawError('');
            setActiveView('overview');
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Wallet</span>
        </button>

        <section className="mt-5 rounded-xl border border-white/[0.08] bg-[#111317] p-6 sm:p-7">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Redeem Coins</h1>
            <ArrowUpRight className="h-5 w-5 text-[#e5b143]" />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#090a0c] px-4 py-3 text-xs">
            <div>
              <p className="text-zinc-400">Redeemable Winnings</p>
              <p className={`mt-0.5 font-mono text-xl font-semibold tabular-nums ${withdrawableBalance > 0 ? 'text-emerald-400' : 'text-zinc-300'}`}>
                <CoinAmount amount={withdrawableBalance} compact={false} size="sm" showLabel />
              </p>
            </div>
            <div className="text-right">
              <p className="text-zinc-500">Min Redeem</p>
              <p className="mt-0.5 font-mono text-sm text-zinc-200">
                <CoinAmount amount={paymentSettings.minWithdrawal} size="xs" showLabel />
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs text-zinc-500">
            1 Coin = ₹1. Only winning Coins can be redeemed. Deposit Coins are for match entry only.
          </p>

          {withdrawableBalance <= 0 && (
            <div className="mt-4 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3.5">
              <p className="text-sm font-medium text-amber-300">No Redeemable Coins</p>
              <p className="mt-1 text-xs text-zinc-400">
                Winning balance is 0.00 Coins. Win a match to redeem.
              </p>
            </div>
          )}

          {withdrawableBalance > 0 && withdrawableBalance < paymentSettings.minWithdrawal && (
            <div className="mt-4 rounded-lg border border-white/[0.08] bg-[#090a0c] px-4 py-3">
              <p className="text-xs text-zinc-300">
                Minimum redeem is {paymentSettings.minWithdrawal} Coins (₹{paymentSettings.minWithdrawal}).
              </p>
            </div>
          )}

          <form onSubmit={handleWithdrawSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="withdrawAmount" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Amount (Coins / ₹)
                </label>
                <input
                  id="withdrawAmount"
                  type="number"
                  min={paymentSettings.minWithdrawal}
                  max={withdrawableBalance > 0 ? withdrawableBalance : undefined}
                  step="1"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  disabled={!hasWithdrawableAmount}
                  placeholder={hasWithdrawableAmount ? `Max ${withdrawableBalance} Coins` : 'No winning Coins'}
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label htmlFor="withdrawMethod" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Method
                </label>
                <select
                  id="withdrawMethod"
                  value={withdrawMethod}
                  onChange={(e) => setWithdrawMethod(e.target.value as 'UPI' | 'Bank Transfer')}
                  disabled={!hasWithdrawableAmount}
                  className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white focus:border-[#e5b143] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="withdrawDest" className="block text-xs font-medium text-zinc-300 mb-1.5">
                {withdrawMethod === 'UPI' ? 'UPI ID' : 'Account Number & IFSC'}
              </label>
              <input
                id="withdrawDest"
                type="text"
                value={withdrawDestination}
                onChange={(e) => setWithdrawDestination(e.target.value)}
                disabled={!hasWithdrawableAmount}
                placeholder={withdrawMethod === 'UPI' ? 'name@upi' : 'Account number / IFSC'}
                className="w-full min-h-[44px] rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#e5b143] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>

            {withdrawError && (
              <p className="text-xs font-medium text-red-400" role="alert">
                {withdrawError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingWithdraw || !hasWithdrawableAmount}
              className="w-full min-h-[46px] rounded-lg bg-[#e5b143] px-5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {submittingWithdraw
                ? 'Submitting...'
                : !hasWithdrawableAmount
                  ? withdrawableBalance <= 0
                    ? 'No Redeemable Coins'
                    : `Minimum ${paymentSettings.minWithdrawal} Coins Required`
                  : 'Submit Redeem'}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-view-in">
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
        Wallet
      </h1>

      {/* Balance Card with Deposit & Redeem Actions */}
      <section className="mt-6 rounded-xl border border-white/[0.08] bg-[#111317] p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-zinc-400">Available Coins</p>
            <p className="mt-1.5 font-mono text-3xl sm:text-4xl font-semibold text-[#e5b143] tabular-nums">
              <CoinAmount
                amount={wallet.availableBalance}
                compact={false}
                size="lg"
                showLabel
                labelClassName="text-base font-sans font-medium text-zinc-400"
              />
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 max-w-sm">
              <button
                type="button"
                onClick={() => setActiveView('deposit')}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#e5b143] px-4 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a]"
              >
                <ArrowDownLeft className="h-4 w-4" />
                <span>Add Coins</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('withdraw')}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/[0.14] bg-[#1c2028] px-4 text-sm font-semibold text-white hover:border-[#e5b143]/50"
              >
                <ArrowUpRight className="h-4 w-4 text-[#e5b143]" />
                <span>Redeem</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 border-t lg:border-t-0 lg:border-l border-white/[0.08] pt-5 lg:pt-0 lg:pl-8">
            <div>
              <p className="text-xs text-zinc-400">Deposit Coins</p>
              <p className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                <CoinAmount amount={wallet.depositBalance} compact={false} size="sm" />
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">Match entry only</p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Winning Coins</p>
              <p className="mt-1 font-mono text-xl font-semibold text-emerald-400 tabular-nums">
                <CoinAmount amount={withdrawableBalance} compact={false} size="sm" />
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-400/80">Redeemable</p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Pending Redeem</p>
              <p className="mt-1 font-mono text-xl font-semibold text-zinc-200 tabular-nums">
                <CoinAmount amount={effectivePending} compact={false} size="sm" />
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">In review</p>
            </div>
          </div>
        </div>
      </section>

      {/* History */}
      <section className="mt-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-4">
          <h2 className="font-display text-2xl font-semibold text-white">History</h2>
          <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#111317] p-1 self-start sm:self-auto">
            {([
              { id: 'all', label: 'All' },
              { id: 'deposits', label: 'Deposits' },
              { id: 'withdrawals', label: 'Redeems' },
            ] as { id: HistoryTab; label: string }[]).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHistoryTab(tab.id)}
                className={`min-h-[34px] rounded-md px-3.5 text-xs font-medium whitespace-nowrap ${
                  historyTab === tab.id
                    ? 'bg-white/[0.1] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111317]">
          <table className="w-full min-w-[600px] text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                <th className="py-3.5 px-5">Reference</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {historyTab === 'all' && transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-3.5 px-5 font-mono text-xs text-zinc-300">{tx.referenceId}</td>
                  <td className="py-3.5 px-4 text-zinc-200">{tx.type.replace('_', ' ')} · {tx.method}</td>
                  <td className="py-3.5 px-4 font-mono text-xs text-zinc-400 tabular-nums">{tx.createdAt}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-white tabular-nums">
                    <CoinAmount amount={tx.amount} compact={false} size="xs" />
                  </td>
                  <td className={`py-3.5 px-5 text-right text-xs font-medium ${getStatusColorClass(tx.status)}`}>
                    {getStatusLabel(tx.status)}
                  </td>
                </tr>
              ))}
              {historyTab === 'deposits' && deposits.map((dep) => (
                <tr key={dep.id}>
                  <td className="py-3.5 px-5 font-mono text-xs text-zinc-300">{dep.utrNumber}</td>
                  <td className="py-3.5 px-4 text-zinc-200">{dep.method}</td>
                  <td className="py-3.5 px-4 font-mono text-xs text-zinc-400 tabular-nums">{dep.createdAt}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-emerald-400 tabular-nums">
                    <CoinAmount amount={dep.amount} compact={false} size="xs" />
                  </td>
                  <td className={`py-3.5 px-5 text-right text-xs font-medium ${getStatusColorClass(dep.status)}`}>
                    {getStatusLabel(dep.status)}
                  </td>
                </tr>
              ))}
              {historyTab === 'withdrawals' && withdrawals.map((wd) => (
                <tr key={wd.id}>
                  <td className="py-3.5 px-5 font-mono text-xs text-zinc-300">{wd.id.slice(0, 10)}</td>
                  <td className="py-3.5 px-4 text-zinc-200">{wd.method} · {wd.destination}</td>
                  <td className="py-3.5 px-4 font-mono text-xs text-zinc-400 tabular-nums">{wd.requestedAt}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-white tabular-nums">
                    <CoinAmount amount={wd.amount} compact={false} size="xs" />
                  </td>
                  <td className={`py-3.5 px-5 text-right text-xs font-medium ${getStatusColorClass(wd.status)}`}>
                    {getStatusLabel(wd.status)}
                  </td>
                </tr>
              ))}
              {((historyTab === 'all' && transactions.length === 0) ||
                (historyTab === 'deposits' && deposits.length === 0) ||
                (historyTab === 'withdrawals' && withdrawals.length === 0)) && (
                <tr>
                  <td colSpan={5} className="py-12 px-5 text-center text-sm text-zinc-400">
                    No records yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
