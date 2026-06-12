import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import LaptopResults from './components/LaptopResults';
import Footer from './components/Footer';
import CategorySelector from './components/CategorySelector';
import AdvancedFilters from './components/AdvancedFilters';
import BudgetSelector from './components/BudgetSelector';
import SearchButton from './components/SearchButton';
import SelectedFiltersSummary from './components/SelectedFiltersSummary';
import FloatingComparisonBar from './components/FloatingComparisonBar';
import ComparisonModal from './components/ComparisonModal';
import { useState, useEffect, useRef } from 'react';
import { CategoryData } from './lib/CategoryData';
import { INSPIRING_PROMPTS } from './lib/InspiringPrompts';
import AlertContainer from './components/AlertContainer';
import Navbar from './components/Navbar';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TermsAndCopyrightModal from './components/TermsAndCopyright';
import CookieConsent from './components/CookieConsent';
import type { Laptop } from './types/Laptop';


function MainApp() {
    const { t, language } = useLanguage();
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

    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            if (!semanticQuery) {
                textarea.style.height = '40px';
                textarea.style.overflowY = 'hidden';
            } else {
                textarea.style.height = 'auto';
                const scrollHeight = textarea.scrollHeight;
                let nextHeight = scrollHeight;
                if (scrollHeight <= 44) {
                    nextHeight = 40;
                } else {
                    nextHeight = Math.min(scrollHeight + 4, 180);
                }
                textarea.style.height = `${nextHeight}px`;

                if (scrollHeight > 180) {
                    textarea.style.overflowY = 'auto';
                    textarea.scrollTop = textarea.scrollHeight;
                } else {
                    textarea.style.overflowY = 'hidden';
                }
            }
        }
    }, [semanticQuery]);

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
                                            <div className="grid grid-cols-[auto_1fr_auto] items-end bg-gradient-to-b from-[#313244]/80 to-[#1e1e2e]/90 border border-[#45475a]/60 focus-within:border-[#cba6f7]/80 rounded-[28px] px-4 py-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.4)] focus-within:shadow-[0_0_25px_rgba(203,166,247,0.15)] transition-all duration-300 backdrop-blur-md">
                                                {/* Decorative Left AI Sparkle Icon */}
                                                <div className="flex-shrink-0 h-8 w-8 flex items-center justify-center text-[#cba6f7] animate-pulse mb-1" title="AI Search">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.813 15.904L9 21l-.813-5.096L3 15l5.096-.813L9 9l.813 5.096L15 15l-5.187.904zM18 7.5L17 11l-1-3.5L12.5 7l3.5-1 1-3.5 1 3.5 3.5 1-3.5 1z"></path>
                                                    </svg>
                                                </div>
                                                <textarea
                                                    ref={textareaRef}
                                                    rows={1}
                                                    className="w-full min-w-0 bg-transparent border-none outline-none focus:outline-none focus:ring-0 shadow-none text-[#cdd6f4] placeholder-[#a6adc8]/70 text-base resize-none overflow-hidden py-2 px-3 leading-normal min-h-[40px] max-h-[180px] break-words"
                                                    placeholder={((t('searchPlaceholder') || "Descrivi il computer ideale").split(" (")[0] + "...")}
                                                    value={semanticQuery}
                                                    onChange={(e) => setSemanticQuery(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter' && !e.shiftKey) {
                                                            e.preventDefault();
                                                            if (semanticQuery.trim() && !loading) {
                                                                triggerSearch();
                                                            }
                                                        }
                                                    }}
                                                />
                                                <div className="flex-shrink-0 flex items-center space-x-1.5 mb-0.5">
                                                    {semanticQuery && (
                                                        <button
                                                            onClick={() => setSemanticQuery('')}
                                                            className="p-1.5 text-[#a6adc8] hover:text-[#f38ba8] rounded-full hover:bg-[#45475a]/30 transition-all duration-300 focus:outline-none hover:rotate-90"
                                                            type="button"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                                            </svg>
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={triggerSearch}
                                                        className={`p-2 rounded-full transition-all duration-300 focus:outline-none ${
                                                            semanticQuery.trim()
                                                                ? 'bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] text-[#1e1e2e] hover:scale-110 shadow-lg hover:shadow-[#cba6f7]/20'
                                                                : 'text-[#585b70] bg-[#1e1e2e]/40 cursor-not-allowed'
                                                        }`}
                                                        disabled={!semanticQuery.trim() || loading}
                                                        type="button"
                                                        title={t('findLaptop') || 'Search'}
                                                    >
                                                        <svg className="w-4 h-4 transform -rotate-45 text-current" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path>
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                            <p className="text-center text-sm md:text-xs text-[#a6adc8] mt-2.5 mb-4">
                                                {t('searchHint') || "💡 Scrivi liberamente le tue esigenze. L'algoritmo semantico AI ti mostrerà i prodotti perfetti."}
                                            </p>
                                            <div className="flex flex-col items-center justify-center mt-4 w-full">
                                                <span className="text-sm md:text-xs text-[#a6adc8] mb-2.5 font-medium">{t('trySearching')}</span>
                                                <div className="w-full overflow-hidden relative py-1">
                                                    {/* Left & Right fading gradient masks to make it look premium */}
                                                    <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-[#1e1e2e] to-transparent z-10 pointer-events-none" />
                                                    <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-[#1e1e2e] to-transparent z-10 pointer-events-none" />
                                                    
                                                    <div className="flex items-center space-x-3.5 animate-scroll-right whitespace-nowrap">
                                                        {/* First copy of prompts */}
                                                        {INSPIRING_PROMPTS.map((prompt, idx) => {
                                                            const displayText = t(prompt.textKey);
                                                            const queryText = language === 'it' ? prompt.queryIT : prompt.queryEN;
                                                            return (
                                                                <button
                                                                    key={`c1-${idx}`}
                                                                    type="button"
                                                                    onClick={() => setSemanticQuery(queryText)}
                                                                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#313244]/40 border border-[#45475a]/50 text-[#cdd6f4] hover:bg-[#313244]/80 hover:border-[#cba6f7]/50 hover:text-[#cba6f7] hover:scale-105 transition-all duration-300 flex items-center space-x-1 shadow-sm shrink-0"
                                                                >
                                                                    <span>{prompt.emoji}</span>
                                                                    <span>{displayText}</span>
                                                                </button>
                                                            );
                                                        })}
                                                        {/* Second copy of prompts for seamless loop */}
                                                        {INSPIRING_PROMPTS.map((prompt, idx) => {
                                                            const displayText = t(prompt.textKey);
                                                            const queryText = language === 'it' ? prompt.queryIT : prompt.queryEN;
                                                            return (
                                                                <button
                                                                    key={`c2-${idx}`}
                                                                    type="button"
                                                                    onClick={() => setSemanticQuery(queryText)}
                                                                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#313244]/40 border border-[#45475a]/50 text-[#cdd6f4] hover:bg-[#313244]/80 hover:border-[#cba6f7]/50 hover:text-[#cba6f7] hover:scale-105 transition-all duration-300 flex items-center space-x-1 shadow-sm shrink-0"
                                                                >
                                                                    <span>{prompt.emoji}</span>
                                                                    <span>{displayText}</span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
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
