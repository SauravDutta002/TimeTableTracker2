import { DAYS } from "../data/timetable.js";

export default function DaySelector({ selectedDay, todayKey, onSelect }) {
  return (
    <div className="flex justify-between border-b border-emerald-950/20">
      {DAYS.map((day) => {
        const isSelected = day === selectedDay;
        return (
          <button
            key={day}
            onClick={() => onSelect(day)}
            aria-pressed={isSelected}
            aria-label={day === todayKey ? `${day}, today` : day}
            className={`-mb-px min-h-11 min-w-11 border-b-2 text-[15px] ${
              isSelected ? "border-emerald-950 font-semibold text-emerald-950" : "border-transparent text-emerald-950/65"
            }`}
          >
            {day}
            {day === todayKey && <span aria-hidden="true">*</span>}
          </button>
        );
      })}
    </div>
  );
}
