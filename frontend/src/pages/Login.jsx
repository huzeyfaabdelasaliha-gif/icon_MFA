import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import BrandPanel from "@/components/BrandPanel";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);

  const handle = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const r = await api.post("/auth/login", form);
      sessionStorage.setItem("mfa_challenge_id", r.data.challenge_id);
      sessionStorage.setItem("mfa_challenge_expires", String(Date.now() + r.data.expires_in * 1000));
      sessionStorage.setItem("mfa_email", form.email);
      toast.success("OTP sent to your Signal number.");
      navigate("/verify-otp");
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Login failed");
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
        <form onSubmit={submit} className="w-full max-w-md" data-testid="login-form">
          <p className="text-[10px] tracking-[0.3em] uppercase text-blue-400 mb-4 font-mono">
            /// step 1 of 2
          </p>
          <h2
            className="text-4xl tracking-tighter font-light mb-2"
            style={{ fontFamily: "Outfit, sans-serif" }}
          >
            Welcome back
          </h2>
          <p className="text-white/50 font-mono text-sm mb-10">
            Enter your credentials. We'll send a code to Signal next.
          </p>

          <div className="space-y-8">
            <div>
              <label className={labelCls}>Email</label>
              <input
                data-testid="login-email-input"
                type="email"
                value={form.email}
                onChange={handle("email")}
                placeholder="ada@example.com"
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Password</label>
              <input
                data-testid="login-password-input"
                type="password"
                value={form.password}
                onChange={handle("password")}
                placeholder="Your password"
                className={inputCls}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            data-testid="login-submit-button"
            disabled={submitting}
            className="mt-12 w-full bg-white text-black font-bold uppercase tracking-[0.25em] text-xs py-4 hover:bg-gray-200 hover:-translate-y-px transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 flex items-center justify-center gap-3"
          >
            {submitting ? "Sending code..." : "Continue"}
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <p className="mt-8 text-white/50 font-mono text-xs">
            No account yet?{" "}
            <Link
              to="/signup"
              data-testid="login-to-signup-link"
              className="text-blue-400 hover:text-blue-300 underline underline-offset-4"
            >
              Create one
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
