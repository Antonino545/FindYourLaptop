import React from 'react';
import { useLanguage } from '../context/LanguageContext';

type FooterTab = 'terms' | 'privacy' | 'cookies' | 'contact' | 'about';

interface FooterProps {
  onShowTab?: (tab: FooterTab) => void;
}

const LINKS: { tab: FooterTab; labelKey: string }[] = [
  { tab: 'about', labelKey: 'termsTabAbout' },
  { tab: 'terms', labelKey: 'termsTabTerms' },
  { tab: 'privacy', labelKey: 'termsTabPrivacy' },
  { tab: 'cookies', labelKey: 'termsTabCookies' },
  { tab: 'contact', labelKey: 'termsTabContact' },
];

const PROTOTYPE_NOTE = {
  it: 'Prototipo accademico, tesi 2025. Catalogo Amazon aggiornato al 2023.',
  en: 'Academic prototype, 2025 thesis. Amazon catalog updated to 2023.',
  es: 'Prototipo académico, tesis 2025. Catálogo de Amazon actualizado a 2023.',
  fr: 'Prototype académique, thèse 2025. Catalogue Amazon mis à jour en 2023.',
  de: 'Akademischer Prototyp, Abschlussarbeit 2025. Amazon-Katalog, Stand 2023.',
};

const Footer: React.FC<FooterProps> = ({ onShowTab }) => {
  const { t, language } = useLanguage();

  return (
    <footer className="mt-20 border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <p>{PROTOTYPE_NOTE[language]}</p>
          <p>&copy; {new Date().getFullYear()} Antonino Incorvaia</p>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {LINKS.map(({ tab, labelKey }) => (
            <li key={tab}>
              <button
                type="button"
                className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
                onClick={() => onShowTab?.(tab)}
              >
                {t(labelKey)}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
};

export default Footer;
