import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { 
    Zap, 
    Monitor, 
    HardDrive, 
    Cpu, 
    Laptop, 
    Tag, 
    Sliders, 
    ArrowLeft, 
    ArrowRight, 
    Search, 
    Check, 
    ChevronDown,
    Trash2,
    Euro
} from 'lucide-react';
import { getDisplayValue } from '../lib/displayMaps';
import { INSPIRING_PROMPTS } from '../lib/InspiringPrompts';
import { CategoryData } from '../lib/CategoryData';

interface GuidedFinderWizardProps {
    selectedCategories: {
        primary: string | null;
        secondary: string | null;
    };
    handleCategorySelect: (categoryId: string) => void;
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
    handleFilterChange: (filterType: string, value: string) => void;
    handleBudgetChange: (type: string, value: string) => void;
    semanticQuery: string;
    setSemanticQuery: (query: string) => void;
    searchMode: 'classic' | 'semantic';
    setSearchMode: (mode: 'classic' | 'semantic') => void;
    triggerSearch: () => void;
    loading: boolean;
    osOptions: { value: string; label: string }[];
    ramOptions: { value: number; label: string }[];
    storageOptions: { value: string; label: string }[];
    processorOptions: { value: string; label: string }[];
    graphicsOptions: { value: string; label: string }[];
    brandOptions: { value: string; label: string }[];
    gpuTypeOptions: { value: string; label: string }[];
    screenSizeOptions: { value: string; label: string }[];
    featureOptions: { value: string; label: string }[];
    storeOptions: { value: string; label: string }[];
}

