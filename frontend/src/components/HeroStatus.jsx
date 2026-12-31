import { minutesToLabel, countdownLabel, STATUS_META, getSubjectName } from "../utils/schedule.js";

export default function HeroStatus({ status, isToday, dayLabel }) {
  const meta = STATUS_META[status.type] ?? STATUS_META.off;
  const isBusy = status.type === "class" || status.type === "lab";
  const percent = Math.round((status.progress ?? 0) * 100);

  const details = [];
  if (isBusy && status.faculty && status.faculty !== "Staff") details.push(status.faculty);
  if (status.room) details.push(status.room);
  if (status.start != null && status.end != null) {
    details.push(`${minutesToLabel(status.start)} – ${minutesToLabel(status.end)}`);
  }
  if (status.type === "off" && status.label) details.push(status.label);
  if (status.secondsToStart != null) details.push(`starts in ${countdownLabel(status.secondsToStart)}`);

  return (
    <div className="pt-2">
      <p className="text-[13px] text-emerald-950/65">{isToday ? "Right now" : dayLabel}</p>
      <h1 className="mt-1 text-[32px] font-medium leading-[1.15] tracking-[-0.01em] text-emerald-950">
        {isBusy ? getSubjectName(status.subject) : meta.label}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed tabular-nums text-emerald-950/75">{details.join(", ")}</p>

      {/* Same idea as an e-reader's reading progress */}
      {isToday && isBusy && (
        <div className="mt-5">
          <div className="relative h-px bg-emerald-950/35">
            <div className="absolute inset-y-[-1px] left-0 bg-emerald-950" style={{ width: `${percent}%` }} />
            <div className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-950" style={{ left: `${percent}%` }} />
          </div>
          <div className="mt-3 flex justify-between text-[13px] tabular-nums text-emerald-950/65">
            <span>{countdownLabel(status.secondsLeft)} left in {status.type}</span>
            <span>{percent}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
