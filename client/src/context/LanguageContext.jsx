import React, { createContext, useContext, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const LanguageContext = createContext({
  language: 'te',
  toggleLanguage: () => {},
  setLanguage: () => {},
});

export const LanguageProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const [language, setLangState] = useState(() => {
    return localStorage.getItem('aarogya_language') || i18n.language || 'te';
  });

  const setLanguage = (lang) => {
    i18n.changeLanguage(lang);
    setLangState(lang);
    localStorage.setItem('aarogya_language', lang);
    document.documentElement.lang = lang;
    if (lang === 'te') {
      document.body.classList.add('font-telugu');
    } else {
      document.body.classList.remove('font-telugu');
    }
  };

  const toggleLanguage = () => {
    const next = language === 'te' ? 'en' : 'te';
    setLanguage(next);
  };

  useEffect(() => {
    document.documentElement.lang = language;
    if (language === 'te') {
      document.body.classList.add('font-telugu');
    } else {
      document.body.classList.remove('font-telugu');
    }
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
