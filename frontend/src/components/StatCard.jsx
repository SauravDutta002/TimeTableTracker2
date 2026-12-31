export default function StatCard({ gradient, label, value, unit, sub, right, bgImage, className = "" }) {
  return (
    <div
      className={`press relative flex flex-col justify-between overflow-hidden comic-card bg-gradient-to-br p-4 ${gradient} ${className}`}
    >
      {bgImage && <div className="absolute inset-0 z-0 pointer-events-none">{bgImage}</div>}
      <div className="relative flex items-start justify-between gap-2 z-10">
        <span className="text-[13px] font-medium text-emerald-900/70">{label}</span>
        {right}
      </div>
      <div className="relative mt-3 flex items-end gap-1 z-10">
        <span className="truncate font-serif text-[28px] font-semibold leading-none tracking-tight text-emerald-950">{value}</span>
        {unit && <span className="shrink-0 pb-0.5 text-sm font-medium text-emerald-900/70">{unit}</span>}
      </div>
      {sub && <span className="relative mt-1 truncate text-[12px] text-emerald-900/70 z-10">{sub}</span>}
    </div>
  );
}
