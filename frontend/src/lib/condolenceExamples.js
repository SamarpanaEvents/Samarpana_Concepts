const examples = [
  ["Funeral coordination team", "Jayanagar", ["planning", "transport", "preservation", "cremation"], [], 4500],
  ["Lingayat rites coordinator", "Kengeri", ["rites", "preparation", "burial"], ["Lingayat"], 4000],
  ["Brahmin ritual services", "Banashankari", ["rites", "supplies", "ashes", "remembrance"], ["Kannada Brahmin", "Tamil Brahmin"], 3500],
  ["Jain remembrance support", "Yeshwantpura", ["rites", "memorial", "meals"], ["Jain"], 5000],
  ["Catholic funeral coordinator", "Richmond", ["planning", "burial", "flowers", "memorial"], ["Catholic"], 5000],
  ["Coffin box supplier", "Richmond", ["coffins"], [], 4500],
  ["Janazah arrangements team", "Electronic City", ["preparation", "transport", "burial", "rites"], ["Muslim", "Janazah"], 3500],
].map(([name, district, services, traditions, startingPrice], index) => ({
  id: `sample-${index}`,
  name,
  district,
  starting_price: startingPrice,
  categories: [...services.map((id) => `care:${id}`), ...traditions.map((name) => `tradition:${name}`)],
}));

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
