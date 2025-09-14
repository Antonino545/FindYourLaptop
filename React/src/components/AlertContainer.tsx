import React, { useRef, useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import Alert from './ui/Alert';

const AlertContainer: React.FC = () => {
  const { alert, setAlert } = useAppState();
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
        title="Attenzione"
        description={alert}
        actionLabel="Chiudi"
        onAction={() => setAlert('')}
      />
    </div>
  );
};

export default AlertContainer;
