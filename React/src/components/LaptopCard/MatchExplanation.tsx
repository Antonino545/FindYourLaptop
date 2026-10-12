import React from 'react';
import type { Laptop } from '../../types/Laptop';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { translateExplanation } from '../../utils/matchExplanationTranslations';

interface MatchExplanationProps {
    laptop: Laptop;
    language: string;
}

export const MatchExplanation: React.FC<MatchExplanationProps> = ({ laptop, language }) => {
    const reasons = (Array.isArray(laptop.MatchReasons) ? laptop.MatchReasons.filter(Boolean).slice(0, 3) : [])
        .map(reason => translateExplanation(reason, language));
    const tradeoffs = (Array.isArray(laptop.Tradeoffs) ? laptop.Tradeoffs.filter(Boolean).slice(0, 2) : [])
        .map(tradeoff => translateExplanation(tradeoff, language));

    if (reasons.length === 0 && tradeoffs.length === 0) {
        return null;
    }

    const title = language === 'it'
        ? 'Perché è adatto'
        : language === 'es'
        ? 'Por qué encaja'
        : language === 'fr'
        ? 'Pourquoi il convient'
        : language === 'de'
        ? 'Warum es passt'
        : 'Why it matches';

    const tradeoffTitle = language === 'it'
        ? 'Da valutare'
        : language === 'es'
        ? 'A considerar'
        : language === 'fr'
        ? 'À vérifier'
        : language === 'de'
        ? 'Zu beachten'
        : 'Tradeoffs';

    return (
        <div className="rounded-2xl bg-background/35 border border-border/55 p-3.5 space-y-3">
            {reasons.length > 0 && (
                <div>
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#10b981] font-extrabold mb-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{title}</span>
                    </div>
                    <ul className="space-y-1.5 list-none pl-0">
                        {reasons.map((reason, index) => (
                            <li key={`reason-${index}`} className="text-xs text-foreground leading-relaxed flex items-start gap-2">
                                <span className="text-[#10b981] mt-0.5 shrink-0">✓</span>
                                <span>{reason}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {tradeoffs.length > 0 && (
                <div className={reasons.length > 0 ? 'border-t border-border/45 pt-3' : ''}>
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#f59e0b] font-extrabold mb-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{tradeoffTitle}</span>
                    </div>
                    <ul className="space-y-1.5 list-none pl-0">
                        {tradeoffs.map((tradeoff, index) => (
                            <li key={`tradeoff-${index}`} className="text-xs text-foreground leading-relaxed flex items-start gap-2">
                                <span className="text-[#f59e0b] mt-0.5 shrink-0">⚠</span>
                                <span>{tradeoff}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};
