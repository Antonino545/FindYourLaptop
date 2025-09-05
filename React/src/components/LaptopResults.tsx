import React from 'react';
import { useAppState } from '../context/AppStateContext';
import LaptopCard from './LaptopCard';

const LaptopResults: React.FC = () => {
  const { laptops, loading } = useAppState();

  if (loading) return null;
  if (!laptops.length) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-3">
      {laptops.map((laptop, idx) => (
        <LaptopCard laptop={laptop} key={laptop.Product_code || idx} />
      ))}
    </div>
  );
};

export default LaptopResults;
