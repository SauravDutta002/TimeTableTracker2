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

const TABS = [
  { id: "today", color: "#8ED3F4", label: "Today", Icon: HiOutlineHome, IconActive: HiHome },
  { id: "schedule", color: "#FFD23F", label: "Schedule", Icon: HiOutlineCalendarDays, IconActive: HiCalendarDays },
  { id: "together", color: "#FFA48D", label: "Together", Icon: HiOutlineUserGroup, IconActive: HiUserGroup },
  { id: "attendance", color: "#9CDD86", label: "Attendance", Icon: HiOutlineClipboardDocumentCheck, IconActive: HiClipboardDocumentCheck },
  { id: "marks", color: "#BBA6F5", label: "Marks", Icon: HiOutlineChartBar, IconActive: HiChartBar },
];

export default function BottomNav({ active, onChange }) {
  const activeIndex = TABS.findIndex((t) => t.id === active);

  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 flex justify-center border-t-[1.5px] border-emerald-950 bg-white">
      <div className="relative mx-auto flex w-full max-w-md items-center justify-around p-2">
        <div
          className="absolute bottom-1.5 left-2 top-1.5 transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
          style={{ width: `calc((100% - 16px) / 5)`, transform: `translateX(${activeIndex * 100}%)` }}
        >
          <div className="mx-1 h-full rounded-xl border-[1.5px] border-emerald-950 transition-colors duration-500" style={{ backgroundColor: TABS[activeIndex]?.color }} />
        </div>
        {TABS.map((tab) => {
          const isActive = tab.id === active;
          const Icon = isActive ? tab.IconActive : tab.Icon;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={`press relative z-10 flex flex-1 flex-col items-center gap-1 rounded-2xl py-1.5 text-[11px] font-medium transition-colors ${
                isActive ? "text-emerald-950" : "text-emerald-950/65"
              }`}
            >
              <Icon key={isActive} className={`h-5 w-5 ${isActive ? "icon-pop" : ""}`} />
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
