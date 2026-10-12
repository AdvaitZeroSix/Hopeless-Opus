import { useEffect, useMemo, useRef } from "react";
import defaultTimeJumpBg from "../assets/timejump_bg.jpg";

/**
 * =========================================================================
 * ⏳ TIME JUMP ANIMATION & TRANSITION COMPONENT
 * =========================================================================
 * - If a custom video/media is provided, it plays with auto-advance.
 * - By default, renders the antique 16th-century navigational parchment map
 *   with the transition years inscribed directly inside the central cartouche
 *   in high-contrast vintage Didone typography.
 * =========================================================================
 */
export const TIME_JUMP_MEDIA = null;

export default function TimeJumpScreen({
  fromYear = "1564",
  toYear = "2026",
  text = "Jump in time from 1564 to 2026",
  customMedia = null,
  onComplete,
}) {
  const activeMedia = customMedia || TIME_JUMP_MEDIA;
  const videoRef = useRef(null);

  const isVideo = useMemo(() => {
    if (!activeMedia || typeof activeMedia !== "string") return false;
    return (
      activeMedia.toLowerCase().endsWith(".mp4") ||
      activeMedia.toLowerCase().endsWith(".webm") ||
      activeMedia.includes("/video/upload/")
    );
  }, [activeMedia]);

  // Robust video autoplay handling
  useEffect(() => {
    if (isVideo && videoRef.current) {
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          if (videoRef.current) {
            videoRef.current.muted = true;
            videoRef.current.play().catch(() => {});
          }
        });
      }
    }
  }, [isVideo, activeMedia]);

  // Handle keyboard advance (Space, Enter, or ArrowRight)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowRight") {
        e.preventDefault();
        if (onComplete) onComplete();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#070503] cursor-pointer select-none overflow-hidden"
    >
      {/* 1. If a video animation file is uploaded, render video playback */}
      {activeMedia && isVideo ? (
        <video
          ref={videoRef}
          src={activeMedia}
          autoPlay
          playsInline
          onEnded={onComplete}
          className="w-full h-full object-cover"
        />
      ) : (
        /* 2. Vintage Parchment Screen with Inscribed Typography */
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-[#0c0906]">
          {/* 16:9 Aspect container locked to map proportions */}
          <div className="relative w-full h-full max-w-[1920px] max-h-[1080px] aspect-[16/9] flex items-center justify-center overflow-hidden">
            {/* Background Parchment Map Image */}
            <img
              src={activeMedia || defaultTimeJumpBg}
              alt="Temporal Transition Map"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none transition-transform duration-1000 ease-out hover:scale-[1.01]"
            />

            {/* Vintage Vignette Overlay for rich contrast & depth */}
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(18,12,7,0.45)_75%,rgba(8,5,2,0.8)_100%)]" />

            {/* Top Era Tag: Subtle Celestial Label */}
            <div className="absolute top-[28%] md:top-[30%] left-1/2 -translate-x-1/2 flex items-center gap-3 pointer-events-none">
              <span className="w-8 md:w-16 h-[1px] bg-gradient-to-r from-transparent to-[#4a3520]/60" />
              <span className="font-['Cinzel',serif] text-[10px] md:text-xs lg:text-sm tracking-[0.35em] uppercase text-[#342314] font-bold drop-shadow-[0_1px_0_rgba(255,245,225,0.4)]">
                TEMPORAL TRANSITION
              </span>
              <span className="w-8 md:w-16 h-[1px] bg-gradient-to-l from-transparent to-[#4a3520]/60" />
            </div>

            {/* ========================================================================= */}
            {/* 🎯 INSCRIBED TEXT IN THE CENTRAL CARTOUCHE BOX                            */}
            {/* ========================================================================= */}
            <div
              className="absolute top-[49.8%] left-[50.0%] -translate-x-1/2 -translate-y-1/2 w-[27%] h-[10.5%] flex items-center justify-center pointer-events-none"
              style={{
                fontFamily: "'Bodoni Moda', 'Playfair Display', serif",
              }}
            >
              <div className="flex items-center justify-center gap-2 md:gap-3 lg:gap-4 w-full h-full px-2 text-[#1c1208]">
                {/* From Year */}
                <span className="text-sm sm:text-lg md:text-2xl lg:text-3xl xl:text-4xl font-extrabold tracking-wider leading-none drop-shadow-[0_1px_1px_rgba(255,248,230,0.6)]">
                  {fromYear}
                </span>

                {/* Ornate Arrow / Separator */}
                <span className="text-xs sm:text-base md:text-xl lg:text-2xl font-serif text-[#3f2b1a] opacity-80 leading-none">
                  ➔
                </span>

                {/* To Year */}
                <span className="text-sm sm:text-lg md:text-2xl lg:text-3xl xl:text-4xl font-extrabold tracking-wider leading-none drop-shadow-[0_1px_1px_rgba(255,248,230,0.6)]">
                  {toYear}
                </span>
              </div>
            </div>

            {/* Bottom Descriptive Narrative Text */}
            <div className="absolute top-[66%] md:top-[68%] left-1/2 -translate-x-1/2 text-center max-w-xl px-4 pointer-events-none">
              <p className="font-serif italic text-xs sm:text-sm md:text-base lg:text-lg text-[#2a1d13] font-medium leading-relaxed drop-shadow-[0_1px_0_rgba(255,248,230,0.5)]">
                {text}
              </p>
            </div>

            {/* Advance Prompt */}
            <div className="absolute bottom-[4%] md:bottom-[6%] left-1/2 -translate-x-1/2 flex items-center gap-2 pointer-events-none animate-pulse">
              <span className="font-mono text-[9px] sm:text-[11px] md:text-xs text-[#46311d] tracking-[0.25em] uppercase font-semibold drop-shadow-[0_1px_0_rgba(255,248,230,0.4)]">
                Click or Press Space to advance ▼
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
