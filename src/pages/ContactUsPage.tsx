import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Mail, MapPin, MessageCircle } from 'lucide-react';
import {
  BRAND_NAME,
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_URL,
} from '../services/config';

export function ContactUsPage() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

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
        Contact Us
      </h1>
      <p className="mt-2 text-xs text-zinc-500">{BRAND_NAME} Support</p>

      <div className="mt-8 space-y-6 rounded-xl border border-white/[0.08] bg-[#111317] p-6 sm:p-8 text-sm text-zinc-300 leading-relaxed">
        <section>
          <h2 className="font-display text-xl font-semibold text-white">Official Contact Details</h2>
          <div className="mt-4 divide-y divide-white/[0.06]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-4 first:pt-0">
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-[#e5b143] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-zinc-500">Email</p>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-mono text-sm text-white hover:text-[#e5b143] transition-colors"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#090a0c] px-3.5 text-xs font-medium text-zinc-200 hover:border-[#e5b143]/40 hover:text-white transition-colors self-start sm:self-auto"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Email'}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-4">
              <div className="flex items-start gap-3">
                <MessageCircle className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-zinc-500">WhatsApp Support</p>
                  <p className="font-mono text-sm text-white">{SUPPORT_PHONE_DISPLAY}</p>
                </div>
              </div>
              <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg bg-[#e5b143] px-4 text-xs font-semibold text-[#090a0c] hover:bg-[#f0c15a] transition-colors self-start sm:self-auto"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>

            <div className="flex items-start gap-3 py-4 last:pb-0">
              <MapPin className="h-4 w-4 text-[#e5b143] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-zinc-500">Address</p>
                <p className="text-sm text-white">
                  {BRAND_NAME} · {SUPPORT_EMAIL}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="pt-4 border-t border-white/[0.08]">
          <h2 className="font-display text-xl font-semibold text-white">When Reaching Out</h2>
          <p className="mt-2 text-zinc-400">
            For deposit checks, refund requests, withdrawal updates, or match disputes, include your registered email, tournament name, and UTR reference number (if payment-related) so our team can respond quickly.
          </p>
        </section>

        <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
          <Link to="/terms" className="hover:text-white transition-colors">
            Terms &amp; Conditions
          </Link>
          <Link to="/privacy" className="hover:text-white transition-colors">
            Privacy Policy
          </Link>
          <Link to="/refund" className="hover:text-white transition-colors">
            Refund Policy
          </Link>
        </div>
      </div>
    </div>
  );
}
