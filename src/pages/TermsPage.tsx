import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, MessageCircle } from 'lucide-react';
import {
  BRAND_NAME,
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_URL,
} from '../services/config';

export function TermsPage() {
  return (
    <div className="mx-auto max-w-[820px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <Link
        to="/"
        className="group inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
        <span>Back to Home</span>
      </Link>

      <h1 className="mt-5 font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
        Terms &amp; Conditions
      </h1>
      <p className="mt-2 text-xs text-zinc-500">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 rounded-xl border border-white/[0.08] bg-[#111317] p-6 sm:p-8 text-sm text-zinc-300 leading-relaxed">
        <section>
          <h2 className="font-display text-xl font-semibold text-white">1. Acceptance of Terms</h2>
          <p className="mt-2 text-zinc-400">
            By accessing or registering on {BRAND_NAME}, you agree to follow these Terms &amp; Conditions, match rules, and fair play guidelines. If you do not agree, please do not use the platform or join tournaments.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-white">2. Eligibility &amp; Account Responsibility</h2>
          <p className="mt-2 text-zinc-400">
            Paid tournaments are strictly for players aged 18+ and only where permitted by applicable local laws. Players must provide accurate account details and valid in-game Free Fire UID or BGMI ID before joining a match. You are responsible for keeping your login credentials and linked game account secure. One player may hold only one active slot per tournament unless explicitly allowed.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-white">3. Tournament Entry &amp; Fair Play</h2>
          <p className="mt-2 text-zinc-400">
            All participants must join custom rooms using the exact in-game ID submitted during registration and be present before the match starts. Cheating, hacking, teaming, emulator abuse (when disallowed), bug exploitation, or abusive behavior will result in immediate disqualification and forfeiture of prizes.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-white">4. Wallet, Deposits &amp; Redeems</h2>
          <p className="mt-2 text-zinc-400">
            All wallet balances and tournament prizes are displayed in {BRAND_NAME} Coins (1 Coin = ₹1). Deposit Coins can only be used for tournament entry fees and are not redeemable. Only verified tournament winnings credited to your Winning Coins balance are eligible for redeem. All deposits and redeem requests are reviewed against valid UTR reference details and may be held or rejected if discrepancies are found.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-white">5. Results, Payouts &amp; Disputes</h2>
          <p className="mt-2 text-zinc-400">
            Match placements, eliminations, and prize distributions are verified by the {BRAND_NAME} admin team according to the rules published on each tournament page (including per-kill rewards and paid rank cutoffs). Admin decisions on match disputes are final.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-white">6. Cancellations &amp; Changes</h2>
          <p className="mt-2 text-zinc-400">
            {BRAND_NAME} reserves the right to reschedule, modify, or cancel any tournament due to technical or operational reasons. Eligible cancellations are handled under our Refund Policy. These terms may be updated periodically, and continued use confirms acceptance of the revised terms.
          </p>
        </section>

        <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-zinc-500">Questions about these terms</p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="inline-flex items-center gap-2 font-mono text-sm text-white hover:text-[#e5b143] transition-colors"
            >
              <Mail className="h-3.5 w-3.5 text-[#e5b143]" />
              <span>{SUPPORT_EMAIL}</span>
            </a>
            <p className="font-mono text-xs text-zinc-400">{SUPPORT_PHONE_DISPLAY}</p>
          </div>
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#e5b143] px-5 text-sm font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
