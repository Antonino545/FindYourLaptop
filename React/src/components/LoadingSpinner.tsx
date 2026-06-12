import React from 'react';
import { useLanguage } from "@/context/LanguageContext.tsx";

const LoadingSpinner: React.FC = () => {
  const { t } = useLanguage();
  
  const loadingText = t('loading') || 'Loading...';
  
  let title = 'Loading...';
  let subtitle = '';
  
  if (loadingText.includes('\n')) {
    const parts = loadingText.split('\n');
    title = parts[0].trim();
    subtitle = parts[1]?.trim() || '';
  } else if (loadingText.includes('...')) {
    const parts = loadingText.split('...');
    title = parts[0].trim() + '...';
    subtitle = parts.slice(1).join('...').trim();
  } else {
    title = loadingText;
  }

  return (
    <div className="flex flex-col justify-center items-center py-16 px-4 animate-in fade-in duration-500">
      
      {/* Premium Rotating Concentric Ring Animation */}
      <div className="relative w-20 h-20 mb-8 flex items-center justify-center">
        {/* Outer glowing ring */}
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#cba6f7] border-l-[#89b4fa] animate-spin filter drop-shadow-[0_0_15px_rgba(203,166,247,0.4)]" />
        
        {/* Inner reverse-rotating ring */}
        <div className="absolute inset-2.5 rounded-full border-4 border-transparent border-b-[#f5c2e7] border-r-[#b4befe] animate-spin [animation-direction:reverse] [animation-duration:1.2s]" />
        
        {/* Center core pulsing glow */}
        <div className="absolute inset-6 bg-gradient-to-tr from-[#cba6f7] via-[#89b4fa] to-[#b4befe] rounded-full animate-pulse opacity-90 shadow-[0_0_20px_rgba(137,180,250,0.6)]" />
        
        {/* Micro sparkles floating layout */}
        <div className="absolute w-1.5 h-1.5 rounded-full bg-[#f5c2e7] animate-ping top-1 right-2" />
        <div className="absolute w-1 h-1 rounded-full bg-[#89b4fa] animate-ping bottom-2 left-1 [animation-delay:0.3s]" />
      </div>

      {/* Styled card notification container */}
      <div className="bg-[#1e1e2e]/90 border border-[#313244]/80 backdrop-blur-md px-8 py-5 rounded-2xl shadow-2xl max-w-sm text-center border-t-2 border-t-[#cba6f7] transform hover:scale-[1.02] transition-transform duration-300">
        <h3 className="text-base font-extrabold text-[#cdd6f4] tracking-wide animate-pulse flex items-center justify-center gap-1.5">
          <span>✨</span>
          <span>{title}</span>
        </h3>
        {subtitle && (
          <p className="text-[10px] font-bold text-[#a6adc8] uppercase tracking-wider mt-2.5 opacity-80 leading-relaxed border-t border-[#313244]/60 pt-2.5">
            {subtitle}
          </p>
        )}
      </div>

    </div>
  );
};

export default LoadingSpinner;