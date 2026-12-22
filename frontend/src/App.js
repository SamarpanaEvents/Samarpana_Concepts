import { Component, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Lenis from "lenis";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { FavoritesProvider } from "./context/FavoritesContext";
import { CartProvider } from "./context/CartContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import CartDrawer from "./components/CartDrawer";
import Condolence from "./pages/Condolence";
import Home from "./pages/Home";
import Services from "./pages/Services";
import CategoryPage from "./pages/CategoryPage";
import VendorProfile from "./pages/VendorProfile";
import VendorRegister from "./pages/VendorRegister";
import Login from "./pages/Login";
import Join from "./pages/Join";
import Shortlists from "./pages/Shortlists";
import MyEnquiries from "./pages/MyEnquiries";
import VendorDashboard from "./pages/VendorDashboard";
import VendorEdit from "./pages/VendorEdit";
import VendorCalendar from "./pages/VendorCalendar";
import Concierge from "./pages/Concierge";

const SmoothScroll = () => {
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    let raf;
    const loop = (t) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);
  return null;
};

const ScrollToTop = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
};

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="grid min-h-screen place-items-center bg-ivory px-6 text-center">
          <div>
            <p className="font-serif text-3xl text-pine">Something went adrift</p>
            <button onClick={() => { this.setState({ failed: false }); window.location.href = "/"; }}
              className="mt-6 rounded-full bg-pine px-7 py-3 text-sm font-semibold text-ivory">
              Back to home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ProtectedRoute = ({ roles, children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid min-h-[60vh] place-items-center text-sage">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/condolence" element={<Condolence />} />
      <Route path="/condolence/vendor/:id" element={<VendorProfile />} />
      <Route path="/" element={<Home />} />
      <Route path="/services" element={<Services />} />
      <Route path="/services/:slug" element={<CategoryPage />} />
      <Route path="/vendor/:id" element={<VendorProfile />} />
      <Route path="/register" element={<VendorRegister />} />
      <Route path="/login" element={<Login />} />
      <Route path="/join" element={<Join />} />
      <Route path="/shortlists" element={<ProtectedRoute roles={["family"]}><Shortlists /></ProtectedRoute>} />
      <Route path="/my-enquiries" element={<ProtectedRoute roles={["family"]}><MyEnquiries /></ProtectedRoute>} />
      <Route path="/vendor-dashboard" element={<ProtectedRoute roles={["vendor"]}><VendorDashboard /></ProtectedRoute>} />
      <Route path="/vendor-edit" element={<ProtectedRoute roles={["vendor"]}><VendorEdit /></ProtectedRoute>} />
      <Route path="/vendor-calendar" element={<ProtectedRoute roles={["vendor"]}><VendorCalendar /></ProtectedRoute>} />
      <Route path="/concierge" element={<Concierge />} />
      <Route path="*" element={<Home />} />
    </Routes>
  );
};

function SiteFooter() {
  return useLocation().pathname.startsWith("/condolence") ? null : <Footer />;
}

export default function App() {
  return (
    <AuthProvider>
      <FavoritesProvider>
        <CartProvider>
          <BrowserRouter>
            <ErrorBoundary>
              <SmoothScroll />
              <ScrollToTop />
              <div className="grain min-h-screen bg-ivory">
                <Navbar />
                <AppRoutes />
                <SiteFooter />
                <CartDrawer />
              </div>
              <Toaster position="top-center" richColors theme="light" />
            </ErrorBoundary>
          </BrowserRouter>
        </CartProvider>
      </FavoritesProvider>
    </AuthProvider>
  );
}
