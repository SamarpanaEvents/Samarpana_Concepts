import { createContext, useContext, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.user_id;
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const adopting = useRef(false);
  const previousUserId = useRef(userId);

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem("samarpana_cart") || "[]"));
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    let live = true;
    if (userId) {
      api.get("/basket").then((r) => {
        if (!live) return;
        const remote = r.data.items || [];
        if (remote.length) {
          setItems((prev) => {
            if (prev.some((item) => !item.demo)) return prev;
            adopting.current = true;
            return [...remote, ...prev];
          });
        }
      }).catch(() => {});
    }
    return () => { live = false; };
  }, [userId]);

  useEffect(() => {
    const signedOut = previousUserId.current && !userId;
    previousUserId.current = userId;
    if (signedOut) {
      adopting.current = false;
      localStorage.removeItem("samarpana_cart");
      setItems([]);
      setOpen(false);
      return;
    }
    localStorage.setItem("samarpana_cart", JSON.stringify(items));
    if (adopting.current) {
      adopting.current = false;
      return;
    }
    if (userId) api.put("/basket", { items: items.filter((item) => !item.demo) }).catch(() => {});
  }, [items, userId]);

  const addItem = (item) => {
    setItems((prev) => {
      const key = `${item.vendor_id}:${item.title}`;
      if (prev.some((i) => `${i.vendor_id}:${i.title}` === key)) return prev;
      return [...prev, { ...item, cart_key: key }];
    });
  };
  const removeItem = (cart_key) =>
    setItems((prev) => prev.filter((i) => i.cart_key !== cart_key));
  const clear = () => setItems([]);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, clear, open, setOpen }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
