import React, { FC } from 'react';
import { Filter, ChevronDown, Smartphone, Cpu, HardDrive } from 'lucide-react';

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
    osOptions: string[];
    ramOptions: string[];
    storageOptions: string[];
    processorOptions: string[];
    graphicsOptions: string[];
}

const AdvancedFilters: FC<AdvancedFiltersProps> = ({ showFilters, setShowFilters, filters, handleFilterChange, osOptions, ramOptions, storageOptions, processorOptions, graphicsOptions }) => (
    <div className="mb-12">
        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20">
            <div
                className="flex items-center justify-between cursor-pointer mb-6"
                onClick={() => setShowFilters(!showFilters)}
            >
                <h2 className="text-2xl font-bold text-white flex items-center">
                    <Filter className="w-6 h-6 mr-3" />
                    Filtri Avanzati
                </h2>
                <ChevronDown className={`w-6 h-6 text-white transition-transform duration-300 ${showFilters ? 'rotate-180' : ''}`} />
            </div>
            <div className={`transition-all duration-500 overflow-hidden ${showFilters ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Sistema Operativo */}
                    <div>
                        <label className="block text-white font-medium mb-3 flex items-center">
                            <Smartphone className="w-4 h-4 mr-2" />
                            Sistema Operativo
                        </label>
                        <select
                            className="w-full p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                            value={filters.os}
                            onChange={(e) => handleFilterChange('os', e.target.value)}
                        >
                            <option value="">Qualsiasi</option>
                            {osOptions.map(os => (
                                <option key={os} value={os} className="bg-gray-800">{os}</option>
                            ))}
                        </select>
                    </div>
                    {/* RAM */}
                    <div>
                        <label className="block text-white font-medium mb-3 flex items-center">
                            <Cpu className="w-4 h-4 mr-2" />
                            Memoria RAM
                        </label>
                        <select
                            className="w-full p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                            value={filters.ram}
                            onChange={(e) => handleFilterChange('ram', e.target.value)}
                        >
                            <option value="">Qualsiasi</option>
                            {ramOptions.map(ram => (
                                <option key={ram} value={ram} className="bg-gray-800">{ram}</option>
                            ))}
                        </select>
                    </div>
                    {/* Storage */}
                    <div>
                        <label className="block text-white font-medium mb-3 flex items-center">
                            <HardDrive className="w-4 h-4 mr-2" />
                            Spazio di Archiviazione
                        </label>
                        <select
                            className="w-full p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                            value={filters.storage}
                            onChange={(e) => handleFilterChange('storage', e.target.value)}
                        >
                            <option value="">Qualsiasi</option>
                            {storageOptions.map(storage => (
                                <option key={storage} value={storage} className="bg-gray-800">{storage}</option>
                            ))}
                        </select>
                    </div>
                    {/* Processore */}
                    <div>
                        <label className="block text-white font-medium mb-3">Processore</label>
                        <select
                            className="w-full p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                            value={filters.processor}
                            onChange={(e) => handleFilterChange('processor', e.target.value)}
                        >
                            <option value="">Qualsiasi</option>
                            {processorOptions.map(processor => (
                                <option key={processor} value={processor} className="bg-gray-800">{processor}</option>
                            ))}
                        </select>
                    </div>
                    {/* Scheda Grafica */}
                    <div>
                        <label className="block text-white font-medium mb-3">Scheda Grafica</label>
                        <select
                            className="w-full p-3 rounded-xl bg-white/20 border border-white/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all"
                            value={filters.graphics}
                            onChange={(e) => handleFilterChange('graphics', e.target.value)}
                        >
                            <option value="">Qualsiasi</option>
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

export default AdvancedFilters;
