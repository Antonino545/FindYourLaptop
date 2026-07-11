import React from 'react';
import { Separator } from "@/components/ui/separator";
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
    <footer className="w-full mt-16 bg-transparent">
      <Separator className="bg-border/50" />
      <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col items-center gap-4">
        
        {/* Legal Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-muted-foreground">
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 underline decoration-border hover:decoration-primary underline-offset-4"
            onClick={() => handleLinkClick('about')}
          >
            {t('termsTabAbout')}
          </button>
          <span className="text-border select-none">•</span>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 underline decoration-border hover:decoration-primary underline-offset-4"
            onClick={() => handleLinkClick('terms')}
          >
            {t('termsTabTerms')}
          </button>
          <span className="text-border select-none">•</span>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 underline decoration-border hover:decoration-primary underline-offset-4"
            onClick={() => handleLinkClick('privacy')}
          >
            {t('termsTabPrivacy')}
          </button>
          <span className="text-border select-none">•</span>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 underline decoration-border hover:decoration-primary underline-offset-4"
            onClick={() => handleLinkClick('cookies')}
          >
            {t('termsTabCookies')}
          </button>
          <span className="text-border select-none">•</span>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 underline decoration-border hover:decoration-primary underline-offset-4"
            onClick={() => handleLinkClick('affiliate')}
          >
            {t('termsTabAffiliate')}
          </button>
          <span className="text-border select-none">•</span>
          <button
            type="button"
            className="hover:text-primary transition-colors bg-transparent border-none cursor-pointer p-0 underline decoration-border hover:decoration-primary underline-offset-4"
            onClick={() => handleLinkClick('contact')}
          >
            {t('termsTabContact')}
          </button>
        </div>

        {/* Affiliate disclaimer footnote */}
        <p className="text-center text-[11px] text-muted-foreground leading-relaxed font-sans max-w-2xl mt-2">
          &copy; {currentYear} Antonino Incorvaia. {t('termsAffiliationText').replace(/\\n/g, ' ')}
        </p>

      </div>
    </footer>
  );
};

export default Footer;
