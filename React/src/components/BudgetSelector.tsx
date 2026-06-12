import type { FC } from 'react';
import { EuroIcon } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface BudgetSelectorProps {
    filters: {
        budget: { min: number; max: number };
    };
    handleBudgetChange: (type: string, value: string) => void;
}

const getPresetLabel = (min: number, max: number, lang: string) => {
    if (min === 1 && max === 600) {
        switch (lang) {
            case 'it': return 'Economico (< 600€)';
            case 'es': return 'Económico (< 600€)';
            case 'fr': return 'Économique (< 600€)';
            case 'de': return 'Günstig (< 600€)';
            default: return 'Budget (< 600€)';
        }
    }
    if (min === 600 && max === 1200) {
        switch (lang) {
            case 'it': return 'Medio (600€ - 1200€)';
            case 'es': return 'Medio (600€ - 1200€)';
            case 'fr': return 'Moyen (600€ - 1200€)';
            case 'de': return 'Mittel (600€ - 1200€)';
            default: return 'Medium (600€ - 1200€)';
        }
    }
    if (min === 1200 && max === 2000) {
        switch (lang) {
            case 'it': return 'Avanzato (1200€ - 2000€)';
            case 'es': return 'Avanzado (1200€ - 2000€)';
            case 'fr': return 'Avancé (1200€ - 2000€)';
            case 'de': return 'Fortgeschritten (1200€ - 2000€)';
            default: return 'Advanced (1200€ - 2000€)';
        }
    }
    // 2000+
    switch (lang) {
        case 'it': return 'Premium (2000€+)';
        case 'es': return 'Premium (2000€+)';
        case 'fr': return 'Premium (2000€+)';
        case 'de': return 'Premium (2000€+)';
        default: return 'Premium (2000€+)';
    }
};

const BudgetSelector: FC<BudgetSelectorProps> = ({ filters, handleBudgetChange }) => {
    const { language, t } = useLanguage();

    const presets = [
        { min: 1, max: 600 },
        { min: 600, max: 1200 },
        { min: 1200, max: 2000 },
        { min: 2000, max: 3000 },
    ];

    const applyPreset = (min: number, max: number) => {
        handleBudgetChange('min', min.toString());
        handleBudgetChange('max', max.toString());
    };

    const handleMinNumberChange = (valStr: string) => {
        const val = parseInt(valStr) || 1;
        const boundedVal = Math.max(1, Math.min(val, filters.budget.max));
        handleBudgetChange('min', boundedVal.toString());
    };

    const handleMaxNumberChange = (valStr: string) => {
        const val = parseInt(valStr) || 3000;
        const boundedVal = Math.min(3000, Math.max(val, filters.budget.min));
        handleBudgetChange('max', boundedVal.toString());
    };

    const handleMinSliderChange = (valStr: string) => {
        const val = parseInt(valStr) || 1;
        const boundedVal = Math.max(1, Math.min(val, filters.budget.max));
        handleBudgetChange('min', boundedVal.toString());
    };

    const handleMaxSliderChange = (valStr: string) => {
        const val = parseInt(valStr) || 3000;
        const boundedVal = Math.max(val, filters.budget.min);
        handleBudgetChange('max', boundedVal.toString());
    };

    const isPresetActive = (p: typeof presets[0]) => {
        return filters.budget.min === p.min && filters.budget.max === p.max;
    };

    return (
        <div className="mb-6">
            <div className="bg-[#181825] rounded-2xl p-5 border border-[#313244] shadow-lg">
                <h2 className="text-xl sm:text-2xl font-bold text-[#cba6f7] flex items-center mb-4">
                    <EuroIcon className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 text-[#cba6f7]" />
                    Budget
                </h2>

                {/* Numeric Inputs Side-by-Side */}
                <div className="grid grid-cols-2 gap-4 mb-5">
                    <div>
                        <label className="block text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-1.5">Min (€)</label>
                        <input
                             type="number"
                             min="1"
                             max="3000"
                             value={filters.budget.min}
                             onChange={(e) => handleMinNumberChange(e.target.value)}
                             className="w-full px-4 py-2 bg-[#313244] border border-[#45475a] focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] rounded-xl text-[#cdd6f4] text-base focus:outline-none transition-all shadow-inner font-semibold"
                        />
                    </div>
                    <div>
                        <label className="block text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-1.5">Max (€)</label>
                        <input
                            type="number"
                            min="1"
                            max="3000"
                            value={filters.budget.max}
                            onChange={(e) => handleMaxNumberChange(e.target.value)}
                            className="w-full px-4 py-2 bg-[#313244] border border-[#45475a] focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] rounded-xl text-[#cdd6f4] text-base focus:outline-none transition-all shadow-inner font-semibold"
                        />
                    </div>
                </div>

                {/* Range Sliders */}
                <div className="flex flex-col sm:flex-row gap-6 mb-5">
                    <div className="flex-1">
                        <div className="flex justify-between items-center mb-1.5">
                            <span className="text-xs text-[#a6adc8]">Slider Min</span>
                            <span className="text-sm font-semibold text-[#cba6f7]">€{filters.budget.min}</span>
                        </div>
                        <input
                            type="range"
                            min="1"
                            max="3000"
                            step="50"
                            value={filters.budget.min}
                            onChange={(e) => handleMinSliderChange(e.target.value)}
                            className="w-full h-1.5 bg-[#313244] rounded-lg appearance-none cursor-pointer accent-[#cba6f7]"
                        />
                    </div>
                    <div className="flex-1">
                        <div className="flex justify-between items-center mb-1.5">
                            <span className="text-xs text-[#a6adc8]">Slider Max</span>
                            <span className="text-sm font-semibold text-[#cba6f7]">€{filters.budget.max}</span>
                        </div>
                        <input
                            type="range"
                            min="1"
                            max="3000"
                            step="50"
                            value={filters.budget.max}
                            onChange={(e) => handleMaxSliderChange(e.target.value)}
                            className="w-full h-1.5 bg-[#313244] rounded-lg appearance-none cursor-pointer accent-[#89b4fa]"
                        />
                    </div>
                </div>

                {/* Presets Grid */}
                <div>
                    <label className="block text-[#a6adc8] text-xs font-semibold uppercase tracking-wider mb-2">
                        {t('quickPresets')}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {presets.map((p, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => applyPreset(p.min, p.max)}
                                className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 cursor-pointer ${
                                    isPresetActive(p)
                                        ? 'bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] text-[#1e1e2e] border-transparent shadow-md'
                                        : 'bg-[#313244] text-[#cdd6f4] border-[#45475a] hover:border-[#cba6f7] hover:text-[#cba6f7]'
                                }`}
                            >
                                {getPresetLabel(p.min, p.max, language)}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BudgetSelector;
