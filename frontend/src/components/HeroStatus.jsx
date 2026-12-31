import { Bird } from "./BeagleScene.jsx";
import { minutesToLabel, countdownLabel, STATUS_META, getSubjectName } from "../utils/schedule.js";

export default function HeroStatus({ status, isToday, dayLabel, showMascot }) {
  const meta = STATUS_META[status.type] ?? STATUS_META.off;
  const isBusy = status.type === "class" || status.type === "lab";

  const headline = isBusy ? getSubjectName(status.subject) : meta.label;
  const subtitleParts = [];
  if (isBusy && status.faculty && status.faculty !== "Staff") subtitleParts.push(`By ${status.faculty}`);
  if (status.room) subtitleParts.push(status.room);
  if (status.start != null && status.end != null) {
    subtitleParts.push(`${minutesToLabel(status.start)} – ${minutesToLabel(status.end)}`);
  }
  if (status.type === "off" && status.label && status.secondsToStart == null) {
    subtitleParts.push(status.label);
  }

  return (
    <div className="px-1 pt-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-emerald-900/60">
          {isToday ? "Right now" : dayLabel}
        </span>
        {isToday && (
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-900/60">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF9187] opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#FF9187]" />
            </span>
            LIVE
          </span>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <h1 className="mt-1 line-clamp-2 text-[38px] font-serif leading-none text-emerald-950">
            {headline}
          </h1>

          <p className="mt-2 text-[15px] text-emerald-950/70 font-medium">
            {status.type === "off" && status.secondsToStart != null ? (
              <span className="tabular-nums">
                {subtitleParts.length > 0 && `${subtitleParts.join(" · ")} · `}
                {status.label} · starts in {countdownLabel(status.secondsToStart)}
              </span>
            ) : (
              <>
                {subtitleParts.length > 0 ? subtitleParts.join(" · ") : meta.label}
                {isToday && isBusy && status.secondsLeft != null && (
                  <span className="tabular-nums text-emerald-900/50"> · {countdownLabel(status.secondsLeft)} left</span>
                )}
              </>
            )}
          </p>
      </div>
      </div>

      {isBusy && (
        <div className="relative mb-1 mt-9 h-2.5 rounded-full border-[1.5px] border-emerald-950 bg-white">
          <div className="h-full rounded-full bg-[#F0503F] transition-[width] duration-1000" style={{ width: `${(status.progress ?? 0) * 100}%` }} />
          {/* The bird walks along as the class goes on (mirrored to face forward) */}
          <div className="absolute bottom-[5px] -ml-3.5 transition-[left] duration-1000" style={{ left: `${(status.progress ?? 0) * 100}%` }}>
            <Bird size={28} className="walk" />
          </div>
        </div>
      )}
    </div>
  );
}
