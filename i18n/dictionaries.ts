export type Dictionary = typeof import('@/i18n/en.json');

const dictionaries: Record<string, () => Promise<Dictionary>> = {
  en: () => import('@/i18n/en.json').then((m) => m.default),
  ru: () => import('@/i18n/ru.json').then((m) => m.default),
  lv: () => import('@/i18n/lv.json').then((m) => m.default),
};

export const getDictionary = async (locale: string): Promise<Dictionary> => {
  if (!Object.hasOwn(dictionaries, locale)) return dictionaries.en();
  return dictionaries[locale]();
};
