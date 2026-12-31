import { PERIODS } from "../data/timetable.js";
import { minutesToLabel, timeToMinutes, STATUS_META, getSubjectName } from "../utils/schedule.js";

const SUBJECT_COLORS = ["#F0503F", "#3E8FD0", "#FFB81F", "#4FAE5B", "#9474E8", "#F07AA8", "#1FA7A0", "#E8843C"];

// Same subject, same colour, on every day
function subjectColor(subject) {
  const digits = Number(subject.match(/(\d+)\s*$/)?.[1] ?? 0);
  return SUBJECT_COLORS[digits % SUBJECT_COLORS.length];
}

export default function ScheduleList({ person, day, isToday, nowMin }) {
  const daySchedule = person.schedule[day];

  if (!daySchedule) {
    return (
      <div className="rounded-[24px] bg-white/40 p-6 text-center text-emerald-950/50">
        No college on {day}
      </div>
    );
  }

  const rows = PERIODS.map((period, i) => ({ period, slot: daySchedule[i], i })).filter(
    (r) => r.slot
  );

  if (rows.length === 0) {
    return (
      <div className="rounded-[24px] bg-white/40 p-6 text-center text-emerald-950/50">
        No college on {day}
      </div>
    );
  }

  return (
    <div className="comic-card flex flex-col divide-y divide-emerald-950/15 overflow-hidden">
      {rows.map(({ period, slot, i }) => {
        const start = timeToMinutes(period.start);
        const end = timeToMinutes(period.end);
        const isCurrent = isToday && nowMin >= start && nowMin < end;
        const meta = STATUS_META[slot.type];

        return (
          <div
            key={i}
            style={{ animationDelay: `${i * 45}ms` }}
            className={`animate-fade-up flex items-center gap-3 p-3 transition-colors ${
              isCurrent ? "bg-[#FFE98F]" : "bg-white"
            }`}
          >
            <div
              className="h-9 w-3 shrink-0 rounded-[4px] border-[1.5px] border-emerald-950"
              style={{ backgroundColor: slot.type === "free" ? "#fff" : subjectColor(slot.subject) }}
            />
            <div className="w-[64px] shrink-0 text-[12px] leading-tight text-emerald-950/65">
              {minutesToLabel(start)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium text-emerald-950">{getSubjectName(slot.subject)}</p>
              <p className="truncate text-[12px] text-emerald-950/60">
                {slot.faculty
                  ? `${slot.faculty}${slot.room ? ` · ${slot.room}` : ""}`
                  : slot.room || meta.label}
                {slot.type === "lab" ? " · Lab" : ""}
              </p>
            </div>
            {isCurrent && (
              <span className="shrink-0 rounded-full bg-[#F0503F] px-2 py-1 text-[10px] font-bold text-white">
                NOW
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
