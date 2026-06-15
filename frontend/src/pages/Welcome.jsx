import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";

/**
 * "Ah shit, here we go again" — post-login welcome screen.
 * Shown immediately after successful MFA verification before the dashboard.
 */
export default function Welcome() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const go = () => navigate("/dashboard");

  return (
    <div
      className="min-h-screen w-full relative overflow-hidden flex items-center justify-center"
      data-testid="welcome-page"
    >
      {/* Background image */}
      <img
        src="/welcome-bg.jpg"
        alt="Los Santos at sunset"
        className="absolute inset-0 w-full h-full object-cover"
        draggable="false"
      />
      {/* Vignette + bottom gradient for readability */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/40 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(0,0,0,0)_30%,_rgba(0,0,0,0.85)_100%)] pointer-events-none" />

      {/* Bottom bar with the quote + continue */}
      <div className="absolute inset-x-0 bottom-0 p-6 md:p-12 lg:p-16 z-10">
        <p
          className="text-[10px] tracking-[0.35em] uppercase text-yellow-400 mb-4 font-mono"
          data-testid="welcome-tag"
        >
          /// session unlocked · welcome back{user?.username ? `, ${user.username}` : ""}
        </p>
        <h1
          className="text-white leading-[0.95] tracking-tight font-black drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]"
          style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: "clamp(2.5rem, 8vw, 7rem)",
            letterSpacing: "-0.03em",
          }}
          data-testid="welcome-quote"
        >
          "Ah shit,
          <br />
          here we go again."
        </h1>

        <div className="mt-10 flex items-center gap-6">
          <button
            onClick={go}
            data-testid="welcome-continue-button"
            className="bg-yellow-400 hover:bg-yellow-300 text-black font-bold uppercase tracking-[0.25em] text-xs py-4 px-8 hover:-translate-y-px transition-all duration-200"
          >
            Enter the city &nbsp;→
          </button>
          <p className="text-white/60 text-xs font-mono uppercase tracking-[0.2em]">
            Grove Street · forever
          </p>
        </div>
      </div>

      {/* Top corner badge */}
      <div className="absolute top-6 left-6 md:top-10 md:left-10 z-10 flex items-center gap-3">
        <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
        <span className="text-[10px] tracking-[0.3em] uppercase text-white/80 font-mono">
          Signal · MFA · session ok
        </span>
      </div>
    </div>
  );
}
