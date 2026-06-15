import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";

export default function ProtectedRoute({ children }) {
  const { user, loading, refresh } = useAuth();
  const token =
    typeof window !== "undefined" ? localStorage.getItem("mfa_token") : null;

  // Race-resilient: if we just got a token (e.g. login() set it) but the
  // AuthContext hasn't reconciled yet, ask it to re-fetch /me.
  useEffect(() => {
    if (!loading && !user && token) refresh();
  }, [loading, user, token, refresh]);

  if (loading || (!user && token)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#030303] text-white/60 font-mono text-sm">
        Loading...
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return children;
}
