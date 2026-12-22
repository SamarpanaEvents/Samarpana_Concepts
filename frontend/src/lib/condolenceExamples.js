import { categoryName, isService } from "./condolence";

const examples = [
  ["Funeral coordination team", "Jayanagar", ["planning", "transport", "preservation", "cremation"], [], 4500,
    "Help with funeral paperwork, hearse transport, freezer box arrangements, and cremation coordination."],
  ["Lingayat rites coordinator", "Kengeri", ["rites", "preparation", "burial"], ["Lingayat"], 4000,
    "Coordination for Lingayat funeral rites, ritual preparation, and burial arrangements."],
  ["Brahmin ritual services", "Banashankari", ["rites", "supplies", "ashes", "remembrance"], ["Kannada Brahmin", "Tamil Brahmin"], 3500,
    "Support for Kannada and Tamil Brahmin rites, including ritual supplies, ash immersion, and remembrance ceremonies."],
  ["Jain remembrance support", "Yeshwantpura", ["rites", "memorial", "meals"], ["Jain"], 5000,
    "Coordination for Jain rites and remembrance gatherings, with help arranging a memorial venue and meals."],
  ["Catholic funeral coordinator", "Richmond", ["planning", "burial", "flowers", "memorial"], ["Catholic"], 5000,
    "Help with Catholic funeral planning, burial arrangements, floral tributes, and memorial gatherings."],
  ["Coffin box supplier", "Richmond", ["coffins"], [], 4500,
    "Coffin boxes for funeral arrangements. Share the required size and timing when asking for a quote."],
  ["Janazah arrangements team", "Electronic City", ["preparation", "transport", "burial", "rites"], ["Muslim", "Janazah"], 3500,
    "Support for Janazah rites, including ritual washing and preparation, transport, and burial coordination."],
].map(([name, district, services, traditions, startingPrice, tagline], index) => ({
  id: `sample-${index}`,
  name,
  district,
  tagline,
  starting_price: startingPrice,
  categories: [...services.map((id) => `care:${id}`), ...traditions.map((name) => `tradition:${name}`)],
}));

export function getCondolenceExample(id) {
  const example = examples.find((provider) => provider.id === id);
  if (!example) return null;
  return {
    ...example,
    about: `Based in ${example.district}. Services include ${example.categories.filter(isService).map((service) => categoryName(service).toLowerCase()).join(", ")}.`,
    packages: example.categories.filter(isService).map((service, index) => ({
      id: service,
      title: categoryName(service),
      price: index === 0 ? example.starting_price : 0,
      features: [],
    })),
  };
}

export function filterCondolenceExamples(category, district, tradition) {
  const search = tradition.trim().toLowerCase();
  return examples.filter((provider) =>
    (!category || provider.categories.includes(category)) &&
    (!district || provider.district === district) &&
    (!search || provider.categories.some((tag) =>
      tag.startsWith("tradition:") && tag.slice("tradition:".length).toLowerCase().includes(search)
    ))
  );
}
