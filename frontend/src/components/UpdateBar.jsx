import { HiArrowPath } from "react-icons/hi2";

function when(time, now) {
  if (!time) return "Not updated yet";
  const date = new Date(time);
  const clock = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const day = date.toDateString() === now.toDateString() ? "today" : date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `Updated ${day}, ${clock}`;
}

/** When the data is from, and the button that opens the university login. */
export default function UpdateBar({ updatedAt, now, onUpdate }) {
  return (
    <section className="card flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-ink">{when(updatedAt, now)}</p>
        <p className="mt-0.5 text-[14px] leading-snug text-ink-soft">
          Log out of the university website before you update
        </p>
      </div>
      <button onClick={onUpdate} className="press flex h-11 shrink-0 items-center gap-2 rounded-full bg-accent px-4 text-[15px] font-semibold text-white">
        <HiArrowPath className="h-5 w-5" />
        Update
      </button>
    </section>
  );
}
