import { useNavigate } from "react-router-dom";
import { ShieldCheck, LogOut, KeyRound, Lock, Smartphone } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const doLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white" data-testid="dashboard-page">
      {/* Top bar */}
      <div className="border-b border-white/10 px-6 md:px-12 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-400" strokeWidth={1.5} />
          <span className="text-[10px] tracking-[0.3em] uppercase text-white/70 font-mono">
            Signal · MFA · Dashboard
          </span>
        </div>
        <button
          onClick={doLogout}
          data-testid="dashboard-logout-button"
          className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-white/60 hover:text-white border border-white/10 hover:border-white/40 px-4 py-2 transition-all"
        >
          <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
          Log out
        </button>
      </div>

      {/* Hero block */}
      <div className="px-6 md:px-12 lg:px-16 py-16 lg:py-24 border-b border-white/10">
        <p className="text-[10px] tracking-[0.3em] uppercase text-blue-400 mb-4 font-mono">
          /// authenticated session
        </p>
        <h1
          className="text-4xl sm:text-5xl lg:text-6xl tracking-tighter font-light leading-[1.05]"
          style={{ fontFamily: "Outfit, sans-serif" }}
        >
          Welcome,{" "}
          <span className="text-blue-400" data-testid="dashboard-username">
            {user?.username || "—"}
          </span>
          .
        </h1>
        <p className="mt-6 text-white/50 font-mono text-sm max-w-xl leading-relaxed">
          You've cleared both factors. Your session is signed with a JWT and tied
          to your verified Signal channel.
        </p>
      </div>

      {/* Stat grid (Control Room) */}
      <div className="grid grid-cols-1 md:grid-cols-3 border-b border-white/10">
        <Cell label="Email" value={user?.email} testid="dashboard-email" />
        <Cell label="Signal number" value={user?.signal_number} testid="dashboard-signal" mono />
        <Cell
          label="Account created"
          value={user?.created_at ? new Date(user.created_at).toLocaleString() : "—"}
          testid="dashboard-created"
        />
      </div>

      {/* Security checklist */}
      <div className="px-6 md:px-12 lg:px-16 py-16">
        <p className="text-[10px] tracking-[0.3em] uppercase text-white/40 mb-8 font-mono">
          /// session integrity
        </p>
        <ul className="space-y-4 max-w-2xl">
          <Check icon={<Lock className="w-4 h-4" strokeWidth={1.5} />}>
            Password verified via bcrypt
          </Check>
          <Check icon={<Smartphone className="w-4 h-4" strokeWidth={1.5} />}>
            OTP delivered to your Signal channel
          </Check>
          <Check icon={<KeyRound className="w-4 h-4" strokeWidth={1.5} />}>
            One-time code consumed, JWT issued (60 min)
          </Check>
        </ul>
      </div>
    </div>
  );
}

function Cell({ label, value, testid, mono }) {
  return (
    <div className="border-r last:border-r-0 border-white/10 p-8 md:p-10">
      <p className="text-[10px] tracking-[0.3em] uppercase text-white/40 font-bold mb-3">
        {label}
      </p>
      <p
        data-testid={testid}
        className={
          mono
            ? "font-mono text-white text-lg break-all"
            : "text-white text-lg break-all"
        }
      >
        {value || "—"}
      </p>
    </div>
  );
}

function Check({ icon, children }) {
  return (
    <li className="flex items-center gap-4 border border-white/10 px-5 py-4">
      <span className="text-green-400">{icon}</span>
      <span className="font-mono text-sm text-white/80">{children}</span>
    </li>
  );
}
