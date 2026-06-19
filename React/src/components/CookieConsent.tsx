import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';

interface CookieConsentProps {
  onOpenTab: (tab: 'terms' | 'privacy' | 'cookies' | 'affiliate' | 'contact') => void;
}

const CookieConsent: React.FC<CookieConsentProps> = ({ onOpenTab }) => {
  const { t } = useLanguage();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('cookieConsentAccepted');
    if (!consent) {
      // Small timeout to make the slide-in transition visible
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
    <div className="fixed bottom-6 left-6 z-50 max-w-sm md:max-w-md w-[calc(100vw-3rem)] bg-[#1e1e2e]/95 backdrop-blur-md border border-[#313244] shadow-2xl rounded-2xl p-5 md:p-6 text-[#cdd6f4] animate-in fade-in slide-in-from-bottom-5 duration-500">
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#cba6f7] flex items-center gap-2">
            🍪 {t('cookieTitle')}
          </h3>
          <p className="text-sm text-[#cdd6f4] mt-2 leading-relaxed">
            {t('cookieMessage')}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => onOpenTab('cookies')}
            className="text-xs text-[#cba6f7] hover:underline bg-transparent border-none cursor-pointer py-2 px-3 font-semibold transition duration-150"
          >
            {t('cookieReadTerms')}
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="bg-[#cba6f7] hover:bg-[#b4befe] text-[#11111b] font-bold text-sm py-2 px-5 rounded-xl shadow-md hover:shadow-lg transition duration-200 transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            {t('cookieAccept')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
