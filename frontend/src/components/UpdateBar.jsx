import { HiArrowPath } from "react-icons/hi2";

function when(time, now) {
  if (!time) return "Not updated yet";
  const date = new Date(time);
  const clock = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const day = date.toDateString() === now.toDateString() ? "today" : date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `Updated ${day}, ${clock}`;
}

/** The only place the app asks the university for new data. */
export default function UpdateBar({ updatedAt, now, busy, onUpdate }) {
  return (
    <section className="card flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-ink">{busy ? "Updating" : when(updatedAt, now)}</p>
        <p className="mt-0.5 text-[14px] leading-snug text-ink-soft">
          {busy ? "This can take a minute" : "Log out of the university website before you update"}
        </p>
      </div>
      <button onClick={onUpdate} disabled={busy} className="press flex h-11 shrink-0 items-center gap-2 rounded-full bg-accent px-4 text-[15px] font-semibold text-white disabled:opacity-60">
        <HiArrowPath className={`h-5 w-5 ${busy ? "animate-spin" : ""}`} />
        Update
      </button>
    </section>
  );
}
