// import React, { createContext, useContext, useEffect, useState } from 'react';
// import { translations } from '../i18n/translations';

// const LanguageContext = createContext(null);

// export function LanguageProvider({ children }) {
//   const [lang, setLang] = useState(() => {
//     try {
//       const saved = localStorage.getItem('cargo_logistic_lang');
//       return saved === 'en' || saved === 'fr' ? saved : 'fr';
//     } catch {
//       return 'fr';
//     }
//   });

//   useEffect(() => {
//     try {
//       localStorage.setItem('cargo_logistic_lang', lang);
//       document.documentElement.lang = lang;
//     } catch {
//       // ignorer si localStorage indisponible
//     }
//   }, [lang]);

//   const t = translations[lang] || translations.fr;

//   return (
//     <LanguageContext.Provider value={{ lang, setLang, t }}>
//       {children}
//     </LanguageContext.Provider>
//   );
// }

// export function useLanguage() {
//   const ctx = useContext(LanguageContext);
//   if (!ctx) {
//     throw new Error('useLanguage doit être utilisé dans un LanguageProvider');
//   }
//   return ctx;
// }

// export function LanguageSwitcher() {
//   const { lang, setLang } = useLanguage();

//   return (
//     <div style={{ display: 'inline-flex', gap: 4 }}>
//       <button
//         type="button"
//         onClick={() => setLang('fr')}
//         style={{
//           padding: '5px 10px',
//           borderRadius: 6,
//           border: '1px solid #cbd5e1',
//           cursor: 'pointer',
//           fontWeight: lang === 'fr' ? 700 : 400,
//           background: lang === 'fr' ? '#1d4ed8' : '#ffffff',
//           color: lang === 'fr' ? '#ffffff' : '#0f172a'
//         }}
//       >
//         FR
//       </button>
//       <button
//         type="button"
//         onClick={() => setLang('en')}
//         style={{
//           padding: '5px 10px',
//           borderRadius: 6,
//           border: '1px solid #cbd5e1',
//           cursor: 'pointer',
//           fontWeight: lang === 'en' ? 700 : 400,
//           background: lang === 'en' ? '#1d4ed8' : '#ffffff',
//           color: lang === 'en' ? '#ffffff' : '#0f172a'
//         }}
//       >
//         EN
//       </button>
//     </div>
//   );
// }

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';
import { translations } from '../i18n/translations';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem('cargo_logistic_lang');
      return saved === 'en' || saved === 'fr' ? saved : 'fr';
    } catch {
      return 'fr';
    }
  });

  const setLang = useCallback((nextLang) => {
    const normalized = nextLang === 'en' ? 'en' : 'fr';
    setLangState(normalized);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('cargo_logistic_lang', lang);
      document.documentElement.lang = lang;
    } catch {
      // ignorer si localStorage indisponible
    }
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: translations[lang] || translations.fr
    }),
    [lang, setLang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage doit être utilisé dans un LanguageProvider');
  }
  return ctx;
}

export function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <div style={{ display: 'inline-flex', gap: 4 }}>
      <button
        type="button"
        onClick={() => setLang('fr')}
        style={{
          padding: '5px 10px',
          borderRadius: 6,
          border: '1px solid #cbd5e1',
          cursor: 'pointer',
          fontWeight: lang === 'fr' ? 700 : 400,
          background: lang === 'fr' ? '#1d4ed8' : '#ffffff',
          color: lang === 'fr' ? '#ffffff' : '#0f172a'
        }}
      >
        FR
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        style={{
          padding: '5px 10px',
          borderRadius: 6,
          border: '1px solid #cbd5e1',
          cursor: 'pointer',
          fontWeight: lang === 'en' ? 700 : 400,
          background: lang === 'en' ? '#1d4ed8' : '#ffffff',
          color: lang === 'en' ? '#ffffff' : '#0f172a'
        }}
      >
        EN
      </button>
    </div>
  );
}