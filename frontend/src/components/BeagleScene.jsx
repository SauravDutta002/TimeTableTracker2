// Original beagle-on-a-doghouse illustration. Motion lives in index.css (.bs-*).
const INK = "#1F2430";

function SleepingDog() {
  return (
    <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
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
    <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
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

export default function BeagleScene({ busy = false, hour = 12, className = "" }) {
  const night = hour >= 19 || hour < 6;
  const dusk = !night && hour >= 17;
  const sky = night ? ["#24304F", "#4C5F8C"] : dusk ? ["#F7B58B", "#FCE3C0"] : ["#8FCDEE", "#DDF2FB"];
  const cloud = night ? "#7385B0" : "#fff";

  return (
    <svg
      viewBox="0 0 400 200"
      preserveAspectRatio="xMidYMax slice"
      className={`block w-full ${className}`}
      role="img"
      aria-label={busy ? "A beagle reading a book on a red doghouse" : "A beagle napping on a red doghouse"}
    >
      <defs>
        <linearGradient id="bs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="400" height="200" fill="url(#bs-sky)" />

      {night ? (
        <>
          <path d="M338 26 a18 18 0 1 0 14 28 a15 15 0 0 1 -14 -28 Z" fill="#FBE9A9" />
          {[[40, 30], [92, 62], [128, 24], [250, 20], [296, 58], [376, 84], [22, 92]].map(([x, y], i) => (
            <circle key={i} className="bs-star" cx={x} cy={y} r={i % 2 ? 1.6 : 2.2} fill="#fff" style={{ animationDelay: `${i * 0.45}s` }} />
          ))}
        </>
      ) : (
        <circle cx="342" cy={dusk ? 92 : 44} r="19" fill={dusk ? "#F2784B" : "#F6C945"} />
      )}

      <g fill={cloud} opacity="0.9">
        <path className="bs-cloud" d="M20 56 q2 -14 17 -12 q8 -14 23 -5 q17 -4 17 12 q9 7 -3 9 h-50 q-13 -1 -4 -4 Z" />
        <path className="bs-cloud bs-cloud-slow" d="M270 84 q1 -10 12 -8 q6 -10 17 -4 q12 -3 12 9 q7 5 -2 6 h-37 q-9 0 -2 -3 Z" />
      </g>

      <path d="M0 158 Q90 126 200 152 T400 142 V200 H0 Z" fill={night ? "#3C6652" : "#A9D58B"} />
      <path d="M0 178 Q120 156 240 174 T400 168 V200 H0 Z" fill={night ? "#2F5344" : "#7FBE6B"} />

      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
        <rect x="158" y="128" width="112" height="56" fill="#D93A34" />
        <path d="M158 146 H270 M158 165 H270" strokeWidth="1.4" opacity="0.35" />
        <path d="M194 184 V160 Q194 142 214 142 Q234 142 234 160 V184 Z" fill={INK} />
        <path d="M170 92 H258 L284 130 H144 Z" fill="#EF5148" />
        <path d="M161 105 H267 M152 118 H276" strokeWidth="1.4" opacity="0.35" />
      </g>

      {busy ? <ReadingDog /> : <SleepingDog />}
      {!busy && (
        <g fill={night ? "#fff" : INK} fontFamily="Fredoka, sans-serif" fontWeight="600">
          <text className="bs-z" x="140" y="58" fontSize="13">z</text>
          <text className="bs-z" x="130" y="44" fontSize="17" style={{ animationDelay: "1s" }}>z</text>
          <text className="bs-z" x="118" y="28" fontSize="22" style={{ animationDelay: "2s" }}>Z</text>
        </g>
      )}

      <g className="bs-fly">
        <g transform="translate(300 98)"><Bird size={28} /></g>
      </g>
    </svg>
  );
}
