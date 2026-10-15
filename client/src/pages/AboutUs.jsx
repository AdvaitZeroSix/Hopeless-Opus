import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ChevronLeft, ChevronRight, Hourglass } from "lucide-react";
import Navbar from "../components/Navbar.jsx";
import assetMap from "../story/cloudinaryAssetMap.json";
import scrollImage from "../assets/website/scroll.webp";
import scrollLeftImage from "../assets/website/scroll-left.webp";
import advaitPhoto from "../assets/about-photos/Advait.jpeg";
import advaitSaxenaPhoto from "../assets/about-photos/Advait_Saxena.jpeg";
import jaideepPhoto from "../assets/about-photos/Jaideep.jpeg";
import jaswanthPhoto from "../assets/about-photos/Jaswanth.jpeg";
import abhirajPhoto from "../assets/about-photos/Abhiraj.jpeg";
import abhiramPhoto from "../assets/about-photos/Abhiram.jpeg";
import aparajayaPhoto from "../assets/about-photos/Aparajaya.jpeg";
import arunangshuPhoto from "../assets/about-photos/Arunangshu.jpeg";
import harshitaPhoto from "../assets/about-photos/Harshita.jpeg";
import malishkaPhoto from "../assets/about-photos/Malishka.jpeg";
import medhaviPhoto from "../assets/about-photos/Medhavi.jpeg";
import namanPhoto from "../assets/about-photos/Naman.jpeg";
import neeleshPhoto from "../assets/about-photos/Neelesh.jpeg";
import nishantPhoto from "../assets/about-photos/Nishant.jpeg";
import prasangPhoto from "../assets/about-photos/Prasang.jpeg";
import samyakPhoto from "../assets/about-photos/Samyak.jpeg";
import sarahPhoto from "../assets/about-photos/Sarah.jpeg";
import sashaPhoto from "../assets/about-photos/Sasha.jpeg";
import shlokPhoto from "../assets/about-photos/Shlok.jpeg";
import shoumikPhoto from "../assets/about-photos/Shoumik.jpeg";
import sumeetPhoto from "../assets/about-photos/sumeet.jpeg";
import trishaPhoto from "../assets/about-photos/Trisha.jpeg";
import vidhiPhoto from "../assets/about-photos/Vidhi.jpeg";
import virajPhoto from "../assets/about-photos/Viraj.jpeg";

gsap.registerPlugin(ScrollTrigger, SplitText);

// The About page in one file, top to bottom:
//   content -> shared class strings -> building blocks (embers, headings,
//   coverflow) -> sections in page order -> the page itself.
// Every animation is GSAP inside gsap.matchMedia() and respects
// prefers-reduced-motion. Styling is Tailwind utility classes only.

// ----------------------------------------------------------------------
// Content
// ----------------------------------------------------------------------

// Everything the page says. Edit copy, team names/facts and images here;
// the components below only read these values. Image values are keys into
// the story asset map; `img()` resolves them to a width-capped Cloudinary URL.

// Insert a width cap ahead of the map's own f_auto,q_auto transform so the
// carousels never pull a full-resolution story backdrop.
function img(key, width = 1400) {
  const url = assetMap[key];
  if (!url) return "";
  return url.replace("/upload/", `/upload/w_${width},c_limit/`);
}

const hero = {
  kicker: "Techtatva 2026 · Acumen",
  title: "About Us",
  tagline:
    "Every opus has its authors. Every story, its keepers. This is ours.",
};

const marqueeWords = [
  "Strategy",
  "Puzzles",
  "Possibilities",
  "Choices",
  "Consequences",
  "Mythos",
  "Mystery",
];

const chapters = [
  {
    numeral: "I",
    title: "What is Acumen?",
    image: "assets/M4c/MG_4C_1.png",
    imageAlt:
      "A moonlit temple hall whose floor glows with carved puzzle symbols",
    body: "Techtatva 2026 Acumen — where Strategy, Puzzles, and Possibilities unite. Step into Techtatva’s most exhilarating challenge: a clash of intellect and strategy, featuring two thrilling journeys — Tesseract and Hopeless Opus.",
  },
  {
    numeral: "II",
    title: "What is Hopeless Opus?",
    image: "girl_holding_mystical_book.png",
    imageAlt: "Two seekers reading a glowing book between library shelves",
    body: "Hopeless Opus is back and more thrilling than ever. Step into an immersive online experience where every decision shapes your story. Your choices unlock new paths and outcomes as you tackle mini-games at every stop.",
  },
];

const realms = [
  {
    image: "Library.png",
    name: "The Library",
    line: "Where every ordinary afternoon begins.",
  },
  {
    image: "restricted_section.png",
    name: "The Restricted Section",
    line: "Some shelves were never meant to be read.",
  },
  {
    image: "finalscene.png",
    name: "The Lotus Court",
    line: "A fountain that remembers older rites.",
  },
  {
    image: "location3.png",
    name: "Sunset Ruins",
    line: "Stone that has outlived its kings.",
  },
  {
    image: "lighthouse_win_mg5.png",
    name: "The Lighthouse",
    line: "A map, a flame, and the edge of the sea.",
  },
  {
    image: "assets/ocean-whirlpool.png",
    name: "The Whirlpool",
    line: "The ocean has a door. It is open.",
  },
  {
    image: "ancient-forest.jpg",
    name: "The Forgotten Grove",
    line: "Roots grown over a buried shrine.",
  },
  {
    image:
      "assets/vishnu-sanctuary/Gemini_Generated_Image_qfoqwzqfoqwzqfoq.png",
    name: "The Sanctum",
    line: "One altar. One answer.",
  },
  {
    image: "BACKGROUNDFINAL.png",
    name: "The River Temples",
    line: "Where the journey finally runs.",
  },
];

const phases = [
  {
    numeral: "I",
    title: "The Awakening",
    image: "restricted_section.png",
    text: "A forbidden book opens in a quiet library — and refuses to close.",
  },
  {
    numeral: "II",
    title: "Across the Ages",
    image: "location2.png",
    text: "The portal unstitches time. Two seekers, two centuries, one thread.",
  },
  {
    numeral: "III",
    title: "The Reckoning",
    image:
      "assets/vishnu-sanctuary/Gemini_Generated_Image_qfoqwzqfoqwzqfoq.png",
    text: "Every choice you made comes due at the sanctum.",
  },
];

