import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations, SUPPORTED_LANGUAGES } from '../translations';

const LanguageContext = createContext(null);

const STORAGE_KEY = 'jeevraksha_language';

const getInitialLanguage = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && ['en', 'hi', 'mr'].includes(saved)) {
      return saved;
    }
  } catch (e) {
    console.error('Error reading language from localStorage:', e);
  }
  return 'en';
};

const getNestedValue = (obj, path) => {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((prev, curr) => (prev && prev[curr] !== undefined ? prev[curr] : undefined), obj);
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(getInitialLanguage);

  const setLanguage = (newLang) => {
    if (!['en', 'hi', 'mr'].includes(newLang)) return;
    setLanguageState(newLang);
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
    } catch (e) {
      console.error('Error saving language preference:', e);
    }
  };

  const t = (keyPath, defaultText = '', params = {}) => {
    let val = getNestedValue(translations[language], keyPath);

    // Fallback to English if missing in selected language
    if (val === undefined) {
      val = getNestedValue(translations.en, keyPath);
    }

    // Fallback to defaultText or keyPath
    if (val === undefined) {
      val = defaultText || keyPath;
    }

    // Param interpolation
    if (typeof val === 'string' && params && Object.keys(params).length > 0) {
      Object.keys(params).forEach(paramKey => {
        val = val.replace(new RegExp(`{${paramKey}}`, 'g'), params[paramKey]);
      });
    }

    return val;
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        languages: SUPPORTED_LANGUAGES
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export default LanguageContext;
