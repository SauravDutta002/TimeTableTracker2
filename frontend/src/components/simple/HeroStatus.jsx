import { minutesToLabel, countdownLabel, STATUS_META, getSubjectName } from "../../utils/schedule.js";

/** The one thing to know right now. Turns blue while a class is running. */
export default function HeroStatus({ status, isToday, dayLabel }) {
  const isBusy = status.type === "class" || status.type === "lab";
  const live = isToday && isBusy;
  const meta = STATUS_META[status.type] ?? STATUS_META.off;
  const muted = live ? "text-white/80" : "text-ink-soft";

  const details = [];
  if (isBusy && status.faculty && status.faculty !== "Staff") details.push(status.faculty);
  if (status.room) details.push(status.room.replace("Block-", ""));
  if (status.start != null) details.push(`${minutesToLabel(status.start)} – ${minutesToLabel(status.end)}`);
  if (status.type === "off" && status.label) details.push(status.label);

  return (
    <section className={`rounded-[24px] p-5 transition-colors duration-500 ${live ? "bg-accent text-white" : "card text-ink"}`}>
      <p className={`text-[14px] font-medium ${muted}`}>{isToday ? "Now" : dayLabel}</p>
      <h1 className="mt-1 text-balance text-[28px] font-bold leading-[1.15] tracking-[-0.02em]">
        {isBusy ? getSubjectName(status.subject) : meta.label}
      </h1>
      <p className={`mt-1.5 text-[15px] tabular-nums ${muted}`}>{details.join(" · ")}</p>

      {live && (
        <>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white transition-[width] duration-1000 ease-linear" style={{ width: `${(status.progress ?? 0) * 100}%` }} />
          </div>
          <p className="mt-2.5 text-[14px] font-medium tabular-nums">{countdownLabel(status.secondsLeft)} left</p>
        </>
      )}
      {status.secondsToStart != null && (
        <p className="mt-4 text-[14px] font-medium tabular-nums text-accent">First class in {countdownLabel(status.secondsToStart)}</p>
      )}
    </section>
  );
}