// Team cards, shown one at a time like the realms, with each member's team
// and fact displayed under their name. The first member is centered on load.
const team = {
  core: [
    { name: "Viraj", fact: `Claude's plan`, photo: virajPhoto },
    { name: "Sumeet", fact: "Rehpte baja dunga", photo: sumeetPhoto },
    { name: "Advait", fact: "Bade Bhaiya", photo: advaitPhoto },
    {
      name: "Shlok",
      fact: "Lord, what fools these mortals be!",
      photo: shlokPhoto,
    },
    {
      name: "Naman",
      fact: "what do you get when 5 fish are divided by 2? tuna half…sorry",
      photo: namanPhoto,
    },
    { name: "Medhavi", fact: "thassa queen", photo: medhaviPhoto },
    { name: "Samyak", fact: "In ho, we believe", photo: samyakPhoto },
  ],
  organising: [
    { name: "Advait Saxena", fact: "bhuk lagi hai", photo: advaitSaxenaPhoto },
    {
      name: "Neelesh",
      fact: "Backend by name, clueless by fame",
      photo: neeleshPhoto,
    },
    {
      name: "Arunangshu",
      fact: "Maine churaya tere dilka chain",
      photo: arunangshuPhoto,
    },
    {
      name: "Vidhi",
      fact: "Soft by nature, scary by reputation",
      photo: vidhiPhoto,
    },
    { name: "Trisha", fact: "i’m not me past 12 am", photo: trishaPhoto },
    { name: "Abhiram", fact: "Vibe : 1 coding : 0", photo: abhiramPhoto },
    {
      name: "Malishka",
      fact: "When life gives you lemons, story team throws it at us 😔",
      photo: malishkaPhoto,
    },
    {
      name: "Prasang",
      fact: "One commit away from being intolerable",
      photo: prasangPhoto,
    },
    {
      name: "Harshita",
      fact: "Carpe the hell out of this diem",
      photo: harshitaPhoto,
    },
    {
      name: "Abhiraj",
      fact: "A disciple of incompetence",
      photo: abhirajPhoto,
    },
    {
      name: "Aparajaya",
      fact: "Putting the hopeless in hopeless opus",
      photo: aparajayaPhoto,
    },
    {
      name: "Shoumik",
      fact: "I romanticise problems, then put them in a storyline.",
      photo: shoumikPhoto,
    },
    {
      name: "Sasha",
      fact: "Hopeless by nature, committed by Git",
      photo: sashaPhoto,
    },
    { name: "Nishant", fact: "We the real hos", photo: nishantPhoto },
    { name: "Sarah", fact: "Prompts, Parties and Problems", photo: sarahPhoto },
    {
      name: "Jaswanth",
      fact: "rolling rolling rolling got me stargazing",
      photo: jaswanthPhoto,
    },
    {
      name: "Jaideep Karamuchi",
      fact: "My code has character development",
      photo: jaideepPhoto,
    },
  ],
};

// ----------------------------------------------------------------------
// Shared Tailwind class strings
// ----------------------------------------------------------------------

// Tailwind class strings shared by several sections. Kept as full literals so
// Tailwind can scan them.

// Gilded heading text. `about-gilded` is a GSAP hook for the light sweep.
const gilded =
  "about-gilded bg-[linear-gradient(100deg,#b67937_0%,#f5cf6e_22%,#f2debf_30%,#f5cf6e_38%,#b67937_60%,#f5cf6e_100%)] bg-[length:250%_100%] bg-clip-text text-transparent";

// Classes SplitText puts on each title char: background-clip:text does not
// reach transformed children, so chars render solid gold while they animate.
const gildedChar = "text-[#f5cf6e] [text-shadow:0_0_24px_rgb(255_154_61/0.4)]";

const parchment =
  "bg-[radial-gradient(ellipse_at_30%_20%,rgb(255_255_255/0.25),transparent_60%),linear-gradient(90deg,#b67937,#f2debf_8%,#f8e6af_50%,#f1d38c_92%,#b67937)] text-[#170b04]";

// Painted scroll artwork. The image is stretched to the box, so padding keeps
// the copy on the paper (clear of the wooden roller and the torn edges).
const scrollLeftArt = {
  backgroundImage: `url(${scrollLeftImage})`,
  backgroundSize: "100% 100%",
};

// Navbar-style brass button
const brassButton =
  "cursor-pointer border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] text-[#e8b65c] no-underline [outline:1px_solid_#351b08] [text-shadow:1px_2px_#1b0b03] shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_2px_8px_#160901] transition-[filter,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:brightness-[1.2] hover:shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_0_28px_rgb(255_154_61/0.45)] focus-visible:-translate-y-0.5 focus-visible:brightness-[1.2] focus-visible:[outline:1px_solid_#e5ad4c]";

// Ember glow used by the particle canvas (canvas needs a raw color)
const EMBER = "#ff9a3d";

// ----------------------------------------------------------------------
// Building blocks
// ----------------------------------------------------------------------

// Drifting embers on a canvas. Density scales with area, the loop only runs
// while the canvas is on screen, and nothing draws under reduced motion.
function EmberField({ density = 1, className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let embers = [];
    let frame = 0;
    let visible = false;

    const spawn = (anywhere) => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : height + 10,
      r: 0.6 + Math.random() * 2.2,
      vy: 0.25 + Math.random() * 0.9,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.004 + Math.random() * 0.012,
      life: 0.4 + Math.random() * 0.6,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(
        90,
        Math.round(((width * height) / 16000) * density),
      );
      embers = Array.from({ length: count }, () => spawn(true));
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      for (const e of embers) {
        e.y -= e.vy;
        e.sway += e.swaySpeed;
        e.x += Math.sin(e.sway) * 0.35;
        const fade = Math.max(0, Math.min(1, e.y / height)) * e.life;
        const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4);
        glow.addColorStop(0, EMBER);
        glow.addColorStop(1, "transparent");
        ctx.globalAlpha = fade * (0.6 + Math.sin(e.sway * 3) * 0.4);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2);
        ctx.fill();
        if (e.y < -10) Object.assign(e, spawn(false));
      }
      ctx.globalAlpha = 1;
      frame = visible ? requestAnimationFrame(tick) : 0;
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(tick);
    });
    visibilityObserver.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}

// Kicker + gilded title + ornament rule. The `about-reveal` children are
// animated by the page-level scroll reveal in AboutUs below.
function SectionHeading({
  kicker,
  title,
  children,
  align = "center",
  className = "",
  titleSizeClassName = "text-[clamp(32px,5vw,64px)]",
}) {
  const centered = align === "center";
  return (
    <header
      className={`about-reveal mb-14 max-[620px]:mb-9 ${centered ? "text-center" : ""} ${className}`}
    >
      {kicker && (
        <p className="m-0 mb-4 text-[13px] uppercase tracking-[.42em] text-[#d6ae67] max-[620px]:text-[10px] max-[620px]:tracking-[.3em]">
          {kicker}
        </p>
      )}
      <h2
        className={`${gilded} m-0 font-cinzel ${titleSizeClassName} font-bold leading-[1.05] tracking-[.04em]`}
      >
        {title}
      </h2>
      <Ornament className={centered ? "mx-auto" : ""} />
      {children && (
        <p
          className={`mb-0 mt-6 max-w-[760px] text-[clamp(15px,1.6vw,22px)] leading-[1.5] text-[#c9aa7c] ${centered ? "mx-auto" : ""}`}
        >
          {children}
        </p>
      )}
    </header>
  );
}

function Ornament({ className = "" }) {
  return (
    <svg
      viewBox="0 0 240 24"
      className={`about-ornament mt-5 block h-6 w-[240px] max-w-full text-[#d6ae67] ${className}`}
      aria-hidden="true"
    >
      <path
        className="about-draw"
        d="M4 12 H96"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        className="about-draw"
        d="M144 12 H236"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M120 2 L130 12 L120 22 L110 12 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="120" cy="12" r="2.6" fill="currentColor" />
      <circle cx="102" cy="12" r="1.6" fill="currentColor" />
      <circle cx="138" cy="12" r="1.6" fill="currentColor" />
    </svg>
  );
}

