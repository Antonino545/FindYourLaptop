import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { Laptop } from '../types/Laptop';
import { fetchLaptops, fetchLaptopsSemantic, filterLaptopsByAdvanced, filterLaptopsByBudget } from '../utils/laptopApi';
import BudgetSelector from './BudgetSelector';
import AdvancedFiltersPanel from './GuidedFinderWizard/AdvancedFiltersPanel';
import SearchCta from './GuidedFinderWizard/SearchCta';
import SearchModeSection from './GuidedFinderWizard/SearchModeSection';
import { detectSemanticFilters, getDetectedTags, detectBudgetFilter, stripBudgetFromQuery, stripFilterFromQuery } from './GuidedFinderWizard/semanticQuery';
import type { GuidedFinderWizardProps } from './GuidedFinderWizard/types';
import { getDisplayValue } from '../lib/displayMaps';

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
    hasSearched = false,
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
    const [showAdvancedSpecs, setShowAdvancedSpecs] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const advancedFiltersRef = useRef<HTMLDivElement>(null);
    const [placeholderIndex, setPlaceholderIndex] = useState(0);
    const [liveCount, setLiveCount] = useState<number | null>(null);
    const [isCounting, setIsCounting] = useState(false);

    const [removedTagIds, setRemovedTagIds] = useState<string[]>([]);
    const [manuallyAddedTags, setManuallyAddedTags] = useState<Array<{ id: string; label: string; emoji: string }>>([]);

    useEffect(() => {
        if (!semanticQuery.trim()) {
            setRemovedTagIds([]);
            setManuallyAddedTags([]);
        }
    }, [semanticQuery]);

    // Parse detected tags dynamically
    const detectedTagsRaw = getDetectedTags(semanticQuery);
    const parsedDetectedTags = detectedTagsRaw.map(tag => {
        const match = tag.label.match(/^([^\p{L}\p{N}\s]+)\s+(.+)$/u);
        const emoji = match ? match[1] : '';
        const label = match ? match[2] : tag.label;
        const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return { id, label, emoji };
    });

    const activeTags = [
        ...parsedDetectedTags.filter(tag => !removedTagIds.includes(tag.id)),
        ...manuallyAddedTags
    ].filter((tag, index, self) => self.findIndex(t => t.id === tag.id) === index);

    const handleRemoveTag = (tagId: string) => {
        setRemovedTagIds(prev => [...prev, tagId]);
        setManuallyAddedTags(prev => prev.filter(t => t.id !== tagId));
    };

    const handleAddTag = (tag: { id: string; label: string; emoji: string }) => {
        setRemovedTagIds(prev => prev.filter(id => id !== tag.id));
        setManuallyAddedTags(prev => [...prev, tag]);
    };

    const handleSearchSubmit = () => {
        const btn = document.getElementById('find-laptop-button');
        if (btn) {
            btn.setAttribute('data-active-tags', JSON.stringify(activeTags.map(t => t.label)));
        }
        if (textareaRef.current) {
            textareaRef.current.blur();
        }
        triggerSearch();
    };

    const filterLabel = (filterType: string, value: string) => {
        if (filterType === 'budgetMax') return `Max Budget: ${value}€`;
        if (filterType === 'os') return getDisplayValue('os', value, t);
        if (filterType === 'ram') return `${value}GB RAM`;
        if (filterType === 'storage') return value.toUpperCase();
        if (filterType === 'processor') return value.replace('ryzen', 'Ryzen ').replace(/^i/, 'Intel i');
        if (filterType === 'gpuType') return value === 'dedicated' ? 'Dedicated GPU' : 'Integrated GPU';
        return value.charAt(0).toUpperCase() + value.slice(1);
    };

    const activeFilters = [
        ...Object.entries({
            os: filters.os,
            ram: filters.ram,
            storage: filters.storage,
            processor: filters.processor,
            brand: filters.brand,
            gpuType: filters.gpuType
        })
        .filter(([, value]) => value)
        .map(([type, value]) => ({
            type,
            value,
            label: filterLabel(type, value)
        })),
        ...(filters.budget.max < 3000 ? [{
            type: 'budgetMax',
            value: filters.budget.max.toString(),
            label: `Max Budget: ${filters.budget.max}€`
        }] : [])
    ];

    const handleRemoveFilter = (filterType: string, value: string) => {
        if (filterType === 'budgetMax') {
            handleBudgetChange('max', '3000');
            const newQuery = stripBudgetFromQuery(semanticQuery);
            setSemanticQuery(newQuery);
        } else {
            handleFilterChange(filterType, '');
            const newQuery = stripFilterFromQuery(semanticQuery, filterType, value);
            setSemanticQuery(newQuery);
        }
    };

    const isIntentValid = searchMode === 'semantic'
        ? semanticQuery.trim().length > 0
        : selectedCategories.primary !== null;
    const isProgressiveVisible = isIntentValid || showAdvancedSpecs;
    const isBudgetVisible = (searchMode === 'semantic' && semanticQuery.trim().length > 0)
        || (searchMode === 'classic' && selectedCategories.primary !== null)
        || showAdvancedSpecs;
    const isCtaVisible = (searchMode === 'semantic' && semanticQuery.trim().length >= 10)
        || (searchMode === 'classic' && selectedCategories.primary !== null)
        || showAdvancedSpecs;

    useEffect(() => {
        if (searchMode !== 'semantic') return;

        const interval = setInterval(() => {
            setPlaceholderIndex((previous) => (previous + 1) % 3);
        }, 3000);

        return () => clearInterval(interval);
    }, [searchMode]);

    useEffect(() => {
        if (!isProgressiveVisible) {
            setLiveCount(null);
            return;
        }

        let active = true;
        const fetchLiveCount = async () => {
            setIsCounting(true);
            try {
                let laptops: Laptop[] = [];

                if (searchMode === 'semantic') {
                    const finalQuery = semanticQuery.trim() || 'laptop';
                    laptops = await fetchLaptopsSemantic(finalQuery, filters, activeTags.map(t => t.label));
                    laptops = filterLaptopsByAdvanced(laptops, filters);
                } else if (selectedCategories.primary) {
                    laptops = await fetchLaptops(selectedCategories.primary, selectedCategories.secondary);
                    laptops = filterLaptopsByBudget(laptops, filters.budget);
                    laptops = filterLaptopsByAdvanced(laptops, filters);
                }

                if (active) {
                    setLiveCount(laptops.length);
                }
            } catch (err) {
                console.error('Error fetching live count:', err);
                if (active) {
                    setLiveCount(null);
                }
            } finally {
                if (active) {
                    setIsCounting(false);
                }
            }
        };

        const debounceTimer = setTimeout(fetchLiveCount, 400);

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
        isProgressiveVisible,
        removedTagIds,
        manuallyAddedTags
    ]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Enter') return;

            if (document.activeElement?.tagName === 'TEXTAREA' && event.shiftKey) {
                return;
            }

            event.preventDefault();
            if (isProgressiveVisible && (liveCount === null || liveCount > 0)) {
                handleSearchSubmit();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isProgressiveVisible, liveCount, handleSearchSubmit]);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        if (!semanticQuery) {
            textarea.style.height = '40px';
            textarea.style.overflowY = 'hidden';
            return;
        }

        textarea.style.height = 'auto';
        const scrollHeight = textarea.scrollHeight;
        const nextHeight = scrollHeight <= 44 ? 40 : Math.min(scrollHeight + 4, 180);
        textarea.style.height = `${nextHeight}px`;

        if (scrollHeight > 180) {
            textarea.style.overflowY = 'auto';
            textarea.scrollTop = textarea.scrollHeight;
        } else {
            textarea.style.overflowY = 'hidden';
        }
    }, [semanticQuery]);

    useEffect(() => {
        if (searchMode !== 'semantic') return;

        const detectedFilters = detectSemanticFilters(semanticQuery);
        for (const [filterType, value] of Object.entries(detectedFilters)) {
            if (filters[filterType as keyof typeof detectedFilters] !== value) {
                handleFilterChange(filterType, value);
            }
        }

        const detectedBudget = detectBudgetFilter(semanticQuery);
        if (detectedBudget !== null && detectedBudget !== filters.budget.max) {
            handleBudgetChange('max', detectedBudget.toString());
        } else if (detectedBudget === null && !semanticQuery.trim() && filters.budget.max !== 3000) {
            handleBudgetChange('max', '3000');
        }
    }, [
        semanticQuery,
        searchMode,
        filters.os,
        filters.ram,
        filters.storage,
        filters.processor,
        filters.brand,
        filters.gpuType,
        filters.budget.max,
        handleFilterChange,
        handleBudgetChange
    ]);

    useEffect(() => {
        if (!showAdvancedSpecs || !advancedFiltersRef.current) return;

        const timer = setTimeout(() => {
            advancedFiltersRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }, 150);

        return () => clearTimeout(timer);
    }, [showAdvancedSpecs]);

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

    const handleSelectSuggestion = (query: string) => {
        setRemovedTagIds([]);
        setManuallyAddedTags([]);
        handleFilterChange('os', '');
        handleFilterChange('ram', '');
        handleFilterChange('storage', '');
        handleFilterChange('processor', '');
        handleFilterChange('brand', '');
        handleFilterChange('gpuType', '');
        handleFilterChange('screenSize', '');
        handleFilterChange('feature', '');
        handleFilterChange('store', '');
        handleBudgetChange('min', '1');
        handleBudgetChange('max', '3000');
        setSemanticQuery(query);
        setTimeout(() => {
            handleSearchSubmit();
        }, 50);
    };

    const hasActiveSpecs = filters.os !== ''
        || filters.ram !== ''
        || filters.storage !== ''
        || filters.processor !== ''
        || filters.brand !== ''
        || filters.gpuType !== ''
        || filters.screenSize !== ''
        || filters.feature !== ''
        || filters.store !== '';



    return (
        <div className="w-full max-w-xl md:max-w-3xl lg:max-w-4xl mx-auto py-8 sm:py-8 mobile:py-4 px-4 min-h-screen md:min-h-0 flex flex-col justify-start">
            <div className="flex flex-col gap-6 relative w-full">
                <SearchModeSection
                    language={language}
                    t={t}
                    searchMode={searchMode}
                    setSearchMode={setSearchMode}
                    semanticQuery={semanticQuery}
                    setSemanticQuery={setSemanticQuery}
                    placeholderIndex={placeholderIndex}
                    textareaRef={textareaRef}
                    selectedCategories={selectedCategories}
                    handleCategorySelect={handleCategorySelect}
                    detectedTags={activeTags}
                    onRemoveTag={handleRemoveTag}
                    onAddTag={handleAddTag}
                    onSubmit={handleSearchSubmit}
                    activeFilters={activeFilters}
                    onRemoveFilter={handleRemoveFilter}
                    onSelectSuggestion={handleSelectSuggestion}
                />

                <div
                    className={`transition-all duration-300 ease-out transform ${
                        isBudgetVisible
                            ? 'opacity-100 translate-y-0 max-h-[300px] mt-6'
                            : 'opacity-0 translate-y-2 max-h-0 overflow-hidden pointer-events-none mt-0'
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

                <AdvancedFiltersPanel
                    t={t}
                    isVisible={isBudgetVisible}
                    showAdvancedSpecs={showAdvancedSpecs}
                    setShowAdvancedSpecs={setShowAdvancedSpecs}
                    advancedFiltersRef={advancedFiltersRef}
                    filters={filters}
                    handleFilterChange={handleFilterChange}
                    hasActiveSpecs={hasActiveSpecs}
                    resetSpecs={resetSpecs}
                    osOptions={osOptions}
                    ramOptions={ramOptions}
                    storageOptions={storageOptions}
                    processorOptions={processorOptions}
                    graphicsOptions={graphicsOptions}
                    brandOptions={brandOptions}
                    gpuTypeOptions={gpuTypeOptions}
                    screenSizeOptions={screenSizeOptions}
                    featureOptions={featureOptions}
                />

                <SearchCta
                    t={t}
                    language={language}
                    isVisible={isCtaVisible}
                    liveCount={liveCount}
                    isCounting={isCounting}
                    loading={loading}
                    resetSpecs={resetSpecs}
                    triggerSearch={handleSearchSubmit}
                    hasSearched={hasSearched}
                />
            </div>
        </div>
    );
};

export default GuidedFinderWizard;
