import  { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import translations from '../translations';

export type Language = 'it' | 'en';

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export class LanguageProviderClass {
  private static instance: LanguageProviderClass;
  private _language: Language;
  private _listeners: ((lang: Language) => void)[] = [];

  private constructor() {
    this._language = (localStorage.getItem('language') as Language) || 'it';
  }

  static getInstance() {
    if (!LanguageProviderClass.instance) {
      LanguageProviderClass.instance = new LanguageProviderClass();
    }
    return LanguageProviderClass.instance;
  }

  get language() {
    return this._language;
  }

  setLanguage(lang: Language) {
    this._language = lang;
    localStorage.setItem('language', lang);
    this._listeners.forEach(listener => listener(lang));
  }

  t(key: string) {
    return translations[this._language][key] || key;
  }

  subscribe(listener: (lang: Language) => void) {
    this._listeners.push(listener);
    return () => {
      this._listeners = this._listeners.filter(l => l !== listener);
    };
  }
}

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
