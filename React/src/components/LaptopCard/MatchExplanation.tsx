import React from 'react';
import type { Laptop } from '../../types/Laptop';
import { Check, Minus } from 'lucide-react';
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
        : 'Worth considering';

    const sections = [
        { heading: title, items: reasons, Icon: Check, iconClass: 'text-foreground' },
        { heading: tradeoffTitle, items: tradeoffs, Icon: Minus, iconClass: 'text-muted-foreground' }
    ].filter(section => section.items.length > 0);

    return (
        <div className="space-y-3 text-sm">
            {sections.map(({ heading, items, Icon, iconClass }) => (
                <div key={heading}>
                    <h4 className="font-semibold">{heading}</h4>
                    <ul className="mt-1 space-y-1">
                        {items.map((item, index) => (
                            <li key={index} className="flex items-start gap-2">
                                <Icon className={`mt-[3px] size-3.5 shrink-0 ${iconClass}`} />
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
};
