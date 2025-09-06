import type {FC} from 'react';
import { Filter, ChevronDown, Smartphone, Cpu, HardDrive } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface AdvancedFiltersProps {
    showFilters: boolean;
    setShowFilters: (show: boolean) => void;
    filters: {
        os: string;
        ram: string;
        storage: string;
        processor: string;
        graphics: string;
        budget: { min: number; max: number };
    };
    handleFilterChange: (filterType: string, value: string) => void;
    osOptions: { value: string; label: string }[];
    ramOptions: { value: number; label: string }[];
    storageOptions: { value: number; label: string }[];
    processorOptions: string[];
    graphicsOptions: string[];
}

const AdvancedFilters: FC<AdvancedFiltersProps> = ({ showFilters, setShowFilters, filters, handleFilterChange, osOptions, ramOptions, storageOptions, processorOptions, graphicsOptions }) => {
    const { t } = useLanguage();
    return (
        <div className="mb-8 sm:mb-12">
            <div className="bg-white/10 backdrop-blur-md rounded-3xl p-4 sm:p-8 border border-white/20">
                <div
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between cursor-pointer mb-4 sm:mb-6 gap-2"
                    onClick={() => setShowFilters(!showFilters)}
                >
                    <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center">
                        <Filter className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3" />
                        {t('advancedFilters')}
                    </h2>
                    <ChevronDown className={`w-5 h-5 sm:w-6 sm:h-6 text-white transition-transform duration-300 ${showFilters ? 'rotate-180' : ''}`} />
                </div>
                <div className={`transition-all duration-500 overflow-hidden ${showFilters ? 'max-h-[40rem] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                        {/* Sistema Operativo */}
                        <div>
                            <label className="flex text-white font-medium mb-2 sm:mb-3 items-center">
                                <Smartphone className="w-4 h-4 mr-2" />
                                {t('osLabel')}
                            </label>
                            <select
                                className="w-full p-2 sm:p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                                value={filters.os}
                                onChange={(e) => handleFilterChange('os', e.target.value)}
                            >
                                <option value="">{t('osAll')}</option>
                                {osOptions.map(os => (
                                    <option key={os.value} value={os.value} className="bg-gray-800">{t(os.label)}</option>
                                ))}
                            </select>
                        </div>
                        {/* RAM */}
                        <div>
                            <label className="flex text-white font-medium mb-2 sm:mb-3 items-center">
                                <Cpu className="w-4 h-4 mr-2" />
                                {t('ramLabel')}
                            </label>
                            <select
                                className="w-full p-2 sm:p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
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
                            <label className="flex text-white font-medium mb-2 sm:mb-3 items-center">
                                <HardDrive className="w-4 h-4 mr-2" />
                                {t('storage')}
                            </label>
                            <select
                                className="w-full p-2 sm:p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                                value={filters.storage}
                                onChange={(e) => handleFilterChange('storage', e.target.value)}
                            >
                                <option value="">{t('storage')}</option>
                                {storageOptions.map(option => (
                                    <option key={option.value} value={option.value} className="bg-gray-800">{option.label}</option>
                                ))}
                            </select>
                        </div>
                        {/* Processore */}
                        <div>
                            <label className="flex text-white font-medium mb-2 sm:mb-3 items-center">{t('processor')}</label>
                            <select
                                className="w-full p-2 sm:p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                                value={filters.processor}
                                onChange={(e) => handleFilterChange('processor', e.target.value)}
                            >
                                <option value="">{t('processor')}</option>
                                {processorOptions.map(processor => (
                                    <option key={processor} value={processor} className="bg-gray-800">{processor}</option>
                                ))}
                            </select>
                        </div>
                        {/* Scheda Grafica */}
                        <div>
                            <label className="flex text-white font-medium mb-2 sm:mb-3 items-center">{t('gpuLabel')}</label>
                            <select
                                className="w-full p-2 sm:p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                                value={filters.graphics}
                                onChange={(e) => handleFilterChange('graphics', e.target.value)}
                            >
                                <option value="">{t('gpuAll')}</option>
                                {graphicsOptions.map(graphics => (
                                    <option key={graphics} value={graphics} className="bg-gray-800">{graphics}</option>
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
