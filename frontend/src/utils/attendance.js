import { DAYS, PERIODS } from "../data/timetable.js";
import { getSubjectName, timeToMinutes, todayKey } from "./schedule.js";

/**
 * The portal works out its official % from the "eligible" counts (raw counts plus
 * duty and medical leave), so prefer them over the raw ones.
 */
export function getCounts(subject) {
  const eligDelv = parseInt(subject.EligibilityDelivered);
  const eligAttd = parseInt(subject.EligibilityAttended);
  if (eligDelv > 0 && !isNaN(eligAttd)) return { delivered: eligDelv, attended: eligAttd };
  return { delivered: parseInt(subject.Total_Delv) || 0, attended: parseInt(subject.Total_Attd) || 0 };
}

export const percent = ({ delivered, attended }) => (delivered > 0 ? (attended / delivered) * 100 : null);

/** Classes in a row to attend before reaching the target. Null when it can't be reached. */
export function classesToRecover({ delivered, attended }, target) {
  if (attended * 100 >= target * delivered) return 0;
  return target >= 100 ? null : Math.ceil((target * delivered - 100 * attended) / (100 - target));
}

// The portal adds notes like "(using R/Matlab/Scilab)" to some names
const normalise = (name) => name.replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim().toLowerCase();

export function findPortalSubject(subjects, code) {
  const name = normalise(getSubjectName(code));
  return subjects.find((s) => normalise(s.Title ?? "") === name) ?? null;
}

/** Every class that hasn't started yet, over the next seven days. */
export function upcomingWeek(person, now) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const days = [];
  for (let offset = 0; offset < 7; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const day = todayKey(date);
    if (!DAYS.includes(day)) continue;
    const classes = (person.schedule[day] ?? []).flatMap((slot, i) => {
      const start = timeToMinutes(PERIODS[i].start);
      const isClass = slot?.type === "class" || slot?.type === "lab";
      return isClass && (offset > 0 || start > nowMin) ? [{ id: `${date.toDateString()}|${i}`, code: slot.subject, start }] : [];
    });
    if (classes.length) days.push({ id: date.toDateString(), day, date, offset, classes });
  }
  return days;
}
