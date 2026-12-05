import { Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { useFavorites } from "../context/FavoritesContext";

export default function FavButton({ vendorId, className = "" }) {
  const { user } = useAuth();
  const { ids, toggle } = useFavorites();
  const navigate = useNavigate();
  const on = ids.includes(vendorId);

  const onClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info("Sign in to save vendors to your shortlist");
      navigate("/login");
      return;
    }
    try {
      const now = await toggle(vendorId);
      toast.success(now ? "Saved to your shortlist" : "Removed from your shortlist");
    } catch {
      toast.error("Could not update your shortlist");
    }
  };

  return (
    <button onClick={onClick} data-testid={`fav-toggle-${vendorId}`} aria-label="Save vendor to shortlist"
      className={`grid h-9 w-9 place-items-center rounded-full backdrop-blur transition-all duration-300 ${on ? "bg-verm text-ivory" : "bg-ivory/85 text-pine hover:bg-goldsoft"} ${className}`}>
      <Heart className={`h-4 w-4 ${on ? "fill-ivory" : ""}`} />
    </button>
  );
}
