import { PERIODS } from "../data/timetable.js";
import { minutesToLabel, timeToMinutes, getSubjectName } from "../utils/schedule.js";

export default function ScheduleList({ person, day, isToday, nowMin }) {
  const daySchedule = person.schedule[day];

  if (!daySchedule) {
    return (
      <div className="py-6 text-center italic text-emerald-950/70">
        No college on {day}
      </div>
    );
  }

  const rows = PERIODS.map((period, i) => ({ period, slot: daySchedule[i], i })).filter(
    (r) => r.slot
  );

  if (rows.length === 0) {
    return (
      <div className="py-6 text-center italic text-emerald-950/70">
        No college on {day}
      </div>
    );
  }

  return (
    <ol className="divide-y divide-emerald-950/20 border-y border-emerald-950/20">
      {rows.map(({ period, slot, i }) => {
        const start = timeToMinutes(period.start);
        const isCurrent = isToday && nowMin >= start && nowMin < timeToMinutes(period.end);
        const isFree = slot.type === "free";
        const details = [slot.faculty !== "Staff" && slot.faculty, slot.room.replace("Block-", ""), slot.type === "lab" && "Lab"];

        return (
          <li key={i} className={`flex gap-4 py-3 ${isCurrent ? "-mx-4 bg-emerald-950 px-4 text-white" : "text-emerald-950"}`}>
            <span className="w-[72px] shrink-0 pt-0.5 text-[13px] tabular-nums opacity-75">{minutesToLabel(start)}</span>
            <div className="min-w-0 flex-1">
              <p className={`text-[17px] leading-snug ${isFree ? "italic opacity-70" : ""}`}>{isFree ? "Free" : getSubjectName(slot.subject)}</p>
              {!isFree && <p className="mt-0.5 text-[13px] opacity-75">{details.filter(Boolean).join(", ")}</p>}
            </div>
            {isCurrent && <span className="shrink-0 pt-0.5 text-[13px]">Now</span>}
          </li>
        );
      })}
    </ol>
  );
}
