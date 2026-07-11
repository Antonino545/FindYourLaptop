import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "../context/LanguageContext";
import { FileText, Shield, Cookie, Percent, Mail, X, Info } from 'lucide-react';

interface TermsAndCopyrightModalProps {
    isOpen: boolean;
    onClose: () => void;
    defaultTab?: 'terms' | 'privacy' | 'cookies' | 'affiliate' | 'contact' | 'about';
}

type TabType = 'terms' | 'privacy' | 'cookies' | 'affiliate' | 'contact' | 'about';

const TermsAndCopyrightModal: React.FC<TermsAndCopyrightModalProps> = ({
    isOpen,
    onClose,
    defaultTab = 'terms',
}) => {
    const { t } = useLanguage();
    const [activeTab, setActiveTab] = useState<TabType>(defaultTab);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
            setActiveTab(defaultTab);
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen, defaultTab]);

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
                    <strong key={match.index} className="font-bold text-primary">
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
                    <li key={index} className="ml-6 list-disc text-sm text-muted-foreground mb-2 leading-relaxed">
                        {parts}
                    </li>
                );
            }

            if (trimmed === '') {
                return <div key={index} className="h-3" />;
            }

            return (
                <p key={index} className="text-sm leading-relaxed text-muted-foreground mb-3">
                    {parts}
                </p>
            );
        });
    };

    const tabsList = [
        { id: 'about' as TabType, label: t('termsTabAbout') || 'Chi Siamo', icon: Info },
        { id: 'terms' as TabType, label: t('termsTabTerms') || 'Terms', icon: FileText },
        { id: 'privacy' as TabType, label: t('termsTabPrivacy') || 'Privacy', icon: Shield },
        { id: 'cookies' as TabType, label: t('termsTabCookies') || 'Cookies', icon: Cookie },
        { id: 'affiliate' as TabType, label: t('termsTabAffiliate') || 'Affiliation', icon: Percent },
        { id: 'contact' as TabType, label: t('termsTabContact') || 'Contacts', icon: Mail },
    ];

    const renderTabContent = () => {
        switch (activeTab) {
            case 'about':
                return (
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                            🎓 {t('termsAboutTitle')}
                        </h2>
                        <div className="text-sm leading-relaxed text-muted-foreground">
                            {renderMarkdown(t('termsAboutText') || '')}
                        </div>
                    </div>
                );
            case 'terms':
                return (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-lg font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                                📊 {t('termsDataOriginTitle')}
                            </h2>
                            <div className="text-sm leading-relaxed text-muted-foreground">
                                {renderMarkdown(t('termsDataOriginText'))}
                            </div>
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                                ⚖️ {t('termsCopyrightTitle')}
                            </h2>
                            <div className="text-sm leading-relaxed text-muted-foreground">
                                {renderMarkdown(t('termsCopyrightText'))}
                            </div>
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                                ⚠️ {t('termsLiabilityTitle')}
                            </h2>
                            <div className="text-sm leading-relaxed text-muted-foreground">
                                {renderMarkdown(t('termsLiabilityText'))}
                            </div>
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                                🏷️ {t('termsTrademarksTitle')}
                            </h2>
                            <div className="text-sm leading-relaxed text-muted-foreground">
                                {renderMarkdown(t('termsTrademarksText'))}
                            </div>
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                                🏛️ {t('termsLawTitle')}
                            </h2>
                            <div className="text-sm leading-relaxed text-muted-foreground">
                                {renderMarkdown(t('termsLawText'))}
                            </div>
                        </div>
                    </div>
                );
            case 'privacy':
                return (
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                            🛡️ {t('termsPrivacyTitle')}
                        </h2>
                        <div className="text-sm leading-relaxed text-muted-foreground">
                            {renderMarkdown(t('termsPrivacyText'))}
                        </div>
                    </div>
                );
            case 'cookies':
                return (
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                            🍪 {t('termsTabCookies')}
                        </h2>
                        <div className="text-sm leading-relaxed text-muted-foreground">
                            {renderMarkdown(t('termsCookieText') || '')}
                        </div>
                    </div>
                );
            case 'affiliate':
                return (
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                            🤝 {t('termsTabAffiliate')}
                        </h2>
                        <div className="text-sm leading-relaxed text-muted-foreground">
                            {renderMarkdown(t('termsAffiliateText') || '')}
                        </div>
                    </div>
                );
            case 'contact':
                return (
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-[#ec4899] mb-2 flex items-center gap-2">
                            ✉️ {t('termsTabContact')}
                        </h2>
                        <div className="text-sm leading-relaxed text-muted-foreground">
                            {renderMarkdown(t('termsContactText') || '')}
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-background/80 backdrop-blur-md transition-all duration-300 animate-in fade-in">
            <div className="bg-background/95 border border-border rounded-2xl shadow-2xl w-full max-w-4xl mx-auto relative flex flex-col md:flex-row h-[90vh] md:h-[75vh] overflow-hidden animate-in zoom-in-95 duration-200">
                
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-muted-foreground hover:text-primary text-2xl font-bold transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-border/50 z-10"
                    aria-label={t('termsClose')}
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Sidebar Navigation - Desktop */}
                <div className="hidden md:flex flex-col w-64 bg-background/40 border-r border-border p-5 shrink-0 pt-16">
                    <h2 className="text-primary text-xs font-bold uppercase tracking-wider mb-6 px-3">
                        {t('title') || 'FindYourLaptop'}
                    </h2>
                    <nav className="space-y-1">
                        {tabsList.map(tab => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`w-full flex items-center space-x-3 px-3 py-3.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                                        isActive
                                            ? 'bg-gradient-to-r from-primary/15 to-[#3b82f6]/5 text-primary border-l-4 border-primary'
                                            : 'text-muted-foreground hover:text-foreground hover:bg-border/40 border-l-4 border-transparent'
                                    }`}
                                >
                                    <Icon className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Horizontal navigation - Mobile */}
                <div className="md:hidden flex overflow-x-auto border-b border-border bg-background/20 p-2 pt-12 shrink-0 scrollbar-none space-x-1">
                    {tabsList.map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                                    isActive
                                        ? 'bg-primary text-popover shadow-md'
                                        : 'bg-border/50 text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col min-h-0 bg-transparent">
                    {/* Header */}
                    <div className="p-6 md:p-8 border-b border-border/50 pb-4 hidden md:block">
                        <h1 className="text-2xl font-extrabold text-primary">
                            {tabsList.find(t => t.id === activeTab)?.label}
                        </h1>
                    </div>

                    {/* Scrollable text content */}
                    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
                        {renderTabContent()}
                    </div>

                    {/* Footer */}
                    <div className="p-4 md:px-8 border-t border-border/50 flex items-center justify-between shrink-0 bg-background/10">
                        <span className="text-muted-foreground text-xs font-medium">
                            {t('termsLastUpdate')}
                        </span>
                        <Button
                            variant="default"
                            size="sm"
                            onClick={onClose}
                            className="bg-primary hover:bg-primary text-background font-bold px-6 py-2 rounded-xl shadow-lg transition duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                        >
                            {t('close') || 'Close'}
                        </Button>
                    </div>

                </div>

            </div>
        </div>
    );
};

export default TermsAndCopyrightModal;
