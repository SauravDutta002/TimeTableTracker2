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
import { Bird } from "./BeagleScene.jsx";

const TABS = [
  { id: "today", label: "Today", Icon: HiOutlineHome, IconActive: HiHome },
  { id: "schedule", label: "Schedule", Icon: HiOutlineCalendarDays, IconActive: HiCalendarDays },
  { id: "together", label: "Together", Icon: HiOutlineUserGroup, IconActive: HiUserGroup },
  { id: "attendance", label: "Attendance", Icon: HiOutlineClipboardDocumentCheck, IconActive: HiClipboardDocumentCheck },
  { id: "marks", label: "Marks", Icon: HiOutlineChartBar, IconActive: HiChartBar },
];

export default function BottomNav({ active, onChange }) {
  const activeIndex = TABS.findIndex((t) => t.id === active);

  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 flex justify-center">
      <div className="relative mx-auto mb-4 flex w-[calc(100%-32px)] max-w-md items-center justify-around rounded-[24px] border-2 border-emerald-950 bg-white p-2 shadow-[0_4px_0_#1F2430]">
        <div
          className="absolute top-2 bottom-2 left-2 rounded-2xl bg-[#FBDD7E] transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
          style={{
            width: `calc((100% - 16px) / 5)`,
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        >
          {/* Perches on whichever tab is open; the key replays the hop */}
          <Bird key={active} size={26} className="bird-hop absolute -top-[31px] left-1/2 -ml-[13px]" />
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
              <Icon className="h-5 w-5" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
