import { useEffect, useRef, useState } from "react";

// Original tri-colour beagle, drawn and animated here. Motion lives in index.css (.bs-*).
const INK = "#1F2430";
const TAN = "#C9803F";
const pen = { stroke: INK, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };

/** Head facing left, neck at 0,0. mood: "happy" | "awake" | "asleep" */
function Head({ mood, glasses }) {
  return (
    <g {...pen}>
      <path className="bs-ear-far" d="M-4 -38 Q-17 -44 -22 -32 Q-25 -20 -18 -17 Q-10 -20 -4 -38 Z" fill="#9A5D2B" />
      <path d="M21 -19 Q22 -41 1 -41 Q-15 -41 -18 -27 Q-36 -28 -37 -15 Q-36 -3 -18 -2 L5 -1 Q20 -3 21 -19 Z" fill="#fff" />
      <path d="M21 -19 Q22 -41 1 -41 Q-5 -41 -9 -38 Q-2 -30 -3 -20 Q8 -12 21 -19 Z" fill={TAN} stroke="none" />
      <path d="M21 -19 Q22 -41 1 -41 Q-15 -41 -18 -27" fill="none" />
      <ellipse cx="-36" cy="-19" rx="5.2" ry="4.2" fill={INK} />
      <ellipse cx="-13" cy="-11" rx="4" ry="2.4" fill="#F7A6A0" stroke="none" />
      {mood === "awake" && (
        <g className="bs-blink" fill={INK} stroke="none">
          <ellipse cx="-15" cy="-24" rx="2.2" ry="3" />
          <ellipse cx="-3" cy="-24" rx="2.4" ry="3.2" />
        </g>
      )}
      {mood === "happy" && <path d="M-19 -22 Q-16 -27 -12 -23 M-7 -23 Q-3 -28 1 -23" fill="none" />}
      {mood === "asleep" && <path d="M-19 -24 Q-15 -20 -12 -24 M-6 -24 Q-2 -20 2 -24" fill="none" />}
      {glasses && (
        <g fill="rgba(255,255,255,0.45)" strokeWidth="1.8">
          <circle cx="-16" cy="-24" r="6.2" />
          <circle cx="-2" cy="-24" r="6.6" />
          <path d="M5 -24 L14 -27" />
        </g>
      )}
      {mood === "happy" ? (
        <>
          <path d="M-31 -11 Q-22 -7 -13 -11 Q-15 -2 -22 -2 Q-29 -3 -31 -11 Z" fill="#7C2430" />
          <path d="M-26 -5 Q-22 -8 -18 -5 Q-21 -2 -26 -5 Z" fill="#F2777A" stroke="none" />
        </>
      ) : (
        <path d="M-32 -10 Q-25 -5 -18 -9" fill="none" />
      )}
      <path className="bs-ear" d="M8 -38 Q23 -42 28 -27 Q32 -9 23 -5 Q12 -8 8 -38 Z" fill="#9A5D2B" />
    </g>
  );
}

const Bandana = () => (
  <path d="M-14 -3 Q0 5 15 -3 L14 4 Q6 8 0 8 L-7 18 L-12 6 Z" fill="#3E8FD0" {...pen} />
);

/** Standing on 0,0 and dancing (or waving when calm). */
function UprightDog({ dancing }) {
  return (
    <g className={dancing ? "bs-dance" : undefined} {...pen}>
      <path className="bs-tail" d="M13 -14 Q29 -17 27 -33" fill="none" strokeWidth="6" />
      <path className={dancing ? "bs-arm-b" : undefined} d="M10 -38 Q24 -34 27 -24" fill="none" strokeWidth="9" />
      <path className={dancing ? "bs-arm-b" : undefined} d="M10 -38 Q24 -34 27 -24" fill="none" stroke="#fff" strokeWidth="5.4" />
      <g className={dancing ? "bs-leg-a" : undefined}>
        <path d="M-10 -14 L-11 -4 Q-22 -5 -22 0 H-3 L-1 -13 Z" fill="#fff" />
      </g>
      <g className={dancing ? "bs-leg-b" : undefined}>
        <path d="M3 -13 L4 -4 Q-6 -5 -6 0 H13 L13 -14 Z" fill="#fff" />
      </g>
      <path d="M-10 -46 Q-20 -18 -11 -10 Q2 -4 14 -10 Q22 -22 12 -46 Z" fill="#fff" />
      <path d="M12 -46 Q22 -22 15 -11 Q6 -18 6 -46 Z" fill={INK} stroke="none" />
      <path className={dancing ? "bs-arm-a" : "bs-wave"} d="M-8 -37 Q-20 -36 -25 -45" fill="none" strokeWidth="9" />
      <path className={dancing ? "bs-arm-a" : "bs-wave"} d="M-8 -37 Q-20 -36 -25 -45" fill="none" stroke="#fff" strokeWidth="5.4" />
      <g transform="translate(1 -45)">
        <g className={dancing ? "bs-bop" : "bs-nod"}>
          <Head mood={dancing ? "happy" : "awake"} />
        </g>
        <Bandana />
      </g>
    </g>
  );
}

