import { api } from "./api";

// Match the category IDs in backend/seed_data.py so selections use the same IDs offline.
const defaultCategories = [
  ["photographers", "Photographers"],
  ["venue", "Venues & Auditoriums"],
  ["catering", "Catering & Karnataka Oota"],
  ["makeup-styling", "Makeup & Styling"],
  ["event-decorations", "Event Decorations"],
  ["mehandi", "Mehandi Designers"],
  ["anchor-emcee", "Anchor / Emcee"],
  ["travel-assistance", "Travel Assistance"],
  ["entertainments", "Entertainments"],
  ["live-performances", "Live Performances"],
  ["event-management", "Event Management"],
  ["cakes-desserts", "Cakes & Desserts"],
  ["printing-invitations", "Printing & Invitations"],
  ["gifts-keepsakes", "Gifts & Keepsakes"],
  ["fashion-jewellery", "Fashion & Jewellery Rentals"],
  ["event-coordinators", "Event Coordinators"],
].map(([id, title]) => ({ id, title }));

export async function loadCelebrationCategories() {
  try {
    const { data } = await api.get("/categories", { timeout: 5000 });
    if (Array.isArray(data) && data.length) return data;
  } catch {
    // The standard categories are available when the API cannot be reached.
  }
  return defaultCategories;
}
