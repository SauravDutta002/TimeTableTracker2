import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DAYS, PEOPLE, PERIODS } from "./data/timetable.js";
import {
  getStatusAt,
  getMutualFreeBlocks,
  todayKey,
  nowMinutes,
  nowSeconds,
  timeToSeconds,
  minutesToLabel,
  durationLabel,
  countdownLabel,
  courseNumber,
  STATUS_META,
} from "./utils/schedule.js";

import DaySelector from "./components/DaySelector.jsx";
import HeroStatus from "./components/HeroStatus.jsx";
import StatCard from "./components/StatCard.jsx";
import RingProgress from "./components/RingProgress.jsx";
import MeetupCard from "./components/MeetupCard.jsx";
import PersonToggle from "./components/PersonToggle.jsx";
import ScheduleList from "./components/ScheduleList.jsx";
import TogetherView from "./components/TogetherView.jsx";
import BottomNav from "./components/BottomNav.jsx";
import InstallPrompt from "./components/InstallPrompt.jsx";
import OTPModal from "./components/OTPModal.jsx";
import Login from "./pages/Login.jsx";
import AttendanceCard from "./components/AttendanceCard.jsx";
import MarksCard from "./components/MarksCard.jsx";
import CgpaCard from "./components/CgpaCard.jsx";
import ResultsCard from "./components/ResultsCard.jsx";
import BeagleScene, { SleepyBeagle } from "./components/BeagleScene.jsx";
import PerformanceChart from "./components/PerformanceChart.jsx";
import { parvaazGreeting, simpleGreeting } from "./data/greetings.js";
import useDataSync from "./hooks/useDataSync.js";
import { BACKGROUND_ALERTS } from "./config.js";
import { enablePush, pushEnabled, pushSupported, serverLogout } from "./utils/push.js";
import { HiOutlineAdjustmentsHorizontal, HiOutlineMinus, HiOutlinePlus } from 'react-icons/hi2';

const REAL_TODAY = todayKey();
const DEFAULT_DAY = DAYS.includes(REAL_TODAY) ? REAL_TODAY : "Mon";

function StatusRing({ status, id }) {
  const isBusy = status.type === "class" || status.type === "lab";
  return (
    <RingProgress progress={isBusy ? status.progress : 1} size={44} stroke={4} id={id}>
      <span className="text-[10px] font-semibold text-emerald-950">
        {isBusy ? `${Math.round(status.progress * 100)}%` : "🤝"}
      </span>
    </RingProgress>
  );
}

// Each tab is its own colour page, like a Sunday comics section
const TAB_COLORS = {
  today: "#CDEBFA",
  schedule: "#FFEBA8",
  together: "#FFD0C2",
  attendance: "#CFEFC4",
  marks: "#DED3FA",
};

