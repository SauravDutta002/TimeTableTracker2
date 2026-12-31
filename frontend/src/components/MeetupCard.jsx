import { minutesToLabel, durationLabel } from "../utils/schedule.js";

export default function MeetupCard({ block, isToday, dayLabel }) {
  if (!block) {
    return (
      <p className="py-2 text-[15px] italic text-emerald-950/70">
        No shared free time {isToday ? "left today" : `on ${dayLabel}`}.
      </p>
    );
  }

  return (
    <div className="my-2 border-l-2 border-emerald-950 pl-4">
      <p className="text-[13px] text-emerald-950/65">{isToday ? "Next time you're both free" : `Both free on ${dayLabel}`}</p>
      <p className="mt-0.5 text-[21px] tabular-nums text-emerald-950">
        {minutesToLabel(block.start)} – {minutesToLabel(block.end)}
      </p>
      <p className="text-[13px] text-emerald-950/65">{durationLabel(block.duration)}</p>
    </div>
  );
}
