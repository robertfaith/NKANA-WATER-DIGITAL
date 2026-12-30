// Moving water. The shape repeats every 720 units, so sliding it by half never shows a join.
const path = (height: number, middle: number, size: number) => {
  let d = `M0 ${middle}`;
  for (let x = 0; x < 1440; x += 360) {
    const s = (x / 360) % 2 ? size : -size;
    d += ` Q${x + 180} ${middle + s} ${x + 360} ${middle}`;
  }
  return `${d} V${height} H0 Z`;
};

function Waves({ height = 56, floor }: { height?: number; floor?: string }) {
  return (
    <div aria-hidden="true">
      {[
        { fill: "#17a6c4", opacity: 0.35, size: 34, seconds: 19 },
        { fill: "#6fd0e2", opacity: 0.28, size: 24, seconds: 13 },
        ...(floor ? [{ fill: floor, opacity: 1, size: 16, seconds: 26 }] : []),
      ].map(({ fill, opacity, size, seconds }, index) => (
        <svg
          key={index}
          className="wave"
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          style={{ height: height * (index === 2 ? 0.45 : 1), animationDuration: `${seconds}s` }}
        >
          <path d={path(60, 32, size)} fill={fill} opacity={opacity} />
        </svg>
      ))}
    </div>
  );
}

export default Waves;
