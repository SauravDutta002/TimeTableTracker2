import { minutesToLabel, countdownLabel, STATUS_META, getSubjectName } from "../utils/schedule.js";

const OFF_LABELS = { "College Over": "Classes are done for the day", "No College": "No college", "Before College": "College hasn't started" };

/** The one thing to know right now, written on the sky. */
export default function HeroStatus({ status, isToday, dayLabel }) {
  const isBusy = status.type === "class" || status.type === "lab";
  const live = isToday && isBusy;
  const meta = STATUS_META[status.type] ?? STATUS_META.off;

  const details = [];
  if (isBusy && status.faculty && status.faculty !== "Staff") details.push(status.faculty);
  if (status.room) details.push(status.room.replace("Block-", ""));
  if (status.type === "off" && status.label) details.push(OFF_LABELS[status.label] ?? status.label);

  return (
    <section className="mt-7 max-w-[76%]">
      <p className="flex items-center gap-2 text-[15px] font-semibold">
        {isToday && <span className="live-dot h-2 w-2 rounded-full bg-[#7CF5A8]" />}
        {isToday ? "Right now" : dayLabel}
      </p>
      <h1 key={status.subject ?? meta.label} className="animate-fade-up mt-1 text-balance text-[34px] font-extrabold leading-[1.08] tracking-[-0.025em]">
        {isBusy ? getSubjectName(status.subject) : meta.label}
      </h1>
      <p className="mt-2 text-[15px] font-medium tabular-nums">{details.join(" · ")}</p>
      {status.start != null && <p className="mt-0.5 text-[15px] font-medium tabular-nums">{minutesToLabel(status.start)} – {minutesToLabel(status.end)}</p>}

      {live && (
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white transition-[width] duration-1000 ease-linear" style={{ width: `${(status.progress ?? 0) * 100}%` }} />
          </div>
          <p className="text-[14px] font-semibold tabular-nums">{countdownLabel(status.secondsLeft)} left</p>
        </div>
      )}
      {status.secondsToStart != null && (
        <p className="mt-3 text-[15px] font-semibold tabular-nums">First class in {countdownLabel(status.secondsToStart)}</p>
      )}
    </section>
  );
}
