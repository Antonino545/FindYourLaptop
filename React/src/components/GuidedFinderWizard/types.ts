export type SearchMode = 'classic' | 'semantic';

export type SupportedLanguage = 'it' | 'en' | 'es' | 'fr' | 'de';

export interface SelectedCategories {
    primary: string | null;
    secondary: string | null;
}

export interface WizardFilters {
    os: string;
    ram: string;
    storage: string;
    processor: string;
    graphics: string;
    brand: string;
    gpuType: string;
    screenSize: string;
    feature: string;
    store?: string;
    budget: { min: number; max: number; tierFrom?: number };
}

export interface FilterOption {
    value: string;
    label: string;
}

export interface NumericFilterOption {
    value: number;
    label: string;
}

export interface DetectedTag {
    label: string;
    color: string;
}

export interface RecommendationInfo {
    title: string;
    desc: string;
    type: 'gaming' | 'workstation' | 'creative' | null;
}

export interface GuidedFinderWizardProps {
    selectedCategories: SelectedCategories;
    handleCategorySelect: (categoryId: string) => void;
    filters: WizardFilters;
    handleFilterChange: (filterType: string, value: string) => void;
    handleBudgetChange: (type: string, value: string) => void;
    semanticQuery: string;
    setSemanticQuery: (query: string) => void;
    searchMode: SearchMode;
    setSearchMode: (mode: SearchMode) => void;
    triggerSearch: () => void;
    loading: boolean;
    hasSearched?: boolean;
    osOptions: FilterOption[];
    ramOptions: NumericFilterOption[];
    storageOptions: FilterOption[];
    processorOptions: FilterOption[];
    graphicsOptions: FilterOption[];
    brandOptions: FilterOption[];
    gpuTypeOptions: FilterOption[];
    screenSizeOptions: FilterOption[];
    featureOptions: FilterOption[];
    storeOptions?: FilterOption[];
}
