const TONES = {
  green: "bg-[#CFF5DD] text-[#0B4A28]",
  coral: "bg-[#FFDDD3] text-[#7A2410]",
  yellow: "bg-[#FFE79A] text-[#5C4300]",
  live: "bg-[#0F7A43] text-white",
};

export default function StatCard({ label, value, sub, tone, icon: Icon }) {
  return (
    <div className={`spring-in relative flex min-h-28 flex-col overflow-hidden rounded-[22px] p-4 transition-colors duration-500 ${TONES[tone]}`}>
      <Icon aria-hidden="true" className="absolute -bottom-3 -right-3 h-20 w-20 opacity-[0.13]" />
      <span className="text-[14px] font-semibold">{label}</span>
      <span className="mt-auto pt-3 text-[23px] font-extrabold leading-tight tracking-[-0.02em]">{value}</span>
      {sub && <span className="text-[14px] font-medium tabular-nums">{sub}</span>}
    </div>
  );
}
