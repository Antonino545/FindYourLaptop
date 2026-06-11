import  { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import translations from '../translations';
import { LanguageProviderClass } from './LanguageProviderClass';

export type Language = 'it' | 'en' | 'es' | 'fr' | 'de';

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(
    (localStorage.getItem('language') as Language) || 'it'
  );

  useEffect(() => {
    const instance = LanguageProviderClass.getInstance();
    const unsubscribe = instance.subscribe(setLanguageState);
    return unsubscribe;
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    LanguageProviderClass.getInstance().setLanguage(lang);
  };

  const t = (key: string) => translations[language][key] || key;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
};
