import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useLanguage } from "../context/LanguageContext";

interface TermsAndCopyrightModalProps {
    isOpen: boolean;
    onClose: () => void;
    defaultTab?: 'terms' | 'privacy' | 'cookies' | 'contact' | 'about';
}

type TabType = 'terms' | 'privacy' | 'cookies' | 'contact' | 'about';

const TermsAndCopyrightModal: React.FC<TermsAndCopyrightModalProps> = ({
    isOpen,
    onClose,
    defaultTab = 'terms',
}) => {
    const { t } = useLanguage();
    const [activeTab, setActiveTab] = useState<TabType>(defaultTab);
    const [openedWith, setOpenedWith] = useState<{ isOpen: boolean; tab: TabType }>({ isOpen, tab: defaultTab });

    // Every opening starts from the tab that was requested
    if (openedWith.isOpen !== isOpen || openedWith.tab !== defaultTab) {
        setOpenedWith({ isOpen, tab: defaultTab });
        setActiveTab(defaultTab);
    }

    if (!isOpen) return null;

    // Helper to render markdown-like structures (bold, lists, spacing) safely
    const renderMarkdown = (text: string) => {
        const normalizedText = text.replace(/\\n/g, '\n');
        const lines = normalizedText.split('\n');
        
        return lines.map((line, index) => {
            let trimmed = line.trim();
            const isListItem = trimmed.startsWith('- ') || trimmed.startsWith('* ');
            if (isListItem) {
                trimmed = trimmed.substring(2).trim();
            }

            const parts: React.ReactNode[] = [];
            let cursor = 0;
            const boldRegex = /\*\*(.*?)\*\*/g;
            let match;

            while ((match = boldRegex.exec(trimmed)) !== null) {
                if (match.index > cursor) {
                    parts.push(trimmed.substring(cursor, match.index));
                }
                parts.push(
                    <strong key={match.index} className="font-semibold text-foreground">
                        {match[1]}
                    </strong>
                );
                cursor = boldRegex.lastIndex;
            }

            if (cursor < trimmed.length) {
                parts.push(trimmed.substring(cursor));
            }

            if (isListItem) {
                return (
                    <li key={index} className="ml-5 list-disc">
                        {parts}
                    </li>
                );
            }

            if (trimmed === '') {
                return null;
            }

            return (
                <p key={index}>
                    {parts}
                </p>
            );
        });
    };

    const tabs: { id: TabType; label: string; sections: { heading: string; text: string }[] }[] = [
        {
            id: 'about',
            label: t('termsTabAbout'),
            sections: [{ heading: t('termsAboutTitle'), text: t('termsAboutText') }]
        },
        {
            id: 'terms',
            label: t('termsTabTerms'),
            sections: [
                { heading: t('termsDataOriginTitle'), text: t('termsDataOriginText') },
                { heading: t('termsCopyrightTitle'), text: t('termsCopyrightText') },
                { heading: t('termsLiabilityTitle'), text: t('termsLiabilityText') },
                { heading: t('termsTrademarksTitle'), text: t('termsTrademarksText') },
                { heading: t('termsLawTitle'), text: t('termsLawText') }
            ]
        },
        {
            id: 'privacy',
            label: t('termsTabPrivacy'),
            sections: [{ heading: t('termsPrivacyTitle'), text: t('termsPrivacyText') }]
        },
        {
            id: 'cookies',
            label: t('termsTabCookies'),
            sections: [{ heading: t('termsTabCookies'), text: t('termsCookieText') }]
        },
        {
            id: 'contact',
            label: t('termsTabContact'),
            sections: [{ heading: t('termsTabContact'), text: t('termsContactText') }]
        }
    ];
    const sections = tabs.find(tab => tab.id === activeTab)?.sections ?? [];

    return (
        <Dialog
            title={t('title')}
            closeLabel={t('termsClose')}
            onClose={onClose}
            className="h-[92dvh] max-w-4xl sm:h-[75vh]"
            bodyClassName="flex flex-col overflow-hidden p-0 sm:p-0 md:flex-row"
            footer={
                <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-muted-foreground">{t('termsLastUpdate')}</span>
                    <Button variant="outline" onClick={onClose}>{t('close')}</Button>
                </div>
            }
        >
            <nav className="scrollbar-none flex shrink-0 overflow-x-auto border-b px-3 md:w-56 md:flex-col md:border-r md:border-b-0 md:p-3">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        type="button"
                        aria-current={activeTab === tab.id ? 'page' : undefined}
                        onClick={() => setActiveTab(tab.id)}
                        className="shrink-0 border-b-2 border-transparent px-3 py-3 text-left text-sm whitespace-nowrap text-muted-foreground -outline-offset-2! transition-colors hover:text-foreground aria-[current=page]:border-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground md:rounded-md md:border-b-0 md:py-2 md:whitespace-normal md:aria-[current=page]:bg-muted"
                    >
                        {tab.label}
                    </button>
                ))}
            </nav>

            <div key={activeTab} className="min-h-0 flex-1 space-y-8 overflow-y-auto p-5 sm:p-8">
                {sections.map(({ heading, text }) => (
                    <section key={heading} className="max-w-prose">
                        <h3 className="text-lg font-semibold">{heading}</h3>
                        <div className="mt-2 space-y-3 text-muted-foreground">{renderMarkdown(text)}</div>
                    </section>
                ))}
            </div>
        </Dialog>
    );
};

export default TermsAndCopyrightModal;
