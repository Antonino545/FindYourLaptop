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

  const metaDescriptions: Record<string, string> = {
    it: "Usa la nostra ricerca semantica intelligente basata su intelligenza artificiale per trovare il laptop ideale per le tue esigenze di studio, lavoro, gaming o creatività.",
    en: "Use our intelligent AI-based semantic search to find the ideal laptop for your study, work, gaming, or creative needs.",
    es: "Utiliza nuestra búsqueda semántica inteligente basada en IA para encontrar el portátil ideal para tus necesidades de estudio, trabajo, juegos o creación.",
    fr: "Utilisez notre recherche sémantique intelligente basée sur l'IA pour trouver le PC portable idéal pour vos besoins d'études, de travail, de jeu ou de création.",
    de: "Nutzen Sie unsere intelligente KI-basierte semantische Suche, um das ideale Laptop für Ihre Bedürfnisse in Studium, Arbeit, Gaming oder Kreativität zu finden."
  };

  const metaTitles: Record<string, string> = {
    it: "FindYourLaptop - Trova il Laptop Perfetto con l'IA",
    en: "FindYourLaptop - Find the Perfect Laptop with AI",
    es: "FindYourLaptop - Encuentra el Portátil Perfecto con IA",
    fr: "FindYourLaptop - Trouvez le PC Portable Idéal avec l'IA",
    de: "FindYourLaptop - Finden Sie das Perfekte Laptop mit KI"
  };

  useEffect(() => {
    // Dynamically set HTML lang attribute
    document.documentElement.lang = language;
    
    // Dynamically set document title
    document.title = metaTitles[language] || 'FindYourLaptop';
    
    // Dynamically set meta description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', metaDescriptions[language] || metaDescriptions['it']);
  }, [language]);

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
