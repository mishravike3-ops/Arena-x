import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, MessageCircle } from 'lucide-react';
import {
  BRAND_NAME,
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_URL,
} from '../services/config';

export function PrivacyPolicyPage() {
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
        Privacy Policy
      </h1>
      <p className="mt-2 text-xs text-zinc-500">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 rounded-xl border border-white/[0.08] bg-[#111317] p-6 sm:p-8 text-sm text-zinc-300 leading-relaxed">
        <section>
          <h2 className="font-display text-xl font-semibold text-white">1. Information We Collect</h2>
          <p className="mt-2 text-zinc-400">
            When you sign in to {BRAND_NAME}, we collect your name, email address, and profile photo provided by your sign-in method. When you update your profile or join matches, we store your username, Free Fire UID, BGMI ID, phone number, match registrations, and payment reference details (UTR number and optional payment screenshot).
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-white">2. How We Use Information</h2>
          <p className="mt-2 text-zinc-400">
            Your information is used strictly to verify tournament entries, share room credentials with registered players, review deposit and withdrawal requests, calculate match results, and provide customer support. We do not sell or rent player data to third parties.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-white">3. Security &amp; Access</h2>
          <p className="mt-2 text-zinc-400">
            Account details, registrations, room credentials, and wallet records are restricted so players can only access their own records. Room IDs and passwords are visible only to confirmed participants after release by an admin.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-white">4. Account &amp; Data Requests</h2>
          <p className="mt-2 text-zinc-400">
            You can update your game IDs and privacy preferences anytime from Profile and Settings. For account deletion or privacy questions, contact our support team directly on WhatsApp.
          </p>
        </section>

        <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-zinc-500">Privacy &amp; Support Contact</p>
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
