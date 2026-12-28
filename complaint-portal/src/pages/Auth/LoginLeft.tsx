import { useEffect, useState, useSyncExternalStore } from "react";
import type { IconType } from "react-icons";
import {
  IoWaterOutline,
  IoShieldCheckmarkOutline,
  IoHeadsetOutline,
} from "react-icons/io5";

import Logo from "../../assets/NkanaLogo.png";
import slide1 from "../../assets/slide45.jfif";
import slide2 from "../../assets/slide2.jpg";
import slide3 from "../../assets/slide3.jfif";

const SLIDE_INTERVAL_MS = 5500;

type Slide = {
  image: string;
  title: string;
  badge: string;
  Icon: IconType;
  message: string;
};

const slides: Slide[] = [
  {
    image: slide1,
    title: "Reliable Water Services",
    badge: "Service Excellence",
    Icon: IoWaterOutline,
    message:
      "Supporting reliable water supply through efficient complaint reporting, tracking and resolution.",
  },
  {
    image: slide2,
    title: "Faster Complaint Resolution",
    badge: "Efficient Operations",
    Icon: IoShieldCheckmarkOutline,
    message:
      "A centralised platform that helps our teams receive, assign, investigate and resolve customer complaints.",
  },
  {
    image: slide3,
    title: "Better Customer Support",
    badge: "Customer First",
    Icon: IoHeadsetOutline,
    message:
      "Keeping customers informed throughout the complaint process while strengthening communication between departments.",
  },
];

const highlights = [
  { Icon: IoWaterOutline, label: "Water Services" },
  { Icon: IoShieldCheckmarkOutline, label: "Accountability" },
  { Icon: IoHeadsetOutline, label: "Customer Care" },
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
      className="relative hidden min-h-screen w-1/2 flex-col overflow-hidden bg-[#082B46] text-white md:flex"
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

        <div className="absolute inset-0 bg-gradient-to-t from-[#031C30]/95 via-[#082B46]/55 to-[#082B46]/20" />
      </div>

      {/* Content sits in normal flow so header, copy and footer can never overlap */}
      <div className="relative z-10 flex min-h-screen flex-1 flex-col justify-between px-10 py-8 lg:px-12">
        {/* Branding */}
        <header className="flex items-center gap-3">
          <img
            src={Logo}
            alt="Nkana Water logo"
            className="h-12 w-12 object-contain"
          />

          <div>
            <p className="text-sm font-extrabold tracking-[0.15em]">
              NKANA WATER
            </p>
            <p className="mt-1 text-[11px] tracking-[0.2em] text-[#8ED8E9]">
              DIGITAL SERVICES
            </p>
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
                  <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#8ED8E9]/30 bg-[#159BB4]/20 px-4 py-2 text-xs font-medium text-[#D6F5FA] backdrop-blur-sm">
                    <slide.Icon size={15} aria-hidden="true" />
                    <span>{slide.badge}</span>
                  </div>

                  <h1 className="mb-4 max-w-[500px] text-3xl font-bold leading-tight tracking-tight lg:text-4xl xl:text-[42px]">
                    {slide.title}
                  </h1>

                  <p className="max-w-[470px] text-sm leading-7 text-white/85 lg:text-base">
                    {slide.message}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Highlights */}
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
            {highlights.map(({ Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2 text-xs text-white/90"
              >
                <Icon size={19} className="text-[#8ED8E9]" aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>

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
        <footer className="text-[11px] tracking-wider text-white/70">
          EMPLOYEE MANAGEMENT PORTAL
        </footer>
      </div>
    </section>
  );
}

export default LoginLeft;