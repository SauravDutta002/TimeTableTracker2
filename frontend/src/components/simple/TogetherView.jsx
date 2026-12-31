import { DAYS } from "../../data/timetable.js";
import { getMutualFreeBlocks, minutesToLabel, durationLabel } from "../../utils/schedule.js";

export default function TogetherView({ you, friend, todayKey, nowMin }) {
  return (
    <div className="card px-5 py-1">
      {DAYS.map((day) => {
        const isToday = day === todayKey;
        const blocks = getMutualFreeBlocks(you, friend, day).filter((b) => !isToday || b.end > nowMin);
        return (
          <div key={day} className="flex gap-4 border-line py-4 [&:not(:first-child)]:border-t">
            <div className="w-14 shrink-0">
              <p className="text-[16px] font-semibold text-ink">{day}</p>
              {isToday && <p className="text-[13px] font-medium text-accent">Today</p>}
            </div>
            {blocks.length === 0 ? (
              <p className="text-[15px] leading-6 text-ink-soft">{isToday ? "Nothing left today" : "No shared free time"}</p>
            ) : (
              <ul className="flex-1 space-y-1">
                {blocks.map((b) => (
                  <li key={b.start} className="flex justify-between text-[15px] leading-6 tabular-nums">
                    <span className="font-medium text-ink">{minutesToLabel(b.start)} – {minutesToLabel(b.end)}</span>
                    <span className="text-ink-soft">{durationLabel(b.duration)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
