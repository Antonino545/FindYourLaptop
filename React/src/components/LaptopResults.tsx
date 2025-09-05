import React from 'react';
import { useAppState } from '../context/AppStateContext';
import LaptopCard from './LaptopCard';
import Alert from "./ui/Alert";

const LaptopResults: React.FC = () => {
  const { laptops, loading } = useAppState();

  if (loading) return null;
  if (!laptops.length) {
    return (
      <div className="flex justify-center items-center mt-8">
          <Alert
              title="Nessun risultato trovato"
              description="Non siamo riusciti a trovare laptop che corrispondano ai tuoi criteri di ricerca."
              suggestion="Prova a modificare i filtri o il budget per vedere più opzioni."
              actionLabel="Riprova"
              icon={
                  <svg className="w-12 h-12 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
              }
          />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-3">
      {laptops.map((laptop, idx) => (
        <LaptopCard laptop={laptop} key={laptop.Product_code || idx} />
      ))}
    </div>
  );
};

export default LaptopResults;
