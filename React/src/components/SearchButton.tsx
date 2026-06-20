import React from 'react';
import { fetchLaptops, fetchLaptopsSemantic, filterLaptopsByBudget, filterLaptopsByAdvanced } from '../utils/laptopApi';
import type { Laptop } from '../types/Laptop';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';
import { getDetectedTags } from '../components/GuidedFinderWizard/semanticQuery';
import LoadingSpinner from "./LoadingSpinner";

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
        brand: string;
        gpuType: string;
        screenSize: string;
        feature: string;
        store: string;
        budget: { min: number; max: number };
    };
    setLoading?: (loading: boolean) => void;
    setLaptops?: (laptops: Laptop[]) => void;
    loading?: boolean;
    setAlert?: (msg: string) => void;
    semanticQuery: string;
    searchMode: 'classic' | 'semantic';
    onSearchStart?: () => void;
}

const SearchButton: React.FC<SearchButtonProps> = ({
    selectedCategories,
    filters,
    setLoading,
    setLaptops,
    loading,
    semanticQuery,
    searchMode,
    onSearchStart
}) => {
    const { setAlert } = useAppState();
    const { t } = useLanguage();
    
    const scrollToLoader = () => {
        setTimeout(() => {
            const btn = document.getElementById('find-laptop-button');
            if (btn) {
                btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    };

    const handleClick = async () => {
        if (onSearchStart) onSearchStart();
        console.log(searchMode)
        if (searchMode === 'semantic') {
            const queryToSearch = semanticQuery && semanticQuery.trim().length > 0 ? semanticQuery : "laptop";
            
            const btn = document.getElementById('find-laptop-button');
            const dataTagsAttr = btn?.getAttribute('data-active-tags');
            const activeTagsList: string[] | null = dataTagsAttr ? JSON.parse(dataTagsAttr) : null;
            
            setAlert('');
            if (setLoading) setLoading(true);
            scrollToLoader();
            if (setLaptops) setLaptops([]);
            
            try {
                const tags = activeTagsList || getDetectedTags(queryToSearch).map(tag => tag.label);
                let laptops = await fetchLaptopsSemantic(queryToSearch, filters, tags);
                laptops = filterLaptopsByAdvanced(laptops, filters);
                if (setLaptops) setLaptops(laptops);
                if (laptops.length === 0) {
                    setAlert(t('noLaptopsFound') || 'Nessun laptop trovato con i criteri selezionati o server non raggiungibile.');
                }
            } catch (error) {
                console.error(error);
                setAlert('Errore durante il caricamento dei dati.');
            } finally {
                if (setLoading) setLoading(false);
            }
        } else {
            // Classic category search
            if (!selectedCategories.primary) {
                setAlert(t('selectPrimaryUse'));
                return; // Keep this, because we CANNOT search without a primary category
            }
            if (selectedCategories.secondary && selectedCategories.primary === selectedCategories.secondary) {
                setAlert(t('selectSecondaryUse'));
                return;
            }

            // Clear previous alerts first
            setAlert('');

            if (setLoading) setLoading(true);
            scrollToLoader();
            if (setLaptops) setLaptops([]);

            try {
                // Pass a fallback string or handle null in your fetchLaptops API if secondary is missing
                let laptops = await fetchLaptops(
                    selectedCategories.primary,
                    selectedCategories.secondary || ''
                );
                laptops = filterLaptopsByBudget(laptops, filters.budget);
                laptops = filterLaptopsByAdvanced(laptops, filters);
                laptops.sort((a, b) => b.Score - a.Score);

                if (setLaptops) setLaptops(laptops);

                if (laptops.length === 0) {
                    setAlert(t('noLaptopsFound') || 'Nessun laptop trovato con i criteri selezionati o server non raggiungibile.');
                }
            } catch (error) {
                console.error(error);
                setAlert('Errore durante il caricamento dei dati.');
            } finally {
                if (setLoading) setLoading(false);
            }
        }}

    return (
        <div className="text-center">
            <button
                id="find-laptop-button"
                className={`bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] hover:from-[#b4befe] hover:to-[#cba6f7] text-[#1e1e2e] font-bold py-4 px-12 rounded-full text-xl transform hover:scale-105 transition-all duration-300 shadow-2xl hover:shadow-3xl disabled:bg-[#313244] disabled:cursor-not-allowed`}
                onClick={handleClick}
                disabled={loading}
            >
                {t('findLaptop')}
            </button>

            {loading && <LoadingSpinner />}
        </div>
    );
};

export default SearchButton;
