import type { FC } from 'react';
import { Filter, ChevronDown, Smartphone, Cpu, HardDrive, Building } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getDisplayValue } from '../lib/displayMaps';

export interface AdvancedFiltersProps {
    showFilters: boolean;
    setShowFilters: (show: boolean) => void;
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
    osOptions: { value: string; label: string }[];
    ramOptions: { value: number; label: string }[];
    storageOptions: { value: string; label: string }[];
    processorOptions: { value: string; label: string }[];
    brandOptions: { value: string; label: string }[];
    gpuTypeOptions: { value: string; label: string }[];
    screenSizeOptions: { value: string; label: string }[];
    featureOptions: { value: string; label: string }[];
    storeOptions: { value: string; label: string }[];
}

const AdvancedFilters: FC<AdvancedFiltersProps> = ({
    showFilters,
    setShowFilters,
    filters,
    handleFilterChange,
    osOptions,
    ramOptions,
    storageOptions,
    processorOptions,
    brandOptions,
    gpuTypeOptions,
    screenSizeOptions,
    featureOptions,
    storeOptions
}) => {
    const { t } = useLanguage();
    
    const hasActiveFilters = 
        filters.os !== '' || 
        filters.ram !== '' || 
        filters.storage !== '' || 
        filters.processor !== '' || 
        filters.brand !== '' ||
        filters.gpuType !== '' ||
        filters.screenSize !== '' ||
        filters.feature !== '' ||
        filters.store !== '';
    
    const handleResetFilters = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent toggling the panel expansion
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

    return (
        <div className="mb-8 sm:mb-12">
            <div className="bg-[#181825] rounded-2xl p-5 border border-[#313244] shadow-lg">
                <div
                    className="flex items-center justify-between cursor-pointer select-none"
                    onClick={() => setShowFilters(!showFilters)}
                >
                    <div className="flex items-center space-x-2.5">
                        <Filter className="w-5 h-5 sm:w-6 sm:h-6 text-[#cba6f7]" />
                        <h2 className="text-xl sm:text-2xl font-bold text-[#cba6f7]">
                            {t('advancedFilters')}
                        </h2>
                        {hasActiveFilters && (
                            <span className="text-[10px] bg-[#cba6f7]/20 text-[#cba6f7] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                                {t('active')}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center space-x-3">
                        {hasActiveFilters && (
                            <button
                                onClick={handleResetFilters}
                                className="text-xs font-bold text-[#f38ba8] hover:underline focus:outline-none cursor-pointer"
                                type="button"
                            >
                                {t('resetFilters')}
                            </button>
                        )}
                        <ChevronDown className={`w-5 h-5 sm:w-6 sm:h-6 text-[#cba6f7] transition-transform duration-300 ${showFilters ? 'rotate-180' : ''}`} />
                    </div>
                </div>
                
                <div className={`transition-all duration-500 ease-in-out overflow-hidden ${showFilters ? 'max-h-[40rem] opacity-100 mt-5' : 'max-h-0 opacity-0'}`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
                        
                        {/* Sistema Operativo */}
                        <div>
                            <label className="flex text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2 items-center select-none">
                                <Smartphone className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('osLabel')}
                            </label>
                            <select
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#313244] border border-[#45475a] hover:border-[#cba6f7]/60 focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] text-[#cdd6f4] transition-all focus:outline-none cursor-pointer text-sm font-semibold shadow-inner"
                                value={filters.os}
                                onChange={(e) => handleFilterChange('os', e.target.value)}
                            >
                                <option value="">{t('osAll')}</option>
                                {osOptions.map(os => (
                                    <option key={os.value} value={os.value} className="bg-[#1e1e2e]">
                                        {getDisplayValue('os', os.value, t)}
                                    </option>
                                ))}
                            </select>
                        </div>
                        
                        {/* Processore */}
                        <div>
                            <label className="flex text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2 items-center select-none">
                                <Cpu className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('processor')}
                            </label>
                            <select
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#313244] border border-[#45475a] hover:border-[#cba6f7]/60 focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] text-[#cdd6f4] transition-all focus:outline-none cursor-pointer text-sm font-semibold shadow-inner"
                                value={filters.processor}
                                onChange={(e) => handleFilterChange('processor', e.target.value)}
                            >
                                <option value="">{t('processorAll')}</option>
                                {processorOptions.map(processor => (
                                    <option key={processor.label} value={processor.value} className="bg-[#1e1e2e]">
                                        {processor.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* RAM */}
                        <div>
                            <label className="flex text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2 items-center select-none">
                                <Cpu className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                RAM
                            </label>
                            <select
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#313244] border border-[#45475a] hover:border-[#cba6f7]/60 focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] text-[#cdd6f4] transition-all focus:outline-none cursor-pointer text-sm font-semibold shadow-inner"
                                value={filters.ram}
                                onChange={(e) => handleFilterChange('ram', e.target.value)}
                            >
                                <option value="">{t('ramAll')}</option>
                                {ramOptions.map(option => (
                                    <option key={option.value} value={option.value} className="bg-[#1e1e2e]">
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        
                        {/* Storage */}
                        <div>
                            <label className="flex text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2 items-center select-none">
                                <HardDrive className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('storage')}
                            </label>
                            <select
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#313244] border border-[#45475a] hover:border-[#cba6f7]/60 focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] text-[#cdd6f4] transition-all focus:outline-none cursor-pointer text-sm font-semibold shadow-inner"
                                value={filters.storage}
                                onChange={(e) => handleFilterChange('storage', e.target.value)}
                            >
                                <option value="">{t('storageAll')}</option>
                                {storageOptions.map(option => (
                                    <option key={option.value} value={option.value} className="bg-[#1e1e2e]">
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        
                        {/* Marca */}
                        <div>
                            <label className="flex text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2 items-center select-none">
                                <Building className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('brandLabel')}
                            </label>
                            <select
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#313244] border border-[#45475a] hover:border-[#cba6f7]/60 focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] text-[#cdd6f4] transition-all focus:outline-none cursor-pointer text-sm font-semibold shadow-inner"
                                value={filters.brand}
                                onChange={(e) => handleFilterChange('brand', e.target.value)}
                            >
                                <option value="">{t('brandAll')}</option>
                                {brandOptions.map(brand => (
                                    <option key={brand.value} value={brand.value} className="bg-[#1e1e2e]">
                                        {brand.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Tipo GPU */}
                        <div>
                            <label className="flex text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2 items-center select-none">
                                <Cpu className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('gpuTypeLabel')}
                            </label>
                            <select
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#313244] border border-[#45475a] hover:border-[#cba6f7]/60 focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] text-[#cdd6f4] transition-all focus:outline-none cursor-pointer text-sm font-semibold shadow-inner"
                                value={filters.gpuType}
                                onChange={(e) => handleFilterChange('gpuType', e.target.value)}
                            >
                                <option value="">{t('gpuTypeAll')}</option>
                                {gpuTypeOptions.map(option => (
                                    <option key={option.value} value={option.value} className="bg-[#1e1e2e]">
                                        {t(option.label)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Dimensione Schermo */}
                        <div>
                            <label className="flex text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2 items-center select-none">
                                <Smartphone className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('screenSizeLabel')}
                            </label>
                            <select
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#313244] border border-[#45475a] hover:border-[#cba6f7]/60 focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] text-[#cdd6f4] transition-all focus:outline-none cursor-pointer text-sm font-semibold shadow-inner"
                                value={filters.screenSize}
                                onChange={(e) => handleFilterChange('screenSize', e.target.value)}
                            >
                                <option value="">{t('screenSizeAll')}</option>
                                {screenSizeOptions.map(option => (
                                    <option key={option.value} value={option.value} className="bg-[#1e1e2e]">
                                        {t(option.label)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Caratteristiche speciali */}
                        <div>
                            <label className="flex text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2 items-center select-none">
                                <Filter className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('specialFeaturesLabel')}
                            </label>
                            <select
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#313244] border border-[#45475a] hover:border-[#cba6f7]/60 focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] text-[#cdd6f4] transition-all focus:outline-none cursor-pointer text-sm font-semibold shadow-inner"
                                value={filters.feature}
                                onChange={(e) => handleFilterChange('feature', e.target.value)}
                            >
                                <option value="">{t('specialFeaturesAll')}</option>
                                {featureOptions.map(option => (
                                    <option key={option.value} value={option.value} className="bg-[#1e1e2e]">
                                        {t(option.label)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Store / Shop */}
                        <div>
                            <label className="flex text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2 items-center select-none">
                                <Building className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('storeLabel')}
                            </label>
                            <select
                                className="w-full px-3.5 py-2.5 rounded-xl bg-[#313244] border border-[#45475a] hover:border-[#cba6f7]/60 focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] text-[#cdd6f4] transition-all focus:outline-none cursor-pointer text-sm font-semibold shadow-inner"
                                value={filters.store}
                                onChange={(e) => handleFilterChange('store', e.target.value)}
                            >
                                <option value="">{t('storeAll')}</option>
                                {storeOptions.map(store => (
                                    <option key={store.value} value={store.value} className="bg-[#1e1e2e]">
                                        {store.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdvancedFilters;
