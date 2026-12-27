import React from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';

const AlertContainer: React.FC = () => {
  const { alert, setAlert } = useAppState();
  const { t } = useLanguage();

  if (!alert) return null;

  const close = () => setAlert('');

  return (
    <Dialog
      title={t('attention')}
      closeLabel={t('close')}
      onClose={close}
      className="max-w-md"
      footer={<Button className="w-full sm:w-auto" onClick={close}>{t('close')}</Button>}
    >
      <p>{alert}</p>
    </Dialog>
  );
};

export default AlertContainer;
