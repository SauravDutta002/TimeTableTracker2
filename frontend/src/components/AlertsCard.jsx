import { HiBell, HiBellAlert } from "react-icons/hi2";

/** Turns attendance alerts on or off for this device. */
export default function AlertsCard({ on, busy, supported, onToggle }) {
  const Icon = on ? HiBellAlert : HiBell;
  return (
    <section className="card flex items-center gap-3 p-4">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${on ? "bg-[#D5F5E1] text-[#0B5A30]" : "bg-[#FFE9A8] text-[#6B4A00]"}`}>
        <Icon className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-ink">{on ? "Attendance alerts are on" : "Attendance alerts"}</p>
        <p className="mt-0.5 text-[14px] leading-snug text-ink-soft">
          {!supported ? "Add this app to your Home Screen and open it from there to get alerts" : on ? "Checked every 2 minutes in college hours" : "Know when you're marked present or absent"}
        </p>
      </div>
      {supported && (
        <button onClick={onToggle} disabled={busy} className={`press h-11 shrink-0 rounded-full px-4 text-[15px] font-semibold disabled:opacity-60 ${on ? "bg-ink/[0.06] text-ink" : "bg-accent text-white"}`}>
          {busy ? (on ? "Turning off" : "Turning on") : on ? "Turn off" : "Turn on"}
        </button>
      )}
    </section>
  );
}
