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
  const [language, setLanguageState] = useState<Language>(() => {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang') as Language;
    const supportedLanguages: Language[] = ['it', 'en', 'es', 'fr', 'de'];
    if (urlLang && supportedLanguages.includes(urlLang)) {
      localStorage.setItem('language', urlLang);
      return urlLang;
    }
    return (localStorage.getItem('language') as Language) || 'it';
  });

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
    const baseTitle = metaTitles[language] || 'FindYourLaptop';
    
    // Check if there is a semantic query or category in the URL to boost SEO title
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    const cat = params.get('category');
    
    let dynamicTitle = baseTitle;
    if (q) {
      const capitalizedQ = q.charAt(0).toUpperCase() + q.slice(1);
      dynamicTitle = `${capitalizedQ} - ${baseTitle.split(' - ')[0]}`;
    } else if (cat) {
      const capitalizedCat = cat.charAt(0).toUpperCase() + cat.slice(1);
      dynamicTitle = `Laptop ${capitalizedCat} - ${baseTitle.split(' - ')[0]}`;
    }

    const description = metaDescriptions[language] || metaDescriptions['it'];

    // Dynamically set HTML lang attribute
    document.documentElement.lang = language;
    
    // Dynamically set document title
    document.title = dynamicTitle;
    
    // Helper to update or create meta tags
    const setMetaTag = (selector: string, attrName: string, attrVal: string, contentVal: string) => {
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attrName, attrVal);
        document.head.appendChild(element);
      }
      element.setAttribute('content', contentVal);
    };

    // Update standard meta tags
    setMetaTag('meta[name="title"]', 'name', 'title', dynamicTitle);
    setMetaTag('meta[name="description"]', 'name', 'description', description);

    // Update Open Graph tags
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', dynamicTitle);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);

    // Update Twitter tags
    setMetaTag('meta[property="twitter:title"]', 'property', 'twitter:title', dynamicTitle);
    setMetaTag('meta[property="twitter:description"]', 'property', 'twitter:description', description);

    // Update dynamic Alternate Hreflang links
    const supportedLangs: Language[] = ['it', 'en', 'es', 'fr', 'de'];
    
    // Remove existing dynamic hreflang alternates first to prevent duplication
    const oldAlternates = document.querySelectorAll('link[rel="alternate"][hreflang]');
    oldAlternates.forEach(el => el.remove());

    // Add fresh alternates
    supportedLangs.forEach(lang => {
      const link = document.createElement('link');
      link.setAttribute('rel', 'alternate');
      link.setAttribute('hreflang', lang);
      link.setAttribute('href', `https://findyourlaptop.onrender.com/?lang=${lang}`);
      document.head.appendChild(link);
    });

    // Add x-default (defaults to Italian / main URL)
    const defaultLink = document.createElement('link');
    defaultLink.setAttribute('rel', 'alternate');
    defaultLink.setAttribute('hreflang', 'x-default');
    defaultLink.setAttribute('href', 'https://findyourlaptop.onrender.com/');
    document.head.appendChild(defaultLink);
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