const AUTOPLAY_MS = 4800;
// Above this many slides the dot row would overflow a phone; show a counter
const MAX_DOTS = 10;

// Shortest signed distance on a ring of `count`, so the first slide sits next
// to the last one
function wrap(offset, count) {
  const half = count / 2;
  return ((((offset + half) % count) + count) % count) - half;
}

// Coverflow pose for a slide `offset` places away from the front
function pose(offset, spacing) {
  const abs = Math.abs(offset);
  const sign = Math.sign(offset);
  const near = Math.min(abs, 1);
  const far = Math.max(abs - 1, 0);
  return {
    x: sign * (near * spacing + far * spacing * 0.55),
    z: -abs * 240,
    rotationY: -sign * near * 42,
    opacity: abs > 3.2 ? 0 : 1 - Math.max(0, abs - 2) * 0.75,
    filter: `brightness(${1 - Math.min(abs, 3) * 0.2}) saturate(${1 - Math.min(abs, 2) * 0.25})`,
  };
}

/**
 * 3D coverflow carousel shared by the team and realm sections.
 *
 * items       [{ title, line, ambient? }] — caption shown under the stage;
 *             `ambient` is an optional small image URL that tints the section
 * renderMedia (item, index) => the slide's picture
 * slideClass  Tailwind width classes for one slide (literal strings)
 * stageClass  Tailwind height classes for the stage, sized to fit the slide
 * frameClass  Tailwind aspect class for the slide frame
 * spread      [desktop, compact] slide spacing as a multiple of slide width
 */
