import React from 'react';
import { fetchLaptops, filterLaptopsByBudget, filterLaptopsByAdvanced } from '../utils/laptopApi';
import LoadingSpinner from './LoadingSpinner';
import type { Laptop } from '../types/Laptop';
import { useAppState } from '../context/AppStateContext';

interface SearchButtonProps {
    selectedCategories: {
        primary: string | null;
        secondary: string | null;
    };
    filters: {
        os: string;
        ram: string;
        storage: string;
        processor: string;
        graphics: string;
        budget: { min: number; max: number };
    };
    setLoading?: (loading: boolean) => void;
    setLaptops?: (laptops: Laptop[]) => void;
    loading?: boolean;
}

const SearchButton: React.FC<SearchButtonProps> = ({
    selectedCategories,
    filters,
    setLoading,
    setLaptops,
    loading
}) => {
    const { setAlert } = useAppState();
    const handleClick = async () => {
        if (!selectedCategories.primary || !selectedCategories.secondary) {
            setAlert('Seleziona utilizzo principale e secondario');
            return;
        }
        if (selectedCategories.primary === selectedCategories.secondary) {
            setAlert('Seleziona due categorie diverse');
            return;
        }
        setAlert('');
        setLoading && setLoading(true);
        setLaptops && setLaptops([]);
        try {
            let laptops = await fetchLaptops(selectedCategories.primary, selectedCategories.secondary);
            laptops = filterLaptopsByBudget(laptops, filters.budget);
            laptops = filterLaptopsByAdvanced(laptops, filters);
            setLaptops && setLaptops(laptops);
            if (laptops.length === 0) setAlert('Nessun laptop trovato');
        } finally {
            setLoading && setLoading(false);
        }
    };

    return (
        <div className="text-center">
            <button
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-4 px-12 rounded-full text-xl transform hover:scale-105 transition-all duration-300 shadow-2xl hover:shadow-3xl"
                onClick={handleClick}
                disabled={loading}
            >
                {loading ? "Cercando..." : "Cerca il laptop perfetto"}
            </button>
        </div>
    );
};

export default SearchButton;
