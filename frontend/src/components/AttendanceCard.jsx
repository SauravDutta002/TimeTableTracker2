import { useState } from 'react';
import { getCounts } from '../utils/attendance.js';

const TOTAL_LEAVES = 10;
const LEAVE_CODES = ['DL', 'IDL', 'ADL', 'VDL', 'ML', 'OD', 'LV', 'DUTY', 'MEDICAL'];

// 'P' present, 'L' leave (duty/medical), 'A' absent
function recordStatus(rec) {
  const code = String(rec.AttendanceCode ?? '').trim().toUpperCase();
  const text = String(rec.Status ?? rec.Attendance ?? '').toLowerCase();
  if (LEAVE_CODES.includes(code) || /leave|duty|medical/.test(text)) return 'L';
  if (code === 'P' || rec.IsPresent || text.includes('present')) return 'P';
  return 'A';
}

const STATUS_STYLE = {
  P: { dot: 'bg-emerald-500', ring: 'ring-emerald-500/40', badge: 'bg-emerald-100 text-emerald-700', label: 'Present' },
  A: { dot: 'bg-rose-500', ring: 'ring-rose-500/40', badge: 'bg-rose-100 text-rose-700', label: 'Absent' },
  L: { dot: 'bg-sky-500', ring: 'ring-sky-500/40', badge: 'bg-sky-100 text-sky-700', label: 'Leave' },
};

