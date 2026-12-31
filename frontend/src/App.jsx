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
import BottomSheet from "./components/BottomSheet.jsx";
import SkyHeader from "./components/SkyHeader.jsx";
import HeroStatus from "./components/HeroStatus.jsx";
import StatCard from "./components/StatCard.jsx";
import DayTimeline from "./components/DayTimeline.jsx";
import PersonToggle from "./components/PersonToggle.jsx";
import ScheduleList from "./components/ScheduleList.jsx";
import TogetherView from "./components/TogetherView.jsx";
import BottomNav from "./components/BottomNav.jsx";
import InstallPrompt from "./components/InstallPrompt.jsx";
import OTPModal from "./components/OTPModal.jsx";
import Login from "./pages/Login.jsx";
import AttendanceCard from "./components/AttendanceCard.jsx";
import AbsencePlanner from "./components/AbsencePlanner.jsx";
import AlertsCard from "./components/AlertsCard.jsx";
import UpdateBar from "./components/UpdateBar.jsx";
import MarksSections from "./components/MarksSections.jsx";
import Segmented from "./components/Segmented.jsx";
import ResultsCard from "./components/ResultsCard.jsx";
// The earlier clean white look, kept as a second style
import SimpleHeroStatus from "./components/simple/HeroStatus.jsx";
import SimpleStatCard from "./components/simple/StatCard.jsx";
import SimpleDaySelector from "./components/simple/DaySelector.jsx";
import SimplePersonToggle from "./components/simple/PersonToggle.jsx";
import SimpleDayTimeline from "./components/simple/DayTimeline.jsx";
import SimpleScheduleList from "./components/simple/ScheduleList.jsx";
import SimpleTogetherView from "./components/simple/TogetherView.jsx";
import SimpleBottomNav from "./components/simple/BottomNav.jsx";
import SimpleResultsCard from "./components/simple/ResultsCard.jsx";
import { parvaazGreeting, simpleGreeting } from "./data/greetings.js";
import useUiStyle from "./hooks/useUiStyle.js";
import { canAskLogin, keepOldSections, loginDue, markAttendanceUpdated, minutesToWait, notifyChanges, PORTAL_EMPTY, recordLogin, snoozeLogin, updatedAt } from "./utils/portalData.js";
import { readJson, SERVER_DOWN } from "./utils/api.js";
import { API_BASE_URL } from "./config.js";
import { disablePush, enablePush, pushEnabled, pushSupported } from "./utils/push.js";
import { HiAcademicCap, HiBell, HiClock, HiSwatch, HiUser, HiOutlineAdjustmentsHorizontal, HiOutlineMinus, HiOutlinePlus } from 'react-icons/hi2';

const REAL_TODAY = todayKey();
const DEFAULT_DAY = DAYS.includes(REAL_TODAY) ? REAL_TODAY : "Mon";

