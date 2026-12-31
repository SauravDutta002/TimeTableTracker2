import { PERIODS } from "../../data/timetable.js";
import { minutesToLabel, timeToMinutes } from "../../utils/schedule.js";

const DAY_START = timeToMinutes(PERIODS[0].start);
const DAY_END = timeToMinutes(PERIODS[PERIODS.length - 1].end);
const at = (min) => ((min - DAY_START) / (DAY_END - DAY_START)) * 100;

/** Both people's day on one line each, with shared free time highlighted across them. */
export default function DayTimeline({ people, day, blocks, nowMin }) {
  const showNow = nowMin != null && nowMin >= DAY_START && nowMin <= DAY_END;

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-semibold text-ink">Your day together</h2>
        <span className="flex items-center gap-1.5 text-[13px] text-ink-soft">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-accent-soft ring-1 ring-accent/40" /> Both free
        </span>
      </div>

      <div className="mt-4 flex gap-3">
        <div className="flex shrink-0 flex-col gap-2 py-1.5">
          {people.map((p) => (
            <span key={p.id} className="flex h-7 items-center text-[14px] font-medium text-ink">{p.name}</span>
          ))}
        </div>
        <div className="relative flex flex-1 flex-col gap-2 py-1.5">
          {blocks.map((b) => (
            <div key={b.start} className="absolute inset-y-0 rounded-lg bg-accent-soft ring-1 ring-accent/40" style={{ left: `${at(b.start)}%`, width: `${at(b.end) - at(b.start)}%` }} />
          ))}
          {people.map((p) => (
            <div key={p.id} className="relative h-7">
              {PERIODS.map((period, i) => {
                const slot = p.schedule[day]?.[i];
                if (!slot || (slot.type !== "class" && slot.type !== "lab")) return null;
                const start = timeToMinutes(period.start);
                return (
                  <div
                    key={i}
                    className="grow-in absolute inset-y-0 rounded-md bg-ink/80"
                    style={{ left: `calc(${at(start)}% + 1px)`, width: `calc(${at(timeToMinutes(period.end)) - at(start)}% - 2px)`, animationDelay: `${i * 30}ms` }}
                  />
                );
              })}
            </div>
          ))}
          {showNow && (
            <div className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-[#F0443A]" style={{ left: `${at(nowMin)}%` }}>
              <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#F0443A]" />
            </div>
          )}
        </div>
      </div>

      <ul className="mt-4 border-t border-line pt-3">
        {blocks.length === 0 && <li className="text-[15px] text-ink-soft">No shared free time</li>}
        {blocks.map((b) => (
          <li key={b.start} className="flex justify-between py-1 text-[15px] tabular-nums text-ink">
            <span className="font-medium">{minutesToLabel(b.start)} – {minutesToLabel(b.end)}</span>
            <span className="text-ink-soft">{b.duration} min</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
