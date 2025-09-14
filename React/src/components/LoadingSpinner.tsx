import React from 'react';
import {useLanguage} from "@/context/LanguageContext.tsx";

const LoadingSpinner: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col justify-center items-center min-h-[120px]">
      <div className="w-8 h-8 border-2 border-t-[#cba6f7] rounded-full animate-spin shadow-sm" role="status" aria-label="Loading" />
      <h1 className="text-white mt-2">
        {t('loading').split('\n').map((line, idx, arr) => (
          <React.Fragment key={idx}>
            {line}
            {idx < arr.length - 1 && <br />}
          </React.Fragment>
        ))}
      </h1>
    </div>
  );
};

export default LoadingSpinner;