function Coverflow({
  items,
  kicker,
  title,
  intro,
  label,
  noun,
  renderMedia,
  slideClass,
  stageClass,
  frameClass,
  spread,
  sectionClass = "py-28 max-[620px]:py-16",
  headingClassName,
  headingTitleSizeClassName,
  autoplayMs = AUTOPLAY_MS,
}) {
  const count = items.length;
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const slidesRef = useRef([]);
  const dragRef = useRef(null);
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(false);
  const [width, setWidth] = useState(0);
  const [reducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const go = useCallback(
    (step) =>
      setActive((current) => (((current + step) % count) + count) % count),
    [count],
  );
  const autoplay = inView && !hovered && !dragging && !reducedMotion;
  const [spreadWide, spreadCompact] = spread;

  // Slide widths come from Tailwind clamp() classes; spacing follows them
  const slides = useCallback(
    () => slidesRef.current.slice(0, count).filter(Boolean),
    [count],
  );

  const spacing = useCallback(() => {
    const first = slides()[0];
    return first
      ? first.offsetWidth *
          (window.innerWidth < 700 ? spreadCompact : spreadWide)
      : 0;
  }, [slides, spreadWide, spreadCompact]);

  const layout = useCallback(
    (position, duration) => {
      const gap = spacing();
      slides().forEach((slide, index) => {
        const offset = wrap(index - position, count);
        const abs = Math.abs(offset);
        gsap.set(slide, {
          zIndex: 100 - Math.round(abs * 10),
          pointerEvents: abs > 3 ? "none" : "auto",
        });
        gsap.to(slide, {
          ...pose(offset, gap),
          duration,
          ease: "expo.out",
          overwrite: true,
        });
      });
    },
    [slides, spacing, count],
  );

  useLayoutEffect(() => {
    layout(active, reducedMotion || !width ? 0 : 0.8);
  }, [active, width, layout, reducedMotion]);

  useEffect(() => {
    const stage = stageRef.current;
    const resize = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    const visibility = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.35 },
    );
    resize.observe(stage);
    visibility.observe(stage);
    return () => {
      resize.disconnect();
      visibility.disconnect();
    };
  }, []);

  // Restarting on `active` gives manual navigation a full interval too
  useEffect(() => {
    if (!autoplay) return;
    const id = setTimeout(() => go(1), autoplayMs);
    return () => clearTimeout(id);
  }, [autoplay, active, go, autoplayMs]);

  // Caption, light sweep on the front slide, and the autoplay dot fill
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const fill = section.querySelector(".about-dot-fill");
    if (reducedMotion) {
      gsap.set(fill, { scaleX: 1 });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".about-caption",
        { opacity: 0, y: 18, filter: "blur(6px)" },
        {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.7,
          ease: "expo.out",
        },
      );
      // GSAP owns the shine's whole transform (skew included) so nothing clashes
      const shine = slides()[active]?.querySelector(".about-slide-shine");
      if (shine) {
        gsap.fromTo(
          shine,
          { xPercent: -120, skewX: -18, opacity: 1 },
          {
            xPercent: 420,
            duration: 1.6,
            ease: "power2.inOut",
            delay: 0.4,
            repeat: -1,
            repeatDelay: 2,
          },
        );
      }
      if (autoplay)
        gsap.fromTo(
          fill,
          { scaleX: 0 },
          { scaleX: 1, duration: autoplayMs / 1000, ease: "none" },
        );
      else gsap.set(fill, { scaleX: 1 });
    }, section);
    return () => ctx.revert();
  }, [active, autoplay, reducedMotion, slides, autoplayMs]);

  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    dragRef.current = {
      startX: event.clientX,
      index: event.target.closest("[data-index]")?.dataset.index,
      offset: 0,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  // Dragging moves slides directly; React state only changes on release
  const onPointerMove = (event) => {
    const state = dragRef.current;
    if (!state) return;
    const dx = event.clientX - state.startX;
    if (!state.moved && Math.abs(dx) > 6) {
      state.moved = true;
      setDragging(true);
    }
    if (!state.moved) return;
    state.offset = -dx / spacing();
    layout(active + state.offset, 0);
  };

  const onPointerUp = () => {
    const state = dragRef.current;
    dragRef.current = null;
    if (!state) return;
    if (!state.moved) {
      // A tap on a side slide brings it to the front
      if (state.index !== undefined) {
        const offset = wrap(Number(state.index) - active, count);
        if (offset) go(offset);
      }
      return;
    }
    setDragging(false);
    const step =
      Math.abs(state.offset) < 0.5
        ? Math.sign(state.offset)
        : Math.round(state.offset);
    if (step) go(step);
    else layout(active, 0.6);
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowRight") go(1);
    else if (event.key === "ArrowLeft") go(-1);
    else return;
    event.preventDefault();
  };

  const current = items[active];

  return (
    <section
      ref={sectionRef}
      className={`relative overflow-hidden ${sectionClass}`}
      aria-roledescription="carousel"
      aria-label={label}
    >
      {/* Ambient wash of the focused slide behind the whole section */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      >
        {items.map(
          (item, index) =>
            item.ambient && (
              <img
                key={item.title}
                src={item.ambient}
                alt=""
                loading="lazy"
                className={`absolute inset-0 h-full w-full scale-125 object-cover blur-[60px] transition-opacity duration-[1400ms] ${index === active ? "opacity-35" : "opacity-0"}`}
              />
            ),
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#2b1708,transparent_30%,transparent_70%,#2b1708)]" />
      </div>

      <div className="px-10 max-[620px]:px-4">
        <SectionHeading
          kicker={kicker}
          title={title}
          className={headingClassName}
          titleSizeClassName={headingTitleSizeClassName}
        >
          {intro}
        </SectionHeading>
      </div>

      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`relative mx-auto w-full cursor-grab touch-pan-y select-none outline-none [perspective:1400px] [perspective-origin:50%_40%] active:cursor-grabbing focus-visible:ring-1 focus-visible:ring-[#d6ae67]/50 ${stageClass}`}
      >
        {items.map((item, index) => (
          <div
            key={item.title}
            ref={(element) => {
              slidesRef.current[index] = element;
            }}
            data-index={index}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${count}: ${item.title}`}
            aria-hidden={index !== active}
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 [transform-style:preserve-3d] will-change-transform ${slideClass}`}
          >
            <div
              className={`relative overflow-hidden rounded-[6px] border border-[#965d19] bg-[#170b04] shadow-[0_30px_70px_rgb(0_0_0/0.6)] [-webkit-box-reflect:below_8px_linear-gradient(transparent_72%,rgb(0_0_0/0.22))] ${frameClass}`}
            >
              {renderMedia(item, index)}
              <div className="pointer-events-none absolute inset-2.5 border border-[#d6ae67]/35" />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgb(13_7_3/0.55),transparent_40%)]" />
              <div className="about-slide-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 opacity-0 bg-[linear-gradient(90deg,transparent,rgb(255_236_200/0.22),transparent)]" />
              <span className="absolute right-4 top-3 font-cinzel text-[13px] tracking-[.3em] text-[#f4ddbe]/80">
                {String(index + 1).padStart(2, "0")}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col items-center px-6 text-center">
        <div className="about-caption" aria-live={autoplay ? "off" : "polite"}>
          <h3
            className={`${gilded} m-0 font-cinzel text-[clamp(26px,3.6vw,48px)] font-bold tracking-[.06em]`}
          >
            {current.title}
          </h3>
          <p className="mx-auto mb-0 mt-2 max-w-[560px] text-[clamp(14px,1.4vw,19px)] italic text-[#c9aa7c]">
            {current.line}
          </p>
        </div>

        <div className="mt-8 flex items-center gap-6 max-[620px]:gap-3">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={`Previous ${noun}`}
            className={`${brassButton} grid h-12 w-12 place-items-center rounded-full max-[620px]:h-10 max-[620px]:w-10`}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          {count > MAX_DOTS ? (
            <div className="flex min-w-[120px] flex-col items-center gap-2">
              <span
                className="font-cinzel text-[15px] tracking-[.3em] text-[#d6ae67]"
                aria-live="off"
              >
                {String(active + 1).padStart(2, "0")} /{" "}
                {String(count).padStart(2, "0")}
              </span>
              <span
                className="relative block h-[3px] w-full overflow-hidden rounded-full bg-[#d6ae67]/25"
                aria-hidden="true"
              >
                <span className="about-dot-fill absolute inset-0 origin-left bg-[#f5cf6e]" />
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 max-[620px]:gap-1.5">
              {items.map((item, index) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => go(wrap(index - active, count))}
                  aria-label={`Show ${item.title}`}
                  aria-current={index === active}
                  className={`relative h-2 cursor-pointer overflow-hidden rounded-full border-0 p-0 transition-[width,background-color] duration-500 ${index === active ? "w-12 bg-[#d6ae67]/25 max-[620px]:w-8" : "w-2 bg-[#d6ae67]/40 hover:bg-[#d6ae67]"}`}
                >
                  {/* Fills over one autoplay interval; solid while paused */}
                  {index === active && (
                    <span className="about-dot-fill absolute inset-0 origin-left bg-[#f5cf6e]" />
                  )}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={`Next ${noun}`}
            className={`${brassButton} grid h-12 w-12 place-items-center rounded-full max-[620px]:h-10 max-[620px]:w-10`}
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

// ----------------------------------------------------------------------
// Hero
// ----------------------------------------------------------------------

// Resolves once the hero title's face (Cinzel 700) has actually loaded, or
// after `timeout` ms so a slow font never holds the page. document.fonts.ready
// and fonts.load() are not enough: both resolve straight away while Google's
// stylesheet has not registered the @font-face yet.
function whenTitleFontReady(timeout) {
  const loaded = () =>
    [...document.fonts].some(
      (face) =>
        face.family.replace(/["']/g, "") === "Cinzel" &&
        face.weight === "700" &&
        face.status === "loaded",
    );
  return new Promise((resolve) => {
    if (loaded()) return resolve();
    const finish = () => {
      document.fonts.removeEventListener("loadingdone", check);
      clearTimeout(timer);
      resolve();
    };
    const check = () => {
      if (loaded()) finish();
    };
    const timer = setTimeout(finish, timeout);
    document.fonts.addEventListener("loadingdone", check);
  });
}

// Brass frame corners sit close to the viewport edge so the top ones clear
// the navbar's logo and login/profile button (navbar starts 8-10px down)
const corners = [
  "left-1.5 top-1.5 border-l-2 border-t-2 max-[780px]:left-1 max-[780px]:top-1",
  "right-1.5 top-1.5 border-r-2 border-t-2 max-[780px]:right-1 max-[780px]:top-1",
  "bottom-1.5 left-1.5 border-b-2 border-l-2 max-[780px]:bottom-1 max-[780px]:left-1",
  "bottom-1.5 right-1.5 border-b-2 border-r-2 max-[780px]:bottom-1 max-[780px]:right-1",
];

function AboutHero() {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef);
    mm.add("(prefers-reduced-motion: no-preference)", (context) => {
      const root = rootRef.current;
      const title = root.querySelector(".about-hero-title");

      // Frame corners need no fonts, so they close in straight away
      gsap.from(".about-hero-corner", {
        scale: 0,
        opacity: 0,
        duration: 1.2,
        stagger: 0.08,
        ease: "expo.out",
      });

      // The copy waits (hidden) for the web fonts. Splitting the title in the
      // fallback font and then swapping to Cinzel shifts every letter
      // mid-animation, which reads as glitchy text on load.
      gsap.set([".about-hero-content", ".about-hero-cue"], { autoAlpha: 0 });

      // Registered on the matchMedia context so it is reverted with everything else
      context.add("intro", () => {
        gsap.set(".about-hero-content", { autoAlpha: 1 });
        const split = SplitText.create(title, {
          type: "chars",
          charsClass: gildedChar,
        });
        // background-clip:text paints ghost copies of 3D-rotated chars, so the
        // gilded gradient is dropped while split and restored afterwards
        gsap.set(title, { backgroundImage: "none" });

        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .from(".about-hero-kicker", {
            opacity: 0,
            letterSpacing: "1.2em",
            duration: 1.4,
          })
          .from(
            split.chars,
            {
              yPercent: 115,
              rotateX: -95,
              opacity: 0,
              transformOrigin: "50% 100%",
              duration: 1.3,
              stagger: 0.07,
              onComplete: () => {
                split.revert();
                gsap.set(title, { clearProps: "backgroundImage" });
              },
            },
            0.15,
          )
          .from(
            ".about-ornament",
            {
              scaleX: 0,
              opacity: 0,
              duration: 1.1,
              transformOrigin: "50% 50%",
            },
            "-=0.8",
          )
          .fromTo(
            ".about-hero-tagline",
            { opacity: 0, y: 24, filter: "blur(10px)" },
            { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.2 },
            "-=0.8",
          )
          .fromTo(
            ".about-hero-cue",
            { autoAlpha: 0, y: -12 },
            { autoAlpha: 1, y: 0, duration: 0.8 },
            "-=0.5",
          );
      });
      let cancelled = false;
      whenTitleFontReady(1500).then(() => {
        if (!cancelled) context.intro();
      });

      // Scroll cue: a gold line keeps dropping down its track
      gsap
        .timeline({ repeat: -1 })
        .fromTo(
          ".about-hero-cue-line",
          { scaleY: 0, opacity: 1 },
          {
            scaleY: 1,
            duration: 1.3,
            ease: "power2.inOut",
            transformOrigin: "50% 0%",
          },
        )
        .to(".about-hero-cue-line", { opacity: 0, duration: 0.9 });

      // Pointer parallax: the copy drifts gently with the cursor
      const contentX = gsap.quickTo(".about-hero-content", "x", {
        duration: 0.9,
        ease: "power3.out",
      });
      const contentY = gsap.quickTo(".about-hero-content", "y", {
        duration: 0.9,
        ease: "power3.out",
      });
      const onMove = (event) => {
        const nx = event.clientX / window.innerWidth - 0.5;
        const ny = event.clientY / window.innerHeight - 0.5;
        contentX(nx * 18);
        contentY(ny * 12);
      };
      root.addEventListener("pointermove", onMove);

      // Scrolling away: the title sinks into the dark
      const leave = {
        trigger: root,
        start: "top top",
        end: "bottom top",
        scrub: true,
      };
      gsap.to(".about-hero-stack", {
        yPercent: 35,
        scale: 0.9,
        opacity: 0,
        ease: "none",
        scrollTrigger: leave,
      });

      return () => {
        cancelled = true;
        root.removeEventListener("pointermove", onMove);
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section
      ref={rootRef}
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      <div
        className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_50%_45%,rgb(150_93_25/0.35),transparent_60%),radial-gradient(ellipse_at_center,#2b1708_20%,#0d0703_85%),linear-gradient(0deg,#2b1708,transparent_45%)]"
        aria-hidden="true"
      />
      <EmberField className="-z-10" density={1.2} />

      {corners.map((position) => (
        <span
          key={position}
          aria-hidden="true"
          className={`about-hero-corner pointer-events-none absolute z-10 h-16 w-16 border-[#d6ae67]/70 max-[620px]:h-9 max-[620px]:w-9 ${position}`}
        />
      ))}

      <div className="relative z-20">
        <Navbar />
      </div>

      <div className="about-hero-content flex flex-1 items-center justify-center px-6 pb-24 text-center">
        <div className="about-hero-stack">
          <p className="about-hero-kicker m-0 mb-6 text-[14px] uppercase tracking-[.5em] text-[#d6ae67] max-[620px]:text-[10px] max-[620px]:tracking-[.32em]">
            {hero.kicker}
          </p>
          <div className="[perspective:900px]">
            <h1
              className={`about-hero-title ${gilded} m-0 font-cinzel text-[clamp(56px,11vw,168px)] font-bold leading-[0.95] tracking-[.03em]`}
            >
              {hero.title}
            </h1>
          </div>
          <Ornament className="mx-auto" />
          <p className="about-hero-tagline mx-auto mb-0 mt-6 max-w-[620px] text-[clamp(16px,1.8vw,23px)] italic leading-[1.5] text-[#f4ddbe]/90">
            {hero.tagline}
          </p>
        </div>
      </div>

      <div
        className="about-hero-cue absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center"
        aria-hidden="true"
      >
        <span className="block h-14 w-px overflow-hidden bg-[#d6ae67]/20">
          <span className="about-hero-cue-line block h-full w-full bg-[#f5cf6e]" />
        </span>
      </div>
    </section>
  );
}

// ----------------------------------------------------------------------
// Rune ribbon
// ----------------------------------------------------------------------

function Band({ reverse, tone }) {
  // Two copies of the words so a -50% shift loops seamlessly
  const words = [...marqueeWords, ...marqueeWords];
  return (
    <div
      className={`about-band relative flex overflow-hidden border-y border-[#965d19]/80 py-4 shadow-[0_10px_30px_rgb(0_0_0/0.45)] max-[620px]:py-2.5 ${tone}`}
    >
      <div
        className="about-band-track flex shrink-0 items-center whitespace-nowrap will-change-transform"
        data-reverse={reverse}
      >
        {[0, 1].map((copy) => (
          <div
            key={copy}
            className="flex shrink-0 items-center"
            aria-hidden={copy === 1}
          >
            {words.map((word, index) => (
              <span
                key={`${word}-${index}`}
                className="flex items-center font-cinzel text-[clamp(18px,2.6vw,34px)] font-bold uppercase tracking-[.18em]"
              >
                <span className="px-8 max-[620px]:px-4">{word}</span>
                <span className="text-[0.6em] opacity-70">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function RuneRibbon() {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const loops = gsap.utils.toArray(".about-band-track").map((track) => {
        const reverse = track.dataset.reverse === "true";
        const loop = gsap.fromTo(
          track,
          { xPercent: reverse ? -50 : 0 },
          {
            xPercent: reverse ? 0 : -50,
            duration: 40,
            ease: "none",
            repeat: -1,
          },
        );
        // Start deep into the repeat so a negative timeScale has room to run
        return loop.totalTime(loop.duration() * 200);
      });

      // Scroll velocity kicks the bands forward (or backward), then they coast
      // back to cruising speed.
      let direction = 1;
      ScrollTrigger.create({
        trigger: rootRef.current,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          direction = self.direction;
          const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 220, 10);
          loops.forEach((loop) =>
            gsap.to(loop, {
              timeScale: boost * direction,
              duration: 0.2,
              overwrite: true,
            }),
          );
          gsap.to(loops, {
            timeScale: direction,
            duration: 1.4,
            delay: 0.2,
            ease: "power2.out",
            overwrite: false,
          });
        },
      });

      gsap.from(".about-band", {
        scaleX: 0.6,
        opacity: 0,
        duration: 1.2,
        ease: "expo.out",
        stagger: 0.12,
        scrollTrigger: { trigger: rootRef.current, start: "top 85%" },
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <div
      ref={rootRef}
      className="relative z-10 -my-6 overflow-hidden py-16 max-[620px]:py-10"
      aria-label={marqueeWords.join(", ")}
      role="img"
    >
      <div className="-rotate-[3deg] scale-x-[1.05]">
        <Band tone={parchment} reverse={false} />
      </div>
      <div className="-mt-3 rotate-[2deg] scale-x-[1.05]">
        <Band tone="bg-[#170b04] text-[#d6ae67]" reverse />
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// Chapters
// ----------------------------------------------------------------------

// Desktop: the stage pins and each chapter's art wipes up over the last one
// while the parchment copy swaps. Mobile / reduced motion: chapters stack.
function ChapterScroll() {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef);

    mm.add(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
      () => {
        const articles = gsap.utils.toArray(".about-chapter");
        const part = (article, cls) => article.querySelector(cls);
        const later = articles.slice(1);
        gsap.set(
          later.map((a) => part(a, ".about-chapter-figure")),
          { clipPath: "inset(100% 0% 0% 0%)" },
        );
        gsap.set(
          later.map((a) => part(a, ".about-chapter-copy")),
          { autoAlpha: 0, y: 90 },
        );

        // First chapter arrives before the pin engages. It animates the outer
        // `-enter` wrapper so it never shares a property with the scrubbed swap
        // below; otherwise the swap can record the text mid-entrance as hidden
        // and leave chapter I blank (e.g. after a reload partway down the page).
        gsap
          .timeline({
            scrollTrigger: {
              trigger: ".about-chapter-stage",
              start: "top 80%",
            },
          })
          .fromTo(
            part(articles[0], ".about-chapter-figure"),
            { clipPath: "inset(0% 100% 0% 0%)" },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              duration: 1.4,
              ease: "expo.inOut",
            },
          )
          .from(
            part(articles[0], ".about-chapter-enter"),
            { x: 80, autoAlpha: 0, duration: 1.1, ease: "expo.out" },
            "-=0.7",
          );

        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: ".about-chapter-stage",
            start: "top top",
            end: `+=${articles.length * 100}%`,
            pin: true,
            scrub: 1,
          },
        });
        later.forEach((article, index) => {
          const prev = articles[index];
          // Explicit from-values so the swap never inherits a mid-animation state
          tl.fromTo(
            part(prev, ".about-chapter-copy"),
            { autoAlpha: 1, y: 0, rotate: 0 },
            {
              autoAlpha: 0,
              y: -90,
              rotate: -2,
              duration: 1,
              immediateRender: false,
            },
          )
            // Explicit start: GSAP can't interpolate from the computed `filter: none`
            .fromTo(
              part(prev, ".about-chapter-img"),
              { filter: "brightness(1) sepia(0)" },
              {
                scale: 1.25,
                filter: "brightness(0.35) sepia(0.6)",
                duration: 1.6,
              },
              "<",
            )
            .to(
              part(article, ".about-chapter-figure"),
              { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6 },
              "<",
            )
            .fromTo(
              part(article, ".about-chapter-img"),
              { scale: 1.35 },
              { scale: 1, duration: 1.6 },
              "<",
            )
            .fromTo(
              part(article, ".about-chapter-copy"),
              { autoAlpha: 0, y: 90 },
              { autoAlpha: 1, y: 0, duration: 1, immediateRender: false },
              "<0.6",
            );
        });
        tl.to({}, { duration: 0.5 });
        tl.fromTo(
          ".about-chapter-progress",
          { scaleY: 1 / articles.length },
          { scaleY: 1, ease: "none", duration: tl.duration() },
          0,
        );
      },
    );

    mm.add(
      "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
      () => {
        gsap.utils.toArray(".about-chapter").forEach((article) => {
          gsap
            .timeline({ scrollTrigger: { trigger: article, start: "top 82%" } })
            .fromTo(
              article.querySelector(".about-chapter-figure"),
              { clipPath: "inset(100% 0% 0% 0%)" },
              {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 1.2,
                ease: "expo.inOut",
              },
            )
            .from(
              article.querySelector(".about-chapter-img"),
              { scale: 1.3, duration: 1.6, ease: "expo.out" },
              "<",
            )
            .from(
              article.querySelector(".about-chapter-enter"),
              { y: 50, autoAlpha: 0, duration: 0.9, ease: "expo.out" },
              "-=0.8",
            );
        });
      },
    );

    return () => mm.revert();
  }, []);

  return (
    <section ref={rootRef} className="relative px-10 max-[620px]:px-4">
      <div className="about-chapter-stage relative mx-auto max-w-[1320px] motion-safe:lg:h-svh">
        <div
          className="absolute -left-2 top-1/2 hidden h-56 w-px -translate-y-1/2 bg-[#d6ae67]/20 motion-safe:lg:block"
          aria-hidden="true"
        >
          <span className="about-chapter-progress block h-full w-full origin-top bg-[#f5cf6e] shadow-[0_0_12px_#ff9a3d]" />
        </div>

        {/* Absolute siblings stack in DOM order, so later chapters sit on top */}
        {chapters.map((chapter) => (
          <article
            key={chapter.title}
            className="about-chapter grid items-center gap-14 py-14 max-[620px]:gap-8 max-[620px]:py-8 lg:grid-cols-[1.1fr_1fr] motion-safe:lg:absolute motion-safe:lg:inset-0 motion-safe:lg:py-0"
          >
            <figure className="about-chapter-figure relative m-0 aspect-[4/3] overflow-hidden rounded-[4px] border border-[#965d19] bg-[#170b04] shadow-[0_30px_60px_rgb(0_0_0/0.55)]">
              <img
                src={img(chapter.image)}
                alt={chapter.imageAlt}
                loading="lazy"
                className="about-chapter-img h-full w-full object-cover"
              />
              <div
                className="pointer-events-none absolute inset-3 border border-[#d6ae67]/40"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgb(13_7_3/0.7),transparent_45%)]"
                aria-hidden="true"
              />
              <span
                className="absolute bottom-5 left-7 font-cinzel text-[clamp(56px,7vw,110px)] font-bold leading-none text-[#f5cf6e]/85 [text-shadow:0_4px_30px_rgb(0_0_0/0.8)]"
                aria-hidden="true"
              >
                {chapter.numeral}
              </span>
            </figure>

            <div className="about-chapter-enter">
              <div
                className="about-chapter-copy relative pb-[11%] pl-[13%] pr-[7%] pt-[11%] text-[#170b04] drop-shadow-[0_20px_30px_rgb(0_0_0/0.5)]"
                style={scrollLeftArt}
              >
                <p className="m-0 mb-3 text-[12px] uppercase tracking-[.4em] text-[#965d19]">
                  Chapter {chapter.numeral}
                </p>
                <h3 className="m-0 mb-6 font-cinzel text-[clamp(26px,3vw,42px)] font-bold leading-[1.1]">
                  {chapter.title}
                </h3>
                <p className="m-0 text-[clamp(15px,1.45vw,20px)] leading-[1.65]">
                  {chapter.body}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

// ----------------------------------------------------------------------
// Team: core team, then organising teams
// ----------------------------------------------------------------------

const memberTeams = {
  Abhiraj: "Web Dev",
  Abhiram: "Web Dev",
  Sasha: "Web Dev",
  Sarah: "Web Dev",
  Advait: "Web Dev",
  "Advait Saxena": "Web Dev",
  Viraj: "Web Dev",
  Sumeet: "Web Dev",
  Nishant: "Web Dev",
  Prasang: "Web Dev",
  Neelesh: "Web Dev",
  Medhavi: "Story",
  Shlok: "Story",
  Naman: "Story",
  Arunangshu: "Story",
  Vidhi: "Story",
  Shoumik: "Story",
  Harshita: "Story",
  Samyak: "Design",
  Trisha: "Design",
  Malishka: "Design",
  Aparajaya: "Design",
  Jaswanth: "Design",
  "Jaideep Karamuchi": "Web Dev",
};

const toItems = (members) =>
  members.map((member) => ({
    ...member,
    title: member.name,
    line: member.fact,
    ambient: member.photo || undefined,
  }));

const coreItems = toItems(team.core);
const organisingGroups = ["Web Dev", "Story", "Design"].map((name) => ({
  name,
  items: toItems(
    team.organising.filter((member) => memberTeams[member.name] === name),
  ),
}));
const [webDevGroup, ...smallerOrganisingGroups] = organisingGroups;

function initials(name) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function MemberMedia({ member }) {
  if (member.photo) {
    return (
      <img
        src={member.photo}
        alt={member.name}
        draggable="false"
        loading="lazy"
        className="h-full w-full object-cover"
      />
    );
  }
  // Monogram card until a photo is added
  return (
    <div
      className="grid h-full w-full place-items-center bg-[radial-gradient(ellipse_at_50%_35%,rgb(150_93_25/0.35),transparent_65%),linear-gradient(160deg,#3f2a18,#170b04)]"
      aria-hidden="true"
    >
      <div className="grid h-28 w-28 rotate-45 place-items-center border border-[#d6ae67]/60 max-[620px]:h-20 max-[620px]:w-20">
        <span className="-rotate-45 font-cinzel text-[36px] font-bold text-[#f5cf6e] max-[620px]:text-[26px]">
          {initials(member.name)}
        </span>
      </div>
    </div>
  );
}

// Smaller portrait cards and tighter section spacing keep the team area compact
const memberCard = {
  noun: "team member",
  renderMedia: (member) => <MemberMedia member={member} />,
  frameClass: "aspect-[3/4]",
  slideClass:
    "w-[clamp(180px,20vw,280px)] max-[699px]:w-[clamp(170px,50vw,280px)]",
  stageClass:
    "h-[calc(clamp(240px,26.67vw,373px)+100px)] max-[699px]:h-[calc(clamp(227px,66.67vw,373px)+60px)]",
  sectionClass: "py-12 max-[620px]:py-8",
  headingClassName: "!mb-8 max-[620px]:!mb-6",
  autoplayMs: 3500,
  spread: [0.92, 0.86],
};

// Core team first, followed by Web Dev, Story and Design organising carousels
function TeamCarousel() {
  return (
    <>
      <Coverflow
        {...memberCard}
        items={coreItems}
        kicker="The Keepers"
        title="Core Team"
        intro="The people working tirelessly to craft unforgettable experiences and challenging adventures for every participant."
        label="Core Team"
      />
      <section aria-label="Organising Committee" className="relative">
        <SectionHeading
          title="Organising Committee"
          className="!mb-0 px-10 pt-8 max-[620px]:px-4 max-[620px]:pt-6"
        />
        <Coverflow
          {...memberCard}
          sectionClass="pt-4 pb-8 max-[620px]:pt-2 max-[620px]:pb-6"
          headingTitleSizeClassName="text-[clamp(24px,3.6vw,48px)]"
          items={webDevGroup.items}
          title={webDevGroup.name}
          label={`Organising Committee: ${webDevGroup.name}`}
        />
        <div className="grid grid-cols-1 gap-x-6 lg:grid-cols-2">
          {smallerOrganisingGroups.map(({ name, items }) => (
            <Coverflow
              key={name}
              {...memberCard}
              sectionClass="pt-4 pb-8 max-[620px]:pt-2 max-[620px]:pb-6"
              headingTitleSizeClassName="text-[clamp(24px,3.6vw,48px)]"
              items={items}
              title={name}
              label={`Organising Committee: ${name}`}
            />
          ))}
        </div>
      </section>
    </>
  );
}

// ----------------------------------------------------------------------
// Realms
// ----------------------------------------------------------------------

const realmItems = realms.map((realm) => ({
  ...realm,
  title: realm.name,
  ambient: img(realm.image, 240),
}));

function RealmCarousel() {
  return (
    <Coverflow
      items={realmItems}
      kicker="The World"
      title="Realms of the Opus"
      intro="Glimpses of the places your choices will carry you — drag, swipe, or use the arrows to wander."
      label="Realms of the Opus"
      noun="realm"
      renderMedia={(realm) => (
        <img
          src={img(realm.image, 1100)}
          alt={realm.name}
          draggable="false"
          loading="lazy"
          className="h-full w-full object-cover"
        />
      )}
      // Landscape 16:10 slides; stage height = slide height + reflection room
      frameClass="aspect-[16/10]"
      slideClass="w-[clamp(240px,46vw,640px)] max-[699px]:w-[clamp(240px,74vw,640px)]"
      stageClass="h-[calc(clamp(150px,28.75vw,400px)+140px)] max-[699px]:h-[calc(clamp(150px,46.25vw,400px)+70px)]"
      spread={[0.66, 0.82]}
    />
  );
}

// ----------------------------------------------------------------------
// Phase journey
// ----------------------------------------------------------------------

// Desktop: vertical scroll drives a pinned horizontal track. Mobile and
// reduced motion: a native swipe row with scroll snapping.
function PhaseJourney() {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef);
    mm.add(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
      () => {
        const track = rootRef.current.querySelector(".about-journey-track");
        const distance = () => track.scrollWidth - window.innerWidth;
        const scrollTrigger = {
          trigger: ".about-journey-pin",
          start: "top top",
          end: () => `+=${distance()}`,
          scrub: 1,
          invalidateOnRefresh: true,
        };
        const slide = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: { ...scrollTrigger, pin: true },
        });
        // Nodes light from the same progress that fills the thread
        const nodes = gsap.utils.toArray(".about-journey-node");
        gsap.fromTo(
          ".about-journey-progress",
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              ...scrollTrigger,
              onUpdate: ({ progress }) =>
                nodes.forEach((node, index) => {
                  node.classList.toggle(
                    "is-lit",
                    progress >= index / (nodes.length - 1) - 0.02,
                  );
                }),
            },
          },
        );

        gsap.utils.toArray(".about-phase").forEach((card) => {
          const inTrack = { trigger: card, containerAnimation: slide };
          const art = card.querySelector(".about-phase-img");
          if (art) {
            gsap.fromTo(
              art,
              { xPercent: -9 },
              {
                xPercent: 9,
                ease: "none",
                scrollTrigger: {
                  ...inTrack,
                  start: "left right",
                  end: "right left",
                  scrub: true,
                },
              },
            );
          }
          gsap.from(card.querySelectorAll(".about-phase-copy > *"), {
            y: 50,
            opacity: 0,
            stagger: 0.08,
            duration: 0.9,
            ease: "expo.out",
            scrollTrigger: { ...inTrack, start: "left 70%" },
          });
        });
      },
    );
    return () => mm.revert();
  }, []);

  return (
    <section ref={rootRef} className="relative overflow-hidden">
      <div className="about-journey-pin relative flex flex-col justify-center py-24 max-[620px]:py-16 motion-safe:lg:h-svh motion-safe:lg:py-0">
        <div className="px-10 max-[620px]:px-4">
          <SectionHeading kicker="The Journey" title="Three Phases, One Fate" />
        </div>

        <div className="about-journey-track flex snap-x snap-mandatory gap-10 overflow-x-auto px-10 pb-4 [scrollbar-width:none] max-[620px]:gap-4 max-[620px]:px-4 motion-safe:lg:w-max motion-safe:lg:overflow-visible motion-safe:lg:pr-[12vw]">
          {phases.map((phase) => (
            <article
              key={phase.title}
              className="about-phase relative h-[min(66svh,520px)] w-[82vw] shrink-0 snap-center overflow-hidden rounded-[6px] border border-[#965d19] bg-[#170b04] shadow-[0_30px_60px_rgb(0_0_0/0.5)] lg:aspect-[16/10] lg:h-[min(58svh,540px)] lg:w-auto"
            >
              <img
                src={img(phase.image, 1300)}
                alt=""
                loading="lazy"
                className="about-phase-img absolute inset-y-0 -left-[10%] h-full w-[120%] max-w-none object-cover"
              />
              <div
                className="absolute inset-0 bg-[linear-gradient(0deg,rgb(13_7_3/0.92)_0%,rgb(13_7_3/0.35)_45%,transparent_70%)]"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-3 border border-[#d6ae67]/35"
                aria-hidden="true"
              />
              <span
                className="absolute right-8 top-4 font-cinzel text-[clamp(80px,10vw,160px)] font-bold leading-none text-[#f5cf6e]/20"
                aria-hidden="true"
              >
                {phase.numeral}
              </span>
              <div className="about-phase-copy absolute inset-x-0 bottom-0 p-10 max-[620px]:p-6">
                <p className="m-0 mb-2 text-[12px] uppercase tracking-[.45em] text-[#d6ae67]">
                  Phase {phase.numeral}
                </p>
                <h3
                  className={`${gilded} m-0 mb-3 font-cinzel text-[clamp(26px,3.2vw,46px)] font-bold leading-[1.05]`}
                >
                  {phase.title}
                </h3>
                <p className="m-0 max-w-[520px] text-[clamp(14px,1.35vw,19px)] leading-[1.55] text-[#f4ddbe]/90">
                  {phase.text}
                </p>
              </div>
            </article>
          ))}

          <article className="about-phase relative flex h-[min(66svh,520px)] w-[70vw] shrink-0 snap-center flex-col items-center justify-center px-[24%] text-center text-[#170b04] lg:h-[min(58svh,540px)] lg:w-[min(30vw,420px)]">
            {/* The horizontal scroll art turned upright (rollers top and bottom): its width
                and height are the card's height and width, swapped. */}
            <img
              src={scrollImage}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute left-1/2 top-1/2 h-[70vw] w-[min(66svh,520px)] max-w-none lg:h-[min(30vw,420px)] lg:w-[min(58svh,540px)] -translate-x-1/2 -translate-y-1/2 rotate-90 select-none drop-shadow-[0_30px_40px_rgb(0_0_0/0.5)]"
            />
            <div className="about-phase-copy relative">
              <Hourglass
                className="mx-auto mb-5 h-12 w-12 animate-pulse text-[#965d19] motion-reduce:animate-none"
                strokeWidth={1.3}
                aria-hidden="true"
              />
              <h3 className="m-0 mb-3 font-cinzel text-[clamp(24px,2.4vw,34px)] font-bold">
                To be continued…
              </h3>
              <p className="m-0 text-[clamp(14px,1.2vw,17px)] italic leading-[1.5]">
                The rest of the story is yours to write.
              </p>
            </div>
          </article>
        </div>

        <div
          className="relative mx-auto mt-12 hidden w-[min(560px,70vw)] items-center justify-between motion-safe:lg:flex"
          aria-hidden="true"
        >
          <span className="absolute inset-x-0 top-1/2 h-px bg-[#d6ae67]/20" />
          <span className="about-journey-progress absolute inset-x-0 top-1/2 h-px origin-left bg-[#f5cf6e]" />
          {phases.map((phase) => (
            <span
              key={phase.title}
              className="about-journey-node relative h-3 w-3 rotate-45 border border-[#f5cf6e] bg-[#170b04] transition-[background-color,box-shadow,scale] duration-500 [&.is-lit]:scale-140 [&.is-lit]:bg-[#f5cf6e] [&.is-lit]:shadow-[0_0_18px_#ff9a3d]"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// ----------------------------------------------------------------------
// Page
// ----------------------------------------------------------------------

export default function AboutUs() {
  const rootRef = useRef(null);

  // Sections own their animations; this effect runs after theirs (parents
  // commit last) and adds the progress thread, heading reveals and sheen.
  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // GSAP owns the thread's scale; a Tailwind scale-x class would set the
      // separate CSS `scale` property and stack with this transform.
      gsap.fromTo(
        ".about-progress",
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.3,
          },
        },
      );

      gsap.utils.toArray(".about-reveal").forEach((block) => {
        const tl = gsap
          .timeline({ scrollTrigger: { trigger: block, start: "top 85%" } })
          .from(block.children, {
            y: 46,
            opacity: 0,
            duration: 1,
            stagger: 0.1,
            ease: "expo.out",
          });
        const rules = block.querySelectorAll(".about-draw");
        if (rules.length)
          tl.from(
            rules,
            {
              scaleX: 0,
              transformOrigin: "50% 50%",
              duration: 1,
              ease: "power2.inOut",
            },
            0.2,
          );
      });

      // Slow light sweep across every gilded heading
      gsap.fromTo(
        ".about-gilded",
        { backgroundPosition: "100% 0%" },
        {
          backgroundPosition: "-150% 0%",
          duration: 7,
          ease: "none",
          repeat: -1,
        },
      );
    });

    // Web fonts change heading heights; re-measure the pinned sections once
    // they land so pin spacing and trigger points line up.
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (cancelled) return;
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      mm.revert();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="min-h-screen overflow-x-clip bg-[#2b1708] bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgb(150_93_25/0.18),transparent_70%)] font-serif text-[#f4ddbe]"
    >
      {/* Static film grain; fixed so it never repaints on scroll */}
      <svg
        className="pointer-events-none fixed inset-0 z-[60] h-full w-full opacity-[0.09] mix-blend-overlay"
        aria-hidden="true"
      >
        <filter id="about-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#about-grain)" />
      </svg>
      <div
        className="fixed inset-x-0 top-0 z-[70] h-[3px] bg-[#170b04]/40 motion-reduce:hidden"
        aria-hidden="true"
      >
        <div className="about-progress h-full origin-left bg-[linear-gradient(90deg,#965d19,#f5cf6e,#ff9a3d)] shadow-[0_0_10px_#ff9a3d]" />
      </div>

      <AboutHero />
      <main>
        <RuneRibbon />
        <ChapterScroll />
        <TeamCarousel />
        <RealmCarousel />
        <PhaseJourney />
      </main>
    </div>
  );
}
