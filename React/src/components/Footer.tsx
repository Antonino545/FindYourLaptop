import React from 'react';
import { useLanguage } from '../context/LanguageContext';

interface FooterProps {
  onShowTab?: (tab: 'terms' | 'privacy' | 'cookies' | 'affiliate' | 'contact' | 'about') => void;
}

const Footer: React.FC<FooterProps> = ({ onShowTab }) => {
  const { t } = useLanguage();

  const handleLinkClick = (tab: 'terms' | 'privacy' | 'cookies' | 'affiliate' | 'contact' | 'about') => {
    if (onShowTab) {
      onShowTab(tab);
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full mt-16 bg-transparent pt-6 pb-8 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-[11px] text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="font-display font-semibold text-foreground text-xs tracking-tight">find_your_laptop</span>
          <span className="text-border select-none">|</span>
          <span>&copy; {currentYear} Antonino Incorvaia</span>
        </div>
        
        {/* Legal Links */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 hover:underline"
            onClick={() => handleLinkClick('about')}
          >
            {t('termsTabAbout')}
          </button>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 hover:underline"
            onClick={() => handleLinkClick('terms')}
          >
            {t('termsTabTerms')}
          </button>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 hover:underline"
            onClick={() => handleLinkClick('privacy')}
          >
            {t('termsTabPrivacy')}
          </button>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 hover:underline"
            onClick={() => handleLinkClick('cookies')}
          >
            {t('termsTabCookies')}
          </button>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 hover:underline"
            onClick={() => handleLinkClick('affiliate')}
          >
            {t('termsTabAffiliate')}
          </button>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 hover:underline"
            onClick={() => handleLinkClick('contact')}
          >
            {t('termsTabContact')}
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
