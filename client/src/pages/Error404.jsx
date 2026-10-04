import React from "react";
import Navbar from "../components/Navbar";
import Error from "../components/Error";
import backgroundVideo from "../assets/home-page-bg.mp4";
import cat404 from "../assets/error404/404cat.png";

export default function Error404() {
  return (
    <div className="relative isolate h-[100dvh] w-full flex flex-col bg-[#17100b] overflow-hidden font-['Cinzel',_serif]">
      {/* BACKGROUND VIDEO + overlay + gold border (same layers as the other pages) */}
      <video
        className="absolute inset-0 z-[-3] h-full w-full object-cover object-center"
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
      >
        <source src={backgroundVideo} type="video/mp4" />
      </video>
      <div
        className="pointer-events-none absolute inset-0 z-[-2] h-full w-full bg-[linear-gradient(90deg,rgba(17,9,5,0.56)_0%,rgba(28,15,7,0.11)_48%,rgba(14,8,4,0.38)_100%),linear-gradient(0deg,rgba(19,10,5,0.28),transparent_38%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-[2px] z-[-1] border border-[#bb8736]/[0.78] shadow-[inset_0_0_0_3px_rgba(38,19,8,0.48),inset_0_0_0_4px_rgba(205,153,67,0.35)]"
        aria-hidden="true"
      />

      <Navbar />
      {/* CENTERED MESSAGE */}
      <main className="flex-1 min-h-0 w-full flex items-center justify-center p-[clamp(8px,3vmin,40px)]">
        <div className="w-full max-w-5xl max-h-full min-h-0 bg-[#c49e66] rounded-[clamp(20px,5vmin,48px)] px-[clamp(12px,4vmin,56px)] py-[clamp(12px,4vmin,48px)] flex flex-col items-center justify-center gap-[clamp(6px,2vmin,24px)] shadow-[0_8px_30px_rgba(0,0,0,0.55)] overflow-hidden">
          {/* ERROR 404 + cat */}
          <div className="w-full flex items-center justify-center gap-[clamp(8px,3vmin,40px)] portrait:flex-col min-w-0">
            <div className="flex flex-col items-center justify-center text-black leading-[0.95] min-w-0">
              <h1 className="font-['Cinzel'] font-bold small-caps tracking-tight text-[clamp(2.75rem,14vmin,9rem)] portrait:text-[clamp(3rem,12vh,9rem)]">
                Error
              </h1>
              <span className="font-['Cinzel'] font-bold text-[clamp(2.75rem,14vmin,9rem)] portrait:text-[clamp(3rem,12vh,9rem)]">
                404
              </span>
            </div>

            <img
              src={cat404}
              alt="Black cat with a loading spinner on its head"
              className="h-[clamp(110px,38vmin,420px)] w-auto portrait:h-[clamp(110px,22vh,420px)] object-contain shrink min-w-0 select-none"
              draggable={false}
            />
          </div>

          {/* Message */}
          <p className="font-['Cinzel'] font-medium text-black text-center text-[clamp(1rem,4.5vmin,2.75rem)] portrait:text-[clamp(1rem,3vh,2.5rem)] leading-tight">
            Page not Found :(
          </p>
        </div>
      </main>
    </div>
  );
}
