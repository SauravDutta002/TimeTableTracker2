export default function PersonToggle({ people, active, onChange }) {
  return (
    <div className="flex gap-2">
      {Object.values(people).map((p) => (
        <button
          key={p.id}
          onClick={() => onChange(p.id)}
          aria-pressed={p.id === active}
          className={`press h-10 rounded-full px-5 text-[15px] font-medium transition-colors ${p.id === active ? "bg-ink text-white" : "bg-ink/[0.06] text-ink"}`}
        >
          {p.name}
        </button>
      ))}
    </div>
  );
}
