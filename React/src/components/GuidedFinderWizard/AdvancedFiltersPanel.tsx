import type React from 'react';
import type { LucideIcon } from 'lucide-react';
import { ChevronDown, Cpu, HardDrive, Laptop, Monitor, Sliders, Tag, Trash2, Zap } from 'lucide-react';
import { getDisplayValue } from '../../lib/displayMaps';
import type { FilterOption, NumericFilterOption, WizardFilters } from './types';

interface FilterColor {
    active: string;
    inactive: string;
}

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

const colors = {
    os: {
        active: 'bg-[#cba6f7] text-[#1e1e2e] border-[#cba6f7] shadow-[0_0_10px_rgba(203,166,247,0.25)] scale-105 font-extrabold',
        inactive: 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#cba6f7]/50 hover:bg-[#313244]/80'
    },
    ram: {
        active: 'bg-[#a6e3a1] text-[#1e1e2e] border-[#a6e3a1] shadow-[0_0_10px_rgba(166,227,161,0.25)] scale-105 font-extrabold',
        inactive: 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#a6e3a1]/50 hover:bg-[#313244]/80'
    },
    storage: {
        active: 'bg-[#f5c2e7] text-[#1e1e2e] border-[#f5c2e7] shadow-[0_0_10px_rgba(245,194,231,0.25)] scale-105 font-extrabold',
        inactive: 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#f5c2e7]/50 hover:bg-[#313244]/80'
    },
    processor: {
        active: 'bg-[#f9e2af] text-[#1e1e2e] border-[#f9e2af] shadow-[0_0_10px_rgba(249,226,175,0.25)] scale-105 font-extrabold',
        inactive: 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#f9e2af]/50 hover:bg-[#313244]/80'
    },
    gpuType: {
        active: 'bg-[#89b4fa] text-[#1e1e2e] border-[#89b4fa] shadow-[0_0_10px_rgba(137,180,250,0.25)] scale-105 font-extrabold',
        inactive: 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#89b4fa]/50 hover:bg-[#313244]/80'
    },
    graphics: {
        active: 'bg-[#fab387] text-[#1e1e2e] border-[#fab387] shadow-[0_0_10px_rgba(250,179,135,0.25)] scale-105 font-extrabold',
        inactive: 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#fab387]/50 hover:bg-[#313244]/80'
    },
    screen: {
        active: 'bg-[#89dceb] text-[#1e1e2e] border-[#89dceb] shadow-[0_0_10px_rgba(137,220,235,0.25)] scale-105 font-extrabold',
        inactive: 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#89dceb]/50 hover:bg-[#313244]/80'
    },
    brand: {
        active: 'bg-[#b4befe] text-[#1e1e2e] border-[#b4befe] shadow-[0_0_10px_rgba(180,190,254,0.25)] scale-105 font-extrabold',
        inactive: 'bg-[#313244]/40 border-[#45475a]/45 text-[#cdd6f4] hover:border-[#b4befe]/50 hover:bg-[#313244]/80'
    }
} satisfies Record<string, FilterColor>;

interface OptionButtonProps {
    isActive: boolean;
    color: FilterColor;
    onClick: () => void;
    children: React.ReactNode;
}

