import React, { FC } from 'react';
import { DollarSign } from 'lucide-react';

export interface BudgetSelectorProps {
    filters: {
        budget: { min: number; max: number };
    };
    handleBudgetChange: (type: string, value: string) => void;
}

const BudgetSelector: FC<BudgetSelectorProps> = ({ filters, handleBudgetChange }) => (
    <div className="mb-8 sm:mb-12">
        <div className="bg-gradient-to-r from-green-500/20 to-blue-500/20 backdrop-blur-md rounded-3xl p-4 sm:p-8 border border-white/20">
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-4 sm:mb-6 flex items-center">
                <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3" />
                Budget
            </h2>
            <div className="space-y-4 sm:space-y-6">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
                    <div className="flex-1">
                        <label className="block text-white font-medium mb-1 sm:mb-2">Budget minimo</label>
                        <input
                            type="range"
                            min="300"
                            max="3000"
                            value={filters.budget.min}
                            onChange={(e) => handleBudgetChange('min', e.target.value)}
                            className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                        />
                        <div className="text-center mt-1 sm:mt-2">
                            <span className="text-xl sm:text-2xl font-bold text-white">€{filters.budget.min}</span>
                        </div>
                    </div>
                    <div className="flex-1">
                        <label className="block text-white font-medium mb-1 sm:mb-2">Budget massimo</label>
                        <input
                            type="range"
                            min="300"
                            max="3000"
                            value={filters.budget.max}
                            onChange={(e) => handleBudgetChange('max', e.target.value)}
                            className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                        />
                        <div className="text-center mt-1 sm:mt-2">
                            <span className="text-xl sm:text-2xl font-bold text-white">€{filters.budget.max}</span>
                        </div>
                    </div>
                </div>
                <div className="text-center">
                    <div className="inline-flex items-center space-x-2 bg-white/10 px-4 sm:px-6 py-2 sm:py-3 rounded-full">
                        <span className="text-white font-medium text-sm sm:text-base">Range budget:</span>
                        <span className="text-lg sm:text-xl font-bold text-green-400">
                            €{filters.budget.min} - €{filters.budget.max}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

export default BudgetSelector;
