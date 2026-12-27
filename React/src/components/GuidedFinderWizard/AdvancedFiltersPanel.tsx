import type React from 'react';
import { ChevronDown } from 'lucide-react';
import { getDisplayValue } from '../../lib/displayMaps';
import { Button } from '../ui/button';
import { Chip } from '../ui/chip';
import type { FilterOption, NumericFilterOption, WizardFilters } from './types';

interface AdvancedFiltersPanelProps {
    t: (key: string) => string;
    isVisible: boolean;
    showAdvancedSpecs: boolean;
    setShowAdvancedSpecs: (show: boolean) => void;
    advancedFiltersRef: React.RefObject<HTMLDivElement | null>;
    filters: WizardFilters;
    handleFilterChange: (filterType: string, value: string) => void;
    hasActiveSpecs: boolean;
    resetSpecs: () => void;
    osOptions: FilterOption[];
    ramOptions: NumericFilterOption[];
    storageOptions: FilterOption[];
    processorOptions: FilterOption[];
    graphicsOptions: FilterOption[];
    brandOptions: FilterOption[];
    gpuTypeOptions: FilterOption[];
    screenSizeOptions: FilterOption[];
    featureOptions: FilterOption[];
}

interface FilterRowProps {
    label: string;
    anyLabel: string;
    value: string;
    options: { value: string; label: string }[];
    onSelect: (value: string) => void;
}

/** One filter: an "any" option followed by its values. */
const FilterRow = ({ label, anyLabel, value, options, onSelect }: FilterRowProps) => (
    <div role="group" aria-label={label} className="grid gap-2 py-4 md:grid-cols-[9rem_1fr] md:gap-6">
        <span className="text-sm font-semibold md:pt-2">{label}</span>
        <div className="flex flex-wrap gap-2">
            <Chip selected={value === ''} onClick={() => onSelect('')}>{anyLabel}</Chip>
            {options.map(option => (
                <Chip key={option.value} selected={value === option.value} onClick={() => onSelect(option.value)}>
                    {option.label}
                </Chip>
            ))}
        </div>
    </div>
);

const AdvancedFiltersPanel = ({
    t,
    isVisible,
    showAdvancedSpecs,
    setShowAdvancedSpecs,
    advancedFiltersRef,
    filters,
    handleFilterChange,
    hasActiveSpecs,
    resetSpecs,
    osOptions,
    ramOptions,
    storageOptions,
    processorOptions,
    graphicsOptions,
    brandOptions,
    gpuTypeOptions,
    screenSizeOptions,
    featureOptions
}: AdvancedFiltersPanelProps) => {
    if (!isVisible) return null;

    const translated = (options: FilterOption[]) =>
        options.map(option => ({ value: option.value, label: t(option.label) }));

    const rows: (Omit<FilterRowProps, 'value' | 'onSelect'> & { key: Exclude<keyof WizardFilters, 'budget'> })[] = [
        {
            key: 'os',
            label: t('osLabel'),
            anyLabel: t('osAll'),
            options: osOptions.map(option => ({ value: option.value, label: getDisplayValue('os', option.value, t) }))
        },
        {
            key: 'ram',
            label: 'RAM',
            anyLabel: t('ramAll'),
            options: ramOptions.map(option => ({ value: option.value.toString(), label: option.label }))
        },
        { key: 'storage', label: t('storage'), anyLabel: t('storageAll'), options: storageOptions },
        { key: 'processor', label: t('processorLabel'), anyLabel: t('processorAll'), options: processorOptions },
        { key: 'gpuType', label: 'GPU', anyLabel: t('gpuAll'), options: translated(gpuTypeOptions) },
        { key: 'graphics', label: t('graphicsLabel'), anyLabel: t('gpuAll'), options: graphicsOptions },
        { key: 'screenSize', label: t('screen'), anyLabel: t('screenSizeAll'), options: translated(screenSizeOptions) },
        { key: 'feature', label: t('specialFeaturesLabel'), anyLabel: t('specialFeaturesAll'), options: translated(featureOptions) },
        { key: 'brand', label: t('brandLabel'), anyLabel: t('brandAll'), options: brandOptions }
    ];

    return (
        <div ref={advancedFiltersRef} className="scroll-mt-20 border-y">
            <div className="flex items-center justify-between gap-4">
                <button
                    type="button"
                    aria-expanded={showAdvancedSpecs}
                    onClick={() => setShowAdvancedSpecs(!showAdvancedSpecs)}
                    className="flex flex-1 items-center gap-2 py-4 text-left font-semibold transition-colors hover:text-primary"
                >
                    {t('advancedFilters')}
                    <ChevronDown className={`size-4 transition-transform duration-200 ${showAdvancedSpecs ? 'rotate-180' : ''}`} />
                </button>
                {hasActiveSpecs && (
                    <Button variant="link" size="inline" onClick={resetSpecs}>
                        {t('resetFilters')}
                    </Button>
                )}
            </div>

            {showAdvancedSpecs && (
                <div className="divide-y border-t animate-in fade-in duration-200">
                    {rows.map(({ key, ...row }) => (
                        <FilterRow
                            key={key}
                            {...row}
                            value={filters[key] ?? ''}
                            onSelect={value => handleFilterChange(key, value)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default AdvancedFiltersPanel;
