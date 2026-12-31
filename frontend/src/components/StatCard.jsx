export default function StatCard({ label, value, unit, sub, right, color = "#fff" }) {
  return (
    <div
      className={`relative flex min-h-[124px] flex-col justify-between overflow-hidden p-4 transition-colors duration-500`}
      style={{ backgroundColor: color }}
    >
      <div className="relative flex items-start justify-between gap-2 z-10">
        <span className="text-[13px] font-medium text-emerald-900/70">{label}</span>
        {right}
      </div>
      <div className="relative mt-3 flex items-end gap-1 z-10">
        <span className="truncate font-serif text-[32px] leading-none tracking-tight text-emerald-950">{value}</span>
        {unit && <span className="shrink-0 pb-0.5 text-sm font-medium text-emerald-900/70">{unit}</span>}
      </div>
      {sub && <span className="relative mt-1 truncate text-[12px] text-emerald-900/70 z-10">{sub}</span>}
    </div>
  );
}
