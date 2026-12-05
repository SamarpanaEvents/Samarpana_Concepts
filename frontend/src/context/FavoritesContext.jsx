import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";

const FavoritesContext = createContext(null);

export const FavoritesProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.user_id;
  const [ids, setIds] = useState([]);
  const [vendors, setVendors] = useState([]);

  const load = useCallback(() => {
    if (!userId) {
      setIds([]);
      setVendors([]);
      return;
    }
    api.get("/favorites").then((r) => {
      setVendors(r.data.vendors || []);
      setIds((r.data.vendors || []).map((v) => v.id));
    }).catch(() => {});
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (vendorId) => {
    const r = await api.post("/favorites/toggle", { vendor_id: vendorId });
    if (r.data.favorited) {
      setIds((p) => (p.includes(vendorId) ? p : [...p, vendorId]));
    } else {
      setIds((p) => p.filter((x) => x !== vendorId));
      setVendors((p) => p.filter((v) => v.id !== vendorId));
    }
    return r.data.favorited;
  };

  return (
    <FavoritesContext.Provider value={{ ids, vendors, toggle, refresh: load }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => useContext(FavoritesContext);
