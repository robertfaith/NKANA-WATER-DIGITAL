import Logo from "../../assets/NkanaLogo.png";
import waterImage from "../../assets/loading-water.jpg";
import "./LoadingScreen.css";

interface LoadingScreenProps {
  message?: string;
  /** True blurs the page behind it instead of covering it with the water picture. */
  overlay?: boolean;
}

const bubbles = [
  { left: "8%", size: 22, seconds: 7, delay: -1 },
  { left: "19%", size: 12, seconds: 5.5, delay: -3.2 },
  { left: "31%", size: 30, seconds: 8.5, delay: -5 },
  { left: "44%", size: 14, seconds: 6, delay: -2 },
  { left: "57%", size: 20, seconds: 7.5, delay: -6.1 },
  { left: "69%", size: 11, seconds: 5, delay: -0.6 },
  { left: "80%", size: 28, seconds: 9, delay: -3.8 },
  { left: "91%", size: 16, seconds: 6.5, delay: -4.6 },
];

// Two identical halves, so sliding by half its width loops without a jump
const wavePath =
  "M0 60 C 180 10 420 110 600 60 S 1020 10 1200 60 S 1620 110 1800 60 S 2220 10 2400 60 V 120 H 0 Z";
const waves = [
  { color: "rgb(21 155 180 / 0.35)", seconds: 11, height: 120 },
  { color: "rgb(11 94 215 / 0.35)", seconds: 7, height: 88 },
  { color: "rgb(10 61 145 / 0.55)", seconds: 5, height: 56 },
];

function LoadingScreen({ message = "Loading", overlay = false }: LoadingScreenProps) {
  return (
    <div role="status" className={`loading-screen ${overlay ? "loading-overlay" : ""}`}>
      {!overlay && (
        <div className="loading-photo" style={{ backgroundImage: `url(${waterImage})` }} aria-hidden="true" />
      )}
      <div className="loading-veil" aria-hidden="true" />

      <div aria-hidden="true">
        {bubbles.map(({ left, size, seconds, delay }) => (
          <span
            key={left}
            className="loading-bubble"
            style={{
              left,
              width: size,
              height: size,
              animationDuration: `${seconds}s`,
              animationDelay: `${delay}s`,
            }}
          />
        ))}
        {waves.map(({ color, seconds, height }) => (
          <svg
            key={seconds}
            className="loading-wave"
            viewBox="0 0 2400 120"
            preserveAspectRatio="none"
            style={{ height, animationDuration: `${seconds}s` }}
          >
            <path d={wavePath} fill={color} />
          </svg>
        ))}
      </div>

      <div className="loading-stage" aria-hidden="true">
        {[0, 0.9, 1.8].map((delay) => (
          <span key={delay} className="loading-ring" style={{ animationDelay: `${delay}s` }} />
        ))}
        <span className="loading-arc" />
        <span className="loading-logo">
          <img src={Logo} alt="" />
        </span>
      </div>

      <p className="loading-text">
        {message}
        <span className="loading-dots" aria-hidden="true">
          {[0, 0.15, 0.3].map((delay) => (
            <span key={delay} style={{ animationDelay: `${delay}s` }}>
              .
            </span>
          ))}
        </span>
      </p>
    </div>
  );
}

export default LoadingScreen;
