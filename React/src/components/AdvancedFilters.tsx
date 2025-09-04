import React from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

const AdvancedFilters: React.FC = () => {
    const { filters, setFilters } = useAppState();
    const { t } = useLanguage();
    const [open, setOpen] = React.useState(false);

    const handleChange = (key: keyof typeof filters, value: string) => {
        setFilters({ ...filters, [key]: value });
    };

    return (
        <div className="space-y-4">
            <Button
                variant="outline"
                className="w-full md:w-1/2 mb-2 flex items-center gap-2"
                onClick={() => setOpen(o => !o)}
            >
                <SlidersHorizontal className="w-5 h-5" />
                {t('filterLaptop')}
            </Button>

            {open && (
                <div className="flex flex-wrap gap-4">
                    {/* OS Filter */}
                    <div className="flex-1 min-w-[180px] space-y-1">
                        <Label htmlFor="os-select">{t('osLabel')}</Label>
                        <Select
                            value={filters.os || ''}
                            onValueChange={value => handleChange('os', value)}
                        >
                            <SelectTrigger id="os-select" className="w-full">
                                <SelectValue placeholder={t('osAll')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Windows">Windows</SelectItem>
                                <SelectItem value="macOS">macOS</SelectItem>
                                <SelectItem value="ChromeOS">ChromeOS</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Screen Size Filter */}
                    <div className="flex-1 min-w-[180px] space-y-1">
                        <Label htmlFor="screen-select">{t('screenLabel')}</Label>
                        <Select
                            value={filters.screenSize || ''}
                            onValueChange={value => handleChange('screenSize', value)}
                        >
                            <SelectTrigger id="screen-select" className="w-full">
                                <SelectValue placeholder={t('screenAll')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="13">{t('screenUpTo13')}</SelectItem>
                                <SelectItem value="14">14"</SelectItem>
                                <SelectItem value="15">15"</SelectItem>
                                <SelectItem value="16">{t('screen16Plus')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* RAM Filter */}
                    <div className="flex-1 min-w-[180px] space-y-1">
                        <Label htmlFor="ram-select">{t('ramLabel')}</Label>
                        <Select
                            value={filters.ram || ''}
                            onValueChange={value => handleChange('ram', value)}
                        >
                            <SelectTrigger id="ram-select" className="w-full">
                                <SelectValue placeholder={t('ramAll')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="4">4 GB</SelectItem>
                                <SelectItem value="8">8 GB</SelectItem>
                                <SelectItem value="16">16 GB</SelectItem>
                                <SelectItem value="32">{t('ram32plus')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* GPU Type Filter */}
                    <div className="flex-1 min-w-[180px] space-y-1">
                        <Label htmlFor="gpu-select">{t('gpuLabel')}</Label>
                        <Select
                            value={filters.gpuType || ''}
                            onValueChange={value => handleChange('gpuType', value)}
                        >
                            <SelectTrigger id="gpu-select" className="w-full">
                                <SelectValue placeholder={t('gpuAll')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="integrated">{t('gpuIntegrated')}</SelectItem>
                                <SelectItem value="dedicated">{t('gpuDedicated')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdvancedFilters;
