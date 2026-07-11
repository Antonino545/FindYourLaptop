import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import LaptopResults from './components/LaptopResults';
import FeedbackForm from './components/FeedbackForm';
import Footer from './components/Footer';
import SearchButton from './components/SearchButton';
import SelectedFiltersSummary from './components/SelectedFiltersSummary';
import FloatingComparisonBar from './components/FloatingComparisonBar';
import ComparisonModal from './components/ComparisonModal';
import { useState, useEffect } from 'react';
import { CategoryData } from './lib/CategoryData';

import AlertContainer from './components/AlertContainer';
import Navbar from './components/Navbar';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TermsAndCopyrightModal from './components/TermsAndCopyright';
import CookieConsent from './components/CookieConsent';
import type { Laptop } from './types/Laptop';
import GuidedFinderWizard from './components/GuidedFinderWizard';
import LoadingSpinner from './components/LoadingSpinner';
import SEOContent from './components/SEOContent';
import ScrollToTop from './components/ui/ScrollToTop';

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
        brand: '',
        gpuType: '',
        screenSize: '',
        feature: '',
        store: '',
        budget: { min: 1, max: 3000 }
    });
    const [showTermsModal, setShowTermsModal] = useState(false);
    const [termsTab, setTermsTab] = useState<'terms' | 'privacy' | 'cookies' | 'affiliate' | 'contact' | 'about'>('terms');
    const [semanticQuery, setSemanticQuery] = useState('');
    const [searchMode, setSearchMode] = useState<'classic' | 'semantic'>('semantic');
    const [comparisonList, setComparisonList] = useState<Laptop[]>([]);
    const [showComparisonModal, setShowComparisonModal] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const { setAlert, setLoading, setLaptops, loading, laptops } = useAppState();


    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const q = params.get('q');
        const cat = params.get('category');

        if (q) {
            setSearchMode('semantic');
            setSemanticQuery(q);
            setHasSearched(true);
            setTimeout(() => {
                const btn = document.getElementById('find-laptop-button');
                if (btn) btn.click();
            }, 300);
        } else if (cat) {
            const matched = CategoryData.categories.find(
                c => c.id.toLowerCase() === cat.toLowerCase()
            );
            if (matched) {
                setSearchMode('classic');
                setSelectedCategories({ primary: matched.id, secondary: null });
                setHasSearched(true);
                setTimeout(() => {
                    const btn = document.getElementById('find-laptop-button');
                    if (btn) btn.click();
                }, 300);
            }
        }
    }, []);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setShowComparisonModal(false);
                setShowTermsModal(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const handleOpenTermsTab = (tab: 'terms' | 'privacy' | 'cookies' | 'affiliate' | 'contact' | 'about') => {
        setTermsTab(tab);
        setShowTermsModal(true);
    };

    const handleToggleCompare = (laptop: Laptop) => {
        const isSameLaptop = (a: Laptop, b: Laptop) => {
            return a.Product_code === b.Product_code &&
                a.Title === b.Title &&
                a.RAM === b.RAM &&
                a.Storage === b.Storage &&
                a.CPU === b.CPU &&
                a.GPU === b.GPU &&
                a.Price === b.Price;
        };

        const isSmallDevice = window.innerWidth < 768;
        const maxLimit = isSmallDevice ? 2 : 3;

        setComparisonList(prev => {
            const exists = prev.some(item => isSameLaptop(item, laptop));
            if (exists) {
                return prev.filter(item => !isSameLaptop(item, laptop));
            } else {
                if (prev.length >= maxLimit) {
                    if (isSmallDevice) {
                        setAlert(t('comparisonLimitWarningMobile') || "On mobile devices, I can select a maximum of 2 laptops to compare.");
                    } else {
                        setAlert(t('comparisonLimitWarning') || "I can select a maximum of 3 laptops to compare.");
                    }
                    return prev;
                }
                return [...prev, laptop];
            }
        });
    };

    const handleClearComparison = () => {
        setComparisonList([]);
    };

    const handleCategorySelect = (categoryId: string) => {
        if (selectedCategories.primary === categoryId) {
            setSelectedCategories(prev => ({
                primary: prev.secondary,
                secondary: null
            }));
        } else if (selectedCategories.secondary === categoryId) {
            setSelectedCategories(prev => ({
                ...prev,
                secondary: null
            }));
        } else if (!selectedCategories.primary) {
            setSelectedCategories(prev => ({
                ...prev,
                primary: categoryId
            }));
        } else {
            setSelectedCategories(prev => ({
                ...prev,
                secondary: categoryId
            }));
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

    const triggerSearch = () => {
        setHasSearched(true);
        const btn = document.getElementById('find-laptop-button');
        if (btn) {
            btn.click();
        }
    };

    // Auto-trigger search if filters change after the initial search
    useEffect(() => {
        if (!hasSearched) return;

        const timer = setTimeout(() => {
            const btn = document.getElementById('find-laptop-button');
            if (btn) {
                btn.click();
            }
        }, 500); // 500ms debounce for sliders

        return () => clearTimeout(timer);
    }, [filters]); // Only trigger when filters change, not when hasSearched changes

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
    const storeOptions = [
        { value: 'google', label: 'Google' },
        { value: 'euronics', label: 'Euronics' },
        { value: 'acer', label: 'Acer IT' }
    ];

    const brandOptions = [
        { value: 'acer', label: 'Acer' },
        { value: 'apple', label: 'Apple' },
        { value: 'asus', label: 'ASUS' },
        { value: 'dell', label: 'Dell' },
        { value: 'gigabyte', label: 'Gigabyte' },
        { value: 'hp', label: 'HP' },
        { value: 'lenovo', label: 'Lenovo' },
        { value: 'lg', label: 'LG' },
        { value: 'microsoft', label: 'Microsoft' },
        { value: 'msi', label: 'MSI' },
        { value: 'razer', label: 'Razer' },
        { value: 'samsung', label: 'Samsung' }
    ];

    const gpuTypeOptions = [
        { value: 'dedicated', label: 'gpuTypeDedicated' },
        { value: 'integrated', label: 'gpuTypeIntegrated' }
    ];

    const graphicsOptions = [
        { value: 'nvidia', label: 'NVIDIA' },
        { value: 'amd', label: 'AMD Radeon' }
    ];

    const screenSizeOptions = [
        { value: 'compact', label: 'screenSizeCompact' },
        { value: 'medium', label: 'screenSizeMedium' },
        { value: 'large', label: 'screenSizeLarge' },
        { value: 'huge', label: 'screenSizeHuge' }
    ];

    const featureOptions = [
        { value: 'touchscreen', label: 'featureTouchscreen' },
        { value: 'convertible', label: 'featureConvertible' },
        { value: 'lightweight', label: 'featureLightweight' }
    ];
    return (
        <>
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={
                        <main className="bg-background">
                            <Navbar />
                            <div className="min-h-screen">
                                <div className="container mx-auto px-2 sm:px-4 py-2 sm:py-4 max-w-full sm:max-w-7xl ">
                                    {/* Guided Laptop Finder Wizard */}
                                    <GuidedFinderWizard
                                        selectedCategories={selectedCategories}
                                        handleCategorySelect={handleCategorySelect}
                                        filters={filters}
                                        handleFilterChange={handleFilterChange}
                                        handleBudgetChange={handleBudgetChange}
                                        semanticQuery={semanticQuery}
                                        setSemanticQuery={setSemanticQuery}
                                        searchMode={searchMode}
                                        setSearchMode={setSearchMode}
                                        triggerSearch={triggerSearch}
                                        loading={loading}
                                        hasSearched={hasSearched}
                                        osOptions={osOptions}
                                        ramOptions={ramOptions}
                                        storageOptions={storageOptions}
                                        processorOptions={processorOptions}
                                        graphicsOptions={graphicsOptions}
                                        brandOptions={brandOptions}
                                        gpuTypeOptions={gpuTypeOptions}
                                        screenSizeOptions={screenSizeOptions}
                                        featureOptions={featureOptions}
                                        storeOptions={storeOptions}
                                    />

                                    {/* Alert Container */}
                                    <AlertContainer />

                                    {/* Search Button (always present but hidden in Wizard) */}
                                    <div className="hidden">
                                        <SearchButton
                                            selectedCategories={selectedCategories}
                                            filters={filters}
                                            setAlert={setAlert}
                                            setLoading={setLoading}
                                            setLaptops={setLaptops}
                                            loading={loading}
                                            semanticQuery={semanticQuery}
                                            searchMode={searchMode}
                                            onSearchStart={() => setHasSearched(true)}
                                        />
                                    </div>



                                    {/* Selected filters summary */}
                                    <SelectedFiltersSummary
                                        selectedCategories={searchMode === 'classic' ? selectedCategories : { primary: null, secondary: null }}
                                        categories={CategoryData.categories}
                                        filters={filters}
                                    />
                                    {/* Loading Spinner */}
                                    {loading && (
                                        <div className="w-full flex justify-center my-8">
                                            <LoadingSpinner />
                                        </div>
                                    )}

                                    {/* Results Section */}
                                    <LaptopResults 
                                        comparisonList={comparisonList} 
                                        onToggleCompare={handleToggleCompare}
                                        semanticQuery={semanticQuery}
                                        searchMode={searchMode}
                                        filters={filters}
                                    />

                                    {/* Feedback Section (Fallback for Empty Results) */}
                                    {hasSearched && !loading && laptops.length === 0 && (
                                        <FeedbackForm
                                            query={semanticQuery}
                                            searchMode={searchMode}
                                            filters={filters}
                                            results={laptops}
                                        />
                                    )}

                                    <div className="w-full h-px bg-border/60 my-8" />
                                    <SEOContent />
                                    <Footer onShowTab={handleOpenTermsTab} />
                                </div>
                            </div>
                        </main>
                    } />
                </Routes>
                <TermsAndCopyrightModal isOpen={showTermsModal} onClose={() => setShowTermsModal(false)} defaultTab={termsTab} />
                <CookieConsent onOpenTab={handleOpenTermsTab} />

                {/* Floating Comparison Bar */}
                <FloatingComparisonBar
                    comparisonList={comparisonList}
                    handleToggleCompare={handleToggleCompare}
                    handleClearComparison={handleClearComparison}
                    setShowComparisonModal={setShowComparisonModal}
                />

                {/* Comparison Modal */}
                {showComparisonModal && (
                    <ComparisonModal
                        comparisonList={comparisonList}
                        setShowComparisonModal={setShowComparisonModal}
                        handleToggleCompare={handleToggleCompare}
                    />
                )}
                <ScrollToTop />
            </BrowserRouter>
        </>
    );
}

import { ThemeProvider } from './context/ThemeContext';

export default function App() {
    return (
        <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
            <LanguageProvider>
                <AppStateProvider>
                    <MainApp />
                </AppStateProvider>
            </LanguageProvider>
        </ThemeProvider>
    );
}
