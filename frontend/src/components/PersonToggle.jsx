export default function PersonToggle({ people, active, onChange }) {
  return (
    <div className="flex gap-2">
      {Object.values(people).map((p) => (
        <button
          key={p.id}
          onClick={() => onChange(p.id)}
          aria-pressed={p.id === active}
          className={`press h-11 rounded-full px-5 max-[360px]:px-3 text-[15px] font-semibold transition-colors ${p.id === active ? "bg-accent text-white" : "bg-white text-ink"}`}
        >
          {p.name}
        </button>
      ))}
    </div>
  );
}
