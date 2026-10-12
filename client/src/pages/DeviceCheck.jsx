import { useState } from "react";
import { Check, Copy, Mail, MonitorSmartphone } from "lucide-react";
import { useNeedsDesktop } from "../lib/device.js";

/* ================================================================
   DeviceGate — wrap game content so restricted devices see the
   fallback page instead. Interaction with the game is fully
   replaced, not just overlaid.
   ================================================================ */

export function DeviceGate({ children }) {
  const blocked = useNeedsDesktop();
  if (blocked) return <DeviceCheck />;
  return children;
}

/* ================================================================
   Fallback page — same visual language as the rest of the game:
   deep bronze backdrop, brass frame, gold serif type.
   ================================================================ */

export default function DeviceCheck() {
  const [copied, setCopied] = useState(false);

  const gameLink =
    typeof window === "undefined" ? "" : `${window.location.origin}/`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(gameLink);
    } catch {
      // Clipboard API unavailable (old browser / non-secure context)
      const field = document.createElement("textarea");
      field.value = gameLink;
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      document.body.removeChild(field);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <main className="relative isolate flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#17100b] p-5 font-serif text-[#fff4de]">
      {/* Backdrop wash + vignette, echoing the home page treatment */}
      <div
        className="pointer-events-none absolute inset-0 z-[-2] bg-[radial-gradient(circle_at_50%_30%,rgba(150,93,25,0.28),transparent_55%),linear-gradient(0deg,rgba(19,10,5,0.6),transparent_45%)]"
        aria-hidden="true"
      />
      {/* Brass frame */}
      <div
        className="pointer-events-none absolute inset-[2px] z-[-1] border border-[#bb8736]/[0.78] shadow-[inset_0_0_0_3px_rgba(38,19,8,0.48),inset_0_0_0_4px_rgba(205,153,67,0.35)]"
        aria-hidden="true"
      />

      <section
        aria-labelledby="device-check-title"
        className="w-full max-w-[560px] border border-[#bb8736]/60 bg-[linear-gradient(135deg,rgba(29,15,6,0.94),rgba(64,36,14,0.9))] px-7 py-10 text-center shadow-[0_25px_90px_rgba(0,0,0,0.7),inset_0_0_24px_rgba(220,173,103,0.1)] sm:px-12"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#bb8736]/70 bg-black/40">
          <MonitorSmartphone className="h-7 w-7 text-[#e8b65c]" aria-hidden="true" />
        </div>

        <p className="mt-5 text-[10px] tracking-[0.32em] text-[#997142]">
          HOPELESS OPUS — DEVICE CHECK
        </p>

        <h1
          id="device-check-title"
          className="mt-3 text-[clamp(30px,6vw,44px)] font-medium uppercase leading-tight text-[#fff4de] [text-shadow:2px_3px_5px_rgba(45,20,7,0.6)]"
        >
          Best Played on Desktop
        </h1>

        <div
          className="mx-auto mt-5 h-px w-24 bg-[#bb8736]/70"
          aria-hidden="true"
        />

        <p className="mt-5 text-[15px] leading-[1.9] text-[#e9d9bd]">
          This journey was crafted for a full-size screen. Its puzzles demand
          a keyboard, a mouse, and room to breathe — things a phone or tablet
          cannot offer. Open this link on a laptop or desktop to step into
          the story.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={copyLink}
            className="flex items-center justify-center gap-2 border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] px-6 py-3 text-sm tracking-[0.14em] text-[#e8b65c] uppercase shadow-[inset_0_0_0_2px_#ab6d22,0_2px_8px_#160901] transition hover:brightness-[1.18]"
          >
            {copied ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copied ? "Link Copied" : "Copy Game Link"}
          </button>

          <a
            href={`mailto:?subject=${encodeURIComponent("Hopeless Opus — play this on your laptop")}&body=${encodeURIComponent(`This game needs a desktop screen:\n${gameLink}`)}`}
            className="flex items-center justify-center gap-2 border border-[#795b35] bg-[#d8c394] px-6 py-3 text-sm font-bold tracking-[0.14em] text-[#332515] uppercase no-underline shadow-[0_2px_5px_rgba(0,0,0,0.25)] transition hover:bg-[#eee0b8]"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Email the Link
          </a>
        </div>

        <p className="mt-6 text-xs leading-relaxed text-[#8d6841]">
          Already on a laptop? Widen your window past 1024px and the game
          will appear.
        </p>
      </section>
    </main>
  );
}
