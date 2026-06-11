import React from 'react';
import { useAppState } from '../context/AppStateContext';
import LaptopCard from './LaptopCard';
import type { Laptop } from '../types/Laptop';

interface LaptopResultsProps {
  comparisonList: Laptop[];
  onToggleCompare: (laptop: Laptop) => void;
}

const LaptopResults: React.FC<LaptopResultsProps> = ({ comparisonList, onToggleCompare }) => {
  const { laptops, loading } = useAppState();

  if (loading) return null;

  // Group laptops by title
  const groupedLaptops: Record<string, typeof laptops> = {};
  laptops.forEach(laptop => {
    const key = laptop.Title || laptop.Product_code || "Unknown";
    if (!groupedLaptops[key]) groupedLaptops[key] = [];
    groupedLaptops[key].push(laptop);
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-3">
      {Object.entries(groupedLaptops).map(([title, group]) => (
        <LaptopCard
          laptopGroup={group}
          key={title}
          comparisonList={comparisonList}
          onToggleCompare={onToggleCompare}
        />
      ))}
    </div>
  );
};

export default LaptopResults;
