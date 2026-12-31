import { useCallback, useEffect, useRef, useState } from "react";
import { HiArrowPath, HiXMark } from "react-icons/hi2";
import { API_BASE_URL } from "../config";
import { readJson, SERVER_DOWN } from "../utils/api";

const fieldClass = "h-12 w-full rounded-xl bg-ink/[0.05] px-4 text-[16px] font-medium text-ink outline-none placeholder:text-ink-soft focus:ring-2 focus:ring-accent disabled:opacity-60";

function savedLogin() {
  try {
    return JSON.parse(localStorage.getItem("cuims_creds")) || {};
  } catch {
    return {};
  }
}

async function post(path, body) {
  const response = await fetch(`${API_BASE_URL}/api/login/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await readJson(response);
  if (response.ok && result.success) return result;
  throw Object.assign(new Error(result.error || "Login failed"), { code: result.code });
}

/**
 * University login, typed by the student, captcha included. The first sign-in asks
 * for the ID and password; an update (with onCancel, in the bottom sheet) goes
 * straight to the captcha.
 */
export default function Login({ onLoginSuccess, onCancel, onBusyChange }) {
  const [uid, setUid] = useState(() => savedLogin().uid ?? "");
  const [password, setPassword] = useState(() => savedLogin().password ?? "");
  const [captcha, setCaptcha] = useState(null); // { loginId, image }
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(null); // "captcha" | "login"
  const [error, setError] = useState("");
  const started = useRef(false);
  const mounted = useRef(true);
  const reading = busy === "login";

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => onBusyChange?.(reading), [reading, onBusyChange]);

  const getCaptcha = useCallback(async (id) => {
    setBusy("captcha");
    setCaptcha(null);
    setText("");
    try {
      const result = await post("start", { uid: id.trim() });
      setCaptcha({ loginId: result.loginId, image: result.captcha });
    } catch (err) {
      setError(err instanceof TypeError ? SERVER_DOWN : err.message);
    }
    setBusy(null);
  }, []);

  useEffect(() => {
    if (started.current || !onCancel || !uid || !password) return;
    started.current = true;
    getCaptcha(uid);
  }, [onCancel, uid, password, getCaptcha]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!captcha) return getCaptcha(uid);

    setBusy("login");
    try {
      const result = await post("finish", { loginId: captcha.loginId, password, captcha: text.trim() });
      if (!mounted.current) return; // Logged out of the app meanwhile
      onLoginSuccess(result.token, result.data, uid.trim(), password);
    } catch (err) {
      setError(err instanceof TypeError ? SERVER_DOWN : err.message);
      if (err.code === "WRONG_CAPTCHA") {
        setError("That captcha didn't match. Type the new one");
        await getCaptcha(uid);
        return;
      }
      if (err.code === "INCORRECT_CREDENTIALS") {
        // Never send a rejected password again by itself
        localStorage.removeItem("cuims_creds");
        setPassword("");
      }
      setCaptcha(null);
      setText("");
      setBusy(null);
    }
  };

  const askDetails = !captcha && busy !== "captcha";

  return (
    <section className={`w-full p-5 ${onCancel ? "" : "card animate-fade-up"}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">{onCancel && !askDetails ? "Get your latest marks" : "University login"}</h3>
        {onCancel && (
          <button onClick={onCancel} aria-label={reading ? "Hide" : "Not now"} className="press -mr-2 -mt-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-soft">
            <HiXMark className="h-6 w-6" />
          </button>
        )}
      </div>
      <p className="mt-1 text-[15px] leading-snug text-ink-soft">{busy === "login" ? "You can hide this and keep using the app. Don't open the university website until it finishes" : "Type the captcha to log in. Close the university website first"}</p>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
        {askDetails ? (
          <>
            <input id="uid" aria-label="University ID" placeholder="University ID" value={uid} onChange={(e) => setUid(e.target.value)} autoComplete="username" autoCapitalize="characters" required className={fieldClass} />
            <input id="password" type="password" aria-label="Password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required className={fieldClass} />
          </>
        ) : (
          <>
            <p className="text-[15px] font-semibold text-ink">{uid.trim().toUpperCase()}</p>
            <div className="flex h-24 items-center justify-center rounded-xl border border-line bg-white">
              {captcha ? (
                <img src={captcha.image} alt="Captcha from the university login page" className="h-16 max-w-[90%] object-contain" />
              ) : (
                <p className="text-[15px] text-ink-soft">Getting the captcha</p>
              )}
            </div>
            <div className="flex gap-2">
              <input
                key={captcha?.loginId}
                id="captcha"
                aria-label="Type the captcha"
                placeholder="Type the captcha"
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={!captcha || busy === "login"}
                autoFocus
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                className={fieldClass}
              />
              <button type="button" onClick={() => { setError(""); getCaptcha(uid); }} disabled={!!busy} aria-label="Get a new captcha" className="press flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink/[0.05] text-ink disabled:opacity-50">
                <HiArrowPath className={`h-5 w-5 ${busy === "captcha" ? "animate-spin" : ""}`} />
              </button>
            </div>
          </>
        )}

        {error && <p role="alert" className="rounded-xl bg-[#FFE6E6] px-4 py-3 text-[15px] font-medium leading-snug text-[#8E1F28]">{error}</p>}

        <button type="submit" disabled={!!busy} className="press h-12 rounded-xl bg-accent text-[16px] font-semibold text-white disabled:opacity-60">
          {busy === "login" ? "Getting your data, this can take a minute" : askDetails ? "Continue" : "Log in"}
        </button>
      </form>
    </section>
  );
}
