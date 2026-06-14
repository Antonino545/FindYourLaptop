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
    Search, 
    ChevronDown,
    Trash2
} from 'lucide-react';
import { getDisplayValue } from '../lib/displayMaps';
import { INSPIRING_PROMPTS } from '../lib/InspiringPrompts';
import { fetchLaptops, fetchLaptopsSemantic, filterLaptopsByBudget, filterLaptopsByAdvanced } from '../utils/laptopApi';
import CategorySelector from './CategorySelector';
import BudgetSelector from './BudgetSelector';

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
    const [smartRecCpu, setSmartRecCpu] = useState<'intel' | 'amd'>('intel');
    const [smartRecGpu, setSmartRecGpu] = useState<'nvidia' | 'amd'>('nvidia');
    const [showAdvancedSpecs, setShowAdvancedSpecs] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const advancedFiltersRef = useRef<HTMLDivElement>(null);

    // States for UX improvements
    const [placeholderIndex, setPlaceholderIndex] = useState(0);
    const [liveCount, setLiveCount] = useState<number | null>(null);
    const [isCounting, setIsCounting] = useState(false);

    const placeholders = {
        it: [
            "Lavoro in grafica 3D, ho bisogno di 16GB di RAM...",
            "Studio universitario, voglio qualcosa leggero e duraturo...",
            "Gaming occasionale, budget circa 800€"
        ],
        en: [
            "3D graphics work, I need 16GB of RAM...",
            "University study, I want something lightweight and durable...",
            "Occasional gaming, budget around 800€"
        ],
        es: [
            "Trabajo de gráficos 3D, necesito 16GB di RAM...",
            "Estudio universitario, quiero algo ligero y duradero...",
            "Juegos ocasionales, presupuesto alrededor de 800€"
        ],
        fr: [
            "Travail sur graphismes 3D, j'ai besoin de 16Go de RAM...",
            "Études universitaires, je veux quelque chose de léger et durable...",
            "Jeu occasionnel, budget d'environ 800€"
        ],
        de: [
            "3D-Grafikarbeit, ich brauche 16GB RAM...",
            "Universitätsstudium, ich möchte etwas Leichtes und Langlebiges...",
            "Gelegentliches Gaming, Budget ca. 800€"
        ]
    };

    const isIntentValid = searchMode === 'semantic'
        ? semanticQuery.trim().length > 0
        : selectedCategories.primary !== null;

    const isProgressiveVisible = isIntentValid || showAdvancedSpecs;
    // Rotating placeholders logic (every 3 seconds)
    useEffect(() => {
        if (searchMode === 'semantic') {
            const interval = setInterval(() => {
                setPlaceholderIndex(prev => (prev + 1) % 3);
            }, 3000);
            return () => clearInterval(interval);
        }
    }, [searchMode]);

    // Live result count computation
    useEffect(() => {
        if (!isProgressiveVisible) {
            setLiveCount(null);
            return;
        }

        let active = true;
        const fetchLiveCount = async () => {
            setIsCounting(true);
            try {
                let laptops: any[] = [];
                // Update this section inside the fetchLiveCount useEffect
                // Inside fetchLiveCount in GuidedFinderWizard.tsx
                if (searchMode === 'semantic') {
                    // 1. Get the tags
                    const tags = getDetectedTags(semanticQuery);
                    // 2. Extract clean labels
                    const tagLabels = tags.map(tag => tag.label.replace(/[🎮💻🎨📁🔋🏷️🚀]/g, '').trim());

                    // 3. Pass tags as a third argument
                    const finalQuery = semanticQuery.trim() || "laptop";
                    laptops = await fetchLaptopsSemantic(finalQuery, filters, tagLabels);

                    laptops = filterLaptopsByAdvanced(laptops, filters);
                }else {
                    if (selectedCategories.primary) {
                        laptops = await fetchLaptops(selectedCategories.primary, selectedCategories.secondary);
                        laptops = filterLaptopsByBudget(laptops, filters.budget);
                        laptops = filterLaptopsByAdvanced(laptops, filters);
                    }
                }
                if (active) {
                    setLiveCount(laptops.length);
                }
            } catch (err) {
                console.error("Error fetching live count:", err);
                if (active) {
                    setLiveCount(null);
                }
            } finally {
                if (active) {
                    setIsCounting(false);
                }
            }
        };

        const debounceTimer = setTimeout(() => {
            fetchLiveCount();
        }, 400);

        return () => {
            active = false;
            clearTimeout(debounceTimer);
        };
    }, [
        searchMode,
        semanticQuery,
        selectedCategories.primary,
        selectedCategories.secondary,
        filters,
        isProgressiveVisible
    ]);

    // Keyboard navigation (Enter key) listener
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Enter') {
                if (document.activeElement?.tagName === 'TEXTAREA') {
                    if (e.shiftKey) {
                        return; // Let user insert newline with Shift + Enter
                    }
                }
                e.preventDefault();
                if (isProgressiveVisible && (liveCount === null || liveCount > 0)) {
                    triggerSearch();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [searchMode, semanticQuery, selectedCategories, liveCount, isProgressiveVisible]);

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
    }, [semanticQuery]);

    // Auto-sync search query to advanced filters dynamically (multilingual: EN, IT, ES, FR, DE)
    useEffect(() => {
        if (searchMode !== 'semantic') return;
        
        const q = semanticQuery.toLowerCase();

        // Helper to check if a word is negated in the search query within a 25-character window.
        // It checks for negations (not, non, no, etc.) and ignores them if separated by positive conjunctions (but, like, etc.).
        const isNegatedJS = (word: string, text: string) => {
            const negations = [
                'no', 'non', 'not', 'without', 'except', 'excluding',
                'senza', 'tranne', 'escluso', 'esclusi',
                'sin', 'excepto', 'excluyendo',
                'sans', 'pas', 'excepté',
                'ohne', 'nicht', 'ausser', 'kein', 'keine'
            ];
            const wordEscaped = word.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            const match = new RegExp(`\\b${wordEscaped}\\b`, 'i').exec(text);
            if (match) {
                const startIdx = match.index;
                const prefix = text.substring(Math.max(0, startIdx - 25), startIdx);
                const negMatch = new RegExp(`\\b(${negations.join('|')})\\b`, 'i').exec(prefix);
                if (negMatch) {
                    const negEndIdx = negMatch.index + negMatch[0].length;
                    const intermediate = prefix.substring(negEndIdx);
                    const positiveConjunctions = [
                        'but', 'ma', 'mais', 'sino', 'pero', 'sondern', 'aber',
                        'like', 'come', 'como', 'comme', 'wie', 'instead', 'invece',
                        'prefer', 'prefere', 'preferisco', 'preferirei', 'preferibile', 'preferibilmente',
                        'prefiero', 'preferido', 'preferible', 'preferiblemente',
                        'préfère', 'préféré', 'preferablement',
                        'bevorzuge', 'bevorzugt', 'lieber', 'favorit', 'favourite', 'favorite',
                        'piace'
                    ];
                    const hasConjunction = new RegExp(`\\b(${positiveConjunctions.join('|')})\\b`, 'i').test(intermediate);
                    if (hasConjunction) {
                        return false;
                    }
                    return true;
                }
            }
            return false;
        };

        // Helper to check if a word is associated with a soft preference (e.g. prefer, preferisco, prefiero, favori, etc.)
        const isPreferredJS = (word: string, text: string) => {
            const preferences = [
                'prefer', 'prefere', 'preferisco', 'preferirei', 'preferibile', 'preferibilmente',
                'prefiero', 'preferido', 'preferible', 'preferiblemente',
                'préfère', 'préféré', 'preferablement',
                'bevorzuge', 'bevorzugt', 'lieber', 'favorit', 'favourite', 'favorite',
                'like most', 'piace di più', 'più piace'
            ];
            const wordEscaped = word.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            const match = new RegExp(`\\b${wordEscaped}\\b`, 'i').exec(text);
            if (match) {
                const startIdx = match.index;
                const prefix = text.substring(Math.max(0, startIdx - 25), startIdx);
                return new RegExp(`\\b(${preferences.join('|')})\\b`, 'i').test(prefix);
            }
            return false;
        };
        
        // 1. OS Detection
        let detectedOs = '';
        if (/\b(windows|win)\b/i.test(q)) {
            if (!isNegatedJS('windows', q) && !isNegatedJS('win', q)) {
                detectedOs = 'windows';
            }
        } else if (/\b(mac|macos|apple|osx)\b/i.test(q)) {
            if (!isNegatedJS('mac', q) && !isNegatedJS('macos', q) && !isNegatedJS('apple', q) && !isNegatedJS('osx', q)) {
                detectedOs = 'Mac-os';
            }
        } else if (/\b(chrome|chromebook|chromeos)\b/i.test(q)) {
            if (!isNegatedJS('chrome', q) && !isNegatedJS('chromebook', q) && !isNegatedJS('chromeos', q)) {
                detectedOs = 'Chrome-os';
            }
        }
        if (filters.os !== detectedOs) {
            handleFilterChange('os', detectedOs);
        }

        // 2. RAM Detection
        const ramMatch = q.match(/\b(4|8|16|32|64)\s*(?:gb\s*ram|go\s*ram|ram|giga|go|gb)\b/i) || q.match(/\b(?:ram|mémoire|memoria|arbeitsspeicher)\s*(4|8|16|32|64)\b/i);
        let detectedRam = '';
        if (ramMatch) {
            const val = ramMatch[1];
            if (!isNegatedJS(val, q)) {
                detectedRam = val;
            }
        }
        if (filters.ram !== detectedRam) {
            handleFilterChange('ram', detectedRam);
        }

        // 3. Storage Detection
        let detectedStorage = '';
        const tbMatch = q.match(/\b(1|2)\s*(?:tb|to|tera|terabyte)\b/i);
        if (tbMatch) {
            const val = tbMatch[1];
            if (!isNegatedJS(val, q) && !isNegatedJS('tb', q) && !isNegatedJS('to', q) && !isNegatedJS('tera', q)) {
                detectedStorage = `${val}tb`;
            }
        } else {
            const storageGbMatch = q.match(/\b(128|256|512)\s*(?:gb|go|ssd|hd|giga|storage|disco|disk)\b/i);
            if (storageGbMatch) {
                const val = storageGbMatch[1];
                if (!isNegatedJS(val, q) && !isNegatedJS('gb', q) && !isNegatedJS('go', q) && !isNegatedJS('ssd', q)) {
                    detectedStorage = `${val}gb`;
                }
            }
        }
        if (filters.storage !== detectedStorage) {
            handleFilterChange('storage', detectedStorage);
        }

        // 4. Processor Family Detection
        let detectedProcessor = '';
        if (/\b(i3|core\s*i3)\b/i.test(q) && !isNegatedJS('i3', q)) detectedProcessor = 'i3';
        else if (/\b(i5|core\s*i5)\b/i.test(q) && !isNegatedJS('i5', q)) detectedProcessor = 'i5';
        else if (/\b(i7|core\s*i7)\b/i.test(q) && !isNegatedJS('i7', q)) detectedProcessor = 'i7';
        else if (/\b(i9|core\s*i9)\b/i.test(q) && !isNegatedJS('i9', q)) detectedProcessor = 'i9';
        else if (/\b(ryzen\s*3|r3)\b/i.test(q) && !isNegatedJS('ryzen3', q) && !isNegatedJS('r3', q)) detectedProcessor = 'ryzen3';
        else if (/\b(ryzen\s*5|r5)\b/i.test(q) && !isNegatedJS('ryzen5', q) && !isNegatedJS('r5', q)) detectedProcessor = 'ryzen5';
        else if (/\b(ryzen\s*7|r7)\b/i.test(q) && !isNegatedJS('ryzen7', q) && !isNegatedJS('r7', q)) detectedProcessor = 'ryzen7';
        else if (/\b(ryzen\s*9|r9)\b/i.test(q) && !isNegatedJS('ryzen9', q) && !isNegatedJS('r9', q)) detectedProcessor = 'ryzen9';

        if (filters.processor !== detectedProcessor) {
            handleFilterChange('processor', detectedProcessor);
        }

        // 5. Brand Detection
        const brands = ['acer', 'apple', 'asus', 'dell', 'gigabyte', 'hp', 'lenovo', 'lg', 'microsoft', 'msi', 'razer', 'samsung'];
        let detectedBrand = '';
        for (const b of brands) {
            if (new RegExp(`\\b${b}\\b`, 'i').test(q)) {
                if (!isNegatedJS(b, q) && !isPreferredJS(b, q)) {
                    detectedBrand = b;
                    break;
                }
            }
        }
        if (/\b(macbook|mac)\b/i.test(q)) {
            if (!isNegatedJS('macbook', q) && !isNegatedJS('mac', q) && !isPreferredJS('macbook', q) && !isPreferredJS('mac', q)) {
                detectedBrand = 'apple';
            }
        }
        if (filters.brand !== detectedBrand) {
            handleFilterChange('brand', detectedBrand);
        }

        // 6. GPU Type
        let detectedGpuType = '';
        if (/\b(dedicata|dedicated|nvidia|rtx|gtx|radeon\s*rx|dédiée|dediziert)\b/i.test(q)) {
            if (!isNegatedJS('dedicated', q) && !isNegatedJS('dedicata', q) && !isNegatedJS('nvidia', q) && !isNegatedJS('rtx', q)) {
                detectedGpuType = 'dedicated';
            }
        } else if (/\b(integrata|integrated|iris|uhd|intel\s*graphics|intégrée|integriert)\b/i.test(q)) {
            if (!isNegatedJS('integrated', q) && !isNegatedJS('integrata', q) && !isNegatedJS('iris', q) && !isNegatedJS('uhd', q)) {
                detectedGpuType = 'integrated';
            }
        }
        if (filters.gpuType !== detectedGpuType) {
            handleFilterChange('gpuType', detectedGpuType);
        }

    }, [semanticQuery, searchMode]);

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

    // Quick advanced search bypass helper
    const handleAdvancedSearchClick = (e: React.MouseEvent) => {
        e.preventDefault();
        setShowAdvancedSpecs(true);
        setTimeout(() => {
            advancedFiltersRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }, 150);
    };

    // Progressive disclosure states
    const isBudgetVisible = (searchMode === 'semantic' && semanticQuery.trim().length > 0) ||
                            (searchMode === 'classic' && selectedCategories.primary !== null) ||
                            showAdvancedSpecs;

    const isCtaVisible = (searchMode === 'semantic' && semanticQuery.trim().length >= 10) ||
                          (searchMode === 'classic' && selectedCategories.primary !== null) ||
                          showAdvancedSpecs;

    return (
        <div className="w-full max-w-xl md:max-w-3xl lg:max-w-4xl mx-auto py-8 sm:py-8 mobile:py-4 px-4 min-h-screen md:min-h-0 flex flex-col justify-start">
            <div className="flex flex-col gap-6 relative w-full">
                
                {/* Section 1 — Search mode (always visible) */}
                <div className="space-y-4">
                    <div className="text-center">
                        <h2 className="text-2xl font-semibold text-white">
                            {language === 'it' ? 'Trova il laptop perfetto' :
                             language === 'es' ? 'Encuentra el portátil perfecto' :
                             language === 'fr' ? 'Trouvez le portable parfait' :
                             language === 'de' ? 'Finde den perfekten Laptop' : 'Find the perfect laptop'}
                        </h2>
                    </div>

                    {/* Pill toggle (AI Search | Categories) */}
                    <div className="bg-[#181825]/90 p-1 rounded-full flex items-center border border-[#313244]/80 shadow-lg relative w-full h-[48px] select-none">
                        <div 
                            className={`absolute top-1 bottom-1 rounded-full bg-[#cba6f7] transition-all duration-300 ease-in-out ${
                                searchMode === 'semantic' 
                                    ? 'left-1 w-[calc(50%-6px)]' 
                                    : 'left-[calc(50%+2px)] w-[calc(50%-6px)]'
                            }`}
                        />
                        
                        <button
                            type="button"
                            onClick={() => setSearchMode('semantic')}
                            className={`flex-1 h-full z-10 font-bold text-sm transition-all duration-300 flex items-center justify-center space-x-1.5 cursor-pointer border-0 bg-transparent outline-none focus:outline-none ${
                                searchMode === 'semantic'
                                    ? 'text-[#1e1e2e]'
                                    : 'text-[#a6adc8] hover:text-[#cdd6f4]'
                            }`}
                        >
                            <Search className="w-4 h-4" />
                            <span>{language === 'it' ? 'Ricerca AI' : language === 'es' ? 'Búsqueda AI' : language === 'fr' ? 'Recherche IA' : language === 'de' ? 'KI-Suche' : 'AI Search'}</span>
                        </button>
                        
                        <button
                            type="button"
                            onClick={() => setSearchMode('classic')}
                            className={`flex-1 h-full z-10 font-bold text-sm transition-all duration-300 flex items-center justify-center space-x-1.5 cursor-pointer border-0 bg-transparent outline-none focus:outline-none ${
                                searchMode === 'classic'
                                    ? 'text-[#1e1e2e]'
                                    : 'text-[#a6adc8] hover:text-[#cdd6f4]'
                            }`}
                        >
                            <Monitor className="w-4 h-4" />
                            <span>{language === 'it' ? 'Categorie' : language === 'es' ? 'Categorías' : language === 'fr' ? 'Catégories' : language === 'de' ? 'Kategorien' : 'Categories'}</span>
                        </button>
                    </div>

                    {/* Mode dependent input */}
                    {searchMode === 'semantic' ? (
                        <div className="space-y-4">
                            <div className="grid grid-cols-[auto_1fr_auto] items-end bg-[#1e1e2e]/60 border border-[#313244]/80 focus-within:border-[#cba6f7]/80 rounded-[20px] px-4 py-3 shadow-inner focus-within:shadow-[0_0_20px_rgba(203,166,247,0.08)] transition-all duration-300 backdrop-blur-md">
                                <div className="flex-shrink-0 h-8 w-8 flex items-center justify-center text-[#cba6f7] mb-1">
                                    <Search className="w-5 h-5" />
                                </div>
                                <textarea
                                    ref={textareaRef}
                                    rows={1}
                                    maxLength={500}
                                    className="w-full min-w-0 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-[#cdd6f4] placeholder-[#a6adc8]/50 text-base resize-none overflow-hidden py-1.5 px-3 leading-normal min-h-[40px] max-h-[180px] break-words"
                                    placeholder={placeholders[language as 'it' | 'en' | 'es' | 'fr' | 'de']?.[placeholderIndex] || "Search..."}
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
                            <div className="flex justify-between items-center px-2 text-[10px] text-[#a6adc8] select-none mt-1">
                                <span className="font-extrabold">{semanticQuery.length}/500</span>
                                <span>
                                    {language === 'it' ? 'Descrivi liberamente le tue esigenze' : 
                                     language === 'en' ? 'Describe your needs freely' : 
                                     language === 'es' ? 'Describe libremente tus necesidades' : 
                                     language === 'fr' ? 'Décrivez librement vos besoins' : 
                                     'Beschreibe deine Anforderungen frei'}
                                </span>
                            </div>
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
                        <CategorySelector
                            selectedCategories={selectedCategories}
                            handleCategorySelect={handleCategorySelect}
                        />
                    )}

                    {/* Muted Advanced Search Bypass link */}
                    <div className="text-center mt-2">
                        <button
                            type="button"
                            onClick={handleAdvancedSearchClick}
                            className="text-xs text-[#a6adc8]/70 hover:text-[#cba6f7] hover:underline bg-transparent border-0 cursor-pointer select-none"
                        >
                            {t('wizard_quick_search')}
                        </button>
                    </div>
                </div>

                {/* Section 2 — Budget (progressive) */}
                <div 
                    className={`transition-all duration-300 ease-out transform ${
                        isBudgetVisible 
                            ? 'opacity-100 translate-y-0 max-h-[300px]' 
                            : 'opacity-0 translate-y-2 max-h-0 overflow-hidden pointer-events-none'
                    }`}
                >
                    {isBudgetVisible && (
                        <div className="border-t border-[#313244]/40 pt-6">
                            <BudgetSelector
                                filters={filters}
                                handleBudgetChange={handleBudgetChange}
                            />
                        </div>
                    )}
                </div>

                {/* Section 3 — Advanced filters (progressive, accordion expanded optionally) */}
                <div 
                    ref={advancedFiltersRef}
                    className={`transition-all duration-300 ease-out transform scroll-mt-6 ${
                        isBudgetVisible 
                            ? 'opacity-100 translate-y-0 max-h-[1200px]' 
                            : 'opacity-0 translate-y-2 max-h-0 overflow-hidden pointer-events-none'
                    }`}
                >
                    {isBudgetVisible && (
                        <div className="border-t border-[#313244]/40 pt-6">
                            <button
                                type="button"
                                onClick={() => setShowAdvancedSpecs(!showAdvancedSpecs)}
                                className="w-full flex items-center justify-between p-3.5 bg-[#1e1e2e]/40 hover:bg-[#1e1e2e]/75 border border-[#313244]/80 rounded-2xl text-xs sm:text-sm font-bold text-white transition-all duration-200 cursor-pointer"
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
                                    <div className="space-y-3.5 md:space-y-5 bg-[#1e1e2e]/30 border border-[#313244]/85 p-3.5 md:p-6 rounded-2xl max-h-[220px] md:max-h-[420px] overflow-y-auto pr-2 md:pr-3 scrollbar-custom border-t-white/3 border-l-white/3">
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
                                            <div className="flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleFilterChange('brand', '')}
                                                    className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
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
                                                        className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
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
                    )}
                </div>

                {/* Section 4 — Sticky Search Button / Empty Results Alert (progressive) */}
                <div 
                    className={`transition-all duration-300 ease-out transform ${
                        isCtaVisible 
                            ? 'opacity-100 translate-y-0 mt-6' 
                            : 'opacity-0 translate-y-2 pointer-events-none h-0 overflow-hidden'
                    } sticky bottom-4 left-0 right-0 w-full z-40 md:relative md:bottom-auto md:z-auto space-y-4`}
                >
                    {isCtaVisible && (
                        <>
                            {/* Inline Empty State Fallback Warning above Search Button */}
                            {liveCount === 0 && (
                                <div className="p-4 bg-[#f38ba8]/10 border border-[#f38ba8]/30 rounded-2xl text-[#f38ba8] text-xs sm:text-sm font-bold text-center w-full animate-fade-in select-none">
                                    <p>{t('empty_results_wizard')}</p>
                                    <button
                                        type="button"
                                        onClick={resetSpecs}
                                        className="mt-2 text-xs text-white underline hover:no-underline font-extrabold cursor-pointer border-0 bg-transparent"
                                    >
                                        {t('resetFilters')}
                                    </button>
                                </div>
                            )}

                            <button
                                onClick={triggerSearch}
                                disabled={loading || liveCount === 0}
                                type="button"
                                className="w-full py-3 rounded-xl font-bold text-base flex items-center justify-center space-x-2 bg-[#cba6f7] text-[#1e1e2e] hover:brightness-110 border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-lg shadow-[#cba6f7]/25"
                            >
                                <Search className="w-5 h-5" />
                                <span>
                                    {isCounting ? (
                                        language === 'it' ? 'Calcolo...' :
                                        language === 'en' ? 'Calculating...' :
                                        language === 'es' ? 'Calculando...' :
                                        language === 'fr' ? 'Calcul...' : 'Berechnen...'
                                    ) : liveCount !== null ? (
                                        language === 'it' ? `Trova ${liveCount} portatili →` :
                                        language === 'en' ? `Find ${liveCount} laptops →` :
                                        language === 'es' ? `Buscar ${liveCount} portátiles →` :
                                        language === 'fr' ? `Trouver ${liveCount} ordinateurs →` : `${liveCount} Laptops finden →`
                                    ) : (
                                        t('findLaptop')
                                    )}
                                </span>
                            </button>
                        </>
                    )}
                </div>

            </div>
        </div>
    );
};

export default GuidedFinderWizard;
