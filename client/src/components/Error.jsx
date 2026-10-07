import React from "react";
import { ERROR_ASSETS } from "../minigames/minigameAssets.js";

const { catError } = ERROR_ASSETS;


export default function ErrorComponent({
  title = "Error",
  message = "Try Again. Something went wrong",
}) {
  return (
    <div className="w-full flex items-center justify-center p-[clamp(8px,3vmin,40px)] font-['Cinzel',_serif]">
      <div className="w-full max-w-5xl bg-[#c49e66] rounded-[clamp(20px,5vmin,48px)] px-[clamp(12px,4vmin,56px)] py-[clamp(12px,4vmin,48px)] flex flex-col items-center justify-center gap-[clamp(6px,2vmin,24px)] shadow-[0_8px_30px_rgba(0,0,0,0.55)] overflow-hidden">
        {/* DYNAMIC HEADER + CAT */}
        <div className="w-full flex items-center justify-center gap-[clamp(8px,3vmin,40px)] portrait:flex-col min-w-0">
          <div className="flex flex-col items-center justify-center text-black leading-[0.95] min-w-0 text-center">
            <h1 className="font-['Cinzel'] font-bold small-caps tracking-tight text-[clamp(2.75rem,14vmin,9rem)] portrait:text-[clamp(3rem,12vh,9rem)] break-words">
              {title}
            </h1>
          </div>

          <img
            src={catError}
            alt="Black cat with a loading spinner on its head"
            className="h-[clamp(110px,38vmin,420px)] w-auto portrait:h-[clamp(110px,22vh,420px)] object-contain shrink min-w-0 select-none"
            draggable={false}
          />
        </div>

        {/* DYNAMIC MESSAGE */}
        <p className="font-['Cinzel'] font-medium text-black text-center text-[clamp(1rem,4.5vmin,2.75rem)] portrait:text-[clamp(1rem,3vh,2.5rem)] leading-tight">
          {message}
        </p>
      </div>
    </div>
  );
}
