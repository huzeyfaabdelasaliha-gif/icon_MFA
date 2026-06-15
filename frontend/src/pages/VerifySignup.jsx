import { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const LENGTH = 6;

function useCountdown(expiresAtMs) {
  const compute = () =>
    expiresAtMs ? Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000)) : 0;
  const [remaining, setRemaining] = useState(compute);
  useEffect(() => {
    if (!expiresAtMs) return;
    setRemaining(compute());
    const id = setInterval(() => setRemaining(compute()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAtMs]);
  return remaining;
}

export default function VerifySignup() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [digits, setDigits] = useState(Array(LENGTH).fill(""));
  const [submitting, setSubmitting] = useState(false);
  const inputs = useRef([]);

  const [pendingId] = useState(() => sessionStorage.getItem("mfa_pending_id"));
  const [signalNumber] = useState(
    () => sessionStorage.getItem("mfa_pending_signal") || "your Signal number"
  );
  const [expiresAt] = useState(
    () => Number(sessionStorage.getItem("mfa_pending_expires") || 0)
  );
  const remaining = useCountdown(expiresAt);

  useEffect(() => {
    if (!pendingId) navigate("/signup", { replace: true });
  }, [pendingId, navigate]);

  const setDigit = (i, v) => {
    const c = v.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = c;
    setDigits(next);
    if (c && i < LENGTH - 1) inputs.current[i + 1]?.focus();
  };

  const onKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
  };

  const onPaste = (e) => {
    const txt = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!txt) return;
    e.preventDefault();
    const next = Array(LENGTH).fill("");
    for (let i = 0; i < txt.length; i++) next[i] = txt[i];
    setDigits(next);
    inputs.current[Math.min(txt.length, LENGTH - 1)]?.focus();
  };

  const submit = async (e) => {
    e?.preventDefault?.();
    const otp = digits.join("");
    if (otp.length !== LENGTH) {
      toast.error("Enter all 6 digits.");
      return;
    }
    setSubmitting(true);
    try {
      const r = await api.post("/auth/signup/verify", { pending_id: pendingId, otp });
      sessionStorage.removeItem("mfa_pending_id");
      sessionStorage.removeItem("mfa_pending_expires");
      sessionStorage.removeItem("mfa_pending_signal");
      login(r.data.access_token, r.data.user);
      toast.success("Signal number verified. Welcome.");
      navigate("/welcome", { replace: true });
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Verification failed");
      setDigits(Array(LENGTH).fill(""));
      inputs.current[0]?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  return (
    <div className="min-h-screen bg-[#030303] text-white flex items-center justify-center p-6 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1585079374502-415f8516dcc3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwxfHxmaW5nZXJwcmludCUyMHNlY3VyaXR5JTIwbG9ja3xlbnwwfHx8fDE3ODEwMDM2MjR8MA&ixlib=rb-4.1.0&q=85')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80 pointer-events-none" />

      <form
        onSubmit={submit}
        className="relative z-10 w-full max-w-lg border border-white/10 bg-[#0A0A0A]/80 backdrop-blur-md p-10 md:p-12"
        data-testid="signup-verify-form"
      >
        <div className="flex items-center gap-2 mb-6">
          <ShieldCheck className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
          <span className="text-[10px] tracking-[0.3em] uppercase text-blue-400 font-mono">
            /// verify your signal number
          </span>
        </div>

        <h2
          className="text-3xl md:text-4xl tracking-tighter font-light mb-2"
          style={{ fontFamily: "Outfit, sans-serif" }}
        >
          Enter the code we sent you
        </h2>
        <p className="text-white/50 font-mono text-sm mb-3">
          We delivered a 6-digit code over Signal to{" "}
          <span className="text-white font-bold break-all" data-testid="signup-verify-number">{signalNumber}</span>.
        </p>
        <p className="text-white/40 font-mono text-xs mb-10">
          Your account is not active yet. Verification expires in{" "}
          <span
            className={"text-white " + (remaining < 30 ? "text-red-400" : "")}
            data-testid="signup-verify-countdown"
          >
            {mm}:{ss}
          </span>
          .
        </p>

        <div className="flex gap-2 sm:gap-3 mb-10" onPaste={onPaste} data-testid="signup-verify-inputs">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (inputs.current[i] = el)}
              data-testid={`signup-verify-input-${i}`}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              inputMode="numeric"
              maxLength={1}
              className="w-12 h-14 sm:w-14 sm:h-16 border border-white/20 bg-black text-center text-2xl font-bold font-mono text-white focus:border-blue-500 focus:outline-none focus:shadow-[0_0_15px_rgba(58,118,240,0.3)] transition-all"
            />
          ))}
        </div>

        <button
          type="submit"
          data-testid="signup-verify-submit-button"
          disabled={submitting || remaining === 0}
          className="w-full bg-blue-600 text-white font-bold uppercase tracking-[0.25em] text-xs py-4 hover:bg-blue-500 hover:-translate-y-px transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0"
        >
          {submitting ? "Verifying..." : "Verify & finish signup"}
        </button>

        <p className="mt-8 font-mono text-xs text-white/50">
          Wrong number?{" "}
          <Link
            to="/signup"
            data-testid="signup-verify-back-link"
            className="text-blue-400 hover:text-blue-300 underline underline-offset-4"
          >
            Start over
          </Link>
        </p>
      </form>
    </div>
  );
}
