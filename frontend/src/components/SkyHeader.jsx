import { useEffect } from "react";

const SKIES = {
  morning: { colors: ["#1553C0", "#2270DA", "#FFC2A1"], disc: "#FFD84D" },
  afternoon: { colors: ["#0B5FC4", "#0F74C8", "#3FB4E0"], disc: "#FFE066" },
  evening: { colors: ["#35247A", "#8E3A8C", "#FF7F57"], disc: "#FFB454" },
  night: { colors: ["#0D1338", "#232C80", "#5B4BC4"], disc: "#F3EFD9" },
};

const STARS = [[8, 22], [21, 62], [34, 12], [47, 46], [58, 20], [66, 74], [79, 58], [91, 30], [14, 84], [52, 88]];

function skyFor(hour) {
  if (hour < 5 || hour >= 21) return "night";
  if (hour < 12) return "morning";
  return hour < 17 ? "afternoon" : "evening";
}

function Cloud({ className, style }) {
  return (
    <svg viewBox="0 0 120 46" className={`absolute fill-white ${className}`} style={style}>
      <path d="M22 46a18 18 0 0 1-2-35.900A26 26 0 0 1 68 13a20 20 0 0 1 28 9 12.500 12.500 0 0 1 4 24z" />
    </svg>
  );
}

/** Top of every page: the sky outside right now, with the sun or moon where it should be. */
export default function SkyHeader({ now, compact, children }) {
  const hour = now.getHours() + now.getMinutes() / 60;
  const name = skyFor(hour);
  const { colors, disc } = SKIES[name];
  const isNight = name === "night";
  // 0 at the horizon, 1 at the top of the sky
  const height = isNight ? 0.75 : Math.max(0, Math.sin((Math.PI * (hour - 5)) / 16));

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", colors[0]);
  }, [colors]);

  return (
    <header
      className="safe-top relative overflow-hidden rounded-b-[32px] text-white"
      style={{ background: `linear-gradient(178deg, ${colors[0]}, ${colors[1]} 65%, ${colors[2]} 130%)` }}
    >
      <div aria-hidden="true" className="absolute inset-0 mx-auto max-w-md">
        {isNight && STARS.map(([x, y], i) => (
          <span key={x} className="twinkle absolute h-[3px] w-[3px] rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * -0.7}s` }} />
        ))}
        <div key={compact} className={`sky-rise absolute ${compact ? "right-32 h-14 w-14" : "-right-5 h-24 w-24"}`} style={{ top: compact ? "calc(100% - 28px)" : `calc(100% - 60px - (100% - 170px) * ${height})` }}>
          <span className={`sun-glow absolute rounded-full ${compact ? "-inset-4" : "-inset-7"}`} style={{ background: `radial-gradient(closest-side, ${disc} 45%, transparent)` }} />
          <span className="absolute inset-0 rounded-full" style={{ background: disc }} />
        </div>
        {!isNight && !compact && (
          <>
            <Cloud className="drift bottom-3 right-1 w-24 opacity-40" />
            <Cloud className="drift -left-6 top-14 w-28 opacity-10" style={{ animationDelay: "-9s" }} />
          </>
        )}
      </div>
      <div className="relative mx-auto max-w-md px-5 pb-7">{children}</div>
    </header>
  );
}
