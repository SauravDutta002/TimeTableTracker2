import { useState } from "react";

// Original ink-line beagle illustration. Motion lives in index.css (.bs-*).
const INK = "#1F2430";

function SleepingDog() {
  return (
    <g stroke={INK} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path className="bs-tail" d="M262 80 Q280 74 278 58" fill="none" stroke={INK} strokeWidth="6" />
      <g className="bs-breathe">
        <path d="M190 92 Q190 62 228 62 Q266 62 268 92 Z" fill="#fff" />
        <path d="M232 62.5 Q256 62 263 78 Q246 86 232 62.5 Z" fill={INK} stroke="none" />
      </g>
      <path d="M200 92 Q198 103 206 103 Q213 103 211 92" fill="#fff" />
      <path d="M250 92 Q248 103 256 103 Q263 103 261 92" fill="#fff" />
      <path d="M204 90 Q209 60 186 57 Q170 56 164 70 Q146 70 146 81 Q147 92 164 92 Z" fill="#fff" />
      <ellipse cx="147" cy="76" rx="6" ry="4.8" fill={INK} />
      <path d="M170 73 Q174 77 179 73" fill="none" />
      <path d="M154 86 Q161 88 167 84" fill="none" strokeWidth="1.8" />
      <path className="bs-ear" d="M190 60 Q207 60 208 80 Q208 97 199 97 Q189 95 190 60 Z" fill={INK} />
    </g>
  );
}

function ReadingDog() {
  return (
    <g stroke={INK} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path className="bs-tail" d="M244 86 Q262 82 262 66" fill="none" strokeWidth="6" />
      <path d="M208 92 Q202 48 224 48 Q250 52 248 92 Z" fill="#fff" />
      <path d="M236 54 Q249 62 248 78 Q236 76 236 54 Z" fill={INK} stroke="none" />
      <path d="M212 92 Q196 84 192 92 Z" fill="#fff" />
      <g className="bs-nod">
        <path d="M238 38 Q240 14 216 12 Q199 12 194 28 Q176 28 176 40 Q178 52 196 52 L222 54 Q236 52 238 38 Z" fill="#fff" />
        <ellipse cx="177" cy="34" rx="6" ry="4.8" fill={INK} />
        <circle cx="203" cy="31" r="7" fill="#DFF1FB" />
        <path d="M210 31 L224 29" fill="none" strokeWidth="1.8" />
        <circle className="bs-blink" cx="202" cy="32" r="2" fill={INK} stroke="none" />
        <path d="M186 45 Q193 48 199 44" fill="none" strokeWidth="1.8" />
        <path className="bs-ear" d="M222 18 Q240 18 242 40 Q242 58 233 58 Q222 56 222 18 Z" fill={INK} />
      </g>
      <path d="M166 66 L187 72 L208 66 L208 88 L187 94 L166 88 Z" fill="#F6C945" />
      <path d="M187 72 L187 94" />
      <path d="M222 70 Q212 82 204 79" fill="none" stroke={INK} strokeWidth="9" />
      <path d="M222 70 Q212 82 204 79" fill="none" stroke="#fff" strokeWidth="5" />
    </g>
  );
}

export function Bird({ className = "", size = 24 }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true">
      <g stroke={INK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 7 Q10 2 7 4 M15 6 Q15 1 12 1 M17 7 Q20 3 18 1" fill="none" />
        <path d="M8 14 Q8 6 16 6 Q23 6 23 14 Q28 15 27 21 Q25 28 16 28 Q7 27 8 14 Z" fill="#F6C945" />
        <path className="bs-wing" d="M17 18 Q25 16 26 22 Q20 25 17 18 Z" fill="#E8B52C" />
        <path d="M8 14 L3 16 L9 18" fill="#F08A3C" />
        <path d="M12.5 12 V14" />
        <path d="M14 28 V31 M19 28 V31" />
      </g>
    </svg>
  );
}

export function SleepyBeagle({ width = 130 }) {
  return (
    <svg viewBox="138 48 150 60" width={width} aria-hidden="true">
      <SleepingDog />
    </svg>
  );
}

function Drawing({ busy, night, dusk }) {
  const ground = night ? "#22304A" : dusk ? "#D9A878" : "#A9CDB0";
  return (
    <svg
      viewBox="85 0 260 160"
      preserveAspectRatio="xMidYMax slice"
      className="block h-full w-full"
      role="img"
      aria-label={busy ? "A beagle reading a book on a red doghouse" : "A beagle napping on a red doghouse"}
    >
      <defs>
        {/* Nudges every line slightly so it reads as pen on paper */}
        <filter id="bs-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <rect x="-200" y="148" width="900" height="60" fill={ground} />
      {night && [[112, 26], [300, 34], [262, 14], [322, 78], [100, 74]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.3" fill="#fff" />
      ))}

      <g filter="url(#bs-ink)" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
        <path d="M162 126 H266 V154 H162 Z" fill="#CF3B32" />
        <path d="M196 154 V146 Q197 133 214 133 Q231 133 232 146 V154 Z" fill={INK} />
        <path d="M172 92 H256 L282 127 H146 Z" fill="#CF3B32" />
        <path d="M163 104 H265 M155 115 H273" strokeWidth="1.1" />
        <path d="M112 154 l-2 -7 M116 154 l1 -9 M120 154 l4 -6 M300 153 l-3 -7 M304 153 l1 -9 M308 153 l4 -6" fill="none" strokeWidth="1.4" />
      </g>

      {busy ? <ReadingDog /> : <SleepingDog />}
      {!busy && (
        <g fill={night ? "#fff" : INK} fontFamily="'Patrick Hand', cursive">
          <text className="bs-z" x="136" y="58" fontSize="13">z</text>
          <text className="bs-z" x="126" y="42" fontSize="17" style={{ animationDelay: "1s" }}>z</text>
          <text className="bs-z" x="114" y="24" fontSize="21" style={{ animationDelay: "2s" }}>Z</text>
        </g>
      )}
    </svg>
  );
}

/**
 * Scene for the current moment. Pictures placed in public/snoopy (see the README
 * there) take over from the built-in drawing.
 */
export default function BeagleScene({ busy = false, hour = 12, className = "" }) {
  const night = hour >= 19 || hour < 6;
  const dusk = !night && hour >= 17;
  const [loaded, setLoaded] = useState({});
  const names = busy ? ["class"] : night ? ["night", "free"] : ["free"];
  const own = names.find((n) => loaded[n]);

  return (
    <div className={`relative ${className}`} style={{ background: night ? "#34466B" : dusk ? "#F5D3AE" : "#D3E8F2" }}>
      {!own && <Drawing busy={busy} night={night} dusk={dusk} />}
      {names.map((n) => (
        <img
          key={n}
          src={`/snoopy/${n}.png`}
          alt=""
          onLoad={() => setLoaded((prev) => ({ ...prev, [n]: true }))}
          className={`absolute inset-0 h-full w-full object-cover ${own === n ? "" : "hidden"}`}
        />
      ))}
    </div>
  );
}
