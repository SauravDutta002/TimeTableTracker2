import { useState } from "react";
import { HiArrowRight, HiXMark } from "react-icons/hi2";
import { getSubjectName, minutesToLabel } from "../utils/schedule.js";
import { classesToRecover, findPortalSubject, getCounts, percent, upcomingWeek } from "../utils/attendance.js";
import { deep, subjectColor, subjectInitials, tint } from "../utils/colors.js";

const show = (value) => (value == null ? "–" : `${value.toFixed(1)}%`);
const dayName = (d) => (d.offset === 0 ? "Today" : d.offset === 1 ? "Tomorrow" : d.date.toLocaleDateString("en-US", { weekday: "long" }));

function Change({ from, to, className = "" }) {
  return (
    <span className={`flex items-center gap-1.5 whitespace-nowrap font-extrabold tabular-nums ${className}`}>
      {show(from)} <HiArrowRight className="h-4 w-4 opacity-60" aria-label="to" /> {show(to)}
    </span>
  );
}

/** Tap the classes you'd miss in the next seven days and see what that does to your attendance. */
export default function AbsencePlanner({ person, subjects, target, now, plain }) {
  const [filter, setFilter] = useState(null);
  const [absent, setAbsent] = useState(() => new Set());

  const week = upcomingWeek(person, now);
  const all = week.flatMap((d) => d.classes);
  const missed = all.filter((c) => absent.has(c.id));

  const plan = [...new Set(all.map((c) => c.code))].map((code) => {
    const portal = findPortalSubject(subjects, code);
    // Without class counts from the portal there is nothing to calculate from
    const known = portal && (getCounts(portal).delivered > 0 || !parseFloat(portal.TotalPercentage));
    if (!known) return { code, known: false };
    const current = getCounts(portal);
    const coming = all.filter((c) => c.code === code).length;
    const misses = missed.filter((c) => c.code === code).length;
    const after = { delivered: current.delivered + coming, attended: current.attended + coming - misses };
    const attendAll = { delivered: after.delivered, attended: current.attended + coming };
    return { code, known: true, misses, current, after, attendAll };
  });
  const counted = plan.filter((p) => p.known);
  const canCount = new Set(counted.map((p) => p.code));
  const sum = (key) => counted.reduce((t, p) => ({ delivered: t.delivered + p[key].delivered, attended: t.attended + p[key].attended }), { delivered: 0, attended: 0 });
  const overall = { from: percent(sum("current")), to: percent(sum("after")), best: percent(sum("attendAll")) };
  // The bar follows the chosen class, or adds everything up
  const chosen = filter && plan.find((p) => p.code === filter);
  const bar = chosen?.known
    ? { name: getSubjectName(filter), misses: chosen.misses, from: percent(chosen.current), to: percent(chosen.after), best: percent(chosen.attendAll) }
    : { name: "Overall", misses: missed.length, ...overall };
  const affected = counted.filter((p) => p.misses > 0);

  const setMany = (classes, on) =>
    setAbsent((prev) => {
      const next = new Set(prev);
      classes.forEach((c) => (on ? next.add(c.id) : next.delete(c.id)));
      return next;
    });

  if (!counted.length) {
    return <p className="card p-6 text-center text-[15px] leading-snug text-ink-soft">The planner needs your class counts, and the university portal hasn't sent them yet.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
        {[null, ...plan.map((p) => p.code)].map((code) => {
          const on = filter === code;
          const color = code && !plain ? subjectColor(code) : "#1F5EFF";
          return (
            <button
              key={code ?? "all"}
              onClick={() => setFilter(code)}
              aria-pressed={on}
              className="press h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-[15px] font-semibold transition-colors"
              style={on ? { background: deep(color), color: "#fff" } : { background: plain || !code ? "#fff" : tint(color, 20), color: plain || !code ? "#14171F" : deep(color) }}
            >
              {code ? getSubjectName(code) : "All classes"}
            </button>
          );
        })}
      </div>

      <section className="card p-4">
        <h4 className="text-[19px] font-bold tracking-[-0.01em] text-ink">Next 7 days</h4>
        <p className="text-[15px] text-ink-soft">Tap the classes you'll miss</p>

        {week.map((d) => {
          const classes = d.classes.filter((c) => !filter || c.code === filter);
          const usable = classes.filter((c) => canCount.has(c.code));
          if (!classes.length) return null;
          const allOff = usable.length > 0 && usable.every((c) => absent.has(c.id));
          return (
            <div key={d.id} className="mt-4 border-t border-line pt-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[15px] font-bold text-ink">
                  {dayName(d)} <span className="font-medium text-ink-soft">{d.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                </p>
                {usable.length > 1 && (
                  <button onClick={() => setMany(usable, !allOff)} aria-pressed={allOff} className={`press h-9 rounded-full px-3 text-[14px] font-semibold ${allOff ? "bg-[#C9303A] text-white" : "bg-[#FFE6E6] text-[#8E1F28]"}`}>
                    {filter ? "Miss all" : "Miss whole day"}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {classes.map((c) => {
                  const off = absent.has(c.id);
                  const color = subjectColor(c.code);
                  return (
                    <button
                      key={c.id}
                      disabled={!canCount.has(c.code)}
                      onClick={() => setMany([c], !off)}
                      aria-pressed={off}
                      aria-label={`${getSubjectName(c.code)}, ${dayName(d)} ${minutesToLabel(c.start)}, ${off ? "absent" : "attending"}`}
                      className="press relative flex h-16 flex-col items-center justify-center rounded-2xl transition-colors duration-200 disabled:opacity-40"
                      style={off ? { background: "#C9303A", color: "#fff" } : { background: plain ? "#F1F2F5" : tint(color, 28), color: plain ? "#14171F" : deep(color) }}
                    >
                      <span className="text-[16px] font-extrabold leading-tight">{subjectInitials(getSubjectName(c.code))}</span>
                      <span className="text-[13px] font-medium tabular-nums">{minutesToLabel(c.start).replace(/ [AP]M/, "")}</span>
                      {off && <HiXMark aria-hidden="true" className="spring-in absolute right-1 top-1 h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        <p className="mt-4 text-[14px] leading-snug text-ink-soft">Each box counts as one class, so a two-period lab is two.{canCount.size < plan.length && " Faded classes have no attendance on the portal yet."}</p>
      </section>

      {affected.length > 0 && (
        <section className="card animate-fade-up px-4 py-2">
          <ul className="divide-y divide-line">
            {affected.map((p) => {
              const to = percent(p.after);
              const best = percent(p.attendAll);
              const low = to < target;
              const recover = classesToRecover(p.after, target);
              return (
                <li key={p.code} className="py-3.5">
                  <p className="text-[16px] font-bold leading-snug text-ink">{getSubjectName(p.code)}</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <Change from={percent(p.current)} to={to} className={`text-[20px] ${low ? "text-[#B4232D]" : "text-[#0F7A43]"}`} />
                    <span className="text-[14px] text-ink-soft">{p.misses} missed</span>
                  </div>
                  <p className="mt-1 text-[14px] leading-snug text-ink-soft">
                    {(best - to).toFixed(1)} points lower than if you attend all.{" "}
                    {low && (
                      <span className="font-semibold text-[#B4232D]">
                        {recover == null ? `Below ${target}%.` : `Below ${target}%. Attend the next ${recover} to get back.`}
                      </span>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Stays in view while tapping boxes */}
      <div role="status" className={`sticky bottom-[92px] z-10 flex items-center justify-between gap-3 rounded-[22px] px-5 py-3.5 text-white shadow-lg transition-colors duration-300 ${bar.misses && bar.to < target ? "bg-[#A81F2A]" : "bg-ink"}`}>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-medium">{bar.name}, {bar.misses ? `missing ${bar.misses}` : "attending all"}</p>
          <Change from={bar.from} to={bar.to} className="text-[21px]" />
          {bar.misses > 0 && <p className="text-[14px] font-medium">Costs you {(bar.best - bar.to).toFixed(1)} points</p>}
        </div>
        {missed.length > 0 && (
          <button onClick={() => setAbsent(new Set())} className="press h-11 shrink-0 rounded-full bg-white/20 px-4 text-[15px] font-semibold">Clear</button>
        )}
      </div>
    </div>
  );
}
