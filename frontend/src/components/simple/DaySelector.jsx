import { DAYS } from "../../data/timetable.js";

export default function DaySelector({ selectedDay, todayKey, onSelect }) {
  const index = DAYS.indexOf(selectedDay);
  return (
    <div className="relative flex rounded-2xl bg-ink/[0.06] p-1">
      <div
        className="absolute bottom-1 left-1 top-1 rounded-xl bg-white shadow-[0_1px_3px_rgb(20_23_31/0.14)] transition-transform duration-300 ease-out"
        style={{ width: `calc((100% - 8px) / ${DAYS.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {DAYS.map((day) => (
        <button
          key={day}
          onClick={() => onSelect(day)}
          aria-pressed={day === selectedDay}
          aria-label={day === todayKey ? `${day}, today` : day}
          className={`relative h-10 flex-1 text-[14px] ${day === selectedDay ? "font-semibold text-ink" : "font-medium text-ink-soft"}`}
        >
          {day}
          {day === todayKey && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent" />}
        </button>
      ))}
    </div>
  );
}
