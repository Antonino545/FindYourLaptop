import React, { FC } from 'react';
import { DollarSign } from 'lucide-react';

export interface BudgetSelectorProps {
    filters: {
        budget: { min: number; max: number };
    };
    handleBudgetChange: (type: string, value: string) => void;
}

const BudgetSelector: FC<BudgetSelectorProps> = ({ filters, handleBudgetChange }) => (
    <div className="mb-6">
        <div className="bg-gradient-to-r from-green-500/20 to-blue-500/20 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <h2 className="text-lg font-semibold text-white mb-3 flex items-center">
                <DollarSign className="w-4 h-4 mr-2" />
                Budget
            </h2>
            <div className="flex items-center space-x-4">
                <div className="flex-1">
                    <label className="block text-white text-sm mb-1">Min</label>
                    <div className="flex items-center space-x-2">
                        <input
                            type="range"
                            min="300"
                            max="3000"
                            value={filters.budget.min}
                            onChange={(e) => handleBudgetChange('min', e.target.value)}
                            className="w-full h-1 bg-white/20 rounded appearance-none cursor-pointer"
                        />
                        <span className="text-base font-semibold text-white">€{filters.budget.min}</span>
                    </div>
                </div>
                <div className="flex-1">
                    <label className="block text-white text-sm mb-1">Max</label>
                    <div className="flex items-center space-x-2">
                        <input
                            type="range"
                            min="300"
                            max="3000"
                            value={filters.budget.max}
                            onChange={(e) => handleBudgetChange('max', e.target.value)}
                            className="w-full h-1 bg-white/20 rounded appearance-none cursor-pointer"
                        />
                        <span className="text-base font-semibold text-white">€{filters.budget.max}</span>
                    </div>
                </div>
            </div>
            <div className="text-center mt-3">
                <span className="inline-flex items-center space-x-1 bg-white/10 px-3 py-1 rounded-full text-white text-sm font-medium">
                    <span>Range:</span>
                    <span className="text-green-400 font-bold">€{filters.budget.min} - €{filters.budget.max}</span>
                </span>
            </div>
        </div>
    </div>
);

export default BudgetSelector;
