import { SUBJECT_MAP } from "./schedule.js";

// One colour per subject, the same everywhere in the app
const HUES = [
  "#7C4DEB", "#F5A300", "#2F6BFF", "#FF6B4A", "#12A5A0", "#EC4899",
  "#22B35E", "#1AA7EC", "#E5484D", "#5B4BEB", "#84B816", "#C433D6",
];
const CODES = Object.keys(SUBJECT_MAP);

export function subjectColor(code) {
  const index = CODES.indexOf(code);
  return HUES[(index < 0 ? String(code).length : index) % HUES.length];
}

export const tint = (color, percent = 15) => `color-mix(in srgb, ${color} ${percent}%, white)`;
/** Readable text on a tint of the same colour. */
export const deep = (color) => `color-mix(in srgb, ${color} 48%, #10131F)`;

/** Ink or white, whichever reads better on the full colour. */
export function onColor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? "#14171F" : "#FFFFFF";
}

/** "Theory of Computation" -> "TC" */
export function subjectInitials(name) {
  const words = name.replace(/\(.*?\)/g, "").split(/[\s\-/&]+/).filter((w) => w && !/^(and|of|for|in|the|to|using|with|[ivx]+|\d+)$/i.test(w));
  if (words.length < 2) return (words[0] ?? name).slice(0, 3).toUpperCase();
  return words.slice(0, 3).map((w) => w[0].toUpperCase()).join("");
}

export const GRADE_POINTS = { O: 10, "A+": 10, A: 9, "B+": 8, B: 7, "C+": 6, C: 5, D: 4, E: 0, F: 0 };
export const GRADE_COLORS = { O: "#22B35E", "A+": "#22B35E", A: "#12A5A0", "B+": "#2F6BFF", B: "#8B5CF6", "C+": "#F5A300", C: "#F5A300", D: "#FF6B4A", E: "#E5484D", F: "#E5484D" };
