import React from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';
import { Search } from 'lucide-react';
import { fetchLaptops, filterLaptopsByBudget, filterLaptopsByAdvanced } from '../utils/laptopApi';
import { Button } from '@/components/ui/button';
import LoadingSpinner from './LoadingSpinner';

const SubmitButton: React.FC = () => {
    const { filters, setAlert, setLoading, setLaptops, loading } = useAppState();
    const { t } = useLanguage();

    const handleClick = async () => {
        // Validation
        if (!filters.primaryUsage || !filters.secondaryUsage) {
            setAlert(t('selectUsageStep'));
            return;
        }
        if (filters.primaryUsage === filters.secondaryUsage) {
            setAlert(t('selectTwoDifferentCategories')); // translated key
            return;
        }

        setAlert('');
        setLoading(true);
        setLaptops([]);
        try {
            const laptopsRaw = await fetchLaptops(filters.primaryUsage, filters.secondaryUsage);
            let laptops = laptopsRaw;
            laptops = filterLaptopsByBudget(laptops, filters.budget);
            laptops = filterLaptopsByAdvanced(laptops, filters);
            setLaptops(laptops);
            if (laptops.length === 0) setAlert(t('noLaptopFound'));
        } catch (e) {
            setAlert(t('searchError'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Button
            type="button"
            className="w-full flex items-center justify-center gap-2 mt-1 mb-3"
            onClick={handleClick}
            disabled={loading} // disable while loading
        >
            {loading ? <LoadingSpinner /> : <Search className="w-5 h-5" />}
            {loading ? t('loading') : t('findLaptop')}
        </Button>
    );
};

export default SubmitButton;
