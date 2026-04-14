import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import en from '@/i18n/en.json';
import ru from '@/i18n/ru.json';

const LOCALE_KEY = 'locale';
type Locale = 'en' | 'ru';
type Translations = Record<string, string>;

const translations: Record<Locale, Translations> = { en, ru };

let globalLocale: Locale = 'en';
let listeners: Array<() => void> = [];

function notify() {
  listeners.forEach((l) => l());
}

export function useTranslation() {
  const [locale, setLocaleState] = useState<Locale>(globalLocale);

  useEffect(() => {
    // Load saved locale on first mount
    AsyncStorage.getItem(LOCALE_KEY).then((saved) => {
      if (saved === 'en' || saved === 'ru') {
        globalLocale = saved;
        setLocaleState(saved);
        notify();
      }
    });
  }, []);

  useEffect(() => {
    const listener = () => setLocaleState(globalLocale);
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  const setLocale = useCallback((l: Locale) => {
    globalLocale = l;
    setLocaleState(l);
    AsyncStorage.setItem(LOCALE_KEY, l);
    notify();
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      let value = translations[locale]?.[key] ?? translations.en[key] ?? key;
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          value = value.replace(`{${k}}`, String(v));
        });
      }
      return value;
    },
    [locale]
  );

  return { t, locale, setLocale } as const;
}
