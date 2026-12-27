import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Button } from './ui/button';

interface CookieConsentProps {
  onOpenTab: (tab: 'terms' | 'privacy' | 'cookies' | 'contact' | 'about') => void;
}

const CookieConsent: React.FC<CookieConsentProps> = ({ onOpenTab }) => {
  const { t } = useLanguage();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('cookieConsentAccepted');
    if (!consent) {
      // Let the page settle before asking
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('cookieConsentAccepted', 'true');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <section
      aria-labelledby="cookie-title"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-input bg-popover p-5 animate-in fade-in slide-in-from-bottom-4 duration-200 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:max-w-md sm:rounded-lg sm:border"
    >
      <h2 id="cookie-title" className="font-semibold">{t('cookieTitle')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('cookieMessage')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Button size="sm" onClick={handleAccept}>{t('cookieAccept')}</Button>
        <Button variant="link" size="inline" onClick={() => onOpenTab('cookies')}>{t('cookieReadTerms')}</Button>
      </div>
    </section>
  );
};

export default CookieConsent;
