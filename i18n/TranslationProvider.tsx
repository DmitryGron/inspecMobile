import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import enDict from '@/i18n/en.json';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';

const LOCALE_KEY = 'locale';

type TranslationContextType = {
  t: (key: keyof Dictionary, params?: Record<string, string | number>) => string;
  locale: string;
  setLocale: (locale: string) => void;
};

const TranslationContext = createContext<TranslationContextType | null>(null);

export function TranslationProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState('en');
  const [dictionary, setDictionary] = useState<Dictionary>(enDict);

  useEffect(() => {
    AsyncStorage.getItem(LOCALE_KEY).then((saved) => {
      if (saved && Object.hasOwn({ en: 1, ru: 1 }, saved) && saved !== 'en') {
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

  const t = useCallback(
    (key: keyof Dictionary, params?: Record<string, string | number>): string => {
      let value = (dictionary[key] as string) ?? (key as string);
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          value = value.replace(`{${k}}`, String(v));
        });
      }
      return value;
    },
    [dictionary]
  );

  return (
    <TranslationContext.Provider value={{ t, locale, setLocale }}>
      {children}
    </TranslationContext.Provider>
  );
}

export function useTranslation() {
  const ctx = useContext(TranslationContext);
  if (!ctx) throw new Error('useTranslation must be used within TranslationProvider');
  return ctx;
}
