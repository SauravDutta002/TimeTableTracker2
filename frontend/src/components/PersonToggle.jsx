export default function PersonToggle({ people, active, onChange }) {
  return (
    <div className="flex border border-emerald-950">
      {Object.values(people).map((p) => (
        <button
          key={p.id}
          onClick={() => onChange(p.id)}
          aria-pressed={p.id === active}
          className={`min-h-11 flex-1 text-[15px] ${p.id === active ? "bg-emerald-950 text-white" : "text-emerald-950"}`}
        >
          {p.name}
        </button>
      ))}
    </div>
  );
}
