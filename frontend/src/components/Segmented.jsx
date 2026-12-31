/** Two or more equal tabs with a sliding highlight. options: [[id, label], ...] */
export default function Segmented({ options, value, onChange }) {
  const index = options.findIndex(([id]) => id === value);
  return (
    <div className="relative flex rounded-[18px] bg-white p-1">
      <span
        className="spring absolute inset-y-1 left-1 rounded-[14px] bg-accent transition-transform duration-500"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map(([id, label]) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`relative h-11 flex-1 whitespace-nowrap text-[15px] font-semibold transition-colors duration-300 max-[360px]:text-[14px] ${value === id ? "text-white" : "text-ink-soft"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
