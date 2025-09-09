import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import LaptopResults from './components/LaptopResults';
import Footer from './components/Footer';
import CategorySelector from './components/CategorySelector';
import AdvancedFilters from './components/AdvancedFilters';
import BudgetSelector from './components/BudgetSelector';
import SearchButton from './components/SearchButton';
import SelectedFiltersSummary from './components/SelectedFiltersSummary';
import { useState } from 'react';
import { CategoryData } from './lib/CategoryData';
import AlertContainer from './components/AlertContainer';
import Navbar from './components/Navbar';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TermsAndCopyrightModal from './components/TermsAndCopyright';

function MainApp() {
    const { t } = useLanguage();
    const [selectedCategories, setSelectedCategories] = useState({
        primary: null as string | null,
        secondary: null as string | null
    });
    const [filters, setFilters] = useState({
        os: '',
        ram: '',
        storage: '',
        processor: '',
        graphics: '',
        budget: { min: 300, max: 3000 }
    });
    const [showFilters, setShowFilters] = useState(false);
    const [showTermsModal, setShowTermsModal] = useState(false);
    const { setAlert, setLoading, setLaptops, loading } = useAppState();

    // Handlers
    const handleCategorySelect = (categoryId: string) => {
        if (!selectedCategories.primary) {
            setSelectedCategories(prev => ({ ...prev, primary: categoryId }));
        } else if (selectedCategories.primary === categoryId) {
            setSelectedCategories(prev => ({ ...prev, primary: null, secondary: prev.secondary === categoryId ? null : prev.secondary }));
        } else if (!selectedCategories.secondary) {
            setSelectedCategories(prev => ({ ...prev, secondary: categoryId }));
        } else if (selectedCategories.secondary === categoryId) {
            setSelectedCategories(prev => ({ ...prev, secondary: null }));
        } else {
            setSelectedCategories(prev => ({ ...prev, secondary: categoryId }));
        }
    };

    const handleFilterChange = (filterType: string, value: string) => {
        setFilters(prev => ({ ...prev, [filterType]: value }));
    };

    const handleBudgetChange = (type: string, value: string) => {
        setFilters(prev => ({
            ...prev,
            budget: {
                ...prev.budget,
                [type]: parseInt(value)
            }
        }));
    };

    const osOptions = [
        { value: 'windows', label: 'osWindows' },
        { value: 'Mac-os', label: 'osMacos' },
        { value: 'Chrome-os', label: 'ChomeOs' } // Add translation key for ChromeOS if needed
    ];
    const ramOptions = [

        { value: 4, label: t('4 GB') },
        { value: 8, label: t('8 GB') },
        { value: 16, label: t('16 GB') },
        { value: 32, label: t('32 GB') },
        { value: 64, label: '64 GB' }
    ];
    const storageOptions = [
        { value: "256gb", label: t('256 GB') },
        { value: "512gb", label: t('512 GB') },
        { value: "1tb", label: t('1 TB') },
        { value: "2tb", label: '2 TB' } // Add translation key if needed
    ];
    const processorOptions = [{ value: 'i3', label: 'Intel Core i3' },
    { value: 'i5', label: 'Intel Core i5' },
    { value: 'i7', label: 'Intel Core i7' },
    { value: 'i9', label: 'Intel Core i9' },
    { value: 'ryzen3', label: 'AMD Ryzen 3' },
    { value: 'ryzen5', label: 'AMD Ryzen 5' },
    { value: 'ryzen7', label: 'AMD Ryzen 7' },
    { value: 'ryzen9', label: 'AMD Ryzen 9' }
    ];
    return (
        <>
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={
                        <div className="bg-[#1e1e2e]">
                            <Navbar />
                            <div className="min-h-screen">
                                <div className="container mx-auto px-2 sm:px-4 py-2 sm:py-4 max-w-full sm:max-w-7xl ">
                                    {/* Header */}
                                    <CategorySelector
                                        selectedCategories={selectedCategories}
                                        handleCategorySelect={handleCategorySelect}
                                        categories={CategoryData.categories}
                                    />
                                    {/* Filters Section */}
                                    <AdvancedFilters
                                        showFilters={showFilters}
                                        setShowFilters={setShowFilters}
                                        filters={filters}
                                        handleFilterChange={handleFilterChange}
                                        osOptions={osOptions}
                                        ramOptions={ramOptions}
                                        storageOptions={storageOptions}
                                        processorOptions={processorOptions}
                                    />
                                    {/* Budget Section */}
                                    <BudgetSelector
                                        filters={filters}
                                        handleBudgetChange={handleBudgetChange}
                                    />
                                    {/* Search Button */}
                                    <div className="w-full flex justify-center mb-4">
                                        <SearchButton
                                            selectedCategories={selectedCategories}
                                            filters={filters}
                                            setAlert={setAlert}
                                            setLoading={setLoading}
                                            setLaptops={setLaptops}
                                            loading={loading}
                                        />
                                    </div>
                                    {/* Selected filters summary */}
                                    <SelectedFiltersSummary
                                        selectedCategories={selectedCategories}
                                        categories={CategoryData.categories}
                                        filters={filters}
                                    />
                                    {/* Results Section */}
                                    <LaptopResults />
                                    <AlertContainer />
                                    <Footer onShowTerms={() => setShowTermsModal(true)} />
                                </div>
                            </div>
                        </div>
                    } />
                </Routes>
                <TermsAndCopyrightModal isOpen={showTermsModal} onClose={() => setShowTermsModal(false)} />
            </BrowserRouter>
        </>
    );
}

export default function App() {
    return (
        <LanguageProvider>
            <AppStateProvider>
                <MainApp />
            </AppStateProvider>
        </LanguageProvider>
    );
}