export default function App() {
  const [simple, toggleStyle] = useUiStyle();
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
  const [globalTarget, setGlobalTarget] = useState(() => Number(localStorage.getItem("global_target")) || 75);
  const [showFilter, setShowFilter] = useState(false);
  const [attendanceView, setAttendanceView] = useState("now");

  const [showUpdatedToast, setShowUpdatedToast] = useState(false);
  const [toast, setToast] = useState({ text: 'Data updated', isError: false });
  const toastTimer = useRef(null);
  const showToast = useCallback((text, isError) => {
    setToast({ text, isError });
    setShowUpdatedToast(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setShowUpdatedToast(false), isError ? 6000 : 2500);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // Marks and results need a real login, always finished by the student typing the captcha
  // null, "open", or "hidden" while a login finishes in the background
  const [loginSheet, setLoginSheet] = useState(null);
  const [reading, setReading] = useState(false);
  const wasReading = useRef(false);
  const handleReading = useCallback((busy) => {
    setReading(busy);
    // Bring the sheet back if a hidden login ends without success
    if (!busy && wasReading.current) setLoginSheet((s) => s && "open");
    wasReading.current = busy;
  }, []);
  const closeLoginSheet = () => {
    if (reading) return setLoginSheet("hidden");
    snoozeLogin();
    setLoginSheet(null);
  };
  const handleUpdate = useCallback(() => {
    const minutes = minutesToWait();
    if (minutes) showToast(`Please wait ${minutes} more minute${minutes === 1 ? '' : 's'} before logging in again`, true);
    else setLoginSheet("open");
  }, [showToast]);

  // Attendance refreshes from saved report ids: no login, and no effect on the university website
  const [refreshing, setRefreshing] = useState(false);
  const refreshBusy = useRef(false);
  const lastCheck = useRef(0);
  const refreshAttendance = useCallback(async (quiet) => {
    const { reportId, sessionId } = cuimsData?.attendance ?? {};
    if (!reportId) {
      if (!quiet) handleUpdate();
      return;
    }
    if (refreshBusy.current) return;
    refreshBusy.current = true;
    setRefreshing(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, sessionId }),
      });
      const result = await readJson(response);
      if (response.ok && result.success) {
        const next = { ...cuimsData, attendance: result.attendance };
        notifyChanges(cuimsData, next);
        localStorage.setItem("cuims_data", JSON.stringify(next));
        markAttendanceUpdated();
        setCuimsData(next);
        if (!quiet) showToast("Attendance updated", false);
      } else if (quiet) {
        // The saved report id stopped working, so a new login is needed
        if (result.code === "NEEDS_LOGIN" && canAskLogin()) setLoginSheet("open");
      } else {
        showToast(result.error || PORTAL_EMPTY, true);
        if (result.code === "NEEDS_LOGIN") handleUpdate();
      }
    } catch {
      if (!quiet) showToast(SERVER_DOWN, true);
    }
    refreshBusy.current = false;
    setRefreshing(false);
  }, [cuimsData, handleUpdate, showToast]);

  // On opening or returning: check attendance, and ask for the captcha when marks need a new login
  useEffect(() => {
    if (!cuimsToken) return;
    const check = () => {
      if (document.visibilityState === "visible" && Date.now() - updatedAt("cuims_updated_at") > 5 * 60 * 1000 && Date.now() - lastCheck.current > 5 * 60 * 1000) {
        lastCheck.current = Date.now();
        refreshAttendance(true);
      }
      if (document.visibilityState === "visible" && hasIdentified && loginDue(cuimsData)) setLoginSheet("open");
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [cuimsToken, cuimsData, hasIdentified, refreshAttendance]);

  const [alertsOn, setAlertsOn] = useState(pushEnabled);
  const [alertsBusy, setAlertsBusy] = useState(false);
  const [alertsSheet, setAlertsSheet] = useState(false);
  const { reportId, sessionId } = cuimsData?.attendance ?? {};

  // Register again on every open, in case the server restarted, and when the ids change
  useEffect(() => {
    if (cuimsToken && reportId && pushEnabled()) {
      enablePush({ reportId, sessionId }).catch((err) => console.log('[Alerts]', err.message));
    }
  }, [cuimsToken, reportId, sessionId]);

  const handleToggleAlerts = async () => {
    setAlertsBusy(true);
    try {
      if (alertsOn) await disablePush(reportId);
      else await enablePush({ reportId, sessionId }, true);
      setAlertsOn(!alertsOn);
      setAlertsSheet(false);
      showToast(alertsOn ? 'Attendance alerts are off' : 'Attendance alerts are on', false);
    } catch (err) {
      showToast(err instanceof TypeError ? SERVER_DOWN : err.message, true);
    }
    setAlertsBusy(false);
  };

  const handleLogout = () => {
    disablePush(reportId);
    localStorage.removeItem("cuims_token");
    localStorage.removeItem("cuims_data");
    localStorage.removeItem("cuims_creds");
    localStorage.removeItem("cuims_updated_at");
    localStorage.removeItem("cuims_marks_at");
    localStorage.removeItem("cuims_ask_after");
    setAlertsOn(false);
    wasReading.current = false;
    setReading(false);
    setLoginSheet(null);
    setCuimsToken(null);
    setCuimsData(null);
  };

  const handleCuimsLogin = (token, data, uid, password) => {
    localStorage.setItem("cuims_token", token);
    if (recordLogin(data)) showToast('Data updated', false);
    else showToast(PORTAL_EMPTY, true);
    if (cuimsData) {
      keepOldSections(cuimsData, data);
      notifyChanges(cuimsData, data);
    }
    wasReading.current = false;
    setLoginSheet(null);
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

  useEffect(() => {
    localStorage.setItem("active_tab", activeTab);
  }, [activeTab]);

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

  const dateLabel = now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  const { greeting, compliment } = viewer === "friend" ? parvaazGreeting(now) : simpleGreeting(now);

  const heroDayLabel = `${selectedDay} at ${minutesToLabel(previewSeconds / 60)}`;
  const Days = simple ? SimpleDaySelector : DaySelector;
  const Stat = simple ? SimpleStatCard : StatCard;
  const Timeline = simple ? SimpleDayTimeline : DayTimeline;
  const Together = simple ? SimpleTogetherView : TogetherView;
  const Results = simple ? SimpleResultsCard : ResultsCard;
  const Nav = simple ? SimpleBottomNav : BottomNav;

  const topBar = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[24px] max-[380px]:text-[21px] font-bold leading-tight tracking-[-0.02em]">
          {greeting}
        </h2>
        {compliment && (
          <p className="mt-0.5 text-[15px] font-medium leading-snug">{compliment}</p>
        )}
        <p className="mt-0.5 text-[15px] font-medium">{dateLabel}</p>
      </div>
      <div className="flex shrink-0 gap-1.5">
        {alertsOn && cuimsToken && (
          <button
            onClick={() => setAlertsSheet(true)}
            aria-label="Attendance alerts are on"
            title="Attendance alerts"
            className={`press relative flex h-10 w-10 items-center justify-center rounded-full ${simple ? "bg-ink/[0.06] text-ink" : "bg-white/20 text-white"}`}
          >
            <HiBell className="h-6 w-6" />
            <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#3EDC84] ring-2 ring-white" />
          </button>
        )}
        <button
          onClick={toggleStyle}
          aria-label={simple ? "Switch to the colourful look" : "Switch to the simple look"}
          title={simple ? "Colourful look" : "Simple look"}
          className={`press flex h-10 w-10 items-center justify-center rounded-full ${simple ? "bg-accent-soft text-accent" : "bg-white/20 text-white"}`}
        >
          <HiSwatch className="h-6 w-6" />
        </button>
        {Object.values(PEOPLE).map((p) => (
          <button
            key={p.id}
            onClick={() => setViewer(p.id)}
            className={`press flex h-10 w-10 items-center justify-center rounded-full text-[15px] font-semibold transition-colors ${
              viewer === p.id ? (simple ? "bg-ink text-white" : "bg-white text-ink") : simple ? "bg-ink/[0.06] text-ink" : "bg-white/20 text-white"
            }`}
          >
            {p.initials}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <div
        className={`fixed bottom-28 left-1/2 z-[100] -translate-x-1/2 pointer-events-none w-max max-w-[90vw] rounded-2xl px-4 py-2.5 text-center text-[14px] font-semibold text-white shadow-lg transition-all duration-300 ${
          toast.isError ? 'bg-[#D3362D]' : 'bg-ink'
        } ${
          showUpdatedToast ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
        }`}
        role="status"
        aria-live="polite"
      >
        {toast.text}
      </div>
      <BottomSheet open={alertsSheet} onClose={() => setAlertsSheet(false)} label="Attendance alerts">
        <AlertsCard on={alertsOn} busy={alertsBusy} supported onToggle={handleToggleAlerts} />
      </BottomSheet>
      {loginSheet && cuimsToken && (
        <BottomSheet open={loginSheet === "open"} onClose={closeLoginSheet} label="University login">
          <Login onLoginSuccess={handleCuimsLogin} onCancel={closeLoginSheet} onBusyChange={handleReading} />
        </BottomSheet>
      )}
      {!hasIdentified && (
        <OTPModal
          onComplete={(identity) => {
            localStorage.setItem("user_identity", identity);
            setViewer(identity);
            setHasIdentified(true);
          }}
        />
      )}
      <div className="min-h-screen bg-page">
        {simple ? (
          <header className="safe-top mx-auto w-full max-w-md px-4 pb-1 text-ink">{topBar}</header>
        ) : (
          <SkyHeader now={now} compact={activeTab !== "today"}>
            {topBar}
            {activeTab === "today" && <HeroStatus status={primaryStatus} isToday={isViewingToday} dayLabel={heroDayLabel} />}
          </SkyHeader>
        )}
        <div className="mx-auto flex w-full max-w-md flex-col px-4 pb-32 pt-4">

        <InstallPrompt />

        {(activeTab === "today" || activeTab === "schedule") && (
          <Days selectedDay={selectedDay} todayKey={realToday} onSelect={setSelectedDay} />
        )}

        {activeTab === "today" && (
          <div key="today" className="animate-fade-up mt-4 flex flex-col gap-3">
            {simple && <SimpleHeroStatus status={primaryStatus} isToday={isViewingToday} dayLabel={heroDayLabel} />}
            <div className="grid grid-cols-2 gap-3">
              <Stat
                label={secondaryPerson.name}
                tone={secondaryStatus.type === "class" || secondaryStatus.type === "lab" ? "coral" : "green"}
                icon={secondaryStatus.type === "class" || secondaryStatus.type === "lab" ? HiAcademicCap : HiUser}
                value={(STATUS_META[secondaryStatus.type] ?? STATUS_META.off).label}
                sub={
                  secondaryStatus.type === "class" || secondaryStatus.type === "lab"
                    ? secondaryStatus.room
                      ? secondaryStatus.room.replace("Block-", "")
                      : courseNumber(secondaryStatus.subject)
                    : secondaryStatus.secondsToStart
                      ? `In ${countdownLabel(secondaryStatus.secondsToStart)}`
                      : null
                }
              />
              <Stat
                label="Free together"
                accent={!!freeNowBlock}
                tone={freeNowBlock ? "live" : "yellow"}
                icon={HiClock}
                value={freeNowBlock ? "Now" : heroBlock ? minutesToLabel(heroBlock.start) : isViewingToday ? "Not today" : "None"}
                sub={
                  freeNowBlock
                    ? `${countdownLabel(freeNowBlock.end * 60 - nowSec)} left`
                    : heroBlock
                      ? `For ${durationLabel(heroBlock.duration)}`
                      : null
                }
              />
            </div>

            <Timeline
              key={selectedDay}
              people={[primaryPerson, secondaryPerson]}
              day={selectedDay}
              blocks={mutualBlocks}
              nowMin={isViewingToday ? nowMin : null}
            />
          </div>
        )}

        {activeTab === "schedule" && (
          <div key="schedule" className="animate-fade-up mt-4 flex flex-col gap-3">
            {simple ? (
              <>
                <SimplePersonToggle people={PEOPLE} active={viewer} onChange={setViewer} />
                <SimpleScheduleList person={PEOPLE[viewer]} day={selectedDay} isToday={isViewingToday} nowMin={nowMin} nowSec={nowSec} />
              </>
            ) : (
            <ScheduleList
              toggle={<PersonToggle people={PEOPLE} active={viewer} onChange={setViewer} />}
              person={PEOPLE[viewer]}
              day={selectedDay}
              today={realToday}
              onSelectDay={setSelectedDay}
              nowMin={nowMin}
              nowSec={nowSec}
            />
            )}
          </div>
        )}

        {activeTab === "together" && (
          <div key="together" className="animate-fade-up">
            <Together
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
                  <h3 className="text-[20px] font-bold tracking-[-0.01em] text-ink flex items-center gap-3">
                    {cuimsData?.profile?.name && cuimsData.profile.name !== 'Unknown' ? `${cuimsData.profile.name[0].toUpperCase()}${cuimsData.profile.name.split(' ')[0].slice(1).toLowerCase()}'s Attendance` : 'Your Attendance'}
                    <button 
                      onClick={() => setShowFilter(!showFilter)}
                      className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-1 rounded-full font-sans text-[10px] font-bold transition-all ${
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

                <UpdateBar updatedAt={updatedAt("cuims_updated_at")} now={now} busy={refreshing} note="No login needed" onUpdate={() => refreshAttendance(false)} />

                {reportId && !alertsOn && attendanceView === "now" && (
                  <AlertsCard on={alertsOn} busy={alertsBusy} supported={pushSupported()} onToggle={handleToggleAlerts} />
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

                <Segmented options={[["now", "My attendance"], ["plan", "Plan absences"]]} value={attendanceView} onChange={setAttendanceView} />

                {attendanceView === "plan" ? (
                  // The logged-in student's own timetable, whoever is being viewed
                  <AbsencePlanner
                    person={PEOPLE[localStorage.getItem("user_identity")] ?? PEOPLE.you}
                    subjects={cuimsData?.attendance?.subjects ?? []}
                    target={globalTarget}
                    now={now}
                    plain={simple}
                  />
                ) : Array.isArray(cuimsData?.attendance?.subjects) ? (
                  cuimsData.attendance.subjects.length > 0 ? (
                    cuimsData.attendance.subjects.map((subj, idx) => {
                      const fullRecord = cuimsData.attendance.fullAttendance?.find(f => f.title === subj.Title);
                      return (
                        <AttendanceCard 
                          key={subj.EncryptCode || idx} 
                          subject={subj} 
                          index={idx} 
                          plain={simple}
                          targetPercent={globalTarget} 
                          fullRecords={fullRecord?.records || null}
                        />
                      );
                    })
                  ) : (
                    <div className="animate-fade-up card p-8 flex flex-col items-center justify-center text-center">
                      <p className="text-sm text-emerald-950/70 font-medium">
                        {cuimsData.attendance.error
                          ? "The university portal didn't send your attendance. Tap Update later to try again."
                          : "No attendance records found."}
                      </p>
                    </div>
                  )
                ) : (
                  <div className="animate-fade-up card p-8 flex flex-col items-center justify-center text-center">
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
                  <h3 className="text-[20px] font-bold tracking-[-0.01em] text-ink">
                    Your Marks
                  </h3>
                  <button 
                    onClick={handleLogout}
                    className="text-xs font-semibold text-emerald-950/60 hover:text-emerald-950 transition-colors"
                  >
                    Logout
                  </button>
                </div>
                
                <UpdateBar updatedAt={updatedAt("cuims_marks_at")} now={now} busy={reading} note="Needs the captcha, takes about a minute" onUpdate={handleUpdate} />

                <MarksSections marks={cuimsData?.marks} results={cuimsData?.results} Results={Results} />
              </div>
            )}
          </div>
        )}
      </div>

      <Nav active={activeTab} onChange={setActiveTab} />
    </div>
    </>
  );
}
