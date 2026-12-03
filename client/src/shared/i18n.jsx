import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createFormat } from './format.js';

// Arabic and English for every screen. Strings are written as key: [english, arabic].
// The page direction flips with the language, and the choice is remembered.
export function createI18n({ strings, storageKey }) {
  const Ctx = createContext(null);

  function LangProvider({ children }) {
    const [lang, setLang] = useState(() => {
      try { const l = localStorage.getItem(storageKey); if (l === 'ar' || l === 'en') return l; } catch { /* ignore */ }
      return (navigator.language || '').toLowerCase().startsWith('ar') ? 'ar' : 'en';
    });
    useEffect(() => {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
      try { localStorage.setItem(storageKey, lang); } catch { /* ignore */ }
    }, [lang]);

    const value = useMemo(() => {
      const ar = lang === 'ar';
      const i = ar ? 1 : 0;
      const t = (key, vars) => {
        const entry = strings[key];
        if (!entry) return key;
        const text = entry[i] ?? entry[0];
        return vars ? text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '')) : text;
      };
      return { lang, ar, dir: ar ? 'rtl' : 'ltr', setLang, toggle: () => setLang(ar ? 'en' : 'ar'), t, pick: (pair) => (pair && (pair[i] || pair[0])) || '', ...createFormat(ar) };
    }, [lang]);

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
  }

  const useLang = () => useContext(Ctx);
  return { LangProvider, useLang };
}