export default function AttendanceCard({ subject, index, targetPercent, fullRecords, plain }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [simulatedMisses, setSimulatedMisses] = useState(0);

  const realPercentage = parseFloat(subject.TotalPercentage) || 0;
  const { delivered, attended } = getCounts(subject);

  // Leaves used: CUIMS summary counts if present, else leave records from day-wise data
  const summaryLeaves =
    (parseInt(subject.DutyLeave_N_P) || 0) +
    (parseInt(subject.DutyLeave_ADL) || 0) +
    (parseInt(subject.DutyLeave_Others) || 0) +
    (parseInt(subject.MedicalLeave) || 0);
  const recordLeaves = fullRecords ? fullRecords.filter((r) => recordStatus(r) === 'L').length : 0;
  const leavesUsed = Math.max(summaryLeaves, recordLeaves);
  const leavesLeft = Math.max(0, TOTAL_LEAVES - leavesUsed);

  // Simulated Math
  const simulatedDelivered = delivered + simulatedMisses;
  const percentage = simulatedDelivered > 0 
    ? ((attended / simulatedDelivered) * 100) 
    : realPercentage;
    
  // New semester: the portal lists the subject but no class has been marked yet
  const noClassesYet = simulatedDelivered === 0 && realPercentage === 0;
  const displayPercentage = noClassesYet ? '–' : `${percentage.toFixed(1)}%`;

  // SVG circular progress
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  let colorClass = 'text-emerald-800';
  let [stripColor, stripText] = ['#D5F5E1', '#0B5A30'];
  let strokeClass = 'stroke-emerald-500';
  
  if (noClassesYet) {
    colorClass = 'text-emerald-950/40';
    strokeClass = 'stroke-transparent';
    [stripColor, stripText] = ['#EEF1F7', '#4A5160'];
  } else if (percentage < 75) {
    colorClass = 'text-rose-800';
    [stripColor, stripText] = ['#FFDCDC', '#8E1F28'];
    strokeClass = 'stroke-rose-500';
  } else if (percentage < 90) {
    colorClass = 'text-amber-900';
    [stripColor, stripText] = ['#FFE9A8', '#6B4A00'];
    strokeClass = 'stroke-amber-500';
  }

  const delay = Math.min(index, 5) * 100;

  // Prediction Math
  let predictionMessage = "";
  let predictionSubtext = "";
  
  if (noClassesYet) {
    predictionMessage = "No classes marked yet.";
  } else if (percentage >= targetPercent) {
    // How many more can I miss?
    const extraMisses = Math.floor((attended * 100 - targetPercent * simulatedDelivered) / targetPercent);
    if (extraMisses > 0) {
      predictionMessage = `You can safely skip ${extraMisses} more class${extraMisses > 1 ? 'es' : ''}.`;
    } else {
      predictionMessage = `You are exactly on track for ${targetPercent}%.`;
      predictionSubtext = "Don't miss the next one!";
    }
  } else {
    // How many must I attend?
    if (targetPercent === 100) {
      predictionMessage = "You can't reach 100% anymore.";
    } else {
      const required = Math.ceil((targetPercent * simulatedDelivered - 100 * attended) / (100 - targetPercent));
      predictionMessage = `You need to attend ${required} consecutive class${required > 1 ? 'es' : ''}.`;
      predictionMessage = predictionMessage.slice(0, -1);
      predictionSubtext = `to reach ${targetPercent}%.`;
    }
  }

  return (
    <div 
      className={`animate-fade-up card  overflow-hidden transition-all duration-300 `}
      style={{ animationDelay: `${delay}ms` }}
    >
      <button type="button" onClick={() => setIsExpanded(!isExpanded)} aria-expanded={isExpanded} className="block w-full select-none p-4 text-left">
        <div className="flex items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90">
              <circle className="fill-none stroke-emerald-900/10" cx="28" cy="28" r={radius} strokeWidth="6" />
              <circle
                className={`fill-none transition-all duration-1000 ease-out ${strokeClass}`}
                cx="28"
                cy="28"
                r={radius}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
              />
            </svg>
            <span className={`text-[13px] font-bold tabular-nums ${colorClass}`}>{displayPercentage}</span>
          </div>

          <h3 className="min-w-0 flex-1 text-[17px] font-bold leading-snug text-ink">{subject.Title}</h3>

          {/* Last five classes, newest first */}
          {fullRecords?.length > 0 && (
            <div className="flex shrink-0 flex-col gap-1.5">
              {fullRecords.slice(0, 5).map((rec, i) => {
                const st = STATUS_STYLE[recordStatus(rec)];
                return (
                  <span
                    key={i}
                    className={`h-2.5 w-2.5 rounded-[4px] ${st.dot} ${i === 0 ? `ring-2 ring-offset-1 ${st.ring}` : ''}`}
                    style={{ opacity: 1 - i * 0.18 }}
                    title={`${st.label} on ${rec.AttDate || rec.AttendanceDate || rec.Date || 'unknown date'}`}
                  />
                );
              })}
            </div>
          )}
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-2">
          {[
            ['Classes', simulatedDelivered, '#EBE5FF', '#4A2FBD'],
            ['Attended', attended, '#D5F5E1', '#0B5A30'],
            ['Leaves left', leavesLeft, '#D9E9FF', '#1546B0'],
          ].map(([label, value, background, color]) => (
            <div key={label} className="flex flex-col-reverse rounded-2xl px-3 py-2.5" style={plain ? { background: '#F1F2F5', color: '#14171F' } : { background, color }}>
              <dt className="text-[13px] font-semibold leading-tight">{label}</dt>
              <dd className="text-[22px] font-extrabold leading-tight tracking-[-0.02em] tabular-nums">
                {value}
                {label === 'Leaves left' && <span className="text-[14px] font-semibold">/{TOTAL_LEAVES}</span>}
              </dd>
            </div>
          ))}
        </dl>

        <p className="mt-2 rounded-2xl px-3 py-2.5 text-[14px] font-semibold leading-snug" style={{ background: plain ? '#F1F2F5' : stripColor, color: plain ? '#14171F' : stripText }}>
          {predictionMessage} {predictionSubtext}
        </p>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-1 animate-fade-up">
          <div className="h-px w-full bg-emerald-900/10 mb-4" />
          
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-950/80">Simulate Missed Classes</span>
              <div className="flex items-center gap-3 bg-emerald-900/5 rounded-full px-2 py-1 ring-1 ring-emerald-900/10">
                <button 
                  onClick={(e) => { e.stopPropagation(); setSimulatedMisses(Math.max(0, simulatedMisses - 1)); }}
                  className="w-6 h-6 flex items-center justify-center rounded-full bg-white text-emerald-950 shadow-sm hover:bg-emerald-50 active:scale-95 transition-all disabled:opacity-50"
                  disabled={simulatedMisses === 0}
                >
                  -
                </button>
                <span className="text-xs font-bold w-4 text-center">{simulatedMisses}</span>
                <button 
                  onClick={(e) => { e.stopPropagation(); setSimulatedMisses(simulatedMisses + 1); }}
                  className="w-6 h-6 flex items-center justify-center rounded-full bg-white text-emerald-950 shadow-sm hover:bg-emerald-50 active:scale-95 transition-all"
                >
                  +
                </button>
              </div>
            </div>

            {/* Day-wise records */}
            <div className="mt-2">
              <span className="text-xs font-semibold text-emerald-950/80 block mb-3">Recent Classes</span>
              
              {fullRecords && fullRecords.length > 0 ? (
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                  {fullRecords.map((rec, i) => {
                    const dateStr = rec.AttDate || rec.AttendanceDate || rec.Date || 'Unknown Date';
                    const st = STATUS_STYLE[recordStatus(rec)];

                    return (
                      <div key={i} className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-ink/[0.04]">
                        <span className="text-xs font-medium text-emerald-950/80">{dateStr}</span>
                        <span className={`text-[13px] font-medium px-2 py-0.5 rounded-md ${st.badge}`}>
                          {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-4">
                  <span className="text-xs text-emerald-950/50 font-medium">No recent classes recorded.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
