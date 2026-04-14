import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import enDict from '@/i18n/en.json';

const LOCALE_KEY = 'locale';

export function format(template: string, params: Record<string, string | number>): string {
  let result = template;
  Object.entries(params).forEach(([k, v]) => {
    result = result.replace(`{${k}}`, String(v));
  });
  return result;
}

type TranslationContextType = {
  dictionary: Dictionary;
  locale: string;
  setLocale: (locale: string) => void;
  format: typeof format;
};

const TranslationContext = createContext<TranslationContextType | null>(null);

export function TranslationProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState('en');
  const [dictionary, setDictionary] = useState<Dictionary>(enDict);

  useEffect(() => {
    AsyncStorage.getItem(LOCALE_KEY).then((saved) => {
      if (saved && Object.hasOwn({ en: 1, ru: 1, lv: 1 }, saved) && saved !== 'en') {
        setLocaleState(saved);
        getDictionary(saved).then(setDictionary);
      }
    });
  }, []);

  const setLocale = useCallback((l: string) => {
    setLocaleState(l);
    AsyncStorage.setItem(LOCALE_KEY, l);
    getDictionary(l).then(setDictionary);
  }, []);

  return (
    <TranslationContext.Provider value={{ dictionary, locale, setLocale, format }}>
      {children}
    </TranslationContext.Provider>
  );
}

export function useTranslation() {
  const ctx = useContext(TranslationContext);
  if (!ctx) throw new Error('useTranslation must be used within TranslationProvider');
  return ctx;
}
