import type React from 'react';
import { ChevronDown } from 'lucide-react';
import { getDisplayValue } from '../../lib/displayMaps';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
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

interface FilterSelectProps {
    label: string;
    anyLabel: string;
    value: string;
    options: { value: string; label: string }[];
    onSelect: (value: string) => void;
}

/** Radix reserves the empty string, so "no filter" needs a value of its own */
const ANY = 'any';

const FilterSelect = ({ label, anyLabel, value, options, onSelect }: FilterSelectProps) => {
    // Values read from the written request may differ in case or not be listed at all
    const known = options.find(option => option.value.toLowerCase() === value.toLowerCase());
    const choices = value && !known ? [...options, { value, label: value }] : options;

    return (
        <label className="min-w-0 space-y-1 text-sm">
            <span className="block text-muted-foreground">{label}</span>
            <Select value={known?.value ?? (value || ANY)} onValueChange={next => onSelect(next === ANY ? '' : next)}>
                <SelectTrigger
                    aria-label={label}
                    className={`w-full [&>span]:truncate ${value ? 'border-foreground font-semibold' : ''}`}
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                    <SelectItem value={ANY}>{anyLabel}</SelectItem>
                    {choices.map(option => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </label>
    );
};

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

    const selects: (Pick<FilterSelectProps, 'label' | 'options'> & { key: Exclude<keyof WizardFilters, 'budget'> })[] = [
        {
            key: 'os',
            label: t('osLabel'),
            options: osOptions.map(option => ({ value: option.value, label: getDisplayValue('os', option.value, t) }))
        },
        {
            key: 'ram',
            label: 'RAM',
            options: ramOptions.map(option => ({ value: option.value.toString(), label: option.label }))
        },
        { key: 'storage', label: t('storage'), options: storageOptions },
        { key: 'processor', label: t('processorLabel'), options: processorOptions },
        { key: 'gpuType', label: 'GPU', options: translated(gpuTypeOptions) },
        { key: 'graphics', label: t('graphicsLabel'), options: graphicsOptions },
        { key: 'screenSize', label: t('screen'), options: translated(screenSizeOptions) },
        { key: 'feature', label: t('specialFeaturesLabel'), options: translated(featureOptions) },
        { key: 'brand', label: t('brandLabel'), options: brandOptions }
    ];

    const activeCount = selects.filter(({ key }) => filters[key]).length;

    return (
        <div ref={advancedFiltersRef} className="border-t">
            <div className="flex items-center justify-between gap-4">
                <button
                    type="button"
                    aria-expanded={showAdvancedSpecs}
                    onClick={() => setShowAdvancedSpecs(!showAdvancedSpecs)}
                    className="flex flex-1 items-center gap-2 py-3.5 text-left font-semibold transition-colors hover:text-primary"
                >
                    {t('advancedFilters')}{activeCount > 0 && ` (${activeCount})`}
                    <ChevronDown className={`size-4 transition-transform duration-200 ${showAdvancedSpecs ? 'rotate-180' : ''}`} />
                </button>
                {hasActiveSpecs && (
                    <Button variant="link" size="inline" onClick={resetSpecs}>
                        {t('resetFilters')}
                    </Button>
                )}
            </div>

            {showAdvancedSpecs && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 pb-5 animate-in fade-in duration-200 md:grid-cols-3 lg:grid-cols-5">
                    {selects.map(({ key, label, options }) => (
                        <FilterSelect
                            key={key}
                            label={label}
                            options={options}
                            anyLabel={t('anyOption')}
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
