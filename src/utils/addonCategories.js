export const ADDON_CATEGORIES = [
  { id: 'caixas', label: 'Caixas' },
  { id: 'sacas', label: 'Sacas Personalizadas' },
  { id: 'enfeites', label: 'Enfeites de Decorações' }
];

const CATEGORY_MAP = Object.fromEntries(ADDON_CATEGORIES.map((c) => [c.id, c.label]));

export function normalizeAddonCategory(category) {
  if (category && CATEGORY_MAP[category]) return category;
  return 'caixas';
}

export function getAddonCategoryLabel(category) {
  return CATEGORY_MAP[normalizeAddonCategory(category)];
}
