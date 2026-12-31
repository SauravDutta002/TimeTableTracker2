import {
  HiHome,
  HiOutlineHome,
  HiCalendarDays,
  HiOutlineCalendarDays,
  HiUserGroup,
  HiOutlineUserGroup,
  HiClipboardDocumentCheck,
  HiOutlineClipboardDocumentCheck,
  HiChartBar,
  HiOutlineChartBar,
} from "react-icons/hi2";
import { tint } from "../utils/colors.js";

const TABS = [
  { id: "today", color: "#1F5EFF", label: "Today", Icon: HiOutlineHome, IconActive: HiHome },
  { id: "schedule", color: "#C93F16", label: "Schedule", Icon: HiOutlineCalendarDays, IconActive: HiCalendarDays },
  { id: "together", color: "#0F7A43", label: "Together", Icon: HiOutlineUserGroup, IconActive: HiUserGroup },
  { id: "attendance", color: "#7C3AED", label: "Attendance", Icon: HiOutlineClipboardDocumentCheck, IconActive: HiClipboardDocumentCheck },
  { id: "marks", color: "#A85400", label: "Marks", Icon: HiOutlineChartBar, IconActive: HiChartBar },
];

export default function BottomNav({ active, onChange }) {
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 rounded-t-[24px] bg-white shadow-[0_-6px_24px_rgb(31_60_140/0.10)]">
      <div className="mx-auto flex max-w-md px-2 py-1.5">
        {TABS.map((tab) => {
          const isActive = tab.id === active;
          const Icon = isActive ? tab.IconActive : tab.Icon;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={`press flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[12px] ${isActive ? "font-bold" : "font-medium text-ink-soft"}`}
              style={isActive ? { color: tab.color } : undefined}
            >
              <span key={isActive} className={`flex h-8 w-14 items-center justify-center rounded-full ${isActive ? "spring-in" : ""}`} style={isActive ? { background: tint(tab.color, 16) } : undefined}>
                <Icon className="h-6 w-6" />
              </span>
              {tab.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
