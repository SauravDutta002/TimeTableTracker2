/** One line of the Today page: label on the left, value and detail on the right. */
export default function StatCard({ label, value, sub }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="shrink-0 text-[15px] text-emerald-950/70">{label}</dt>
      <dd className="min-w-0 text-right text-[17px] text-emerald-950">
        {value}
        {sub && <span className="block text-[13px] tabular-nums text-emerald-950/65">{sub}</span>}
      </dd>
    </div>
  );
}
