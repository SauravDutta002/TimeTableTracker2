/** Fills from the start of a class to its end, with a light sweeping across the filled part. */
export default function ClassProgress({ done, fill = "#fff", track = "rgb(0 0 0 / 0.2)", className = "h-3" }) {
  const percent = Math.min(100, Math.max(0, done * 100));
  return (
    <div role="progressbar" aria-label="Class progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} className={`overflow-hidden rounded-full ${className}`} style={{ background: track }}>
      <div className="bar-fill relative h-full overflow-hidden rounded-full transition-[width] duration-1000 ease-linear" style={{ width: `max(${percent}%, 0.75rem)`, background: fill }}>
        <span className="bar-shine absolute inset-y-0 left-0 w-16" />
      </div>
    </div>
  );
}
