const examples = [
  ["Funeral coordination team", "Jayanagar", ["planning", "transport", "preservation", "cremation"], []],
  ["Lingayat rites coordinator", "Kengeri", ["rites", "preparation", "burial"], ["Lingayat"]],
  ["Brahmin ritual services", "Banashankari", ["rites", "supplies", "ashes", "remembrance"], ["Kannada Brahmin", "Tamil Brahmin"]],
  ["Jain remembrance support", "Yeshwantpura", ["rites", "memorial", "meals"], ["Jain"]],
  ["Catholic funeral coordinator", "Richmond", ["planning", "burial", "flowers", "memorial"], ["Catholic"]],
  ["Coffin box supplier", "Richmond", ["coffins"], []],
  ["Janazah arrangements team", "Electronic City", ["preparation", "transport", "burial", "rites"], ["Muslim", "Janazah"]],
].map(([name, district, services, traditions], index) => ({
  id: `sample-${index}`,
  name,
  district,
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
