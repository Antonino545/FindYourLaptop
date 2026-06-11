import type {FC} from 'react';
import { Filter, ChevronDown, Smartphone, Cpu, HardDrive } from 'lucide-react';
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
        budget: { min: number; max: number };
    };
    handleFilterChange: (filterType: string, value: string) => void;
    osOptions: { value: string; label: string }[];
    ramOptions: { value: number; label: string }[];
    storageOptions: { value: string; label: string }[];
    processorOptions: { value: string; label: string }[];
}

const AdvancedFilters: FC<AdvancedFiltersProps> = ({ showFilters, setShowFilters, filters, handleFilterChange, osOptions, ramOptions, storageOptions, processorOptions }) => {
    const { t } = useLanguage();
    return (
        <div className="mb-8 sm:mb-12">
            <div className="bg-[#181825] rounded-2xl p-4 border border-[#313244]">
                <div
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between cursor-pointer mb-4 sm:mb-6 gap-2"
                    onClick={() => setShowFilters(!showFilters)}
                >
                    <h2 className="text-xl sm:text-2xl font-bold text-[#cba6f7] flex items-center">
                        <Filter className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 text-[#cba6f7]" />
                        {t('advancedFilters')}
                    </h2>
                    <ChevronDown className={`w-5 h-5 sm:w-6 sm:h-6 text-[#cba6f7] transition-transform duration-300 ${showFilters ? 'rotate-180' : ''}`} />
                </div>
                <div className={`transition-all duration-500 overflow-hidden ${showFilters ? 'max-h-[40rem] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                        {/* Sistema Operativo */}
                        <div>
                            <label className="flex text-[#cdd6f4] font-medium mb-2 sm:mb-3 items-center">
                                <Smartphone className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('osLabel')}
                            </label>
                            <select
                                className="w-full p-2 sm:p-3 rounded-xl bg-[#313244] border border-[#cba6f7] text-[#cdd6f4] focus:ring-2 focus:ring-[#cba6f7] focus:border-transparent transition-all"
                                value={filters.os}
                                onChange={(e) => handleFilterChange('os', e.target.value)}
                            >
                                <option value="">{t('osAll')}</option>
                                {osOptions.map(os => (
                                    <option key={os.value} value={os.value} className="bg-gray-800">
                                        {/* Use display mapping for label */}
                                        {getDisplayValue('os', os.value, t)}
                                    </option>
                                ))}
                            </select>
                        </div>
                        {/* RAM */}
                        <div>
                            <label className="flex text-[#cdd6f4] font-medium mb-2 sm:mb-3 items-center">
                                <Cpu className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                RAM
                            </label>
                            <select
                                className="w-full p-2 sm:p-3 rounded-xl bg-[#313244] border border-[#cba6f7] text-[#cdd6f4] focus:ring-2 focus:ring-[#cba6f7] focus:border-transparent transition-all"
                                value={filters.ram}
                                onChange={(e) => handleFilterChange('ram', e.target.value)}
                            >
                                <option value="">{t('ramAll')}</option>
                                {ramOptions.map(option => (
                                    <option key={option.value} value={option.value} className="bg-gray-800">{option.label}</option>
                                ))}
                            </select>
                        </div>
                        {/* Storage */}
                        <div>
                            <label className="flex text-[#cdd6f4] font-medium mb-2 sm:mb-3 items-center">
                                <HardDrive className="w-4 h-4 mr-2 text-[#cba6f7]" />
                                {t('storage')}
                            </label>
                            <select
                                className="w-full p-2 sm:p-3 rounded-xl bg-[#313244] border border-[#cba6f7] text-[#cdd6f4] focus:ring-2 focus:ring-[#cba6f7] focus:border-transparent transition-all"
                                value={filters.storage}
                                onChange={(e) => handleFilterChange('storage', e.target.value)}
                            >
                                <option value="">{t('storageAll')}</option>
                                {storageOptions.map(option => (
                                    <option key={option.value} value={option.value} className="bg-gray-800">{option.label}</option>
                                ))}
                            </select>
                        </div>
                        {/* Processore */}
                        <div>
                            <label className="flex text-[#cdd6f4] font-medium mb-2 sm:mb-3 items-center">{t('processor')}</label>
                            <select
                                className="w-full p-2 sm:p-3 rounded-xl bg-[#313244] border border-[#cba6f7] text-[#cdd6f4] focus:ring-2 focus:ring-[#cba6f7] focus:border-transparent transition-all"
                                value={filters.processor}
                                onChange={(e) => handleFilterChange('processor', e.target.value)}
                            >
                                <option value="">{t('processorAll')}</option>
                                {processorOptions.map(processor => (
                                    <option key={processor.label} value={processor.value} className="bg-gray-800">{processor.label}</option>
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
