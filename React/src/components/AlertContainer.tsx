import React, { useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';

const AlertContainer: React.FC = () => {
  const { alert, setAlert } = useAppState();
  const { t } = useLanguage();

  useEffect(() => {
    if (alert) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [alert]);

  if (!alert) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm transition-all duration-300 animate-in fade-in">
      <div className="w-full max-w-md bg-background/95 border border-border rounded-2xl shadow-2xl p-6 relative animate-in zoom-in-95 duration-200">
        <button
          onClick={() => setAlert('')}
          className="absolute top-4 right-4 text-muted-foreground hover:text-primary text-2xl font-bold transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-border/50"
          aria-label={t('close')}
        >
          ×
        </button>

        <div className="text-center pt-4">
          <div className="w-16 h-16 bg-[#ef4444]/15 border border-[#ef4444]/30 rounded-full flex items-center justify-center mx-auto mb-4 text-[#ef4444]">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>

          <h3 className="text-xl font-bold text-foreground mb-2">
            {t('attention')}
          </h3>

          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
            {alert}
          </p>

          <button
            onClick={() => setAlert('')}
            className="w-full bg-[#ef4444] hover:bg-[#e11d48] text-popover font-bold py-2.5 px-4 rounded-xl transition duration-200 shadow-md transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlertContainer;
