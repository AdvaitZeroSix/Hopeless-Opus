import { useId } from "react";

/**
 * Full-screen win/lose card shown over a minigame once its outcome is decided.
 * Same parchment look as the end cards in M18/M19, so every game ends the same way.
 * `children` renders under the message (e.g. a Continue button).
 */
export default function MinigameEndCard({ tone = "win", title, message, children }) {
  const titleId = useId();
  const lose = tone === "lose";
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-[#0b0704ea] p-5 backdrop-blur-[2px]">
      <section
        className="relative w-[min(420px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2
          id={titleId}
          className={`mb-2 text-2xl font-black uppercase tracking-[.16em] ${lose ? "text-[#6e2f23]" : "text-[#2f5a2b]"}`}
        >
          {title}
        </h2>
        <p className="mx-auto max-w-[300px] text-sm font-semibold leading-relaxed text-[#5b3d22]">{message}</p>
        {children}
      </section>
    </div>
  );
}
