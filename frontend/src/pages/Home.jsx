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
  useEffect(() => {
    api.get("/categories").then((r) => setCategories(r.data)).catch(() => {});
  }, []);

  return (
    <main>
      <Hero />
      <Marquee />
      <StatsBand />
      <CategoryBento categories={categories} />
      <OffersAndTools />
      <Spotlight cats={Object.fromEntries(categories.map((c) => [c.id, c.title]))} />
    </main>
  );
}
