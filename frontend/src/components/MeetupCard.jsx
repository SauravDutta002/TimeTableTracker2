import { Bird } from "./BeagleScene.jsx";
import { minutesToLabel, durationLabel } from "../utils/schedule.js";

export default function MeetupCard({ block, isToday, dayLabel }) {
  if (!block) {
    return (
      <div className="comic-card relative overflow-hidden p-5">
        <p className="text-[15px] font-medium text-emerald-900/70">
          No overlapping free time {isToday ? "left today" : `on ${dayLabel}`}.
        </p>
        <p className="mt-1 text-[13px] text-emerald-900/60">Try checking another day.</p>
      </div>
    );
  }

  return (
    <div className="comic-card relative overflow-hidden !bg-[#FFB9A6] p-5">
      <div className="relative z-10 flex items-center gap-4">
        <div className="flex shrink-0 items-end">
          <Bird size={36} className="walk [animation-delay:-0.3s]" />
          <Bird size={36} />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-emerald-950/75">
            {block.isLunch ? "Lunch overlap" : isToday ? "You're both free" : `Free on ${dayLabel}`}
          </p>
          <p className="truncate font-serif text-[26px] leading-tight text-emerald-950">
            {minutesToLabel(block.start)} – {minutesToLabel(block.end)}
          </p>
          <p className="text-[13px] text-emerald-950/75">{durationLabel(block.duration)} · go meet up</p>
        </div>
      </div>
    </div>
  );
}
