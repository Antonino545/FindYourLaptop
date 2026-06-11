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
import { INSPIRING_PROMPTS } from './lib/InspiringPrompts';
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
    const [semanticQuery, setSemanticQuery] = useState('');
    const [searchMode, setSearchMode] = useState<'classic' | 'semantic'>('classic');
    const { setAlert, setLoading, setLaptops, loading } = useAppState();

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
                                            <div className="relative">
                                                <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                                                    <svg className="w-5 h-5 text-[#89b4fa]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                                                    </svg>
                                                </span>
                                                <input
                                                    type="text"
                                                    className="w-full pl-11 pr-10 py-3.5 bg-[#313244] border border-[#45475a] text-[#cdd6f4] rounded-full focus:outline-none focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] transition-all placeholder-[#a6adc8] shadow-inner text-base"
                                                    placeholder={t('searchPlaceholder') || "Descrivi il computer ideale (es. 'laptop da gaming per ufficio', 'portatile economico da viaggio')..."}
                                                    value={semanticQuery}
                                                    onChange={(e) => setSemanticQuery(e.target.value)}
                                                />
                                                {semanticQuery && (
                                                    <button 
                                                        onClick={() => setSemanticQuery('')}
                                                        className="absolute inset-y-0 right-0 flex items-center pr-4 text-[#a6adc8] hover:text-[#f38ba8]"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                                        </svg>
                                                    </button>
                                                )}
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
                                        />
                                    </div>
                                    {/* Selected filters summary */}
                                    <SelectedFiltersSummary
                                        selectedCategories={searchMode === 'classic' ? selectedCategories : { primary: null, secondary: null }}
                                        categories={CategoryData.categories}
                                        filters={filters}
                                    />
                                    {/* Results Section */}
                                    <LaptopResults />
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
