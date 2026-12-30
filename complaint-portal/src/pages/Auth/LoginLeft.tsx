import { useEffect, useState, useSyncExternalStore } from "react";

import Logo from "../../assets/NkanaLogo.png";
import slide1 from "../../assets/slide45.jfif";
import slide2 from "../../assets/slide2.jpg";
import slide3 from "../../assets/slide3.jfif";

const SLIDE_INTERVAL_MS = 5500;

type Slide = {
  image: string;
  title: string;
  message: string;
};

const slides: Slide[] = [
  {
    image: slide1,
    title: "Reliable water services",
    message:
      "Supporting reliable water supply through efficient complaint reporting, tracking and resolution.",
  },
  {
    image: slide2,
    title: "Faster complaint resolution",
    message:
      "A centralised platform that helps our teams receive, assign, investigate and resolve customer complaints.",
  },
  {
    image: slide3,
    title: "Better customer support",
    message:
      "Keeping customers informed throughout the complaint process while strengthening communication between departments.",
  },
];

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

const subscribeToReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const getReducedMotionSnapshot = () =>
  window.matchMedia(reducedMotionQuery).matches;

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    () => true,
  );
}

function LoginLeft() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const autoPlay = !paused && !reducedMotion;

  // Auto-advance. Re-arms whenever the slide changes, so a manual click
  // automatically restarts the countdown instead of racing a stale timer.
  useEffect(() => {
    if (!autoPlay) return;

    const timer = window.setTimeout(() => {
      setCurrent((previous) => (previous + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [current, autoPlay]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Nkana Water highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative hidden min-h-screen w-[54%] flex-col overflow-hidden bg-[#071F52] text-white md:flex"
    >
      {/* Background images: all stacked, cross-faded, so there is never a blank frame */}
      <div className="absolute inset-0" aria-hidden="true">
        {slides.map((slide, index) => (
          <img
            key={slide.image}
            src={slide.image}
            alt=""
            draggable={false}
            loading={index === 0 ? "eager" : "lazy"}
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
              index === current ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}

        <div className="absolute inset-0 bg-gradient-to-t from-[#071F52] via-[#0B3B9C]/55 to-[#071F52]/45" />
      </div>

      {/* The edge next to the form is a slow wave */}
      <svg className="wave-edge w-14" viewBox="0 0 60 1600" preserveAspectRatio="none" aria-hidden="true">
        <path d="M60 0 H34 Q-4 100 34 200 T34 400 T34 600 T34 800 T34 1000 T34 1200 T34 1400 T34 1600 H60Z" fill="#17A6C4" opacity="0.55" />
        <path d="M60 0 H46 Q20 100 46 200 T46 400 T46 600 T46 800 T46 1000 T46 1200 T46 1400 T46 1600 H60Z" fill="#fff" />
      </svg>

      {/* Content sits in normal flow so header, copy and footer can never overlap */}
      <div className="relative z-10 flex min-h-screen flex-1 flex-col justify-between px-10 py-8 lg:px-12">
        {/* Branding */}
        <header className="flex items-center gap-3">
          <img
            src={Logo}
            alt="Nkana Water logo"
            className="h-16 w-16 rounded-full bg-white object-contain p-0.5"
          />

          <div>
            <p className="font-display text-xl font-extrabold leading-tight">Nkana Water</p>
            <p className="text-sm text-[#BFE9F2]">Supply and Sanitation Company</p>
          </div>
        </header>

        {/* Slide copy and controls */}
        <div>
          {/* Every slide shares one grid cell, so the block keeps a stable height */}
          <div
            className="grid"
            aria-live={autoPlay ? "off" : "polite"}
            aria-atomic="true"
          >
            {slides.map((slide, index) => {
              const active = index === current;

              return (
                <div
                  key={slide.title}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${slides.length}`}
                  aria-hidden={!active}
                  className={`col-start-1 row-start-1 transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
                    active ? "opacity-100" : "pointer-events-none opacity-0"
                  }`}
                >
                  <h1 className="mb-4 max-w-[560px] text-4xl font-extrabold leading-[1.05] tracking-tight lg:text-5xl xl:text-[60px]">
                    {slide.title}
                  </h1>

                  <p className="max-w-[470px] text-sm leading-7 text-white/85 lg:text-base">
                    {slide.message}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Slide indicators: visible dot stays small, tap target is 24px */}
          <div className="mt-8 flex items-center">
            {slides.map((slide, index) => {
              const active = index === current;

              return (
                <button
                  key={slide.title}
                  type="button"
                  aria-label={`Go to slide ${index + 1}: ${slide.title}`}
                  aria-current={active ? "true" : undefined}
                  onClick={() => setCurrent(index)}
                  className="group flex h-6 items-center px-1 focus-visible:outline-none"
                >
                  <span
                    className={`block h-2 rounded-full transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-[#8ED8E9] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#082B46] ${
                      active
                        ? "w-8 bg-[#8ED8E9]"
                        : "w-2 bg-white/40 group-hover:bg-white/70"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <footer className="text-sm text-white/80">
          Staff complaint portal
        </footer>
      </div>
    </section>
  );
}

export default LoginLeft;