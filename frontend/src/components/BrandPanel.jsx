/* Brand panel used on the left of auth pages. */
import { ShieldCheck } from "lucide-react";

export default function BrandPanel() {
  return (
    <div
      className="relative hidden lg:flex flex-col justify-between p-12 bg-[#050505] border-r border-white/10 overflow-hidden"
      style={{
        backgroundImage:
          "url('https://images.unsplash.com/photo-1750969185331-e03829f72c7d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTJ8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGRhcmslMjBuZXR3b3JrJTIwbm9kZXxlbnwwfHx8fDE3ODEwMDM2MjR8MA&ixlib=rb-4.1.0&q=85')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-black/70" />

      <div className="relative z-10 flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-400" strokeWidth={1.5} />
        <span className="text-xs tracking-[0.3em] uppercase text-white/70 font-mono">
          Signal · MFA
        </span>
      </div>

      <div className="relative z-10 max-w-md">
        <p className="text-[10px] tracking-[0.3em] uppercase text-blue-400 mb-6">
          /// proof of concept
        </p>
        <h1
          className="text-5xl xl:text-6xl tracking-tighter font-light text-white leading-[1.05]"
          style={{ fontFamily: "Outfit, sans-serif" }}
        >
          Two factors.
          <br />
          <span className="text-blue-400">One channel.</span>
          <br />
          Zero compromise.
        </h1>
        <p className="mt-8 text-white/60 font-mono text-sm leading-relaxed">
          A second factor delivered through Signal's encrypted channel — because
          SMS was never built to keep secrets.
        </p>
      </div>

      <div className="relative z-10 font-mono text-[10px] tracking-[0.2em] uppercase text-white/40">
        v1.0 · academic prototype
      </div>
    </div>
  );
}
