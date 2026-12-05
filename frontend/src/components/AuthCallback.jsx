import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../lib/api";
import { useAuth, roleHome } from "../context/AuthContext";

export default function AuthCallback() {
  const hasProcessed = useRef(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;
    const sessionId = window.location.hash.split("session_id=")[1]?.split("&")[0];
    if (!sessionId) {
      navigate("/", { replace: true });
      return;
    }
    api.post("/auth/google", { session_id: sessionId }).then(({ data }) => {
      setUser(data.user);
      window.history.replaceState({}, document.title, window.location.pathname);
      navigate(roleHome(data.user), { replace: true });
    }).catch(() => navigate("/login", { replace: true }));
  }, [navigate, setUser]);

  return (
    <div className="grid min-h-[60vh] place-items-center text-sage">
      <Loader2 className="h-7 w-7 animate-spin text-gold" />
    </div>
  );
}
