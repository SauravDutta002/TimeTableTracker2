import { DAYS } from "../data/timetable.js";

export default function DaySelector({ selectedDay, todayKey, onSelect }) {
  const index = DAYS.indexOf(selectedDay);
  return (
    <div className="relative flex rounded-[20px] bg-white p-1.5 shadow-[0_6px_20px_rgb(31_60_140/0.10)]">
      <div
        className="spring absolute bottom-1.5 left-1.5 top-1.5 rounded-[14px] bg-accent transition-transform duration-500"
        style={{ width: `calc((100% - 12px) / ${DAYS.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {DAYS.map((day) => (
        <button
          key={day}
          onClick={() => onSelect(day)}
          aria-pressed={day === selectedDay}
          aria-label={day === todayKey ? `${day}, today` : day}
          className={`relative h-11 flex-1 text-[15px] font-semibold transition-colors duration-300 ${day === selectedDay ? "text-white" : "text-ink-soft"}`}
        >
          {day}
          {day === todayKey && <span className={`absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${day === selectedDay ? "bg-[#FFD84D]" : "bg-accent"}`} />}
        </button>
      ))}
    </div>
  );
}
