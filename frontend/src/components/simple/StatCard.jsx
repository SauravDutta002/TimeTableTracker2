export default function StatCard({ label, value, sub, accent }) {
  return (
    <div className="card flex flex-col p-4">
      <span className="text-[14px] text-ink-soft">{label}</span>
      <span className={`mt-1 text-[20px] font-semibold tracking-[-0.01em] ${accent ? "text-accent" : "text-ink"}`}>{value}</span>
      {sub && <span className="mt-0.5 text-[14px] tabular-nums text-ink-soft">{sub}</span>}
    </div>
  );
}
