import React from 'react';
import { useAppState } from '../context/AppStateContext';
import { X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const AlertContainer: React.FC = () => {
  const { alert, setAlert } = useAppState();
  if (!alert) return null;
  return (
    <Alert variant="info" className="w-full my-2">
      <div className="flex items-center gap-2">
        <AlertDescription className="flex-1 text-blue-700 font-medium text-sm font-sans">{alert}</AlertDescription>
        <button
          type="button"
          className="ml-2 p-1 rounded-full hover:bg-blue-100 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-300"
          onClick={() => setAlert('')}
          aria-label="Close"
        >
          <X className="w-5 h-5 text-blue-500" />
        </button>
      </div>
    </Alert>
  );
};
export default AlertContainer;
