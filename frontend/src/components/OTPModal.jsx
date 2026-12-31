import { useState } from "react";
import BeagleScene from "./BeagleScene.jsx";

export default function OTPModal({ onComplete }) {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (otp === "0208") {
      onComplete("friend");
    } else if (otp === "") {
      onComplete("you");
    } else {
      setError(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-emerald-950/40 p-4">
      <div className="w-full max-w-sm border border-emerald-950 bg-white animate-pop-in overflow-hidden p-6">
        <div className="-mx-6 -mt-6 mb-5 h-40 overflow-hidden border-b border-emerald-950">
          <BeagleScene hour={new Date().getHours()} className="h-full" />
        </div>
        <h2 className="mb-2 text-3xl font-serif text-emerald-950">Welcome!</h2>
        <p className="mb-6 text-sm text-emerald-950/60">
          Enter OTP if you are Parvaaz, or just continue if you are Saurav.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value);
                setError(false);
              }}
              className={`w-full rounded-none border border-emerald-950/50 bg-transparent px-4 py-3 text-emerald-950 outline-none transition-all focus:bg-emerald-900/10 focus:ring-2 ${
                error ? "ring-2 ring-rose-500" : "focus:ring-emerald-900/20"
              }`}
            />
            {error && <p className="mt-2 text-xs text-rose-400">Incorrect OTP.</p>}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => onComplete("you")}
              className="flex-1 rounded-none border border-emerald-950/50 bg-transparent px-4 py-3 font-semibold text-emerald-950 hover:bg-emerald-900/10 active:scale-95 transition-all"
            >
              I am Saurav
            </button>
            <button
              type="submit"
              className="flex-1 rounded-md bg-[#1B1A18] px-4 py-3 font-semibold text-white hover:opacity-90 active:scale-95 transition-all"
            >
              Enter
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
