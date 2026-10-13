import { useEffect, useState } from "react";

/* ================================================================
   Device detection — CSS capability checks + UA / touch heuristics.
   A device passes only when ALL of these hold:
   - viewport is at least 1024px wide (desktop threshold)
   - a fine pointer (mouse / trackpad) is present
   - the user-agent is not a known phone / tablet / mobile browser
   - it is not a touch-only device
   ================================================================ */

export function isDesktopCapable() {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return true;
  }

  const wideEnough = window.matchMedia("(min-width: 1024px)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  const ua = navigator.userAgent || navigator.vendor || "";
  const mobileUA =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk|Kindle/i.test(
      ua
    );

  const touchOnly = navigator.maxTouchPoints > 0 && !finePointer;

  return wideEnough && finePointer && !mobileUA && !touchOnly;
}

export function useNeedsDesktop() {
  const [blocked, setBlocked] = useState(() => !isDesktopCapable());

  useEffect(() => {
    const widthQuery = window.matchMedia("(min-width: 1024px)");
    const pointerQuery = window.matchMedia("(pointer: fine)");
    const update = () => setBlocked(!isDesktopCapable());

    widthQuery.addEventListener("change", update);
    pointerQuery.addEventListener("change", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);

    return () => {
      widthQuery.removeEventListener("change", update);
      pointerQuery.removeEventListener("change", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return blocked;
}
