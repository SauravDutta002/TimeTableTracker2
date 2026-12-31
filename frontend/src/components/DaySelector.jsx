import { DAYS } from "../data/timetable.js";

const SHORT = { Mon: "M", Tue: "T", Wed: "W", Thu: "T", Fri: "F", Sat: "S" };

export default function DaySelector({ selectedDay, todayKey, onSelect }) {
  return (
    <div className="flex items-center justify-between gap-1.5">
      {DAYS.map((day) => {
        const isSelected = day === selectedDay;
        const isToday = day === todayKey;
        return (
          <button
            key={day}
            onClick={() => onSelect(day)}
            className={`press relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-medium transition-colors duration-200 ${
              isSelected
                ? "bg-[#D93A34] text-white ring-2 ring-emerald-950"
                : "bg-white text-emerald-950/70 ring-1 ring-emerald-950/15"
            }`}
          >
            {SHORT[day]}
            {isToday && !isSelected && (
              <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#D93A34]" />
            )}
          </button>
        );
      })}
    </div>
  );
}
