import { DAYS, PERIODS } from "../data/timetable.js";
import { getMutualFreeBlocks, minutesToLabel, durationLabel, timeToMinutes } from "../utils/schedule.js";

const DAY_START = timeToMinutes(PERIODS[0].start);
const DAY_LENGTH = timeToMinutes(PERIODS[PERIODS.length - 1].end) - DAY_START;

export default function TogetherView({ you, friend, todayKey, nowMin }) {
  // A day off for both isn't time on campus, so it doesn't count
  const week = DAYS.map((day) => ({
    day,
    off: !you.schedule[day]?.some(Boolean) && !friend.schedule[day]?.some(Boolean),
    blocks: getMutualFreeBlocks(you, friend, day),
  }));
  const total = week.reduce((sum, d) => sum + (d.off ? 0 : d.blocks.reduce((s, b) => s + b.duration, 0)), 0);

  return (
    <div className="flex flex-col gap-3">
      <section className="spring-in rounded-[24px] bg-[#0F7A43] p-5 text-white">
        <p className="text-[15px] font-semibold">Free together each week</p>
        <p className="mt-1 text-[40px] font-extrabold leading-tight tracking-[-0.03em] tabular-nums">{durationLabel(total)}</p>
      </section>

      {week.map(({ day, off, blocks: all }, row) => {
        const isToday = day === todayKey;
        const blocks = off ? [] : all.filter((b) => !isToday || b.end > nowMin);
        return (
          <section key={day} className="slide-in card p-4" style={{ animationDelay: `${row * 45}ms` }}>
            <div className="flex items-center gap-3">
              <h3 className="w-11 shrink-0 text-[17px] font-bold text-ink">{day}</h3>
              <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-[#E8ECF6]">
                {blocks.map((b, i) => (
                  <span key={b.start} className="grow-in absolute inset-y-0 rounded-full bg-[#2FC46F]"
                    style={{ left: `${((b.start - DAY_START) / DAY_LENGTH) * 100}%`, width: `${(b.duration / DAY_LENGTH) * 100}%`, animationDelay: `${row * 45 + i * 90 + 150}ms` }} />
                ))}
              </div>
              {isToday && <span className="rounded-full bg-accent px-2.5 py-0.5 text-[13px] font-semibold text-white">Today</span>}
            </div>
            {blocks.length === 0 ? (
              <p className="mt-2 text-[15px] text-ink-soft">{off ? "No college" : isToday && all.length ? "Nothing left today" : "No shared free time"}</p>
            ) : (
              <ul className="mt-2.5 space-y-1">
                {blocks.map((b) => (
                  <li key={b.start} className="flex justify-between text-[15px] leading-6 tabular-nums">
                    <span className="font-semibold text-ink">{minutesToLabel(b.start)} – {minutesToLabel(b.end)}</span>
                    <span className="font-medium text-[#0F7A43]">{durationLabel(b.duration)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