const GuidedFinderWizard: React.FC<GuidedFinderWizardProps> = ({
    selectedCategories,
    handleCategorySelect,
    filters,
    handleFilterChange,
    handleBudgetChange,
    semanticQuery,
    setSemanticQuery,
    searchMode,
    setSearchMode,
    triggerSearch,
    loading,
    osOptions,
    ramOptions,
    storageOptions,
    processorOptions,
    graphicsOptions,
    brandOptions,
    gpuTypeOptions,
    screenSizeOptions,
    featureOptions
}) => {
    const { t, language } = useLanguage();
    const [currentStep, setCurrentStep] = useState(1);
    const [smartRecCpu, setSmartRecCpu] = useState<'intel' | 'amd'>('intel');
    const [smartRecGpu, setSmartRecGpu] = useState<'nvidia' | 'amd'>('nvidia');
    const [showAdvancedSpecs, setShowAdvancedSpecs] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const advancedFiltersRef = useRef<HTMLDivElement>(null);

    // Auto-adjust textarea height in Step 1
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
    }, [semanticQuery, currentStep]);

    // Scroll advanced filters into view when expanded
    useEffect(() => {
        if (showAdvancedSpecs && advancedFiltersRef.current) {
            const timer = setTimeout(() => {
                advancedFiltersRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }, 150);
            return () => clearTimeout(timer);
        }
    }, [showAdvancedSpecs]);

    // Steps list
    const steps = [
        { id: 1, name: t('wizard_step_usage') },
        { id: 2, name: t('wizard_step_budget') },
        { id: 3, name: t('wizard_step_confirm') }
    ];

    // Navigation logic
    const handleNext = () => {
        if (currentStep < 3) {
            setCurrentStep(currentStep + 1);
        }
    };

    const handleBack = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    // Check if step 1 is valid to proceed
    const isStep1Valid = () => {
        if (searchMode === 'semantic') {
            return semanticQuery.trim().length > 0;
        } else {
            return selectedCategories.primary !== null;
        }
    };

    // Budget presets explanations
    const budgetPresets = [
        { min: 1, max: 600, labelKey: 'budgetLow', desc: { it: 'Ideale per compiti quotidiani, scuola e navigazione.', en: 'Ideal for everyday tasks, school, and web browsing.', es: 'Ideal para tareas cotidianas, escuela y navegación.', fr: 'Idéal pour les tâches quotidiennes, l\'école et la navigation.', de: 'Ideal für alltägliche Aufgaben, Schule und Surfen.' } },
        { min: 600, max: 1200, labelKey: 'budgetMedium', desc: { it: 'Ottimo per ufficio, studio avanzato e intrattenimento.', en: 'Great for office, advanced study, and multimedia.', es: 'Excelente para oficina, estudio avanzado y multimedia.', fr: 'Excellent pour le bureau, l\'étude avancée et le multimédia.', de: 'Sehr gut für Büro, fortgeschrittenes Studium und Multimedia.' } },
        { min: 1200, max: 2000, labelKey: 'budgetHigh', desc: { it: 'Consigliato per creazione di contenuti e gaming di buon livello.', en: 'Recommended for content creation and solid gaming.', es: 'Recomendado para creación de contenidos y buen gaming.', fr: 'Recommandé pour la création de contenu et le bon gaming.', de: 'Empfohlen für die Erstellung von Inhalten und gutes Gaming.' } },
        { min: 2000, max: 3000, labelKey: 'budgetUltraHigh', desc: { it: 'Prestazioni professionali assolute e gaming senza compromessi.', en: 'Absolute professional performance and hardcore gaming.', es: 'Rendimiento profesional absoluto y gaming extremo.', fr: 'Performances professionnelles absolues et gaming ultime.', de: 'Absolute professionelle Leistung und kompromissloses Gaming.' } }
    ];

    const applyBudgetPreset = (min: number, max: number) => {
        handleBudgetChange('min', min.toString());
        handleBudgetChange('max', max.toString());
    };

    const isPresetActive = (p: typeof budgetPresets[0]) => {
        return filters.budget.min === p.min && filters.budget.max === p.max;
    };

    // Smart Recommendations logic
    const getRecommendationInfo = () => {
        let title = '';
        let desc = '';
        let type: 'gaming' | 'workstation' | 'creative' | null = null;

        if (searchMode === 'classic') {
            const hasGaming = selectedCategories.primary === 'Gaming' || selectedCategories.secondary === 'Gaming';
            const hasWorkstation = selectedCategories.primary === 'Workstation' || selectedCategories.secondary === 'Workstation';
            const hasCreative = selectedCategories.primary === 'Creative' || selectedCategories.secondary === 'Creative';

            if (hasGaming) {
                type = 'gaming';
                title = 'Gaming';
                desc = t('wizard_smart_rec_gaming_desc');
            } else if (hasWorkstation) {
                type = 'workstation';
                title = 'Workstation';
                desc = t('wizard_smart_rec_workstation_desc');
            } else if (hasCreative) {
                type = 'creative';
                title = t('category_creative_title');
                desc = t('wizard_smart_rec_creative_desc');
            }
        } else {
            const query = semanticQuery.toLowerCase();
            const isGaming = /\b(game|gaming|gioc|fortnite|minecraft|cyberpunk|gta|cod)\b/.test(query);
            const isWorkstation = /\b(workstation|rendering|cad|3d|sviluppo|compile|compilazione)\b/.test(query);
            const isCreative = /\b(grafica|video|montaggio|photoshop|premiere|creative|creativ|edit|disegn)\b/.test(query);

            if (isGaming) {
                type = 'gaming';
                title = 'Gaming';
                desc = t('wizard_smart_rec_gaming_desc');
            } else if (isWorkstation) {
                type = 'workstation';
                title = 'Workstation';
                desc = t('wizard_smart_rec_workstation_desc');
            } else if (isCreative) {
                type = 'creative';
                title = t('category_creative_title');
                desc = t('wizard_smart_rec_creative_desc');
            }
        }

        return { type, title, desc };
    };

    const recInfo = getRecommendationInfo();

    const applySmartRecommendations = () => {
        if (recInfo.type) {
            handleFilterChange('ram', '16');
            handleFilterChange('gpuType', 'dedicated');
            handleFilterChange('processor', 'i7');
        }
    };

    const isRecommendationApplied = () => {
        if (!recInfo.type) return false;
        const ramOk = filters.ram === '16' || filters.ram === '32' || filters.ram === '64';
        const gpuOk = filters.gpuType === 'dedicated';
        const cpuOk = filters.processor === 'i7' || filters.processor === 'i9' || filters.processor === 'ryzen7' || filters.processor === 'ryzen9';
        return ramOk && gpuOk && cpuOk;
    };

    const resetSpecs = () => {
        handleFilterChange('os', '');
        handleFilterChange('ram', '');
        handleFilterChange('storage', '');
        handleFilterChange('processor', '');
        handleFilterChange('brand', '');
        handleFilterChange('gpuType', '');
        handleFilterChange('screenSize', '');
        handleFilterChange('feature', '');
        handleFilterChange('store', '');
    };

    const touchStartRef = useRef<{ x: number; y: number } | null>(null);

    const handleTouchStart = (e: React.TouchEvent) => {
        const target = e.target as HTMLElement;
        if (
            target.tagName === 'INPUT' || 
            target.tagName === 'TEXTAREA' || 
            target.closest('[role="slider"]') ||
            target.closest('.overflow-x-auto')
        ) {
            touchStartRef.current = null;
            return;
        }
        const touch = e.touches[0];
        touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (!touchStartRef.current) return;
        const touch = e.changedTouches[0];
        const diffX = touch.clientX - touchStartRef.current.x;
        const diffY = touch.clientY - touchStartRef.current.y;
        touchStartRef.current = null;

        if (Math.abs(diffX) > 60 && Math.abs(diffY) < 40) {
            if (diffX > 0) {
                handleBack();
            } else {
                if (currentStep < 3 && isStep1Valid()) {
                    handleNext();
                }
            }
        }
    };

    const getDetectedTags = (query: string) => {
        if (!query.trim()) return [];
        const q = query.toLowerCase();
        const tags = [];
        
        if (/\b(game|gaming|gioc|fortnite|minecraft|cyberpunk|gta|cod|diablo|rdr|play|steam)\b/.test(q)) {
            tags.push({ label: '🎮 Gaming', color: 'bg-[#f38ba8]/15 text-[#f38ba8] border-[#f38ba8]/30' });
        }
        if (/\b(workstation|rendering|cad|3d|sviluppo|compile|compilazione|programmazione|code|coding|dev|develop|software|matlab|python|docker)\b/.test(q)) {
            tags.push({ label: '💻 Dev & CAD', color: 'bg-[#a6e3a1]/15 text-[#a6e3a1] border-[#a6e3a1]/30' });
        }
        if (/\b(grafica|video|montaggio|photoshop|premiere|creative|creativ|edit|disegn|audio|musica|rendering|design|illustrator|indesign)\b/.test(q)) {
            tags.push({ label: '🎨 Design & Editing', color: 'bg-[#cba6f7]/15 text-[#cba6f7] border-[#cba6f7]/30' });
        }
        if (/\b(office|ufficio|word|excel|scrivere|lavoro|work|business|documenti|scuola|pdf|presentazione)\b/.test(q)) {
            tags.push({ label: '📁 Office & Business', color: 'bg-[#89b4fa]/15 text-[#89b4fa] border-[#89b4fa]/30' });
        }
        if (/\b(batteria|leggero|portabile|viaggio|battery|light|travel|portable|autonomia|sottile|peso)\b/.test(q)) {
            tags.push({ label: '🔋 Travel & Battery', color: 'bg-[#89dceb]/15 text-[#89dceb] border-[#89dceb]/30' });
        }
        if (/\b(economico|economica|risparmio|budget|low cost|poca spesa|cheap|affordable)\b/.test(q)) {
            tags.push({ label: '🏷️ Budget Friendly', color: 'bg-[#fab387]/15 text-[#fab387] border-[#fab387]/30' });
        }
        if (/\b(potente|prestazioni|veloce|massimo|premium|top|potenza|high-end|fast|beast|monster)\b/.test(q)) {
            tags.push({ label: '🚀 High Performance', color: 'bg-[#f9e2af]/15 text-[#f9e2af] border-[#f9e2af]/30' });
        }
        return tags;
    };


    const renderScreenSizeIcon = (value: string, isActive: boolean) => {
        const colorClass = isActive ? 'border-[#1e1e2e] bg-[#1e1e2e]/25' : 'border-[#89dceb] bg-[#89dceb]/10';
        const hingeColor = isActive ? 'border-b-[#1e1e2e]' : 'border-b-[#89dceb]';
        
        if (!value) {
            return (
                <div className="flex items-center justify-center shrink-0 relative w-5 h-3 select-none">
                    <div className={`border rounded-[1.5px] w-2.5 h-1.5 absolute top-0 left-0.5 opacity-60 ${colorClass}`} />
                    <div className={`border rounded-[1.5px] w-3 h-2 absolute bottom-0 right-0.5 ${colorClass}`} />
                </div>
            );
        }
        
        let width = "w-3.5";
        let height = "h-2";
        if (value === 'compact') { width = "w-3"; height = "h-1.8"; }
        else if (value === 'medium') { width = "w-3.5"; height = "h-2"; }
        else if (value === 'large') { width = "w-4"; height = "h-2.5"; }
        else if (value === 'huge') { width = "w-4.5"; height = "h-3"; }
        
        return (
            <div className="flex flex-col items-center justify-center shrink-0 select-none">
                <div className={`border rounded-[2px] ${width} ${height} ${colorClass} transition-all duration-300 relative overflow-hidden`}>
                    {isActive && <div className="absolute top-0 left-0 w-full h-full bg-white/20 skew-x-12 translate-x-1" />}
                </div>
                <div className={`h-[1px] w-[calc(100%+4px)] border-b rounded-full ${hingeColor} mt-0.5`} />
            </div>
        );
    };

    const hasActiveSpecs = 
        filters.os !== '' || 
        filters.ram !== '' || 
        filters.storage !== '' || 
        filters.processor !== '' || 
        filters.brand !== '' ||
        filters.gpuType !== '' ||
        filters.screenSize !== '' ||
        filters.feature !== '' ||
        filters.store !== '';

    return (
        <div className="w-full max-w-4xl mx-auto mb-10">
            {/* Stepper Progress Header */}
            <div className="bg-[#181825]/60 border border-[#313244]/60 backdrop-blur-xl rounded-2xl p-5 sm:p-6 shadow-2xl mb-8 relative border-t-white/5 border-l-white/5 select-none">
                <div className="relative flex justify-between items-center w-full px-2 sm:px-6">
                    {/* Horizontal Progress Track Line */}
                    <div className="absolute left-[36px] right-[36px] sm:left-[60px] sm:right-[60px] top-[20px] h-0.5 bg-[#313244]/85 rounded-full z-0">
                        {/* Dynamic Active Fill Line */}
                        <div 
                            className="h-full bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
                        />
                    </div>

                    {/* Stepper Node Circles */}
                    {steps.map(step => {
                        const isCompleted = currentStep > step.id;
                        const isActive = currentStep === step.id;
                        const isClickable = isCompleted || step.id <= currentStep;
                        
                        return (
                            <div 
                                key={step.id} 
                                className="flex flex-col items-center z-10 select-none flex-1"
                            >
                                <button
                                    type="button"
                                    onClick={() => isClickable && setCurrentStep(step.id)}
                                    disabled={!isClickable}
                                    className={`w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm border-2 transition-all duration-500 cursor-pointer ${
                                        isActive
                                            ? 'bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] border-transparent text-[#1e1e2e] shadow-[0_0_15px_rgba(203,166,247,0.45)] scale-110'
                                            : isCompleted
                                                ? 'bg-[#a6e3a1] border-transparent text-[#1e1e2e] hover:scale-105'
                                                : 'bg-[#181825] border-[#313244]/80 text-[#585b70] cursor-not-allowed'
                                    }`}
                                    title={step.name}
                                >
                                    {isCompleted ? (
                                        <Check className="w-4 h-4 stroke-[3]" />
                                    ) : (
                                        <span>{step.id}</span>
                                    )}
                                </button>
                                
                                {/* Responsive Label Text */}
                                <span className={`mt-2.5 text-xs font-bold text-center transition-all duration-300 ${
                                    isActive 
                                        ? 'text-white font-extrabold scale-102' 
                                        : isCompleted
                                            ? 'text-[#a6e3a1]'
                                            : 'text-[#585b70]'
                                } hidden sm:block max-w-[120px] truncate`}>
                                    {step.name}
                                </span>
                            </div>
                        );
                    })}
                </div>

                {/* Mobile-only Current Step Header */}
                <div className="text-center mt-3 sm:hidden">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#cba6f7]">
                        {t('usageStep') || 'Fase'} {currentStep} di {steps.length}
                    </span>
                    <h3 className="text-sm font-bold text-white mt-0.5">
                        {steps[currentStep - 1].name}
                    </h3>
                </div>
            </div>

            {/* Stepper Content Card */}
            <div 
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="bg-gradient-to-b from-[#181825]/90 to-[#11111b]/95 border border-[#313244]/60 backdrop-blur-xl rounded-3xl p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)] min-h-[420px] flex flex-col justify-between transition-all duration-500 border-t-white/5 border-l-white/5 relative overflow-hidden"
            >
                {/* Decorative background glow spots */}
                <div className="absolute -right-24 -top-24 w-48 h-48 bg-[#cba6f7]/3 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -left-24 -bottom-24 w-48 h-48 bg-[#89b4fa]/3 rounded-full blur-3xl pointer-events-none" />
                
                <div>
                    {/* ================= STEP 1: USAGE & INTENT ================= */}
                    {currentStep === 1 && (
                        <div className="animate-slide-in">
                            <div className="text-center mb-4 sm:mb-8">
                                <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">
                                    {t('find_laptop_heading')}
                                </h2>
                                <p className="text-[#a6adc8] text-sm sm:text-base">
                                    {t('wizard_usage_subtitle')}
                                </p>
                            </div>



                            {/* Mobile-only Search Mode Switcher (Ultra Compact) */}
                            <div className="flex md:hidden justify-center mb-6 pt-1">
                                <div className="bg-[#181825]/90 p-1 rounded-xl flex items-center border border-[#313244]/80 shadow-lg relative w-full max-w-[300px] h-[44px] select-none">
                                    {/* Sliding active pill background */}
                                    <div 
                                        className={`absolute top-1 bottom-1 rounded-lg bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] shadow-md shadow-[#cba6f7]/10 transition-all duration-300 ${
                                            searchMode === 'semantic' 
                                                ? 'left-1 w-[calc(50%-6px)]' 
                                                : 'left-[calc(50%+2px)] w-[calc(50%-6px)]'
                                        }`}
                                    />
                                    
                                    <button
                                        type="button"
                                        onClick={() => setSearchMode('semantic')}
                                        className={`flex-1 h-full z-10 font-extrabold text-xs transition-all duration-300 flex items-center justify-center space-x-1.5 cursor-pointer border-0 ${
                                            searchMode === 'semantic'
                                                ? 'text-[#1e1e2e]'
                                                : 'text-[#a6adc8] hover:text-[#cdd6f4]'
                                        }`}
                                    >
                                        <Search className="w-3.5 h-3.5" />
                                        <span>{language === 'it' ? 'Ricerca AI' : language === 'es' ? 'Búsqueda AI' : language === 'fr' ? 'Recherche IA' : language === 'de' ? 'KI-Suche' : 'AI Search'}</span>
                                    </button>
                                    
                                    <button
                                        type="button"
                                        onClick={() => setSearchMode('classic')}
                                        className={`flex-1 h-full z-10 font-extrabold text-xs transition-all duration-300 flex items-center justify-center space-x-1.5 cursor-pointer border-0 ${
                                            searchMode === 'classic'
                                                ? 'text-[#1e1e2e]'
                                                : 'text-[#a6adc8] hover:text-[#cdd6f4]'
                                        }`}
                                    >
                                        <Monitor className="w-3.5 h-3.5" />
                                        <span>{language === 'it' ? 'Categorie' : language === 'es' ? 'Categorías' : language === 'fr' ? 'Catégories' : language === 'de' ? 'Kategorien' : 'Categories'}</span>
                                    </button>
                                </div>
                            </div>

                            {/* Search Mode Selection Cards (Desktop only) */}
                            <div className="hidden md:grid grid-cols-2 gap-5 mb-8">
                                <button
                                    onClick={() => setSearchMode('semantic')}
                                    type="button"
                                    className={`relative p-6 rounded-2xl border text-left transition-all duration-300 transform hover:scale-[1.02] cursor-pointer group overflow-hidden ${
                                        searchMode === 'semantic'
                                            ? 'bg-[#313244]/60 border-[#cba6f7] shadow-[0_8px_32px_rgba(203,166,247,0.06)]'
                                            : 'bg-[#1e1e2e]/30 border-[#313244]/60 hover:border-[#45475a]/80'
                                    }`}
                                >
                                    {/* Ambient background light */}
                                    <div className={`absolute top-0 right-0 w-24 h-24 bg-[#cba6f7]/5 rounded-full blur-2xl transition-opacity duration-300 ${searchMode === 'semantic' ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                                    
                                    <div className="flex items-center gap-3.5 mb-3">
                                        <div className={`p-2.5 rounded-xl transition-all duration-300 ${
                                            searchMode === 'semantic' ? 'bg-[#cba6f7]/25 text-[#cba6f7] scale-110 shadow-[0_0_15px_rgba(203,166,247,0.2)]' : 'bg-[#313244]/60 text-[#a6adc8] group-hover:text-white'
                                        }`}>
                                            <Search className="w-5 h-5" />
                                        </div>
                                        <h3 className="font-extrabold text-base text-white">{t('wizard_mode_ai')}</h3>
                                    </div>
                                    <p className="text-xs text-[#bac2de] leading-relaxed">
                                        {t('wizard_mode_ai_desc')}
                                    </p>
                                </button>
                                <button
                                    onClick={() => setSearchMode('classic')}
                                    type="button"
                                    className={`relative p-6 rounded-2xl border text-left transition-all duration-300 transform hover:scale-[1.02] cursor-pointer group overflow-hidden ${
                                        searchMode === 'classic'
                                            ? 'bg-[#313244]/60 border-[#89b4fa] shadow-[0_8px_32px_rgba(137,180,250,0.06)]'
                                            : 'bg-[#1e1e2e]/30 border-[#313244]/60 hover:border-[#45475a]/80'
                                    }`}
                                >
                                    {/* Ambient background light */}
                                    <div className={`absolute top-0 right-0 w-24 h-24 bg-[#89b4fa]/5 rounded-full blur-2xl transition-opacity duration-300 ${searchMode === 'classic' ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />

                                    <div className="flex items-center gap-3.5 mb-3">
                                        <div className={`p-2.5 rounded-xl transition-all duration-300 ${
                                            searchMode === 'classic' ? 'bg-[#89b4fa]/25 text-[#89b4fa] scale-110 shadow-[0_0_15px_rgba(137,180,250,0.2)]' : 'bg-[#313244]/60 text-[#a6adc8] group-hover:text-white'
                                        }`}>
                                            <Monitor className="w-5 h-5" />
                                        </div>
                                        <h3 className="font-extrabold text-base text-white">{t('wizard_mode_categories')}</h3>
                                    </div>
                                    <p className="text-xs text-[#bac2de] leading-relaxed">
                                        {t('wizard_mode_categories_desc')}
                                    </p>
                                </button>
                            </div>

                            {/* Mode Specific Inputs */}
                            {searchMode === 'semantic' ? (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-[auto_1fr_auto] items-end bg-[#1e1e2e]/60 border border-[#313244]/80 focus-within:border-[#cba6f7]/80 rounded-[20px] px-4 py-3 shadow-inner focus-within:shadow-[0_0_20px_rgba(203,166,247,0.08)] transition-all duration-300 backdrop-blur-md">
                                        <div className="flex-shrink-0 h-8 w-8 flex items-center justify-center text-[#cba6f7] mb-1">
                                            <Search className="w-5 h-5" />
                                        </div>
                                        <textarea
                                            ref={textareaRef}
                                            rows={1}
                                            className="w-full min-w-0 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-[#cdd6f4] placeholder-[#a6adc8]/50 text-base resize-none overflow-hidden py-1.5 px-3 leading-normal min-h-[40px] max-h-[180px] break-words"
                                            placeholder={t('searchPlaceholder').split(" (")[0] + "..."}
                                            value={semanticQuery}
                                            onChange={(e) => setSemanticQuery(e.target.value)}
                                        />
                                        {semanticQuery && (
                                            <button
                                                onClick={() => setSemanticQuery('')}
                                                className="p-1.5 text-[#a6adc8] hover:text-[#f38ba8] rounded-full hover:bg-[#313244]/80 transition-all hover:rotate-90 cursor-pointer mb-0.5 border-0"
                                                type="button"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        )}
                                    </div>
                                    {/* Real-time Semantic Tags Parser */}
                                    {getDetectedTags(semanticQuery).length > 0 && (
                                        <div className="flex flex-wrap gap-2 items-center bg-[#181825]/40 border border-[#313244]/60 px-4 py-2.5 rounded-2xl animate-fade-in select-none">
                                            <span className="text-[10px] text-[#a6adc8] font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                                                <Search className="w-3.5 h-3.5 text-[#cba6f7]" />
                                                <span>{t('wizard_ai_detect')}</span>
                                            </span>
                                            <div className="flex flex-wrap gap-1.5">
                                                {getDetectedTags(semanticQuery).map((tag, idx) => (
                                                    <span 
                                                        key={`detected-tag-${idx}`}
                                                        className={`px-2.5 py-0.5 rounded-lg text-[10px] sm:text-xs font-extrabold border ${tag.color} animate-scale-in`}
                                                    >
                                                        {tag.label}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex flex-col items-center">
                                        <span className="text-[10px] text-[#a6adc8] font-extrabold mb-3.5 uppercase tracking-widest">{t('trySearching')}</span>
                                        <div className="w-full overflow-hidden relative py-1 bg-[#1e1e2e]/30 rounded-xl border border-[#313244]/40">
                                            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[#181825] to-transparent z-10 pointer-events-none" />
                                            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#181825] to-transparent z-10 pointer-events-none" />
                                            
                                            <div className="flex items-center space-x-2.5 animate-scroll-right whitespace-nowrap">
                                                {INSPIRING_PROMPTS.map((prompt, idx) => {
                                                    const displayText = t(prompt.textKey);
                                                    const queryText = language === 'it' ? prompt.queryIT : prompt.queryEN;
                                                    return (
                                                        <button
                                                            key={`wizard-prompt-${idx}`}
                                                            type="button"
                                                            onClick={() => setSemanticQuery(queryText)}
                                                            className="px-3.5 py-2 rounded-full text-xs font-bold bg-[#313244]/60 border border-[#45475a]/50 text-[#cdd6f4] hover:bg-[#313244] hover:border-[#cba6f7]/50 hover:text-[#cba6f7] hover:scale-105 transition-all duration-300 flex items-center space-x-1.5 shrink-0 cursor-pointer"
                                                        >
                                                            <span>{prompt.emoji}</span>
                                                            <span>{displayText}</span>
                                                        </button>
                                                    );
                                                })}
                                                {/* Duplicate prompts for loop effect */}
                                                {INSPIRING_PROMPTS.map((prompt, idx) => {
                                                    const displayText = t(prompt.textKey);
                                                    const queryText = language === 'it' ? prompt.queryIT : prompt.queryEN;
                                                    return (
                                                        <button
                                                            key={`wizard-prompt-dup-${idx}`}
                                                            type="button"
                                                            onClick={() => setSemanticQuery(queryText)}
                                                            className="px-3.5 py-2 rounded-full text-xs font-bold bg-[#313244]/60 border border-[#45475a]/50 text-[#cdd6f4] hover:bg-[#313244] hover:border-[#cba6f7]/50 hover:text-[#cba6f7] hover:scale-105 transition-all duration-300 flex items-center space-x-1.5 shrink-0 cursor-pointer"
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
                            ) : (
                                <div className="space-y-6">
                                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-xs font-bold text-gray-300 mb-2 select-none uppercase tracking-wider">
                                        <div className="flex items-center space-x-2">
                                            <div className="w-3.5 h-3.5 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"></div>
                                            <span>{t('select_primary_usage')}</span>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <div className="w-3.5 h-3.5 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full"></div>
                                            <span>{t('select_secondary_usage')}</span>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        {CategoryData.categories.map(category => {
                                            const isPrimary = selectedCategories.primary === category.id;
                                            const isSecondary = selectedCategories.secondary === category.id;
                                            let borderClass = 'border-[#313244]/80 bg-[#1e1e2e]/30 text-[#cdd6f4] hover:border-[#45475a]/80 hover:bg-[#1e1e2e]/60';
                                            if (isPrimary) {
                                                borderClass = 'border-yellow-400 bg-yellow-500/10 shadow-[0_0_15px_rgba(250,204,21,0.15)] ring-2 ring-yellow-400/20 text-white';
                                            } else if (isSecondary) {
                                                borderClass = 'border-blue-400 bg-blue-500/10 shadow-[0_0_15px_rgba(96,165,250,0.15)] ring-2 ring-blue-400/20 text-white';
                                            }

                                            return (
                                                <button
                                                    key={category.id}
                                                    type="button"
                                                    className={`relative flex flex-col items-center justify-center p-5 rounded-xl border transition-all duration-300 transform hover:scale-[1.03] cursor-pointer text-center select-none ${borderClass}`}
                                                    onClick={() => handleCategorySelect(category.id)}
                                                >
                                                    {(isPrimary || isSecondary) && (
                                                        <span className={`absolute top-2 right-2 px-1.5 py-0.5 text-[8px] font-extrabold rounded-full text-[#1e1e2e] uppercase tracking-wider ${
                                                            isPrimary ? 'bg-yellow-400' : 'bg-blue-400'
                                                        }`}>
                                                            {isPrimary ? '1st' : '2nd'}
                                                        </span>
                                                    )}
                                                    <span className="text-3.5xl mb-2 filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)]">{category.emoji}</span>
                                                    <span className="text-sm font-bold mb-1 leading-tight">{t(category.titleKey)}</span>
                                                    <span className="text-[10px] text-[#a6adc8] leading-tight line-clamp-1">{t(category.descriptionKey)}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ================= STEP 2: PRICING & BUDGET ================= */}
                    {currentStep === 2 && (
                        <div className="animate-slide-in">
                            <div className="text-center mb-4 sm:mb-8">
                                <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">
                                    {t('budgetQuestion')}
                                </h2>
                                <p className="text-[#a6adc8] text-sm sm:text-base">
                                    {t('wizard_budget_subtitle')}
                                </p>
                            </div>

                            {/* Range display block */}
                            <div className="flex items-center justify-between bg-[#1e1e2e]/60 border border-[#313244]/80 px-4 py-3 sm:px-6 sm:py-4 rounded-xl sm:rounded-2xl mb-4 sm:mb-6 select-none">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 bg-[#cba6f7]/10 text-[#cba6f7] rounded-lg">
                                        <Euro className="w-4.5 h-4.5" />
                                    </div>
                                    <div>
                                        <h4 className="text-[9px] sm:text-[10px] text-[#a6adc8] font-extrabold uppercase tracking-widest">{t('budget') || 'Intervallo Budget'}</h4>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                            <span className="text-base sm:text-lg font-extrabold text-white">€{filters.budget.min}</span>
                                            <span className="text-xs text-[#a6adc8] font-bold">{t('to') || 'a'}</span>
                                            <span className="text-base sm:text-lg font-extrabold text-[#cba6f7]">€{filters.budget.max}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className="text-[9px] sm:text-[10px] font-extrabold text-[#a6e3a1] bg-[#a6e3a1]/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
                                        {filters.budget.max >= 2000 ? 'Premium Tier' : 'Standard Tier'}
                                    </span>
                                </div>
                            </div>

                            {/* Custom double range slider */}
                            <div className="space-y-4 mb-5 sm:mb-8 px-1">
                                {/* Horizontal Progress Track Line (desktop only) */}
                                <div className="hidden sm:block relative h-2 bg-[#1e1e2e] rounded-full border border-[#313244]/80 mb-4">
                                    <div 
                                        className="absolute h-full bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] rounded-full"
                                        style={{ 
                                            left: `${(filters.budget.min / 3000) * 100}%`,
                                            width: `${((filters.budget.max - filters.budget.min) / 3000) * 100}%`
                                        }}
                                    />
                                </div>
                                
                                {/* Inputs side-by-side on all screens */}
                                <div className="grid grid-cols-2 gap-3 sm:gap-6 pt-1">
                                    <div className="bg-[#1e1e2e]/30 border border-[#313244]/60 px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-xl">
                                        <div className="flex justify-between items-center mb-1.5">
                                            <span className="text-[9px] sm:text-xs text-[#a6adc8] font-bold uppercase tracking-wider">Min</span>
                                            <span className="text-xs sm:text-sm font-extrabold text-[#cba6f7]">€{filters.budget.min}</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="1"
                                            max="3000"
                                            step="50"
                                            value={filters.budget.min}
                                            onChange={(e) => handleBudgetChange('min', e.target.value)}
                                            className="w-full h-1 bg-[#313244] rounded-lg appearance-none cursor-pointer accent-[#cba6f7]"
                                        />
                                    </div>
                                    <div className="bg-[#1e1e2e]/30 border border-[#313244]/60 px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-xl">
                                        <div className="flex justify-between items-center mb-1.5">
                                            <span className="text-[9px] sm:text-xs text-[#a6adc8] font-bold uppercase tracking-wider">Max</span>
                                            <span className="text-xs sm:text-sm font-extrabold text-[#89b4fa]">€{filters.budget.max}</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="1"
                                            max="3000"
                                            step="50"
                                            value={filters.budget.max}
                                            onChange={(e) => handleBudgetChange('max', e.target.value)}
                                            className="w-full h-1 bg-[#313244] rounded-lg appearance-none cursor-pointer accent-[#89b4fa]"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Presets */}
                            <h3 className="text-[10px] text-[#a6adc8] font-extrabold mb-2.5 sm:mb-3.5 uppercase tracking-widest select-none">{t('quickPresets')}</h3>
                            <div className="flex flex-row overflow-x-auto gap-3 pb-3 scrollbar-none snap-x snap-mandatory md:grid md:grid-cols-4 md:gap-4 md:pb-0">
                                {budgetPresets.map((p, idx) => {
                                    const isActive = isPresetActive(p);
                                    const descText = p.desc[language as 'it' | 'en' | 'es' | 'fr' | 'de'] || p.desc['en'];
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => applyBudgetPreset(p.min, p.max)}
                                            className={`p-3.5 sm:p-4.5 rounded-xl border text-left transition-all duration-300 cursor-pointer flex flex-col justify-between transform hover:scale-[1.02] shrink-0 w-[180px] snap-start md:w-auto md:shrink select-none ${
                                                isActive
                                                    ? 'bg-[#313244]/60 border-[#cba6f7] shadow-md ring-1 ring-[#cba6f7]/20'
                                                    : 'bg-[#1e1e2e]/30 border-[#313244]/60 hover:border-[#45475a]'
                                            }`}
                                        >
                                            <div>
                                                <h4 className="font-extrabold text-xs sm:text-sm text-white mb-1">
                                                    {t(p.labelKey)}
                                                </h4>
                                                <p className="text-[9px] sm:text-[10px] text-[#bac2de] leading-normal line-clamp-2 sm:line-clamp-3">
                                                    {descText}
                                                </p>
                                            </div>
                                            <div className="mt-3 sm:mt-4 text-[9px] sm:text-[10px] font-extrabold text-[#cba6f7] bg-[#1e1e2e] px-2 py-0.5 sm:px-2.5 sm:py-1 rounded w-max border border-[#313244]">
                                                {p.min === 2000 ? '€2000+' : `€${p.min} - €${p.max}`}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* ================= STEP 3: SUMMARY & OPTIONAL SPECS ================= */}
                    {currentStep === 3 && (
                        <div className="animate-slide-in">
                            <div className="text-center mb-6">
                                <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">
                                    {t('wizard_confirm_subtitle').split(". ")[0] + "."}
                                </h2>
                                <p className="text-[#a6adc8] text-sm sm:text-base">
                                    {t('wizard_confirm_subtitle').split(". ")[1] || "Pronto a cercare il tuo computer ideale?"}
                                </p>
                            </div>

                            {/* Ticket-style Summary Card */}
                            <div className="bg-[#1e1e2e]/60 border border-[#313244]/80 rounded-3xl p-6 mb-6 max-w-xl mx-auto shadow-xl relative border-t-white/3 border-l-white/3 overflow-hidden select-none animate-slide-in">
                                {/* Ticket top notches for premium ticket effect */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#cba6f7] to-[#89b4fa]" />
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-8 h-6 bg-[#181825] rounded-full border border-[#313244]" />
                                <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#181825] rounded-full border border-[#313244]" />
                                <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#181825] rounded-full border border-[#313244]" />
                                
                                <div className="flex flex-col gap-4.5 mt-2">
                                    {/* Mode & Description summary */}
                                    <div className="flex justify-between items-start border-b border-[#313244]/50 pb-3">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-[#a6adc8] text-xs font-bold uppercase tracking-wider">{t('wizard_summary_mode')}</span>
                                            <span className="text-sm font-extrabold text-white">
                                                {searchMode === 'semantic' ? '🤖 AI Semantic Search' : '🧩 Classic Categories'}
                                            </span>
                                        </div>
                                        <div className="flex flex-col items-end gap-0.5 max-w-[200px] text-right">
                                            <span className="text-[#a6adc8] text-xs font-bold uppercase tracking-wider">{t('wizard_summary_desc')}</span>
                                            <span className="text-sm font-bold text-white truncate max-w-full">
                                                {searchMode === 'semantic' 
                                                    ? `"${semanticQuery || t('none')}"`
                                                    : [
                                                        selectedCategories.primary ? t(CategoryData.categories.find(c => c.id === selectedCategories.primary)?.titleKey || '') : '',
                                                        selectedCategories.secondary ? t(CategoryData.categories.find(c => c.id === selectedCategories.secondary)?.titleKey || '') : ''
                                                      ].filter(Boolean).join(' + ')
                                                }
                                            </span>
                                        </div>
                                    </div>

                                    {/* Budget summary */}
                                    <div className="flex justify-between items-center border-b border-[#313244]/50 pb-3">
                                        <span className="text-[#a6adc8] text-xs font-bold uppercase tracking-wider">{t('wizard_summary_budget')}</span>
                                        <span className="text-sm font-extrabold text-[#cba6f7] bg-[#cba6f7]/10 border border-[#cba6f7]/20 px-3 py-0.5 rounded-lg shadow-sm">
                                            €{filters.budget.min} - €{filters.budget.max}
                                        </span>
                                    </div>

                                    {/* Specs list with modern layout */}
                                    <div className="flex flex-col gap-2.5 pt-1">
                                        <span className="text-[#a6adc8] text-xs font-bold uppercase tracking-wider">{t('wizard_summary_specs')}</span>
                                        {hasActiveSpecs ? (
                                            <div className="flex flex-wrap gap-2">
                                                {filters.os && (
                                                    <span className="text-xs bg-[#313244]/80 px-3 py-1.5 rounded-full text-[#cdd6f4] border border-[#45475a] font-bold shadow-sm">
                                                        OS: {getDisplayValue('os', filters.os, t)}
                                                    </span>
                                                )}
                                                {filters.ram && (
                                                    <span className="text-xs bg-[#313244]/80 px-3 py-1.5 rounded-full text-[#cdd6f4] border border-[#45475a] font-bold shadow-sm">
                                                        RAM: {filters.ram} GB
                                                    </span>
                                                )}
                                                {filters.storage && (
                                                    <span className="text-xs bg-[#313244]/80 px-3 py-1.5 rounded-full text-[#cdd6f4] border border-[#45475a] font-bold shadow-sm">
                                                        Disk: {getDisplayValue('storage', filters.storage, t)}
                                                    </span>
                                                )}
                                                {filters.processor && (
                                                    <span className="text-xs bg-[#313244]/80 px-3 py-1.5 rounded-full text-[#cdd6f4] border border-[#45475a] font-bold shadow-sm">
                                                        CPU: {getDisplayValue('processor', filters.processor, t)}
                                                    </span>
                                                )}
                                                {filters.gpuType && (
                                                    <span className="text-xs bg-[#313244]/80 px-3 py-1.5 rounded-full text-[#cdd6f4] border border-[#45475a] font-bold shadow-sm">
                                                        GPU: {t(filters.gpuType === 'dedicated' ? 'gpuTypeDedicated' : 'gpuTypeIntegrated')}
                                                    </span>
                                                )}
                                                {filters.graphics && (
                                                    <span className="text-xs bg-[#313244]/80 px-3 py-1.5 rounded-full text-[#cdd6f4] border border-[#45475a] font-bold shadow-sm">
                                                        GPU Brand: {getDisplayValue('graphics', filters.graphics, t)}
                                                    </span>
                                                )}
                                                {filters.screenSize && (
                                                    <span className="text-xs bg-[#313244]/80 px-3 py-1.5 rounded-full text-[#cdd6f4] border border-[#45475a] font-bold shadow-sm">
                                                        Screen: {t(screenSizeOptions.find(o => o.value === filters.screenSize)?.label || '')}
                                                    </span>
                                                )}
                                                {filters.feature && (
                                                    <span className="text-xs bg-[#313244]/80 px-3 py-1.5 rounded-full text-[#cdd6f4] border border-[#45475a] font-bold shadow-sm">
                                                        Extra: {t(featureOptions.find(o => o.value === filters.feature)?.label || '')}
                                                    </span>
                                                )}
                                                {filters.brand && (
                                                    <span className="text-xs bg-[#313244]/80 px-3 py-1.5 rounded-full text-[#cdd6f4] border border-[#45475a] font-bold shadow-sm">
                                                        Brand: {optCapitalize(filters.brand)}
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-xs italic text-[#bac2de] pt-0.5">
                                                {t('wizard_summary_empty_specs')}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Collapsible Advanced Filters Section */}
                            <div 
                                ref={advancedFiltersRef} 
                                className="max-w-xl mx-auto mb-6 scroll-mt-6"
                                style={{ scrollMarginTop: '24px' }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setShowAdvancedSpecs(!showAdvancedSpecs)}
                                    className="w-full flex items-center justify-between p-3.5 bg-[#1e1e2e]/40 hover:bg-[#1e1e2e]/75 border border-[#313244]/80 rounded-2xl text-xs sm:text-sm font-extrabold text-white transition-all duration-200 cursor-pointer border-0"
                                >
                                    <div className="flex items-center gap-2">
                                        <Sliders className="w-4 h-4 text-[#cba6f7]" />
                                        <span>{t('advancedFilters')} ({t('optional') || 'Opzionale'})</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] bg-[#cba6f7]/15 text-[#cba6f7] px-2.5 py-0.5 rounded-full border border-[#cba6f7]/25 font-bold">
                                            {showAdvancedSpecs ? t('wizard_hide') : t('wizard_show')}
                                        </span>
                                        <ChevronDown className={`w-4 h-4 text-[#cba6f7] transition-transform duration-300 ${showAdvancedSpecs ? 'rotate-180' : ''}`} />
                                    </div>
                                </button>

                                {showAdvancedSpecs && (
                                    <div className="mt-3.5 p-3.5 sm:p-5 bg-[#1e1e2e]/25 border border-[#313244]/60 rounded-2xl animate-slide-in">
                                        {/* Smart Recommendations Alert Block */}
                                        {recInfo.type && (
                                            <div className={`mb-3 md:mb-6 p-3 md:p-4 rounded-2xl border flex flex-col justify-between gap-3.5 transition-all duration-300 ${
                                                isRecommendationApplied()
                                                    ? 'bg-[#a6e3a1]/10 border-[#a6e3a1] text-[#a6e3a1]'
                                                    : 'bg-[#cba6f7]/10 border-[#cba6f7] text-[#cba6f7]'
                                            }`}>
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 w-full">
                                                    <div className="flex items-start gap-2.5">
                                                        <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                                                            isRecommendationApplied() ? 'bg-[#a6e3a1]/10' : 'bg-[#cba6f7]/10'
                                                        }`}>
                                                            <Zap className="w-4 h-4" />
                                                        </div>
                                                        <div>
                                                            <h4 className="font-extrabold text-xs sm:text-sm text-white">
                                                                {t('wizard_smart_rec_title')} {recInfo.title}
                                                            </h4>
                                                            <p className="text-[10px] sm:text-xs text-[#bac2de] mt-0.5 leading-normal max-w-xl">
                                                                {recInfo.desc}
                                                            </p>
                                                            
                                                            {/* Brand Toggles inside the Recommendation Box */}
                                                            <div className="flex flex-wrap gap-2.5 mt-2.5">
                                                                {/* CPU Choice toggle */}
                                                                <div className="flex items-center gap-1 bg-[#1e1e2e]/60 p-0.5 px-1 rounded-lg border border-[#313244]/65">
                                                                    <span className="text-[9px] uppercase tracking-wider font-extrabold text-[#a6adc8] px-1 select-none">CPU:</span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSmartRecCpu('intel')}
                                                                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold border-0 cursor-pointer transition-all ${
                                                                            smartRecCpu === 'intel'
                                                                                ? 'bg-[#89b4fa] text-[#1e1e2e]'
                                                                                : 'bg-transparent text-[#cdd6f4] hover:text-white'
                                                                        }`}
                                                                    >
                                                                        Intel
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSmartRecCpu('amd')}
                                                                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold border-0 cursor-pointer transition-all ${
                                                                            smartRecCpu === 'amd'
                                                                                ? 'bg-[#f9e2af] text-[#1e1e2e]'
                                                                                : 'bg-transparent text-[#cdd6f4] hover:text-white'
                                                                        }`}
                                                                    >
                                                                        AMD
                                                                    </button>
                                                                </div>

                                                                {/* GPU Choice toggle */}
                                                                <div className="flex items-center gap-1 bg-[#1e1e2e]/60 p-0.5 px-1 rounded-lg border border-[#313244]/65">
                                                                    <span className="text-[9px] uppercase tracking-wider font-extrabold text-[#a6adc8] px-1 select-none">GPU:</span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSmartRecGpu('nvidia')}
                                                                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold border-0 cursor-pointer transition-all ${
                                                                            smartRecGpu === 'nvidia'
                                                                                ? 'bg-[#a6e3a1] text-[#1e1e2e]'
                                                                                : 'bg-transparent text-[#cdd6f4] hover:text-white'
                                                                        }`}
                                                                    >
                                                                        NVIDIA
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSmartRecGpu('amd')}
                                                                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold border-0 cursor-pointer transition-all ${
                                                                            smartRecGpu === 'amd'
                                                                                ? 'bg-[#fab387] text-[#1e1e2e]'
                                                                                : 'bg-transparent text-[#cdd6f4] hover:text-white'
                                                                        }`}
                                                                    >
                                                                        AMD
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={applySmartRecommendations}
                                                        disabled={isRecommendationApplied()}
                                                        className={`px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-all duration-200 cursor-pointer border-0 w-full sm:w-auto text-center ${
                                                            isRecommendationApplied()
                                                                ? 'bg-[#a6e3a1]/20 text-[#a6e3a1] cursor-default'
                                                                : 'bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] text-[#1e1e2e] hover:scale-105 active:scale-95 shadow-md shadow-[#cba6f7]/10'
                                                        }`}
                                                    >
                                                        {isRecommendationApplied() ? '✓ Applica' : t('wizard_smart_rec_apply')}
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {/* Row-Based Option Selectors */}
                                        <div className="space-y-3.5 md:space-y-5 bg-[#1e1e2e]/30 border border-[#313244]/85 p-3.5 md:p-6 rounded-2xl max-h-[180px] md:max-h-[420px] overflow-y-auto pr-2 md:pr-3 scrollbar-custom border-t-white/3 border-l-white/3">
                                            {/* OS Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 pb-3 md:pb-4 border-b border-[#313244]/40">
                                                <div className="flex items-center gap-2 text-[#cba6f7] font-bold text-xs uppercase tracking-wider md:pt-2 select-none">
                                                    <Laptop className="w-4 h-4 shrink-0" />
                                                    <span>{t('osLabel')}</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFilterChange('os', '')}
                                                        className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                            filters.os === ''
                                                                ? 'bg-[#cba6f7] text-[#1e1e2e] border-[#cba6f7] shadow-[0_0_10px_rgba(203,166,247,0.25)] scale-105 font-extrabold'
                                                                : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#cba6f7]/50 hover:bg-[#313244]/80'
                                                        }`}
                                                    >
                                                        {t('osAll')}
                                                    </button>
                                                    {osOptions.map(opt => (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => handleFilterChange('os', opt.value)}
                                                            className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                                filters.os === opt.value
                                                                    ? 'bg-[#cba6f7] text-[#1e1e2e] border-[#cba6f7] shadow-[0_0_10px_rgba(203,166,247,0.25)] scale-105 font-extrabold'
                                                                    : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#cba6f7]/50 hover:bg-[#313244]/80'
                                                            }`}
                                                        >
                                                            {getDisplayValue('os', opt.value, t)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* RAM Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 pb-3 md:pb-4 border-b border-[#313244]/40">
                                                <div className="flex items-center gap-2 text-[#a6e3a1] font-bold text-xs uppercase tracking-wider md:pt-2 select-none">
                                                    <Zap className="w-4 h-4 shrink-0" />
                                                    <span>RAM</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFilterChange('ram', '')}
                                                        className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                            filters.ram === ''
                                                                ? 'bg-[#a6e3a1] text-[#1e1e2e] border-[#a6e3a1] shadow-[0_0_10px_rgba(166,227,161,0.25)] scale-105 font-extrabold'
                                                                : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#a6e3a1]/50 hover:bg-[#313244]/80'
                                                        }`}
                                                    >
                                                        {t('ramAll')}
                                                    </button>
                                                    {ramOptions.map(opt => (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => handleFilterChange('ram', opt.value.toString())}
                                                            className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                                filters.ram === opt.value.toString()
                                                                    ? 'bg-[#a6e3a1] text-[#1e1e2e] border-[#a6e3a1] shadow-[0_0_10px_rgba(166,227,161,0.25)] scale-105 font-extrabold'
                                                                    : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#a6e3a1]/50 hover:bg-[#313244]/80'
                                                            }`}
                                                        >
                                                            {opt.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Storage Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 pb-3 md:pb-4 border-b border-[#313244]/40">
                                                <div className="flex items-center gap-2 text-[#f5c2e7] font-bold text-xs uppercase tracking-wider md:pt-2 select-none">
                                                    <HardDrive className="w-4 h-4 shrink-0" />
                                                    <span>{t('storage')}</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFilterChange('storage', '')}
                                                        className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                            filters.storage === ''
                                                                ? 'bg-[#f5c2e7] text-[#1e1e2e] border-[#f5c2e7] shadow-[0_0_10px_rgba(245,194,231,0.25)] scale-105 font-extrabold'
                                                                : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#f5c2e7]/50 hover:bg-[#313244]/80'
                                                        }`}
                                                    >
                                                        {t('storageAll')}
                                                    </button>
                                                    {storageOptions.map(opt => (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => handleFilterChange('storage', opt.value)}
                                                            className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                                filters.storage === opt.value
                                                                    ? 'bg-[#f5c2e7] text-[#1e1e2e] border-[#f5c2e7] shadow-[0_0_10px_rgba(245,194,231,0.25)] scale-105 font-extrabold'
                                                                    : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#f5c2e7]/50 hover:bg-[#313244]/80'
                                                            }`}
                                                        >
                                                            {opt.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Processor Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 pb-3 md:pb-4 border-b border-[#313244]/40">
                                                <div className="flex items-center gap-2 text-[#f9e2af] font-bold text-xs uppercase tracking-wider md:pt-2 select-none">
                                                    <Cpu className="w-4 h-4 shrink-0" />
                                                    <span>{t('processorLabel')}</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFilterChange('processor', '')}
                                                        className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                            filters.processor === ''
                                                                ? 'bg-[#f9e2af] text-[#1e1e2e] border-[#f9e2af] shadow-[0_0_10px_rgba(249,226,175,0.25)] scale-105 font-extrabold'
                                                                : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#f9e2af]/50 hover:bg-[#313244]/80'
                                                        }`}
                                                    >
                                                        {t('processorAll') || 'Tutti'}
                                                    </button>
                                                    {processorOptions.map(opt => (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => handleFilterChange('processor', opt.value)}
                                                            className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                                filters.processor === opt.value
                                                                    ? 'bg-[#f9e2af] text-[#1e1e2e] border-[#f9e2af] shadow-[0_0_10px_rgba(249,226,175,0.25)] scale-105 font-extrabold'
                                                                    : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#f9e2af]/50 hover:bg-[#313244]/80'
                                                            }`}
                                                        >
                                                            {opt.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* GPU Type Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 pb-3 md:pb-4 border-b border-[#313244]/40">
                                                <div className="flex items-center gap-2 text-[#89b4fa] font-bold text-xs uppercase tracking-wider md:pt-2 select-none">
                                                    <Cpu className="w-4 h-4 shrink-0" />
                                                    <span>GPU</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFilterChange('gpuType', '')}
                                                        className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                            filters.gpuType === ''
                                                                ? 'bg-[#89b4fa] text-[#1e1e2e] border-[#89b4fa] shadow-[0_0_10px_rgba(137,180,250,0.25)] scale-105 font-extrabold'
                                                                : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#89b4fa]/50 hover:bg-[#313244]/80'
                                                        }`}
                                                    >
                                                        {t('gpuAll')}
                                                    </button>
                                                    {gpuTypeOptions.map(opt => (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => handleFilterChange('gpuType', opt.value)}
                                                            className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                                filters.gpuType === opt.value
                                                                    ? 'bg-[#89b4fa] text-[#1e1e2e] border-[#89b4fa] shadow-[0_0_10px_rgba(137,180,250,0.25)] scale-105 font-extrabold'
                                                                    : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#89b4fa]/50 hover:bg-[#313244]/80'
                                                            }`}
                                                        >
                                                            {t(opt.label)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* GPU Brand Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 pb-3 md:pb-4 border-b border-[#313244]/40">
                                                <div className="flex items-center gap-2 text-[#fab387] font-bold text-xs uppercase tracking-wider md:pt-2 select-none">
                                                    <Sliders className="w-4 h-4 shrink-0" />
                                                    <span>{t('graphicsLabel') || 'Brand GPU'}</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFilterChange('graphics', '')}
                                                        className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                            filters.graphics === ''
                                                                ? 'bg-[#fab387] text-[#1e1e2e] border-[#fab387] shadow-[0_0_10px_rgba(250,179,135,0.25)] scale-105 font-extrabold'
                                                                : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#fab387]/50 hover:bg-[#313244]/80'
                                                        }`}
                                                    >
                                                        {t('gpuAll') || 'Qualsiasi GPU'}
                                                    </button>
                                                    {graphicsOptions.map(opt => (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => handleFilterChange('graphics', opt.value)}
                                                            className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                                filters.graphics === opt.value
                                                                    ? 'bg-[#fab387] text-[#1e1e2e] border-[#fab387] shadow-[0_0_10px_rgba(250,179,135,0.25)] scale-105 font-extrabold'
                                                                    : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#fab387]/50 hover:bg-[#313244]/80'
                                                            }`}
                                                        >
                                                            {opt.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Screen Size Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 pb-3 md:pb-4 border-b border-[#313244]/40">
                                                <div className="flex items-center gap-2 text-[#89dceb] font-bold text-xs uppercase tracking-wider md:pt-2 select-none">
                                                    <Monitor className="w-4 h-4 shrink-0" />
                                                    <span>{t('screen')}</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFilterChange('screenSize', '')}
                                                        className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                            filters.screenSize === ''
                                                                ? 'bg-[#89dceb] text-[#1e1e2e] border-[#89dceb] shadow-[0_0_10px_rgba(137,220,235,0.25)] scale-105 font-extrabold'
                                                                : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#89dceb]/50 hover:bg-[#313244]/80'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-1.5">
                                                            {renderScreenSizeIcon('', filters.screenSize === '')}
                                                            <span>{t('screenSizeAll')}</span>
                                                        </div>
                                                    </button>
                                                    {screenSizeOptions.map(opt => (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => handleFilterChange('screenSize', opt.value)}
                                                            className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                                filters.screenSize === opt.value
                                                                    ? 'bg-[#89dceb] text-[#1e1e2e] border-[#89dceb] shadow-[0_0_10px_rgba(137,220,235,0.25)] scale-105 font-extrabold'
                                                                    : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#89dceb]/50 hover:bg-[#313244]/80'
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-1.5">
                                                                {renderScreenSizeIcon(opt.value, filters.screenSize === opt.value)}
                                                                <span>{t(opt.label)}</span>
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Special Features Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 pb-3 md:pb-4 border-b border-[#313244]/40">
                                                <div className="flex items-center gap-2 text-[#fab387] font-bold text-xs uppercase tracking-wider md:pt-2 select-none">
                                                    <Sliders className="w-4 h-4 shrink-0" />
                                                    <span>{t('specialFeaturesLabel')}</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFilterChange('feature', '')}
                                                        className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                            filters.feature === ''
                                                                ? 'bg-[#fab387] text-[#1e1e2e] border-[#fab387] shadow-[0_0_10px_rgba(250,179,135,0.25)] scale-105 font-extrabold'
                                                                : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#fab387]/50 hover:bg-[#313244]/80'
                                                        }`}
                                                    >
                                                        {t('specialFeaturesAll')}
                                                    </button>
                                                    {featureOptions.map(opt => (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => handleFilterChange('feature', opt.value)}
                                                            className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
                                                                filters.feature === opt.value
                                                                    ? 'bg-[#fab387] text-[#1e1e2e] border-[#fab387] shadow-[0_0_10px_rgba(250,179,135,0.25)] scale-105 font-extrabold'
                                                                    : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#fab387]/50 hover:bg-[#313244]/80'
                                                            }`}
                                                        >
                                                            {t(opt.label)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Brand Row */}
                                            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 pb-2">
                                                <div className="flex items-center gap-2 text-[#b4befe] font-bold text-xs uppercase tracking-wider md:pt-2 select-none">
                                                    <Tag className="w-4 h-4 shrink-0" />
                                                    <span>{t('brandLabel')}</span>
                                                </div>
                                                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFilterChange('brand', '')}
                                                        className={`px-2 py-2 rounded-xl text-[10px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer col-span-3 sm:col-span-2 ${
                                                            filters.brand === ''
                                                                ? 'bg-[#b4befe] text-[#1e1e2e] border-[#b4befe] shadow-[0_0_10px_rgba(180,190,254,0.25)] scale-105 font-extrabold'
                                                                : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#b4befe]/50 hover:bg-[#313244]/80'
                                                        }`}
                                                    >
                                                        {t('brandAll')}
                                                    </button>
                                                    {brandOptions.map(opt => (
                                                        <button
                                                            key={opt.value}
                                                            type="button"
                                                            onClick={() => handleFilterChange('brand', opt.value)}
                                                            className={`px-2 py-2 rounded-xl text-[10px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer text-center truncate ${
                                                                filters.brand === opt.value
                                                                    ? 'bg-[#b4befe] text-[#1e1e2e] border-[#b4befe] shadow-[0_0_10px_rgba(180,190,254,0.25)] scale-105 font-extrabold'
                                                                    : 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#b4befe]/50 hover:bg-[#313244]/80'
                                                            }`}
                                                        >
                                                            {opt.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Reset option */}
                                        {hasActiveSpecs && (
                                            <div className="mt-3 flex justify-end">
                                                <button
                                                    type="button"
                                                    onClick={resetSpecs}
                                                    className="text-[#f38ba8] hover:underline font-bold text-xs flex items-center gap-1.5 cursor-pointer bg-transparent border-0"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                    {t('resetFilters')}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Navigation Buttons Footer */}
                <div className="flex items-center justify-between border-t border-[#313244]/80 pt-4 mt-4 md:pt-5 md:mt-6 relative z-10">
                    {/* Back Button */}
                    <button
                        onClick={handleBack}
                        disabled={currentStep === 1}
                        type="button"
                        className={`px-5 py-3 rounded-full font-bold text-sm flex items-center space-x-2 transition-all border cursor-pointer ${
                            currentStep === 1
                                ? 'text-[#585b70] border-[#313244]/85 cursor-not-allowed opacity-50'
                                : 'bg-[#313244] border-[#45475a] text-[#cdd6f4] hover:bg-[#45475a] hover:text-white hover:scale-105 active:scale-95'
                        }`}
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>{t('wizard_back')}</span>
                    </button>

                    {/* Next/Find Button */}
                    {currentStep < 3 ? (
                        <button
                            onClick={handleNext}
                            disabled={!isStep1Valid()}
                            type="button"
                            className={`px-6 py-3 rounded-full font-bold text-sm flex items-center space-x-2 transition-all border cursor-pointer ${
                                !isStep1Valid()
                                    ? 'bg-[#1e1e2e]/40 border-[#313244]/80 text-[#585b70] cursor-not-allowed'
                                    : 'bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] text-[#1e1e2e] border-transparent hover:scale-105 active:scale-95 shadow-md shadow-[#cba6f7]/10'
                            }`}
                        >
                            <span>{t('wizard_next')}</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    ) : (
                        <button
                            onClick={triggerSearch}
                            disabled={loading}
                            type="button"
                            className="px-6 py-3 md:px-8 md:py-4 rounded-full font-extrabold text-sm md:text-base flex items-center space-x-2 md:space-x-2.5 bg-gradient-to-r from-[#cba6f7] via-[#b4befe] to-[#89b4fa] hover:brightness-110 text-[#1e1e2e] border-transparent hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(203,166,247,0.35)] cursor-pointer disabled:cursor-not-allowed transition-all"
                        >
                            <Search className="w-4 h-4 md:w-5 h-5" />
                            <span>{t('findLaptop')}</span>
                        </button>
                    )}
                </div>


            </div>
        </div>
    );
};

// Helper to capitalize brand names nicely in summary
const optCapitalize = (str: string) => {
    if (!str) return '';
    if (str === 'hp' || str === 'msi' || str === 'lg') return str.toUpperCase();
    return str.charAt(0).toUpperCase() + str.slice(1);
};

export default GuidedFinderWizard;
