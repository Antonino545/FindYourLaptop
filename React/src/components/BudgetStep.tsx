import React from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

const budgetOptions = [
	{ value: 'VeryLow', labelKey: 'budgetVeryLow' },
	{ value: 'Low', labelKey: 'budgetLow' },
	{ value: 'Medium', labelKey: 'budgetMedium' },
	{ value: 'High', labelKey: 'budgetHigh' },
	{ value: 'VeryHigh', labelKey: 'budgetVeryHigh' },
	{ value: 'UltraHigh', labelKey: 'budgetUltraHigh' },
];

const BudgetStep: React.FC = () => {
	const { filters, setFilters } = useAppState();
	const { t } = useLanguage();

	return (
		<div className="space-y-3">
			<h2 className="text-lg font-bold">{t('budgetQuestion')}</h2>
			<Label htmlFor="budget-select">{t('selectBudget')}</Label>
			<Select
				value={filters.budget || undefined}
				onValueChange={value => setFilters({ ...filters, budget: value })}
			>
				<SelectTrigger id="budget-select" className="w-full">
					<SelectValue placeholder={t('selectBudget')} />
				</SelectTrigger>
				<SelectContent>
					{budgetOptions.map(opt => (
						<SelectItem key={opt.value} value={opt.value}>
							{t(opt.labelKey)}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
};

export default BudgetStep;
