import { useEffect, useMemo, useRef } from "react";

/**
 * =========================================================================
 * ⏳ TIME JUMP ANIMATION SOURCE (ONE-MINUTE SETUP)
 * =========================================================================
 * When you upload your animation, set it here and all 9 nodes will play it!
 * 
 * Examples:
 * 1. Local Video file (MP4/WebM):
 *      import animVideo from "../assets/timejump.mp4";
 *      export const TIME_JUMP_MEDIA = animVideo;
 * 
 * 2. Cloudinary / Remote URL:
 *      export const TIME_JUMP_MEDIA = "https://res.cloudinary.com/.../timejump.mp4";
 * 
 * 3. Animated GIF or Image:
 *      import animGif from "../assets/timejump.gif";
 *      export const TIME_JUMP_MEDIA = animGif;
 * =========================================================================
 */
export const TIME_JUMP_MEDIA = null;

export default function TimeJumpScreen({
  fromYear = "YEAR 1",
  toYear = "YEAR 2",
  text = "Jump in time",
  customMedia = null,
  onComplete,
}) {
  const activeMedia = customMedia || TIME_JUMP_MEDIA;
  const videoRef = useRef(null);

  const isVideo = useMemo(() => {
    if (!activeMedia || typeof activeMedia !== "string") return false;
    return activeMedia.toLowerCase().endsWith(".mp4") ||
           activeMedia.toLowerCase().endsWith(".webm") ||
           activeMedia.includes("/video/upload/");
  }, [activeMedia]);

  // Robust video autoplay handling (handles browser audio-policy autoplay restrictions)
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

  // Handle keyboard advance (Space or Enter)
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
      className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black cursor-pointer select-none overflow-hidden"
    >
      {/* 1. If an animation file/video is uploaded, render it */}
      {activeMedia ? (
        isVideo ? (
          <video
            ref={videoRef}
            src={activeMedia}
            autoPlay
            playsInline
            onEnded={onComplete}
            className="w-full h-full object-cover"
          />
        ) : (
          <img
            src={activeMedia}
            alt="Time Jump Animation"
            className="w-full h-full object-cover"
          />
        )
      ) : (
        /* 2. Pending animation placeholder: Clean centered cinematic presentation */
        <div className="relative flex flex-col items-center justify-center p-8 text-center max-w-2xl animate-fade-in">
          {/* Subtle gold radial glow backdrop */}
          <div className="absolute w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

          {/* Subtitle era leap */}
          <div className="font-mono text-sm tracking-[0.3em] uppercase text-amber-400/80 mb-3">
            TEMPORAL TRANSITION
          </div>

          {/* Years Display */}
          <div className="flex items-center gap-4 text-3xl sm:text-5xl md:text-6xl font-serif font-bold text-amber-200 tracking-wider drop-shadow-[0_4px_20px_rgba(245,158,11,0.3)]">
            <span>{fromYear}</span>
            <span className="text-amber-500 text-2xl sm:text-4xl">➔</span>
            <span>{toYear}</span>
          </div>

          {/* Descriptive text */}
          <p className="mt-4 text-base sm:text-lg font-serif italic text-amber-100/70 max-w-lg">
            {text}
          </p>

          {/* Advance Prompt */}
          <p className="mt-8 font-mono text-xs text-amber-400/60 tracking-widest animate-pulse">
            Click or Press Space to continue ▼
          </p>
        </div>
      )}
    </div>
  );
}
