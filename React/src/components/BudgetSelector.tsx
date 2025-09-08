import type { FC } from 'react';
import { EuroIcon} from 'lucide-react';

export interface BudgetSelectorProps {
    filters: {
        budget: { min: number; max: number };
    };
    handleBudgetChange: (type: string, value: string) => void;
}

const BudgetSelector: FC<BudgetSelectorProps> = ({ filters, handleBudgetChange }) => (
    <div className="mb-6">
        <div className="bg-[#181825] rounded-2xl p-4 border border-[#313244]">
            <h2 className="text-xl sm:text-2xl font-bold text-[#cba6f7] flex items-center">
                <EuroIcon className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 text-[#cba6f7]" />
                Budget
            </h2>
            <div className="flex items-center space-x-4">
                <div className="flex-1">
                    <label className="block text-[#cba6f7] text-sm mb-1">Min</label>
                    <div className="flex items-center space-x-2">
                        <input
                            type="range"
                            min="300"
                            max="3000"
                            value={filters.budget.min}
                            onChange={(e) => handleBudgetChange('min', e.target.value)}
                            className="w-full h-1 bg-white/20 rounded appearance-none cursor-pointer"
                        />
                        <span className="text-base font-semibold text-[#cba6f7]">€{filters.budget.min}</span>
                    </div>
                </div>
                <div className="flex-1">
                    <label className="block text-[#cba6f7] text-sm mb-1">Max</label>
                    <div className="flex items-center space-x-2">
                        <input
                            type="range"
                            min="300"
                            max="3000"
                            value={filters.budget.max}
                            onChange={(e) => handleBudgetChange('max', e.target.value)}
                            className="w-full h-1 bg-[#313244] rounded appearance-none cursor-pointer accent-[#94e2d5]"
                        />
                        <span className="text-base font-semibold text-[#cba6f7]">€{filters.budget.max}</span>
                    </div>
                </div>
            </div>
            <div className="text-center mt-3">
                <span className="inline-flex items-center space-x-1 bg-white/10 px-3 py-1 rounded-full text-white text-sm font-medium">
                    <span>Range:</span>
                    <span className="text-[#cba6f7] font-bold">€{filters.budget.min} - €{filters.budget.max}</span>
                </span>
            </div>
        </div>
    </div>
);

export default BudgetSelector;
