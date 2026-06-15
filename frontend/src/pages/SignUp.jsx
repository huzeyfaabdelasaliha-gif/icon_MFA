import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import BrandPanel from "@/components/BrandPanel";

export default function SignUp() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    signal_number: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const handle = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      const r = await api.post("/auth/signup/init", form);
      sessionStorage.setItem("mfa_pending_id", r.data.pending_id);
      sessionStorage.setItem("mfa_pending_signal", form.signal_number);
      sessionStorage.setItem(
        "mfa_pending_expires",
        String(Date.now() + r.data.expires_in * 1000)
      );
      toast.success("Code sent to your Signal number.");
      navigate("/verify-signup");
    } catch (err) {
      const detail = err?.response?.data?.detail;
      if (Array.isArray(detail)) {
        const fe = {};
        detail.forEach((d) => {
          const k = d.loc?.[d.loc.length - 1];
          if (k) fe[k] = d.msg;
        });
        setErrors(fe);
        toast.error("Please fix the highlighted fields.");
      } else {
        toast.error(typeof detail === "string" ? detail : "Signup failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "w-full bg-transparent border-0 border-b border-white/20 rounded-none focus:border-blue-500 focus:outline-none focus:ring-0 px-0 py-3 text-white placeholder:text-white/30 font-mono text-sm transition-colors";
  const labelCls =
    "block text-[10px] tracking-[0.25em] uppercase text-white/50 font-bold mb-2";

  return (
    <div className="min-h-screen grid lg:grid-cols-[40%_60%] bg-[#030303] text-white">
      <BrandPanel />

      <div className="flex items-center justify-center p-8 md:p-12 lg:p-16">
        <form
          onSubmit={submit}
          className="w-full max-w-md"
          data-testid="signup-form"
        >
          <p className="text-[10px] tracking-[0.3em] uppercase text-blue-400 mb-4 font-mono">
            /// new account
          </p>
          <h2
            className="text-4xl tracking-tighter font-light mb-2"
            style={{ fontFamily: "Outfit, sans-serif" }}
          >
            Create your account
          </h2>
          <p className="text-white/50 font-mono text-sm mb-10">
            We'll bind your Signal number for the second factor.
          </p>

          <div className="space-y-8">
            <div>
              <label className={labelCls}>Username</label>
              <input
                data-testid="signup-username-input"
                value={form.username}
                onChange={handle("username")}
                placeholder="ada_lovelace"
                className={inputCls}
                required
              />
              {errors.username && (
                <p className="text-red-400 text-xs mt-2 font-mono" data-testid="signup-username-error">{errors.username}</p>
              )}
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input
                data-testid="signup-email-input"
                type="email"
                value={form.email}
                onChange={handle("email")}
                placeholder="ada@example.com"
                className={inputCls}
                required
              />
              {errors.email && (
                <p className="text-red-400 text-xs mt-2 font-mono" data-testid="signup-email-error">{errors.email}</p>
              )}
            </div>
            <div>
              <label className={labelCls}>Password</label>
              <input
                data-testid="signup-password-input"
                type="password"
                value={form.password}
                onChange={handle("password")}
                placeholder="At least 8 characters"
                className={inputCls}
                required
                minLength={8}
              />
              {errors.password && (
                <p className="text-red-400 text-xs mt-2 font-mono" data-testid="signup-password-error">{errors.password}</p>
              )}
            </div>
            <div>
              <label className={labelCls}>Signal phone number</label>
              <input
                data-testid="signup-signal-input"
                value={form.signal_number}
                onChange={handle("signal_number")}
                placeholder="+14155551234"
                className={inputCls}
                required
              />
              <p className="text-white/30 text-[10px] mt-2 font-mono tracking-wider">
                E.164 international format · used only for OTP delivery
              </p>
              {errors.signal_number && (
                <p className="text-red-400 text-xs mt-2 font-mono" data-testid="signup-signal-error">{errors.signal_number}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            data-testid="signup-submit-button"
            disabled={submitting}
            className="mt-12 w-full bg-white text-black font-bold uppercase tracking-[0.25em] text-xs py-4 hover:bg-gray-200 hover:-translate-y-px transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 flex items-center justify-center gap-3"
          >
            {submitting ? "Creating..." : "Create account"}
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <p className="mt-8 text-white/50 font-mono text-xs">
            Already have an account?{" "}
            <Link
              to="/login"
              data-testid="signup-to-login-link"
              className="text-blue-400 hover:text-blue-300 underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
