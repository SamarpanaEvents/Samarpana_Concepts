export const services = {
  "care:planning": "Funeral coordination & paperwork",
  "care:transport": "Hearse & transport",
  "care:preservation": "Mortuary & freezer box",
  "care:preparation": "Ritual washing & preparation",
  "care:cremation": "Cremation arrangements",
  "care:burial": "Burial & cemetery arrangements",
  "care:rites": "Priests, clergy & ritual leaders",
  "care:supplies": "Ritual supplies, shrouds & coffins",
  "care:coffins": "Coffin Box Dealers",
  "care:flowers": "Flowers & wreaths",
  "care:ashes": "Ash collection & immersion",
  "care:memorial": "Prayer meetings & memorial halls",
  "care:meals": "Meals for mourners",
  "care:remembrance": "Post-funeral rites & anniversaries",
};

export const isService = (id) => id.startsWith("care:");
export const isTradition = (id) => id.startsWith("tradition:");
export const isCelebrationCategory = (id) => !isService(id) && !isTradition(id);
export const categoryName = (id) => services[id] || id.replace(/^tradition:/, "");

const serviceCovers = {
  "care:planning": "coordination",
  "care:transport": "transport",
  "care:preservation": "preparation",
  "care:preparation": "preparation",
  "care:rites": "rituals",
  "care:supplies": "rituals",
  "care:coffins": "coffin",
  "care:flowers": "flowers",
  "care:memorial": "memorial",
  "care:meals": "memorial",
  "care:remembrance": "memorial",
};

export function condolenceImage(vendor) {
  if (vendor.image && !vendor.image.endsWith("/condolence-memorial.jpg")) return vendor.image;
  const categories = vendor.categories || [];
  let cover = serviceCovers[categories.find(isService)] || "remembrance";
  if (categories.includes("tradition:Catholic")) cover = "flowers";
  if (categories.includes("tradition:Janazah")) cover = "prayer";
  if (categories.includes("tradition:Lingayat")) cover = "preparation";
  if (categories.includes("tradition:Jain")) cover = "memorial";
  return (process.env.PUBLIC_URL || "") + "/condolence-covers/" + cover + ".webp";
}

export function selectedVendorCategories(categories, modes, traditions, allowUncategorized = false) {
  const celebrations = modes.celebrations ? categories.filter(isCelebrationCategory) : [];
  const condolence = modes.condolence ? categories.filter(isService) : [];
  if (!modes.celebrations && !modes.condolence) {
    throw new Error("Select Celebrations, Condolence, or both.");
  }
  if (modes.celebrations && !celebrations.length && (!allowUncategorized || modes.condolence)) {
    throw new Error("Select at least one Celebrations category.");
  }
  if (modes.condolence && !condolence.length) {
    throw new Error("Select at least one Condolence service.");
  }
  return withTraditions([...celebrations, ...condolence], traditions);
}

export function withTraditions(categories, text) {
  const selected = categories.filter((id) => !isTradition(id));
  if (!selected.some(isService)) return selected;
  const names = text.split(",").map((name) => name.trim()).filter(Boolean);
  return [...selected, ...Array.from(new Set(names), (name) => "tradition:" + name)];
}
