import React from "react";
import Navbar from "../components/Navbar";
import Error from "../components/Error";
import assetMap from "../story/cloudinaryAssetMap.json";

const backgroundVideo = assetMap["assets/home-page-bg.mp4"];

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
        <Error message="page doesn't exist :(" title="ERROR 404" />
      </main>
    </div>
  );
}
