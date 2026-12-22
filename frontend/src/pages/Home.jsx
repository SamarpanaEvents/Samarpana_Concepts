import { useEffect, useState } from "react";
import Hero from "../components/home/Hero";
import Marquee from "../components/Marquee";
import StatsBand from "../components/home/StatsBand";
import CategoryBento from "../components/home/CategoryBento";
import OffersAndTools from "../components/home/OffersAndTools";
import Spotlight from "../components/home/Spotlight";
import { api } from "../lib/api";

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api.get("/categories").then((r) => setCategories(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const refreshStats = () => {
      if (document.hidden) return;
      api.get("/marketplace/stats", { signal: controller.signal })
        .then(({ data }) => {
          if (Number.isInteger(data.verified_vendors) && Number.isInteger(data.completed_celebrations)) {
            setStats(data);
          }
        })
        .catch(() => {});
    };
    refreshStats();
    const timer = window.setInterval(refreshStats, 30000);
    document.addEventListener("visibilitychange", refreshStats);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshStats);
    };
  }, []);

  return (
    <main>
      <Hero completedCelebrations={stats?.completed_celebrations} />
      <Marquee />
      <StatsBand stats={stats} />
      <CategoryBento categories={categories} />
      <OffersAndTools />
      <Spotlight cats={Object.fromEntries(categories.map((c) => [c.id, c.title]))} />
    </main>
  );
}
