import React from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Tooltip } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';

const usageOptions = [
    { value: 'Workstation', labelKey: 'useWorkstation' },
    { value: 'Creative', labelKey: 'useCreative' },
    { value: 'Travel', labelKey: 'useTravel' },
    { value: 'Education', labelKey: 'useEducation' },
    { value: 'Gaming', labelKey: 'useGaming' },
    { value: 'Everyday', labelKey: 'useEveryday' },
    { value: 'Professional', labelKey: 'useProfessional' },
    { value: 'Business', labelKey: 'useBusiness' },
];

const UsageStep: React.FC = () => {
    const { filters, setFilters } = useAppState();
    const { t } = useLanguage();

    const handleChange = (key: 'primaryUsage' | 'secondaryUsage', value: string) => {
        setFilters({ ...filters, [key]: value });
    };

    return (
        <div className="space-y-4">
            <h1 className="text-lg font-bold">{t('selectUsageStep')}</h1>

            <div className="flex flex-col md:flex-row gap-4 mt-2">
                {/* Primary usage */}
                <div className="flex-1">
                    <div className="flex items-center gap-1 mb-1">
                        <span className="font-bold">{t('primaryUsage')}</span>
                        <Tooltip content={t('primaryUsageTooltip')}>
                            <Info className="w-4 h-4 text-primary cursor-help" />
                        </Tooltip>
                    </div>
                    <Select
                        value={filters.primaryUsage || ''}
                        onValueChange={value => handleChange('primaryUsage', value)}
                    >
                        <SelectTrigger className="w-full rounded-lg shadow-md">
                            <SelectValue placeholder={t('selectPrimaryUse')} />
                        </SelectTrigger>
                        <SelectContent>
                            {usageOptions.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>
                                    {t(opt.labelKey)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Secondary usage */}
                <div className="flex-1">
                    <div className="flex items-center gap-1 mb-1">
                        <span className="font-bold">{t('secondaryUsage')}</span>
                        <Tooltip content={t('secondaryUsageTooltip')}>
                            <Info className="w-4 h-4 text-primary cursor-help" />
                        </Tooltip>
                    </div>
                    <Select
                        value={filters.secondaryUsage || ''}
                        onValueChange={value => handleChange('secondaryUsage', value)}
                    >
                        <SelectTrigger className="w-full rounded-lg shadow-md">
                            <SelectValue placeholder={t('selectSecondaryUse')} />
                        </SelectTrigger>
                        <SelectContent>
                            {usageOptions.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>
                                    {t(opt.labelKey)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>
    );
};

export default UsageStep;
