import React from 'react';
import { useAppState } from '../context/AppStateContext';
import Alert from './ui/Alert';

const AlertContainer: React.FC = () => {
  const { alert, setAlert } = useAppState();

  if (!alert) return null;

  return (
    <Alert
      title="Attenzione"
      description={alert}
      actionLabel="Chiudi"
      onAction={() => setAlert('')}
    />
  );
};

export default AlertContainer;
