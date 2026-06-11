import React, { useRef, useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';
import Alert from './ui/Alert';

const AlertContainer: React.FC = () => {
  const { alert, setAlert } = useAppState();
  const { t } = useLanguage();
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (alert && alertRef.current) {
      alertRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [alert]);

  if (!alert) return null;

  return (
    <div ref={alertRef}>
      <Alert
        title={t('attention')}
        description={alert}
        actionLabel={t('close')}
        onAction={() => setAlert('')}
      />
    </div>
  );
};

export default AlertContainer;