export default function App() {
  const [now, setNow] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(DEFAULT_DAY);
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem("active_tab") || "today");
  const [hasIdentified, setHasIdentified] = useState(() => localStorage.getItem("user_identity") !== null);
  const [viewer, setViewer] = useState(() => localStorage.getItem("user_identity") || "you");
  const [cuimsToken, setCuimsToken] = useState(() => localStorage.getItem("cuims_token") || null);
  const [cuimsData, setCuimsData] = useState(() => {
    const saved = localStorage.getItem("cuims_data");
    return saved ? JSON.parse(saved) : null;
  });
  const [activeSession, setActiveSession] = useState(null);
  const [globalTarget, setGlobalTarget] = useState(() => Number(localStorage.getItem("global_target")) || 75);
  const [showFilter, setShowFilter] = useState(false);

  // Initialize active session when data loads
  useEffect(() => {
    if (cuimsData?.marks?.sessions?.length && !activeSession) {
      const current = cuimsData.marks.sessions.find(s => s.isCurrent);
      const withData = cuimsData.marks.sessions.filter(s => cuimsData.marks.data?.[s.value]?.length > 0);
      setActiveSession(withData?.[0]?.value || current?.value || cuimsData.marks.sessions[0].value);
    }
  }, [cuimsData, activeSession]);

  // Use the auto-sync hook
  const [showUpdatedToast, setShowUpdatedToast] = useState(false);
  const [toast, setToast] = useState({ text: 'Data updated', isError: false });
  const toastTimer = useRef(null);
  const showToast = useCallback((text, isError) => {
    setToast({ text, isError });
    setShowUpdatedToast(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setShowUpdatedToast(false), isError ? 4000 : 2500);
  }, []);
  const handleDataUpdated = useCallback(() => showToast('Data updated', false), [showToast]);
  const handleSyncError = useCallback((text) => showToast(text, true), [showToast]);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useDataSync(cuimsToken, cuimsData, setCuimsData, setCuimsToken, handleDataUpdated, handleSyncError);

  const [alertsOn, setAlertsOn] = useState(pushEnabled);
  const [alertsBusy, setAlertsBusy] = useState(false);

  // Re-register after each new login, and on launch in case the server restarted
  useEffect(() => {
    if (cuimsToken && pushEnabled()) {
      enablePush(cuimsToken).catch((err) => console.log('[Push]', err.message));
    }
  }, [cuimsToken]);

  const handleEnableAlerts = async () => {
    setAlertsBusy(true);
    try {
      await enablePush(cuimsToken);
      setAlertsOn(true);
      showToast('Attendance alerts are on', false);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setAlertsBusy(false);
    }
  };

  const handleLogout = () => {
    serverLogout(cuimsToken);
    localStorage.removeItem("cuims_token");
    localStorage.removeItem("cuims_data");
    localStorage.removeItem("cuims_creds");
    setAlertsOn(false);
    setCuimsToken(null);
    setCuimsData(null);
  };

  const handleCuimsLogin = (token, data, uid, password) => {
    localStorage.setItem("cuims_token", token);
    localStorage.removeItem("cuims_login_failed_at");
    localStorage.setItem("cuims_data", JSON.stringify(data));
    if (uid && password) {
      localStorage.setItem("cuims_creds", JSON.stringify({ uid, password }));
    }
    setCuimsToken(token);
    setCuimsData(data);
    
    if ("Notification" in window && Notification.permission !== "denied") {
      Notification.requestPermission();
    }
  };

  useEffect(() => {
    localStorage.setItem("global_target", globalTarget.toString());
  }, [globalTarget]);

  const [loadingFullAttendance, setLoadingFullAttendance] = useState(false);
  const fullTriedKey = useRef(null);

  useEffect(() => {
    localStorage.setItem("active_tab", activeTab);
    
    // Fetch full attendance when opening the attendance tab (once per login/refresh)
    const needsFull = !cuimsData?.attendance?.fullAttendance || cuimsData?.attendance?.fullStale;
    const attemptKey = `${cuimsToken}|${cuimsData?.attendance?.subjects?.length}|${cuimsData?.attendance?.fullStale ? 's' : 'f'}`;
    if (activeTab === "attendance" && cuimsToken && cuimsData && needsFull && !loadingFullAttendance && fullTriedKey.current !== attemptKey) {
      fullTriedKey.current = attemptKey;
      const tokenAtStart = cuimsToken;
      const patch = (prev, extra) =>
        prev && localStorage.getItem("cuims_token") === tokenAtStart
          ? { ...prev, attendance: { ...prev.attendance, ...extra } }
          : prev;
      setLoadingFullAttendance(true);
      fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/attendance/full`, {
        headers: { "x-session-token": cuimsToken }
      })
        .then(r => r.json())
        .then(res => {
          if (res.success) {
            setCuimsData(prev => {
              const next = patch(prev, { fullAttendance: res.data, fullStale: false });
              if (next && next !== prev) localStorage.setItem("cuims_data", JSON.stringify(next));
              return next;
            });
          } else {
            setCuimsData(prev => patch(prev, { fullStale: false }));
          }
        })
        .catch(() => setCuimsData(prev => patch(prev, { fullStale: false })))
        .finally(() => setLoadingFullAttendance(false));
    }
  }, [activeTab, cuimsToken, cuimsData, loadingFullAttendance]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearInterval(id);
    };
  }, []);

  const realToday = todayKey(now);
  const isViewingToday = selectedDay === realToday;
  const nowMin = nowMinutes(now);
  const nowSec = nowSeconds(now);

  const previewSeconds = useMemo(() => {
    if (isViewingToday) return nowSec;
    const daySchedule = PEOPLE[viewer].schedule[selectedDay];
    const firstIdx = daySchedule ? daySchedule.findIndex(Boolean) : -1;
    return firstIdx === -1 ? timeToSeconds(PERIODS[0].start) : timeToSeconds(PERIODS[firstIdx].start);
  }, [isViewingToday, nowSec, selectedDay, viewer]);

  const primaryPerson = PEOPLE[viewer];
  const secondaryPerson = viewer === "you" ? PEOPLE.friend : PEOPLE.you;

  const primaryStatus = getStatusAt(primaryPerson, selectedDay, previewSeconds);
  const secondaryStatus = getStatusAt(secondaryPerson, selectedDay, previewSeconds);

  const mutualBlocks = useMemo(
    () => getMutualFreeBlocks(PEOPLE.you, PEOPLE.friend, selectedDay),
    [selectedDay]
  );

  const upcomingBlocks = isViewingToday
    ? mutualBlocks.filter((b) => b.end > nowMin)
    : mutualBlocks;

  const freeNowBlock = isViewingToday
    ? mutualBlocks.find((b) => nowMin >= b.start && nowMin < b.end)
    : null;

  const heroBlock = freeNowBlock ?? upcomingBlocks[0] ?? null;
  const totalFreeMinutes = upcomingBlocks.reduce((sum, b) => sum + b.duration, 0);
  const longestBlock = upcomingBlocks.reduce(
    (max, b) => (b.duration > (max?.duration ?? 0) ? b : max),
    null
  );

  const dateLabel = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const { greeting, compliment } = viewer === "friend" ? parvaazGreeting(now) : simpleGreeting(now);

  return (
    <>
      <div
        className={`fixed top-3 left-1/2 z-[100] -translate-x-1/2 pointer-events-none rounded-full px-4 py-2 text-xs font-semibold text-white shadow-lg transition-all duration-300 ${
          toast.isError ? 'bg-[#E04436]' : 'bg-emerald-950'
        } ${
          showUpdatedToast ? 'translate-y-0 opacity-100' : '-translate-y-6 opacity-0'
        }`}
        role="status"
        aria-live="polite"
      >
        {toast.text}
      </div>
      {!hasIdentified && (
        <OTPModal
          onComplete={(identity) => {
            localStorage.setItem("user_identity", identity);
            setViewer(identity);
            setHasIdentified(true);
          }}
        />
      )}
      <div className="bg-ambient min-h-screen transition-colors duration-500" style={{ backgroundColor: TAB_COLORS[activeTab] }}>
        <div className="safe-top mx-auto flex min-h-screen w-full max-w-md flex-col px-4 pb-28 pt-6">
        <header className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[32px] font-serif leading-none text-emerald-950">
              {greeting}
            </h2>
            {compliment && (
              <p className="mt-0.5 text-[13px] font-medium leading-snug text-emerald-800/80">{compliment}</p>
            )}
            <p className="mt-1.5 text-[12px] text-emerald-950/75 font-semibold">{dateLabel}</p>
          </div>
          <div className="flex shrink-0 -space-x-2">
            {Object.values(PEOPLE).map((p) => (
              <button
                key={p.id}
                onClick={() => setViewer(p.id)}
                className={`press flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-emerald-950 bg-gradient-to-br text-[12px] font-semibold text-emerald-950 ring-2 bg-clip-padding transition-shadow ${p.gradient} ${
                  viewer === p.id ? "ring-emerald-950" : "ring-transparent"
                }`}
              >
                {p.initials}
              </button>
            ))}
          </div>
        </header>

        <InstallPrompt />

        <DaySelector selectedDay={selectedDay} todayKey={realToday} onSelect={setSelectedDay} />

        {activeTab === "today" && (
          <div key="today" className="animate-fade-up mt-5 flex flex-col gap-3">
            <div className="comic-card p-4 overflow-hidden">
              <div className="-mx-4 -mt-4 mb-3 h-52 overflow-hidden border-b-[1.5px] border-emerald-950">
                <BeagleScene
                  busy={primaryStatus.type === "class" || primaryStatus.type === "lab"}
                  hour={now.getHours()}
                  className="h-full"
                />
              </div>
              <HeroStatus
                status={primaryStatus}
                isToday={isViewingToday}
                dayLabel={`${selectedDay} schedule`}
                showMascot={viewer === "friend"}
              />
            </div>

            <div className="strip grid grid-cols-2">
              <StatCard
                color="#FFD9CC"
                label={secondaryPerson.name}
                value={(STATUS_META[secondaryStatus.type] ?? STATUS_META.off).label}
                sub={
                  secondaryStatus.type === "class" || secondaryStatus.type === "lab" ? (
                    <span className="mt-0.5 inline-flex items-center rounded-lg bg-emerald-900/10 px-2 py-0.5 text-[20px] font-bold leading-none text-emerald-950">
                      {secondaryStatus.room ? secondaryStatus.room.replace("Block-", "") : courseNumber(secondaryStatus.subject)}
                    </span>
                  ) : secondaryStatus.secondsToStart ? (
                    <span className="tabular-nums">In {countdownLabel(secondaryStatus.secondsToStart)}</span>
                  ) : (
                    "Available"
                  )
                }
                right={<StatusRing status={secondaryStatus} id="secondary-ring" />}
              />

              <StatCard
                color={freeNowBlock ? "#FFD23F" : "#FFF3C9"}
                label="Free To Meet"
                value={freeNowBlock ? "Yes" : "No"}
                sub={
                  freeNowBlock ? (
                    <span className="tabular-nums">
                      {countdownLabel(freeNowBlock.end * 60 - nowSec)} left
                    </span>
                  ) : heroBlock ? (
                    `Next at ${minutesToLabel(heroBlock.start)}`
                  ) : (
                    "Not today"
                  )
                }
              />

              <StatCard
                color="#D8F2CD"
                label="Free Windows"
                value={upcomingBlocks.length}
                unit={isViewingToday ? "left today" : "today"}
                sub={`${durationLabel(totalFreeMinutes)} total`}
              />

              <StatCard
                color="#E6DDFC"
                label="Longest Window"
                value={longestBlock ? durationLabel(longestBlock.duration).split(" ")[0] : "–"}
                unit={longestBlock ? durationLabel(longestBlock.duration).split(" ")[1] : ""}
                sub={longestBlock ? `Starts ${minutesToLabel(longestBlock.start)}` : "None left"}
              />
            </div>

            <MeetupCard
              block={heroBlock}
              isToday={isViewingToday}
              dayLabel={selectedDay}
            />
          </div>
        )}

        {activeTab === "schedule" && (
          <div key="schedule" className="animate-fade-up mt-5 flex flex-col gap-3">
            <PersonToggle people={PEOPLE} active={viewer} onChange={setViewer} />
            <ScheduleList
              person={PEOPLE[viewer]}
              day={selectedDay}
              isToday={isViewingToday}
              nowMin={nowMin}
            />
          </div>
        )}

        {activeTab === "together" && (
          <div key="together" className="animate-fade-up mt-5">
            <TogetherView
              you={PEOPLE.you}
              friend={PEOPLE.friend}
              todayKey={realToday}
              nowMin={nowMin}
            />
          </div>
        )}

        {activeTab === "attendance" && (
          <div key="attendance" className="animate-fade-up mt-5">
            {!cuimsToken ? (
              <Login onLoginSuccess={handleCuimsLogin} />
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between px-2 mb-2">
                  <h3 className="font-serif text-2xl text-emerald-950 flex items-center gap-3">
                    {cuimsData?.profile?.name && cuimsData.profile.name !== 'Unknown' ? `${cuimsData.profile.name.split(' ')[0]}'s Attendance` : 'Your Attendance'}
                    <button 
                      onClick={() => setShowFilter(!showFilter)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full font-sans text-[10px] font-bold transition-all ${
                        showFilter ? 'bg-emerald-950 text-white' : 'bg-emerald-900/10 text-emerald-900 hover:bg-emerald-900/20'
                      }`}
                    >
                      <HiOutlineAdjustmentsHorizontal className="w-3.5 h-3.5" />
                      Target: {globalTarget}%
                    </button>
                  </h3>
                  <button 
                    onClick={handleLogout}
                    className="text-xs font-semibold text-emerald-950/60 hover:text-emerald-950 transition-colors"
                  >
                    Logout
                  </button>
                </div>

                {BACKGROUND_ALERTS && !alertsOn && (
                  <div className="flex items-center justify-between gap-3 comic-card px-4 py-3">
                    <p className="text-[11px] font-medium leading-snug text-emerald-950/70">
                      {pushSupported()
                        ? 'Get a notification when attendance is marked. Our server keeps your password in memory to check for you.'
                        : 'To get attendance notifications, add this app to your Home Screen and open it from there.'}
                    </p>
                    {pushSupported() && (
                      <button
                        onClick={handleEnableAlerts}
                        disabled={alertsBusy}
                        className="press shrink-0 rounded-full bg-[#E04436] px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                      >
                        {alertsBusy ? 'Turning on...' : 'Turn on'}
                      </button>
                    )}
                  </div>
                )}

                {showFilter && (
                  <div className="flex flex-col gap-3 bg-white/60 rounded-[20px] px-4 py-4 mb-1 ring-1 ring-emerald-900/10 shadow-sm backdrop-blur-md animate-fade-up">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-950/80">Adjust Minimum Target</span>
                      <div className="flex items-center gap-3 bg-white/80 rounded-full px-1 py-1 shadow-sm ring-1 ring-emerald-900/5">
                        <button 
                          onClick={() => setGlobalTarget(Math.max(50, globalTarget - 1))}
                          className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-emerald-100 active:bg-emerald-200 text-emerald-900 transition-colors"
                        >
                          <HiOutlineMinus className="w-4 h-4" />
                        </button>
                        <span className="text-sm font-bold text-emerald-950 w-9 text-center">{globalTarget}%</span>
                        <button 
                          onClick={() => setGlobalTarget(Math.min(100, globalTarget + 1))}
                          className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-emerald-100 active:bg-emerald-200 text-emerald-900 transition-colors"
                        >
                          <HiOutlinePlus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {Array.isArray(cuimsData?.attendance?.subjects) ? (
                  cuimsData.attendance.subjects.length > 0 ? (
                    cuimsData.attendance.subjects.map((subj, idx) => {
                      const fullRecord = cuimsData.attendance.fullAttendance?.find(f => f.title === subj.Title);
                      return (
                        <AttendanceCard 
                          key={subj.EncryptCode || idx} 
                          subject={subj} 
                          index={idx} 
                          targetPercent={globalTarget} 
                          fullRecords={fullRecord?.records || null}
                          isLoadingFull={loadingFullAttendance}
                        />
                      );
                    })
                  ) : (
                    <div className="animate-fade-up comic-card p-8 flex flex-col items-center justify-center text-center">
                      <div className="mb-3"><SleepyBeagle /></div>
                      <p className="text-sm text-emerald-950/70 font-medium">
                        {cuimsData.attendance.error
                          ? "The university portal didn't send your attendance. Reopen the app later to try again."
                          : "No attendance records found."}
                      </p>
                    </div>
                  )
                ) : (
                  <div className="animate-fade-up comic-card p-8 flex flex-col items-center justify-center text-center">
                    <div className="mb-3"><SleepyBeagle /></div>
                    <p className="text-sm text-emerald-950/60 font-medium">
                      Attendance data is currently unavailable. The university portal might be down or updating.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "marks" && (
          <div key="marks" className="animate-fade-up mt-5">
            {!cuimsToken ? (
              <Login onLoginSuccess={handleCuimsLogin} />
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between px-2 mb-2">
                  <h3 className="font-serif text-2xl text-emerald-950">
                    Your Marks
                  </h3>
                  <button 
                    onClick={handleLogout}
                    className="text-xs font-semibold text-emerald-950/60 hover:text-emerald-950 transition-colors"
                  >
                    Logout
                  </button>
                </div>
                
                {cuimsData?.results?.semesters?.length > 0 ? <ResultsCard results={cuimsData.results} /> : <CgpaCard />}

                {cuimsData?.marks?.sessions?.length > 1 && (
                  <div className="flex overflow-x-auto gap-2 px-1 pb-2 no-scrollbar">
                    {cuimsData.marks.sessions.map((sess) => (
                      <button
                        key={sess.value}
                        onClick={() => setActiveSession(sess.value)}
                        className={`whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                          activeSession === sess.value
                            ? "bg-emerald-950 text-white"
                            : "bg-white text-emerald-950/70 ring-1 ring-emerald-950/15"
                        }`}
                      >
                        {sess.name}
                        {sess.isCurrent && " ●"}
                      </button>
                    ))}
                  </div>
                )}

                {activeSession && Array.isArray(cuimsData?.marks?.data?.[activeSession]) && cuimsData.marks.data[activeSession].length > 0 ? (
                  <>
                    <PerformanceChart sessionData={cuimsData.marks.data[activeSession]} />
                    {cuimsData.marks.data[activeSession].map((subj, i) => (
                      <MarksCard key={`${activeSession}-${i}`} subject={subj} />
                    ))}
                  </>
                ) : (
                  <div className="animate-fade-up comic-card p-8 flex flex-col items-center justify-center text-center">
                    <div className="mb-3"><SleepyBeagle /></div>
                    <p className="text-sm text-emerald-950/60 font-medium">No marks from the university portal yet.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <BottomNav active={activeTab} onChange={setActiveTab} />
    </div>
    </>
  );
}
