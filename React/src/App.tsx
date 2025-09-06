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
        { value: 'Windows', label: 'osWindows' },
        { value: 'Macos', label: 'osMacos' },
        { value: 'chromeos', label: 'osLinux' } // Add translation key for ChromeOS if needed
    ];
    const ramOptions = [
        { value: 8, label: t('ram8') },
        { value: 16, label: t('ram16') },
        { value: 32, label: t('ram32') },
        { value: 64, label: '64 GB+' } // Add translation key if needed
    ];
    const storageOptions = [
        { value: 256, label: t('storage256') },
        { value: 512, label: t('storage512') },
        { value: 1024, label: t('storage1tb') },
        { value: 2048, label: '2 TB+' } // Add translation key if needed
    ];
    const processorOptions = ['Intel Core i3', 'Intel Core i5', 'Intel Core i7', 'Intel Core i9', 'AMD Ryzen 5', 'AMD Ryzen 7', 'AMD Ryzen 9', 'Apple M1/M2/M3'];
    const graphicsOptions = ['Integrata', 'NVIDIA GTX', 'NVIDIA RTX', 'AMD Radeon', 'Apple GPU'];

    return (
        <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
            <Navbar />
            <div className="min-h-screen  ">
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
                        graphicsOptions={graphicsOptions}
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

                    <Footer />
                </div>
            </div>
        </div>
    );
}

function App() {
    return (
        <LanguageProvider>
            <AppStateProvider>
                <MainApp />
            </AppStateProvider>
        </LanguageProvider>
    );
}

export default App;
