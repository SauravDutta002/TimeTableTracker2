import { Bird, SleepyBeagle } from "./BeagleScene.jsx";
import { minutesToLabel, durationLabel } from "../utils/schedule.js";

export default function MeetupCard({ block, isToday, dayLabel }) {
  if (!block) {
    return (
      <div className="comic-card relative overflow-hidden p-5">
        <p className="text-[15px] font-medium text-emerald-900/70">
          No overlapping free time {isToday ? "left today" : `on ${dayLabel}`}.
        </p>
        <p className="mt-1 text-[13px] text-emerald-900/60">Try checking another day.</p>
        <div className="mt-3 flex justify-end"><SleepyBeagle width={110} /></div>
      </div>
    );
  }

  return (
    <div className="comic-card relative overflow-hidden !bg-[#F9B9A9] p-5">
      <div className="relative z-10 flex items-center gap-4">
        <div className="flex shrink-0 items-end">
          <Bird size={38} className="animate-float" />
          <Bird size={38} className="animate-float -ml-1 -scale-x-100 [animation-delay:-1.5s]" />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-emerald-950/75">
            {block.isLunch ? "Lunch overlap" : isToday ? "You're both free" : `Free on ${dayLabel}`}
          </p>
          <p className="truncate font-serif text-[22px] font-semibold leading-tight text-emerald-950">
            {minutesToLabel(block.start)} – {minutesToLabel(block.end)}
          </p>
          <p className="text-[13px] text-emerald-950/75">{durationLabel(block.duration)} · go meet up</p>
        </div>
      </div>
    </div>
  );
}