const OptionButton = ({ isActive, color, onClick, children }: OptionButtonProps) => (
    <button
        type="button"
        onClick={onClick}
        className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-200 cursor-pointer ${
            isActive ? color.active : color.inactive
        }`}
    >
        {children}
    </button>
);

interface FilterRowProps {
    icon: LucideIcon;
    iconClassName: string;
    label: string;
    children: React.ReactNode;
    isLast?: boolean;
}

const FilterRow = ({ icon: Icon, iconClassName, label, children, isLast = false }: FilterRowProps) => (
    <div className={`grid grid-cols-1 md:grid-cols-[160px_1fr] items-start gap-1.5 md:gap-4 ${isLast ? 'pb-2' : 'pb-3 md:pb-4 border-b border-[#313244]/40'}`}>
        <div className={`flex items-center gap-2 font-bold text-xs uppercase tracking-wider md:pt-2 select-none ${iconClassName}`}>
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
    </div>
);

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

    let width = 'w-3.5';
    let height = 'h-2';
    if (value === 'compact') {
        width = 'w-3';
        height = 'h-1.8';
    } else if (value === 'large') {
        width = 'w-4';
        height = 'h-2.5';
    } else if (value === 'huge') {
        width = 'w-4.5';
        height = 'h-3';
    }

    return (
        <div className="flex flex-col items-center justify-center shrink-0 select-none">
            <div className={`border rounded-[2px] ${width} ${height} ${colorClass} transition-all duration-300 relative overflow-hidden`}>
                {isActive && <div className="absolute top-0 left-0 w-full h-full bg-white/20 skew-x-12 translate-x-1" />}
            </div>
            <div className={`h-[1px] w-[calc(100%+4px)] border-b rounded-full ${hingeColor} mt-0.5`} />
        </div>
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
}: AdvancedFiltersPanelProps) => (
    <div
        ref={advancedFiltersRef}
        className={`transition-all duration-300 ease-out transform scroll-mt-6 ${
            isVisible
                ? 'opacity-100 translate-y-0 max-h-[1200px]'
                : 'opacity-0 translate-y-2 max-h-0 overflow-hidden pointer-events-none'
        }`}
    >
        {isVisible && (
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
                        <div className="space-y-3.5 md:space-y-5 bg-[#1e1e2e]/30 border border-[#313244]/85 p-3.5 md:p-6 rounded-2xl max-h-[220px] md:max-h-[420px] overflow-y-auto pr-2 md:pr-3 scrollbar-custom border-t-white/3 border-l-white/3">
                            <FilterRow icon={Laptop} iconClassName="text-[#cba6f7]" label={t('osLabel')}>
                                <OptionButton isActive={filters.os === ''} color={colors.os} onClick={() => handleFilterChange('os', '')}>
                                    {t('osAll')}
                                </OptionButton>
                                {osOptions.map((option) => (
                                    <OptionButton key={option.value} isActive={filters.os === option.value} color={colors.os} onClick={() => handleFilterChange('os', option.value)}>
                                        {getDisplayValue('os', option.value, t)}
                                    </OptionButton>
                                ))}
                            </FilterRow>

                            <FilterRow icon={Zap} iconClassName="text-[#a6e3a1]" label="RAM">
                                <OptionButton isActive={filters.ram === ''} color={colors.ram} onClick={() => handleFilterChange('ram', '')}>
                                    {t('ramAll')}
                                </OptionButton>
                                {ramOptions.map((option) => (
                                    <OptionButton key={option.value} isActive={filters.ram === option.value.toString()} color={colors.ram} onClick={() => handleFilterChange('ram', option.value.toString())}>
                                        {option.label}
                                    </OptionButton>
                                ))}
                            </FilterRow>

                            <FilterRow icon={HardDrive} iconClassName="text-[#f5c2e7]" label={t('storage')}>
                                <OptionButton isActive={filters.storage === ''} color={colors.storage} onClick={() => handleFilterChange('storage', '')}>
                                    {t('storageAll')}
                                </OptionButton>
                                {storageOptions.map((option) => (
                                    <OptionButton key={option.value} isActive={filters.storage === option.value} color={colors.storage} onClick={() => handleFilterChange('storage', option.value)}>
                                        {option.label}
                                    </OptionButton>
                                ))}
                            </FilterRow>

                            <FilterRow icon={Cpu} iconClassName="text-[#f9e2af]" label={t('processorLabel')}>
                                <OptionButton isActive={filters.processor === ''} color={colors.processor} onClick={() => handleFilterChange('processor', '')}>
                                    {t('processorAll') || 'Tutti'}
                                </OptionButton>
                                {processorOptions.map((option) => (
                                    <OptionButton key={option.value} isActive={filters.processor === option.value} color={colors.processor} onClick={() => handleFilterChange('processor', option.value)}>
                                        {option.label}
                                    </OptionButton>
                                ))}
                            </FilterRow>

                            <FilterRow icon={Cpu} iconClassName="text-[#89b4fa]" label="GPU">
                                <OptionButton isActive={filters.gpuType === ''} color={colors.gpuType} onClick={() => handleFilterChange('gpuType', '')}>
                                    {t('gpuAll')}
                                </OptionButton>
                                {gpuTypeOptions.map((option) => (
                                    <OptionButton key={option.value} isActive={filters.gpuType === option.value} color={colors.gpuType} onClick={() => handleFilterChange('gpuType', option.value)}>
                                        {t(option.label)}
                                    </OptionButton>
                                ))}
                            </FilterRow>

                            <FilterRow icon={Sliders} iconClassName="text-[#fab387]" label={t('graphicsLabel') || 'Brand GPU'}>
                                <OptionButton isActive={filters.graphics === ''} color={colors.graphics} onClick={() => handleFilterChange('graphics', '')}>
                                    {t('gpuAll') || 'Qualsiasi GPU'}
                                </OptionButton>
                                {graphicsOptions.map((option) => (
                                    <OptionButton key={option.value} isActive={filters.graphics === option.value} color={colors.graphics} onClick={() => handleFilterChange('graphics', option.value)}>
                                        {option.label}
                                    </OptionButton>
                                ))}
                            </FilterRow>

                            <FilterRow icon={Monitor} iconClassName="text-[#89dceb]" label={t('screen')}>
                                <OptionButton isActive={filters.screenSize === ''} color={colors.screen} onClick={() => handleFilterChange('screenSize', '')}>
                                    <div className="flex items-center gap-1.5">
                                        {renderScreenSizeIcon('', filters.screenSize === '')}
                                        <span>{t('screenSizeAll')}</span>
                                    </div>
                                </OptionButton>
                                {screenSizeOptions.map((option) => (
                                    <OptionButton key={option.value} isActive={filters.screenSize === option.value} color={colors.screen} onClick={() => handleFilterChange('screenSize', option.value)}>
                                        <div className="flex items-center gap-1.5">
                                            {renderScreenSizeIcon(option.value, filters.screenSize === option.value)}
                                            <span>{t(option.label)}</span>
                                        </div>
                                    </OptionButton>
                                ))}
                            </FilterRow>

                            <FilterRow icon={Sliders} iconClassName="text-[#fab387]" label={t('specialFeaturesLabel')}>
                                <OptionButton isActive={filters.feature === ''} color={colors.graphics} onClick={() => handleFilterChange('feature', '')}>
                                    {t('specialFeaturesAll')}
                                </OptionButton>
                                {featureOptions.map((option) => (
                                    <OptionButton key={option.value} isActive={filters.feature === option.value} color={colors.graphics} onClick={() => handleFilterChange('feature', option.value)}>
                                        {t(option.label)}
                                    </OptionButton>
                                ))}
                            </FilterRow>

                            <FilterRow icon={Tag} iconClassName="text-[#b4befe]" label={t('brandLabel')} isLast>
                                <OptionButton isActive={filters.brand === ''} color={colors.brand} onClick={() => handleFilterChange('brand', '')}>
                                    {t('brandAll')}
                                </OptionButton>
                                {brandOptions.map((option) => (
                                    <OptionButton key={option.value} isActive={filters.brand === option.value} color={colors.brand} onClick={() => handleFilterChange('brand', option.value)}>
                                        {option.label}
                                    </OptionButton>
                                ))}
                            </FilterRow>
                        </div>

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
);

export default AdvancedFiltersPanel;