function ReadingDog() {
  return (
    <g {...pen}>
      <path className="bs-tail" d="M16 -8 Q34 -8 34 -25" fill="none" strokeWidth="6" />
      <path d="M-10 -48 Q-20 -12 -14 0 H18 Q25 -22 12 -48 Z" fill="#fff" />
      <path d="M12 -48 Q25 -22 18 -2 Q7 -12 6 -48 Z" fill={INK} stroke="none" />
      <path d="M8 0 Q8 -11 -8 -10 Q-26 -9 -28 0 Z" fill="#fff" />
      <g transform="translate(1 -47)">
        <g className="bs-nod"><Head mood="awake" glasses /></g>
        <Bandana />
      </g>
      <g transform="translate(-34 -20)">
        <path d="M-19 -12 L0 -7 L19 -12 V8 L0 13 L-19 8 Z" fill="#F0503F" />
        <path d="M-16 -13 L0 -9 L16 -13 V5 L0 10 L-16 5 Z" fill="#FFFDF5" />
        <path className="bs-page" d="M0 -9 L16 -13 V5 L0 10 Z" fill="#FFFDF5" />
        <path d="M0 -9 V10" />
      </g>
      <path d="M-4 -32 Q-10 -18 -18 -17" fill="none" strokeWidth="9" />
      <path d="M-4 -32 Q-10 -18 -18 -17" fill="none" stroke="#fff" strokeWidth="5.4" />
    </g>
  );
}

function SleepingDog() {
  return (
    <g {...pen}>
      <path className="bs-tail" d="M40 -10 Q58 -10 56 -26" fill="none" strokeWidth="6" />
      <g className="bs-breathe">
        <path d="M-26 0 Q-26 -31 8 -31 Q44 -31 46 0 Z" fill="#fff" />
        <path d="M4 -31 Q38 -32 43 -13 Q22 -4 4 -31 Z" fill={INK} stroke="none" />
      </g>
      <path d="M22 0 Q20 11 28 11 Q35 11 34 0 M-20 0 Q-22 11 -14 11 Q-7 11 -8 0" fill="#fff" />
      <g transform="translate(-24 3) rotate(-6)"><Head mood="asleep" /></g>
    </g>
  );
}

export function Bird({ size = 24, className = "" }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true">
      <BirdShape />
    </svg>
  );
}

function BirdShape() {
  return (
    <g {...pen} strokeWidth="1.8">
      <path d="M24 20 L31 17 L29 23 Z" fill="#F4B62A" />
      <ellipse cx="17" cy="19" rx="10" ry="8.5" fill="#FFD23F" />
      <circle cx="11" cy="12" r="7" fill="#FFD23F" />
      <path d="M11 5 Q8 1 12 1 M13 5 Q14 1 17 3" fill="none" />
      <path d="M5 11 L0 13.5 L5 15 Z" fill="#F0803C" />
      <circle cx="9" cy="11" r="1.3" fill={INK} stroke="none" />
      <path className="bs-wing" d="M15 17 Q24 12 26 19 Q21 25 15 17 Z" fill="#F4B62A" />
    </g>
  );
}

/** Small waving dog for empty screens. */
export function SleepyBeagle() {
  return (
    <svg viewBox="-45 -92 90 96" width="120" aria-hidden="true">
      <UprightDog />
    </svg>
  );
}

const SKIES = {
  day: { sky: "#8ED3F4", cloud: "#fff", bush: "#5DB262", bushDark: "#3F9450", grass: "#A8DB6A" },
  dusk: { sky: "#FFB37C", cloud: "#FFE3C7", bush: "#7E9A4E", bushDark: "#5F7F43", grass: "#D8C15B" },
  night: { sky: "#2F3C78", cloud: "#5565A8", bush: "#2C6B5A", bushDark: "#215247", grass: "#3E8A66" },
};
const LINES = {
  busy: ["Shh, I'm reading!", "Take notes!", "Almost there!"],
  free: ["Free time!", "Let's play!", "Dance with me!"],
  night: ["Five more minutes...", "Good night!", "Zzz... treats..."],
};

