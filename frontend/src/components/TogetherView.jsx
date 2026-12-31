import { DAYS } from "../data/timetable.js";
import { getMutualFreeBlocks, minutesToLabel, durationLabel } from "../utils/schedule.js";

export default function TogetherView({ you, friend, todayKey, nowMin }) {
  return (
    <div>
      <h3 className="mb-2 text-2xl font-medium text-emerald-950">Free together</h3>
      <div className="divide-y divide-emerald-950/20 border-y border-emerald-950/20">
        {DAYS.map((day) => {
          const isToday = day === todayKey;
          const blocks = getMutualFreeBlocks(you, friend, day).filter((b) => !isToday || b.end > nowMin);
          return (
            <div key={day} className="flex gap-4 py-3.5">
              <div className="w-16 shrink-0">
                <p className={`text-[17px] text-emerald-950 ${isToday ? "font-semibold" : ""}`}>{day}</p>
                {isToday && <p className="text-[13px] text-emerald-950/65">Today</p>}
              </div>
              {blocks.length === 0 ? (
                <p className="text-[15px] italic leading-7 text-emerald-950/65">{isToday ? "Nothing left today" : "No shared breaks"}</p>
              ) : (
                <ul className="flex-1">
                  {blocks.map((b) => (
                    <li key={b.start} className="flex items-baseline justify-between text-[15px] leading-7 tabular-nums text-emerald-950">
                      <span>{minutesToLabel(b.start)} – {minutesToLabel(b.end)}</span>
                      <span className="text-[13px] text-emerald-950/65">{durationLabel(b.duration)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
