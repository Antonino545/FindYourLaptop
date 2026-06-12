import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import LaptopResults from './components/LaptopResults';
import Footer from './components/Footer';
import CategorySelector from './components/CategorySelector';
import AdvancedFilters from './components/AdvancedFilters';
import BudgetSelector from './components/BudgetSelector';
import SearchButton from './components/SearchButton';
import SelectedFiltersSummary from './components/SelectedFiltersSummary';
import { useState, useEffect } from 'react';
import { CategoryData } from './lib/CategoryData';
import { INSPIRING_PROMPTS } from './lib/InspiringPrompts';
import AlertContainer from './components/AlertContainer';
import Navbar from './components/Navbar';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TermsAndCopyrightModal from './components/TermsAndCopyright';
import CookieConsent from './components/CookieConsent';
import type { Laptop } from './types/Laptop';
import { formatCPUName, formatGPUName, formatOSName, formatStorageName, getCpuPerformance, parseStorageToGb } from './utils/formatters';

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
    const [showFilters, setShowFilters] = useState(false);
    const [showTermsModal, setShowTermsModal] = useState(false);
    const [termsTab, setTermsTab] = useState<'terms' | 'privacy' | 'cookies' | 'affiliate' | 'contact'>('terms');
    const [semanticQuery, setSemanticQuery] = useState('');
    const [searchMode, setSearchMode] = useState<'classic' | 'semantic'>('semantic');
    const [comparisonList, setComparisonList] = useState<Laptop[]>([]);
    const [showComparisonModal, setShowComparisonModal] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const { setAlert, setLoading, setLaptops, loading } = useAppState();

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

    const handleOpenTermsTab = (tab: 'terms' | 'privacy' | 'cookies' | 'affiliate' | 'contact') => {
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
        { value: 'amazon', label: 'Amazon' },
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
                        <div className="bg-[#1e1e2e]">
                            <Navbar />
                            <div className="min-h-screen">
                                <div className="container mx-auto px-2 sm:px-4 py-2 sm:py-4 max-w-full sm:max-w-7xl ">
                                    {/* Search Mode Toggle */}
                                    <div className="flex justify-center mb-8">
                                        <div className="bg-[#313244] p-1 rounded-full flex items-center border border-[#45475a] shadow-lg relative">
                                            <button
                                                type="button"
                                                onClick={() => setSearchMode('classic')}
                                                className={`px-6 py-2.5 rounded-full font-bold text-sm transition-all duration-300 flex items-center space-x-2 ${
                                                    searchMode === 'classic'
                                                        ? 'bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] text-[#1e1e2e] shadow-md'
                                                        : 'text-[#cdd6f4] hover:text-white'
                                                }`}
                                            >
                                                <span>🎯</span>
                                                <span>{t('classicSearch') || 'Classic Search'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSearchMode('semantic')}
                                                className={`px-6 py-2.5 rounded-full font-bold text-sm transition-all duration-300 flex items-center space-x-2 ${
                                                    searchMode === 'semantic'
                                                        ? 'bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] text-[#1e1e2e] shadow-md'
                                                        : 'text-[#cdd6f4] hover:text-white'
                                                }`}
                                            >
                                                <span>✨</span>
                                                <span>{t('semanticSearch') || 'AI Semantic Search'}</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Search Mode Selection Content */}
                                    {searchMode === 'classic' ? (
                                        <div className="transition-all duration-300">
                                            <CategorySelector
                                                selectedCategories={selectedCategories}
                                                handleCategorySelect={handleCategorySelect}
                                                categories={CategoryData.categories}
                                            />
                                        </div>
                                    ) : (
                                        <div className="w-full max-w-2xl mx-auto mb-12 px-4 transition-all duration-300">
                                            <div className="relative flex items-center">
                                                <button
                                                    onClick={triggerSearch}
                                                    type="button"
                                                    className="absolute left-0 flex items-center pl-4 text-[#89b4fa] hover:text-[#cba6f7] transition-colors focus:outline-none"
                                                    title={t('findLaptop') || 'Search'}
                                                    disabled={loading}
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                                                    </svg>
                                                </button>
                                                <input
                                                    type="text"
                                                    className="w-full pl-11 pr-24 py-3.5 bg-[#313244] border border-[#45475a] text-[#cdd6f4] rounded-full focus:outline-none focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] transition-all placeholder-[#a6adc8] shadow-inner text-base"
                                                    placeholder={t('searchPlaceholder') || "Descrivi il computer ideale (es. 'laptop da gaming per ufficio', 'portatile economico da viaggio')..."}
                                                    value={semanticQuery}
                                                    onChange={(e) => setSemanticQuery(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            triggerSearch();
                                                        }
                                                    }}
                                                />
                                                <div className="absolute right-0 flex items-center pr-3 space-x-1">
                                                    {semanticQuery && (
                                                        <button 
                                                            onClick={() => setSemanticQuery('')}
                                                            className="p-1.5 text-[#a6adc8] hover:text-[#f38ba8] rounded-full hover:bg-[#45475a]/30 transition-all focus:outline-none"
                                                            type="button"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                                            </svg>
                                                        </button>
                                                    )}
                                                    <button 
                                                        onClick={triggerSearch}
                                                        className={`p-1.5 rounded-full transition-all duration-200 focus:outline-none ${
                                                            semanticQuery.trim() 
                                                                ? 'text-[#cba6f7] hover:bg-[#45475a] hover:scale-105' 
                                                                : 'text-[#585b70] cursor-not-allowed'
                                                        }`}
                                                        disabled={!semanticQuery.trim() || loading}
                                                        type="button"
                                                        title={t('findLaptop') || 'Search'}
                                                    >
                                                        <svg className="w-5 h-5 text-current" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path>
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                            <p className="text-center text-xs text-[#a6adc8] mt-2 mb-4">
                                                {t('searchHint') || "💡 Scrivi liberamente le tue esigenze. L'algoritmo semantico AI ti mostrerà i prodotti perfetti."}
                                            </p>
                                            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                                                <span className="text-xs text-[#a6adc8] mr-1">{t('trySearching')}</span>
                                                {INSPIRING_PROMPTS.map((prompt, idx) => {
                                                    const displayText = t(prompt.textKey);
                                                    const { language } = useLanguage();
                                                    const queryText = language === 'it' ? prompt.queryIT : prompt.queryEN;
                                                    return (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => setSemanticQuery(queryText)}
                                                            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#313244] border border-[#45475a] text-[#cdd6f4] hover:bg-[#45475a] hover:border-[#cba6f7] hover:text-[#cba6f7] transition-all duration-200 flex items-center space-x-1 shadow-sm"
                                                        >
                                                            <span>{prompt.emoji}</span>
                                                            <span>{displayText}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
 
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
                                        brandOptions={brandOptions}
                                        gpuTypeOptions={gpuTypeOptions}
                                        screenSizeOptions={screenSizeOptions}
                                        featureOptions={featureOptions}
                                        storeOptions={storeOptions}
                                    />
                                    {/* Budget Section */}
                                    <BudgetSelector
                                        filters={filters}
                                        handleBudgetChange={handleBudgetChange}
                                    />
                                    {/* Alert Container */}
                                    <AlertContainer />
                                    {/* Search Button */}
                                    <div className="w-full flex justify-center mb-4">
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
                                    {/* Results Section */}
                                    <LaptopResults comparisonList={comparisonList} onToggleCompare={handleToggleCompare} />
                                    <Footer onShowTab={handleOpenTermsTab} />
                                </div>
                            </div>
                        </div>
                    } />
                </Routes>
                <TermsAndCopyrightModal isOpen={showTermsModal} onClose={() => setShowTermsModal(false)} defaultTab={termsTab} />
                <CookieConsent onOpenTab={handleOpenTermsTab} />
                
                {/* Floating Comparison Bar */}
                {comparisonList.length > 0 && (
                    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1e1e2e]/90 backdrop-blur-md border border-[#313244] shadow-2xl rounded-2xl md:rounded-full px-4 py-3 md:px-6 md:py-4 flex flex-col md:flex-row items-center gap-3 md:gap-6 animate-in slide-in-from-bottom-10 duration-300 w-[calc(100vw-3rem)] md:w-auto max-w-lg md:max-w-none">
                        <div className="flex items-center gap-2">
                            <span className="flex h-2.5 w-2.5 rounded-full bg-[#cba6f7] animate-pulse" />
                            <span className="text-sm font-bold text-[#cdd6f4]">
                                {comparisonList.length} {t('comparisonBarText')}
                            </span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                            {comparisonList.map((item, idx) => (
                                <div key={idx} className="relative w-8 h-8 rounded-full bg-white p-1 border border-[#313244] flex items-center justify-center">
                                    <img src={item.Images} alt={item.Title} className="max-w-full max-h-full object-contain" />
                                    <button
                                        onClick={() => handleToggleCompare(item)}
                                        className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#f38ba8] text-[#11111b] flex items-center justify-center text-[10px] font-bold shadow-md hover:bg-[#eba0ac] transition-colors"
                                        title={t('close')}
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center gap-2 w-full md:w-auto">
                            <button
                                onClick={() => setShowComparisonModal(true)}
                                className="flex-1 md:flex-none bg-[#cba6f7] hover:bg-[#b4befe] text-[#1e1e2e] font-bold text-xs px-4 py-2 rounded-xl shadow-md transition duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                            >
                                {t('comparisonCompareBtn')}
                            </button>
                            <button
                                onClick={handleClearComparison}
                                className="flex-1 md:flex-none bg-transparent hover:bg-[#313244] text-[#a6adc8] hover:text-[#cdd6f4] font-semibold text-xs px-3 py-2 rounded-xl border border-[#313244] transition duration-200"
                            >
                                {t('comparisonClear')}
                            </button>
                        </div>
                    </div>
                )}

                {/* Comparison Modal */}
                {showComparisonModal && (() => {
                    const getBestPriceIdx = () => {
                        if (comparisonList.length <= 1) return -1;
                        let minVal = Number.MAX_VALUE;
                        let bestIdx = -1;
                        comparisonList.forEach((item, idx) => {
                            if (item.Price && item.Price < minVal) {
                                minVal = item.Price;
                                bestIdx = idx;
                            }
                        });
                        return bestIdx;
                    };

                    const getBestScoreIdx = () => {
                        if (comparisonList.length <= 1) return -1;
                        let maxVal = -1;
                        let bestIdx = -1;
                        comparisonList.forEach((item, idx) => {
                            if (item.Score && item.Score > maxVal) {
                                maxVal = item.Score;
                                bestIdx = idx;
                            }
                        });
                        return bestIdx;
                    };

                    const getBestRamIdx = () => {
                        if (comparisonList.length <= 1) return -1;
                        const parseRam = (ram: string) => {
                            const m = String(ram).match(/(\d+)/);
                            return m ? parseInt(m[1]) : 0;
                        };
                        let maxVal = -1;
                        let bestIdx = -1;
                        comparisonList.forEach((item, idx) => {
                            const val = parseRam(item.RAM);
                            if (val > maxVal) {
                                maxVal = val;
                                bestIdx = idx;
                            }
                        });
                        return bestIdx;
                    };

                    const getBestStorageIdx = () => {
                        if (comparisonList.length <= 1) return -1;
                        const parseStorage = (storage: string) => {
                            const clean = String(storage).toLowerCase();
                            let total = 0;
                            const matches = clean.matchAll(/(\d+)\s*(gb|tb)/g);
                            for (const match of matches) {
                                const num = parseInt(match[1]);
                                const unit = match[2];
                                total += unit === 'tb' ? num * 1024 : num;
                            }
                            return total;
                        };
                        let maxVal = -1;
                        let bestIdx = -1;
                        comparisonList.forEach((item, idx) => {
                            const val = parseStorage(item.Storage);
                            if (val > maxVal) {
                                maxVal = val;
                                bestIdx = idx;
                            }
                        });
                        return bestIdx;
                    };

                    const bestPriceIdx = getBestPriceIdx();
                    const bestScoreIdx = getBestScoreIdx();
                    const bestRamIdx = getBestRamIdx();
                    const bestStorageIdx = getBestStorageIdx();

                    const laptopBadges = [
                        { text: 'text-[#cba6f7]', bg: 'bg-[#cba6f7]/10', border: 'border-[#cba6f7]/30' },
                        { text: 'text-[#89b4fa]', bg: 'bg-[#89b4fa]/10', border: 'border-[#89b4fa]/30' },
                        { text: 'text-[#a6e3a1]', bg: 'bg-[#a6e3a1]/10', border: 'border-[#a6e3a1]/30' }
                    ];

                    const specRows: {
                        label: string;
                        getValue: (item: Laptop) => string;
                        isBest?: (idx: number) => boolean;
                        highlight?: boolean;
                        renderCustom?: (item: Laptop, _idx: number, isBest: boolean, isDifferent: boolean) => React.ReactNode;
                    }[] = [
                        { 
                            label: t('budget'), 
                            getValue: (item: Laptop) => item.Price ? `€${item.Price.toLocaleString()}` : t('notAvailable'), 
                            isBest: (idx: number) => idx === bestPriceIdx,
                            highlight: true,
                            renderCustom: (item: Laptop, _idx: number, isBest: boolean) => {
                                const priceVal = item.Price || 0;
                                const affordability = priceVal ? Math.max(8, Math.min(100, 100 - (priceVal / 2500) * 100)) : 0;
                                const colorClass = isBest ? 'from-[#a6e3a1] to-[#94e2d5]' : 'from-[#89b4fa] to-[#b4befe]';
                                return (
                                    <div className="flex flex-col w-full text-left">
                                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                                            <span className={isBest ? 'text-[#a6e3a1]' : 'text-[#f9e2af]'}>
                                                {item.Price ? `€${item.Price.toLocaleString()}` : t('notAvailable')}
                                            </span>
                                            <span className="text-[10px] text-[#a6adc8] font-normal">
                                                {t('affordabilityLabel') || 'Affordability'}: {Math.round(affordability)}%
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden mt-1 border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
                                                style={{ width: `${affordability}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: t('affinityScore'), 
                            getValue: (item: Laptop) => `${parseFloat(Number(item.Score).toFixed(2))}%`, 
                            isBest: (idx: number) => idx === bestScoreIdx,
                            highlight: true,
                            renderCustom: (item: Laptop, _idx: number, isBest: boolean) => {
                                const scoreVal = parseFloat(Number(item.Score).toFixed(2));
                                const colorClass = isBest ? 'from-[#a6e3a1] to-[#cba6f7]' : 'from-[#89b4fa] to-[#cba6f7]';
                                return (
                                    <div className="flex flex-col w-full text-left">
                                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                                            <span className={isBest ? 'text-[#a6e3a1]' : 'text-[#cdd6f4]'}>
                                                {scoreVal}%
                                            </span>
                                            <span className="text-[10px] text-[#a6adc8] font-normal">
                                                {t('affinityScore')}
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden mt-1 border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
                                                style={{ width: `${scoreVal}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: "CPU", 
                            getValue: (item: Laptop) => formatCPUName(item.CPU),
                            renderCustom: (item: Laptop, _idx: number, _isBest: boolean) => {
                                const perf = getCpuPerformance(item.CPU);
                                const formattedName = formatCPUName(item.CPU);
                                return (
                                    <div className="flex flex-col w-full text-left gap-1">
                                        <div className="text-xs sm:text-sm font-bold text-[#cdd6f4] leading-tight">
                                            {formattedName}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border ${perf.bgClass} ${perf.borderClass} text-transparent bg-clip-text bg-gradient-to-r ${perf.color}`}>
                                                {t(perf.labelKey)}
                                            </span>
                                            <span className="text-[9px] text-[#a6adc8] font-medium leading-none">
                                                {Math.round(perf.score)}% Power
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${perf.color} transition-all duration-500`}
                                                style={{ width: `${perf.score}%` }}
                                            />
                                        </div>
                                        <div className="text-[10px] text-[#a6adc8]/90 font-medium italic leading-tight mt-0.5 max-w-[240px] whitespace-normal">
                                            {t(perf.descKey)}
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: t('ramLabel'), 
                            getValue: (item: Laptop) => item.RAM ? `${parseFloat(item.RAM)} GB` : t('notAvailable'),
                            isBest: (idx: number) => idx === bestRamIdx,
                            renderCustom: (item: Laptop, _idx: number, isBest: boolean, isDifferent: boolean) => {
                                const ramGb = parseFloat(item.RAM) || 0;
                                if (!isDifferent) {
                                    return (
                                        <div className="text-xs sm:text-sm font-bold text-[#cdd6f4] text-center w-full">
                                            {ramGb ? `${ramGb} GB` : t('notAvailable')}
                                        </div>
                                    );
                                }
                                const pct = Math.min(100, (ramGb / 32) * 100);
                                const colorClass = isBest ? 'from-[#a6e3a1] to-[#89b4fa]' : 'from-[#89b4fa] to-[#74c7ec]';
                                return (
                                    <div className="flex flex-col w-full text-left">
                                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                                            <span className={isBest ? 'text-[#a6e3a1]' : 'text-[#cdd6f4]'}>
                                                {ramGb ? `${ramGb} GB` : t('notAvailable')}
                                            </span>
                                            <span className="text-[10px] text-[#a6adc8] font-normal">
                                                RAM
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden mt-1 border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: t('gpu'), 
                            getValue: (item: Laptop) => formatGPUName(item.GPU, t('gpuIntegrated')) 
                        },
                        { 
                            label: t('storage'), 
                            getValue: (item: Laptop) => formatStorageName(item.Storage),
                            isBest: (idx: number) => idx === bestStorageIdx,
                            renderCustom: (item: Laptop, _idx: number, isBest: boolean, isDifferent: boolean) => {
                                const formatted = formatStorageName(item.Storage);
                                if (!isDifferent) {
                                    return (
                                        <div className="text-xs sm:text-sm font-bold text-[#cdd6f4] text-center w-full">
                                            {formatted}
                                        </div>
                                    );
                                }
                                const storageGb = parseStorageToGb(item.Storage);
                                const pct = Math.min(100, (storageGb / 1024) * 100);
                                const colorClass = isBest ? 'from-[#a6e3a1] to-[#b4befe]' : 'from-[#89b4fa] to-[#b4befe]';
                                return (
                                    <div className="flex flex-col w-full text-left">
                                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                                            <span className={isBest ? 'text-[#a6e3a1]' : 'text-[#cdd6f4]'}>
                                                {formatted}
                                            </span>
                                            <span className="text-[10px] text-[#a6adc8] font-normal">
                                                {t('storage')}
                                            </span>
                                        </div>
                                        <div className="w-full bg-[#313244]/60 rounded-full h-1.5 overflow-hidden mt-1 border border-[#313244]/20">
                                            <div 
                                                className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-500`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            }
                        },
                        { 
                            label: t('screen'), 
                            getValue: (item: Laptop) => item.ScreenSize ? `${parseFloat(item.ScreenSize)}"` : t('notAvailable') 
                        },
                        { 
                            label: t('resolution'), 
                            getValue: (item: Laptop) => item.Resolution || t('notAvailable') 
                        },
                        { 
                            label: t('os'), 
                            getValue: (item: Laptop) => formatOSName(item.OS) 
                        },
                        { 
                            label: t('weight'), 
                            getValue: (item: Laptop) => item.ItemWeightKg ? `${parseFloat(item.ItemWeightKg).toFixed(2)} kg` : t('notAvailable') 
                        },
                        { 
                            label: t('touchscreen'), 
                            getValue: (item: Laptop) => item.Touchscreen ? t('yes') : t('no') 
                        },
                        { 
                            label: t('convertible'), 
                            getValue: (item: Laptop) => item.Convertible ? t('yes') : t('no') 
                        },
                    ];

                    return (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11111b]/80 backdrop-blur-md transition-all duration-300 animate-in fade-in">
                            <div className="bg-[#1e1e2e]/95 border border-[#313244] rounded-2xl shadow-2xl w-full max-w-5xl mx-auto relative max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                                
                                {/* Modal Header */}
                                <div className="flex items-center justify-between px-6 py-4 border-b border-[#313244] shrink-0">
                                    <h2 className="text-xl md:text-2xl font-extrabold text-[#cba6f7]">
                                        {t('comparisonTitle')}
                                    </h2>
                                    <button
                                        onClick={() => setShowComparisonModal(false)}
                                        className="text-[#a6adc8] hover:text-[#cba6f7] text-2xl font-bold transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#313244]/50"
                                        aria-label={t('termsClose')}
                                    >
                                        ×
                                    </button>
                                </div>

                                {/* Modal Body (Scrollable) */}
                                <div className="flex-1 overflow-y-auto p-6 md:p-8 scrollbar-thin scrollbar-thumb-[#313244] scrollbar-track-transparent">
                                    {/* Desktop View Table */}
                                    <div className="hidden md:block overflow-x-auto scrollbar-thin scrollbar-thumb-[#313244] scrollbar-track-transparent pb-4">
                                        <table className="w-full text-left border-collapse min-w-[600px]">
                                            <thead>
                                                <tr className="border-b border-[#313244]">
                                                    <th className="p-3 text-xs font-bold text-[#cba6f7] uppercase tracking-wider w-[120px] sm:w-[160px]">{t('comparisonSpecs')}</th>
                                                    {comparisonList.map((item, idx) => (
                                                        <th key={idx} className="p-3 w-1/3 min-w-[200px] text-center relative border-l border-[#313244]">
                                                            <button
                                                                onClick={() => handleToggleCompare(item)}
                                                                className="absolute top-2 right-2 text-[#a6adc8] hover:text-[#f38ba8] transition-colors"
                                                                title={t('close')}
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                            </button>
                                                            <div className="flex flex-col items-center gap-2 pt-4">
                                                                <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-[10px] font-bold border mb-1 ${laptopBadges[idx % laptopBadges.length].text} ${laptopBadges[idx % laptopBadges.length].bg} ${laptopBadges[idx % laptopBadges.length].border}`}>
                                                                    #{idx + 1}
                                                                </span>
                                                                <div className="w-24 h-16 bg-white p-2 rounded-lg flex items-center justify-center border border-[#313244]">
                                                                    <img src={item.Images} alt={item.Title} className="max-w-full max-h-full object-contain" />
                                                                </div>
                                                                <span className="text-xs font-bold text-[#a6adc8]">{item.Brand}</span>
                                                                <span className="text-xs sm:text-sm font-bold text-[#cdd6f4] line-clamp-2 text-center px-2">{item.Title}</span>
                                                            </div>
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {specRows.map((row, rIdx) => {
                                                    const isDifferent = comparisonList.length > 1 && (() => {
                                                        const firstVal = row.getValue(comparisonList[0]);
                                                        return comparisonList.some(item => row.getValue(item) !== firstVal);
                                                    })();

                                                    return (
                                                        <tr key={rIdx} className={`border-b border-[#313244]/50 ${rIdx % 2 === 0 ? 'bg-[#313244]/15' : 'bg-transparent'}`}>
                                                            <td className={`p-3 text-xs font-bold ${isDifferent ? 'text-[#f9e2af]' : 'text-[#cdd6f4]'} flex items-center gap-1.5`}>
                                                                <span>{row.label}</span>
                                                                {isDifferent && (
                                                                    <span className="text-[9px] bg-[#f9e2af]/10 text-[#f9e2af] border border-[#f9e2af]/30 px-1 rounded-md font-medium uppercase tracking-wider">
                                                                        Diff
                                                                    </span>
                                                                )}
                                                            </td>
                                                            {comparisonList.map((item, idx) => {
                                                                const isBest = row.isBest ? row.isBest(idx) : false;
                                                                
                                                                if (row.renderCustom) {
                                                                    return (
                                                                        <td key={idx} className="p-3 text-xs sm:text-sm border-l border-[#313244]/50 vertical-align-middle min-w-[200px]">
                                                                            <div className="flex items-center justify-start w-full">
                                                                                {row.renderCustom(item, idx, isBest, isDifferent)}
                                                                            </div>
                                                                        </td>
                                                                    );
                                                                }

                                                                let cellColorClass = 'text-[#a6adc8]';
                                                                if (row.highlight) {
                                                                    cellColorClass = 'text-[#f9e2af] font-bold';
                                                                }
                                                                if (isBest) {
                                                                    cellColorClass = 'text-[#a6e3a1] font-extrabold bg-[#a6e3a1]/5';
                                                                }

                                                                return (
                                                                    <td key={idx} className={`p-3 text-center text-xs sm:text-sm border-l border-[#313244]/50 ${cellColorClass}`}>
                                                                        <div className="flex items-center justify-center gap-1">
                                                                            <span>{row.getValue(item)}</span>
                                                                            {isBest && (
                                                                                <span className="text-xs" title="Migliore / Best">🏆</span>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                );
                                                            })}
                                                        </tr>
                                                    );
                                                })}
                                                <tr className="bg-[#313244]/30">
                                                    <td className="p-4 text-xs font-bold text-[#cdd6f4]"></td>
                                                    {comparisonList.map((item, idx) => (
                                                        <td key={idx} className="p-4 text-center border-l border-[#313244]/50">
                                                            {item.Affiliate_link ? (
                                                                <a
                                                                    href={item.Affiliate_link}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] hover:from-[#b4befe] hover:to-[#cba6f7] text-[#1e1e2e] font-bold text-xs py-2 px-4 rounded-xl shadow-md transition duration-200 transform hover:scale-[1.02]"
                                                                >
                                                                    <span>{t('buy')}</span>
                                                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                                    </svg>
                                                                </a>
                                                            ) : (
                                                                <span className="text-xs text-[#585b70] font-semibold">{t('notAvailable')}</span>
                                                            )}
                                                        </td>
                                                    ))}
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Mobile View Layout */}
                                    <div className="block md:hidden space-y-4">
                                        {/* Sticky Laptop Headers at the Top of the Scrollable Body */}
                                        <div className={`sticky top-0 z-20 bg-[#1e1e2e] pt-1 pb-3 border-b border-[#313244] mb-4 grid gap-2 ${comparisonList.length === 3 ? 'grid-cols-3' : comparisonList.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                            {comparisonList.map((item, idx) => {
                                                const badge = laptopBadges[idx % laptopBadges.length];
                                                return (
                                                    <div key={idx} className="bg-[#313244]/15 border border-[#313244]/50 rounded-xl p-2.5 flex flex-col justify-between relative min-w-0">
                                                        <button
                                                            onClick={() => handleToggleCompare(item)}
                                                            className="absolute top-1.5 right-1.5 text-[#a6adc8] hover:text-[#f38ba8] transition-colors"
                                                            title={t('close')}
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                                                            </svg>
                                                        </button>
                                                        <div className="flex items-center gap-2 mb-2 pr-3">
                                                            <div className="w-9 h-9 bg-white p-0.5 rounded flex items-center justify-center border border-[#313244] shrink-0">
                                                                <img src={item.Images} alt={item.Title} className="max-w-full max-h-full object-contain" />
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <span className={`inline-flex items-center justify-center px-1 rounded text-[9px] font-extrabold border ${badge.text} ${badge.bg} ${badge.border} mb-0.5`}>
                                                                    #{idx + 1}
                                                                </span>
                                                                <h4 className="text-[11px] font-bold text-[#a6adc8] truncate">{item.Brand}</h4>
                                                                <h3 className="text-xs font-bold text-[#cdd6f4] truncate">{item.Title.split(' ').slice(0, 2).join(' ')}</h3>
                                                            </div>
                                                        </div>
                                                        {item.Affiliate_link ? (
                                                            <a
                                                                href={item.Affiliate_link}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center justify-center gap-1 bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] text-[#1e1e2e] font-extrabold text-xs py-1.5 px-2 rounded-lg shadow-sm w-full text-center"
                                                            >
                                                                <span>{t('buy')}</span>
                                                                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                                </svg>
                                                            </a>
                                                        ) : (
                                                            <span className="text-[10px] text-[#585b70] font-semibold text-center py-1">{t('notAvailable')}</span>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Spec List */}
                                        <div className="bg-[#313244]/10 border border-[#313244]/30 rounded-2xl divide-y divide-[#313244]/20 overflow-hidden">
                                            {specRows.map((row, rIdx) => {
                                                const isDifferent = comparisonList.length > 1 && (() => {
                                                    const firstVal = row.getValue(comparisonList[0]);
                                                    return comparisonList.some(item => row.getValue(item) !== firstVal);
                                                })();

                                                return (
                                                    <div key={rIdx} className="p-3">
                                                        <h3 className={`text-xs font-extrabold mb-1.5 flex items-center justify-between uppercase tracking-wider ${isDifferent ? 'text-[#f9e2af]' : 'text-[#cba6f7]'}`}>
                                                            <span>{row.label}</span>
                                                            {isDifferent && (
                                                                <span className="text-[9px] bg-[#f9e2af]/10 text-[#f9e2af] border border-[#f9e2af]/30 px-1.5 rounded font-medium uppercase tracking-normal">Diff</span>
                                                            )}
                                                        </h3>
                                                        <div className={`grid gap-2 ${comparisonList.length === 3 ? 'grid-cols-3' : comparisonList.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                                            {comparisonList.map((item, idx) => {
                                                                const isBest = row.isBest ? row.isBest(idx) : false;
                                                                let cellColorClass = 'text-[#a6adc8]';
                                                                if (row.highlight) {
                                                                    cellColorClass = 'text-[#f9e2af] font-bold';
                                                                }
                                                                if (isBest) {
                                                                    cellColorClass = 'text-[#a6e3a1] font-extrabold';
                                                                }

                                                                const badge = laptopBadges[idx % laptopBadges.length];

                                                                return (
                                                                    <div 
                                                                        key={idx} 
                                                                        className={`flex flex-col bg-[#1e1e2e]/45 p-2 rounded-lg border ${isBest ? 'border-[#a6e3a1]/40 bg-[#a6e3a1]/5' : 'border-[#313244]/30'} min-w-0`}
                                                                    >
                                                                        <span className={`font-bold text-[9px] mb-0.5 flex items-center gap-1 ${badge.text}`}>
                                                                            <span className={`w-1.5 h-1.5 rounded-full ${badge.text.replace('text-', 'bg-')}`} />
                                                                            #{idx + 1}
                                                                        </span>
                                                                        {row.renderCustom ? (
                                                                            row.renderCustom(item, idx, isBest, isDifferent)
                                                                        ) : (
                                                                            <div className={`flex items-center gap-0.5 truncate ${cellColorClass}`}>
                                                                                <span className="truncate text-xs font-semibold">{row.getValue(item)}</span>
                                                                                {isBest && <span className="text-xs shrink-0">🏆</span>}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}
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
