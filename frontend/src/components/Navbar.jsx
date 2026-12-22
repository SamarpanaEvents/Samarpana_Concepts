import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Heart, LayoutDashboard, LogOut, Menu, ShieldCheck, ShoppingBag, X } from "lucide-react";
import Logo from "./Logo";
import { useCart } from "../context/CartContext";
import { useAuth, roleHome } from "../context/AuthContext";

const LINKS = [
  { label: "Categories", to: "/services", hash: null },
  { label: "Spotlight", to: "/", hash: "#spotlight" },
  { label: "Planning Tools", to: "/", hash: "#tools" },
  { label: "How it works", to: "/", hash: "#how" },
];

const ROLE_LINKS = {
  family: { label: "My shortlist", to: "/shortlists", icon: Heart },
  vendor: { label: "Vendor dashboard", to: "/vendor-dashboard", icon: LayoutDashboard },
  admin: { label: "Concierge panel", to: "/concierge", icon: ShieldCheck },
};

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const { items, setOpen: setDrawerOpen } = useCart();
  const { user, logout } = useAuth();
  const location = useLocation();
  const condolence = location.pathname.startsWith("/condolence");
  const links = condolence ? [{ label: "Funeral services", to: "/condolence" }] : LINKS;
  const navigate = useNavigate();
  const roleLink = user ? ROLE_LINKS[user.role] : null;

  const go = (link) => (e) => {
    e.preventDefault();
    setOpen(false);
    setMenu(false);
    if (link.hash) {
      if (location.pathname !== "/") {
        navigate("/");
        setTimeout(() => document.querySelector(link.hash)?.scrollIntoView({ behavior: "smooth" }), 500);
      } else {
        document.querySelector(link.hash)?.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      navigate(link.to);
    }
  };

  const onLogout = async () => {
    setMenu(false);
    setOpen(false);
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 glass border-b border-gold/25">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo home={condolence ? "/condolence" : "/"} />
        <nav className="hidden lg:flex items-center gap-9">
          {links.map((l) => (
            <a key={l.label} href={l.hash || l.to} onClick={go(l)} data-testid={`nav-link-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
              className="text-[13px] font-semibold tracking-wide text-pine/80 hover:text-ink transition-colors duration-300 relative group">
              {l.label}
              <span className="absolute -bottom-1.5 left-0 h-px w-0 bg-gold transition-all duration-500 group-hover:w-full" />
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {user?.role === "family" && (
            <Link to="/shortlists" data-testid="nav-shortlists-btn" aria-label="My shortlist"
              className="hidden sm:grid h-11 w-11 place-items-center rounded-full border border-gold/40 text-pine hover:bg-gold/10 transition-colors duration-300">
              <Heart className="h-[18px] w-[18px]" />
            </Link>
          )}
          <button data-testid="header-cart-btn" onClick={() => setDrawerOpen(true)} aria-label="Open enquiry basket"
            className="relative grid h-11 w-11 place-items-center rounded-full border border-gold/40 text-pine hover:bg-gold/10 transition-colors duration-300">
            <ShoppingBag className="h-[18px] w-[18px]" />
            {items.length > 0 && (
              <span data-testid="cart-badge-count" className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-verm px-1 text-[10px] font-bold text-ivory">
                {items.length}
              </span>
            )}
          </button>
          {user ? (
            <div className="relative hidden sm:block">
              <button data-testid="user-menu-btn" onClick={() => setMenu(!menu)}
                className="flex items-center gap-2 rounded-full border border-gold/40 pl-4 pr-3 py-2.5 text-[13px] font-semibold text-pine hover:bg-gold/10 transition-colors duration-300">
                <span className="max-w-[110px] truncate">{user.name}</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${menu ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence>
                {menu && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}
                    data-testid="user-menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-gold/30 bg-ivory shadow-[0_20px_50px_rgba(8,40,30,0.18)]">
                    <div className="border-b border-gold/15 px-5 py-3.5">
                      <p className="truncate text-sm font-semibold text-pine">{user.name}</p>
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-golddeep">{user.role}</p>
                    </div>
                    {roleLink && (
                      <a href={roleLink.to} onClick={(e) => { e.preventDefault(); setMenu(false); navigate(roleLink.to); }}
                        className="flex items-center gap-3 px-5 py-3.5 text-sm font-semibold text-pine hover:bg-sand/70 transition-colors">
                        <roleLink.icon className="h-4 w-4 text-golddeep" /> {roleLink.label}
                      </a>
                    )}
                    {user.role === "family" && (
                      <Link to="/my-enquiries" onClick={() => setMenu(false)}
                        className="block px-5 py-3.5 text-sm font-semibold text-pine hover:bg-sand/70">My enquiries</Link>
                    )}
                    <button data-testid="logout-btn" onClick={onLogout}
                      className="flex w-full items-center gap-3 border-t border-gold/15 px-5 py-3.5 text-sm font-semibold text-verm hover:bg-verm/5 transition-colors">
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link to="/login" data-testid="nav-login-btn"
              className="hidden sm:inline-flex items-center rounded-full border border-pine/25 px-5 py-3 text-[13px] font-semibold text-pine hover:bg-pine hover:text-ivory transition-colors duration-300">
              Sign in
            </Link>
          )}
          {location.pathname === "/" && <Link to="/register" data-testid="header-register-vendor-btn"
            className="hidden lg:inline-flex items-center gap-2 rounded-full bg-pine px-5 py-3 text-[13px] font-semibold text-ivory hover:bg-ink transition-colors duration-300">
            List your business
          </Link>}
          <button className="lg:hidden grid h-11 w-11 place-items-center rounded-full border border-gold/40 text-pine" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="lg:hidden overflow-hidden border-t border-gold/20 bg-ivory/95">
            <div className="flex flex-col gap-1 px-6 py-4">
              {links.map((l) => (
                <a key={l.label} href={l.hash || l.to} onClick={go(l)} className="rounded-xl px-3 py-3 font-serif text-2xl text-pine hover:bg-sand/70">
                  {l.label}
                </a>
              ))}
              <div className="mt-3 space-y-2.5 border-t border-gold/15 pt-4">
                {user ? (
                  <>
                    <p className="px-3 text-xs font-bold uppercase tracking-widest text-golddeep">{user.name} · {user.role}</p>
                    {roleLink && (
                      <a href={roleLink.to} onClick={(e) => { e.preventDefault(); setOpen(false); navigate(roleLink.to); }}
                        className="block rounded-xl px-3 py-3 font-serif text-xl text-pine hover:bg-sand/70">{roleLink.label}</a>
                    )}
                    {user.role === "family" && (
                      <Link to="/my-enquiries" onClick={() => setOpen(false)}
                        className="block rounded-xl px-3 py-3 font-serif text-xl text-pine hover:bg-sand/70">My enquiries</Link>
                    )}
                    <button onClick={onLogout} data-testid="mobile-logout-btn" className="w-full rounded-xl px-3 py-3 text-left font-serif text-xl text-verm hover:bg-verm/5">Sign out</button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setOpen(false)} data-testid="mobile-login-link" className="block rounded-full border border-pine/25 px-5 py-3.5 text-center text-sm font-semibold text-pine">Sign in</Link>
                    <Link to="/join" onClick={() => setOpen(false)} data-testid="mobile-join-link" className="block rounded-full bg-gold px-5 py-3.5 text-center text-sm font-bold text-ink">Create account</Link>
                  </>
                )}
                {location.pathname === "/" && <Link to="/register" onClick={() => setOpen(false)} className="block rounded-full bg-pine px-5 py-3.5 text-center text-sm font-semibold text-ivory">
                  List your business
                </Link>}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
      <nav aria-label="Occasion" className="mx-auto mb-2 flex w-fit rounded-full border border-pine/15 bg-white p-1 text-sm font-semibold text-pine">
        {["Celebrations", "Condolence"].map((label, index) => {
          const active = Boolean(index) === condolence;
          return (
            <Link key={label} to={index ? "/condolence" : "/"} aria-current={active ? "location" : undefined}
              onClick={() => { setOpen(false); setMenu(false); }}
              className={active ? "rounded-full bg-pine px-5 py-2 text-ivory" : "rounded-full px-5 py-2 hover:bg-pine/5"}>
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