/** Reacts to the moment: dances when free, reads in class, sleeps at night. Tap it to make it jump. */
export default function BeagleScene({ busy = false, hour = 12, className = "" }) {
  const time = hour >= 19 || hour < 6 ? "night" : hour >= 17 ? "dusk" : "day";
  const c = SKIES[time];
  const pose = busy ? "busy" : time === "night" ? "night" : "free";
  const [taps, setTaps] = useState(0);
  const [talking, setTalking] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const tap = () => {
    setTaps((n) => n + 1);
    setTalking(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTalking(false), 1800);
  };

  return (
    <button type="button" onClick={tap} aria-label="Pet the beagle" className={`relative block w-full overflow-hidden ${className}`} style={{ background: c.sky }}>
      <svg viewBox="55 -34 320 186" preserveAspectRatio="xMidYMax slice" className="block h-full w-full" aria-hidden="true">
        {time === "night" ? (
          <>
            <path d="M330 -14 a17 17 0 1 0 14 27 a14 14 0 0 1 -14 -27 Z" fill="#FFE58A" />
            {[[80, -8], [118, 24], [152, -20], [262, -18], [292, 22], [360, 44], [72, 50], [240, 14]].map(([x, y], i) => (
              <path key={i} className="bs-star" style={{ animationDelay: `${i * 0.4}s` }} d={`M${x} ${y - 4} l1.2 2.8 l2.8 1.2 l-2.8 1.2 l-1.2 2.8 l-1.2 -2.8 l-2.8 -1.2 l2.8 -1.2 Z`} fill="#FFF3C4" />
            ))}
          </>
        ) : (
          <g transform={`translate(332 ${time === "dusk" ? 52 : 4})`}>
            <g className="bs-rays" stroke="#FFD23F" strokeWidth="3.5" strokeLinecap="round">
              {Array.from({ length: 10 }, (_, i) => <path key={i} d="M0 -21 V-27" transform={`rotate(${i * 36})`} />)}
            </g>
            <circle r="15" fill="#FFD23F" />
          </g>
        )}
        <g fill={c.cloud}>
          <path className="bs-cloud" d="M70 26 q0 -13 15 -11 q7 -13 21 -5 q16 -4 17 10 q10 7 -3 9 h-46 q-13 0 -4 -3 Z" />
          <path className="bs-cloud-slow" d="M262 40 q1 -9 11 -7 q6 -9 16 -4 q11 -2 11 8 q7 5 -2 6 h-34 q-9 0 -2 -3 Z" />
        </g>

        <path transform="translate(-24 0) scale(1.12 1)" d="M40 152 V112 q8 -14 22 -8 q8 -16 26 -8 q12 -12 26 0 q14 -8 22 6 q14 -8 26 4 h110 q8 -14 24 -8 q10 -14 26 -4 q14 -10 26 4 q18 -6 24 10 V152 Z" fill={c.bushDark} />
        <path transform="translate(-24 0) scale(1.12 1)" d="M40 152 V126 q12 -14 26 -6 q12 -14 28 -2 q16 -10 28 4 q12 -6 20 6 h140 q8 -12 22 -6 q12 -14 28 -2 q14 -10 26 2 q16 -4 20 8 V152 Z" fill={c.bush} />
        <rect x="40" y="138" width="360" height="20" fill={c.grass} />

        <g {...pen}>
          <path d="M166 122 H262 V146 H166 Z" fill="#E04436" />
          <path d="M194 146 V140 Q195 127 214 127 Q233 127 234 140 V146 Z" fill={INK} />
          <path d="M170 82 H258 L280 122 H148 Z" fill="#F0503F" />
          <path d="M163 95 H265 M156 108 H272" strokeWidth="1.3" />
        </g>

        <g transform="translate(214 82)">
          <g key={taps} className={taps ? "bs-jump" : undefined}>
            {pose === "busy" ? <ReadingDog /> : pose === "night" ? <SleepingDog /> : <UprightDog dancing />}
          </g>
        </g>

        {pose === "night" ? (
          <g fill="#fff" fontFamily="'Patrick Hand', cursive">
            <text className="bs-z" x="142" y="40" fontSize="14">z</text>
            <text className="bs-z" x="132" y="24" fontSize="19" style={{ animationDelay: "1s" }}>z</text>
            <text className="bs-z" x="119" y="6" fontSize="25" style={{ animationDelay: "2s" }}>Z</text>
          </g>
        ) : (
          <g transform="translate(112 34)">
            <path className="bs-trail" d="M20 16 q26 12 14 -10 q-12 -20 -24 0 q-6 16 16 34" fill="none" stroke={INK} strokeWidth="1.5" strokeDasharray="3 5" />
            <g className="bs-fly"><g transform="translate(-12 -10) scale(0.95)"><BirdShape /></g></g>
          </g>
        )}
      </svg>
      {talking && (
        <span key={taps} className="bubble absolute right-3 top-3 rounded-2xl rounded-bl-none border-[1.5px] border-emerald-950 bg-white px-3 py-1 font-serif text-lg leading-tight text-emerald-950">
          {LINES[pose][(taps - 1) % LINES[pose].length]}
        </span>
      )}
    </button>
  );
}
