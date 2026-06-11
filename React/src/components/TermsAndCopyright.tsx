import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "../context/LanguageContext";

interface TermsAndCopyrightModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const TermsAndCopyrightModal: React.FC<TermsAndCopyrightModalProps> = ({
    isOpen,
    onClose,
}) => {
    const { t } = useLanguage();

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    if (!isOpen) return null;

    // Helper to render newlines in text
    const renderTextWithNewlines = (text: string) => {
        return text.split('\n').map((line, index) => (
            <React.Fragment key={index}>
                {line}
                {index < text.split('\n').length - 1 && <br />}
            </React.Fragment>
        ));
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#11111b]/80 backdrop-blur-md transition-all duration-300 animate-in fade-in">
            <div className="bg-[#1e1e2e]/95 border border-[#313244] rounded-2xl shadow-2xl p-6 md:p-8 w-full max-w-2xl mx-auto relative max-h-[85vh] overflow-y-auto scrollbar-thin scrollbar-thumb-[#313244] scrollbar-track-transparent animate-in zoom-in-95 duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-[#a6adc8] hover:text-[#cba6f7] text-2xl font-bold transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#313244]/50"
                    aria-label={t('termsClose')}
                >
                    ×
                </button>

                <h1 className="text-2xl md:text-3xl font-extrabold text-[#cba6f7] mb-6 text-center border-b border-[#313244] pb-4">
                    {t('termsTitle')}
                </h1>

                <div className="space-y-6 text-[#cdd6f4]">
                    <div>
                        <h2 className="text-lg font-bold text-[#f5c2e7] mb-2">
                            {t('termsDataOriginTitle')}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#a6adc8]">
                            {t('termsDataOriginText')}
                        </p>
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-[#f5c2e7] mb-2">
                            {t('termsCopyrightTitle')}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#a6adc8]">
                            {t('termsCopyrightText')}
                        </p>
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-[#f5c2e7] mb-2">
                            {t('termsAffiliationTitle')}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#a6adc8]">
                            {t('termsAffiliationText')}
                        </p>
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-[#f5c2e7] mb-2">
                            {t('termsLiabilityTitle')}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#a6adc8]">
                            {t('termsLiabilityText')}
                        </p>
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-[#f5c2e7] mb-2">
                            {t('termsTrademarksTitle')}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#a6adc8]">
                            {t('termsTrademarksText')}
                        </p>
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-[#f5c2e7] mb-2">
                            {t('termsLawTitle')}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#a6adc8]">
                            {t('termsLawText')}
                        </p>
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-[#f5c2e7] mb-2">
                            {t('termsPrivacyTitle')}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#a6adc8]">
                            {renderTextWithNewlines(t('termsPrivacyText'))}
                        </p>
                    </div>
                </div>

                <div className="flex flex-col items-center gap-4 mt-8 pt-4 border-t border-[#313244]">
                    <Button
                        variant="default"
                        size="lg"
                        onClick={onClose}
                        className="bg-[#cba6f7] hover:bg-[#b4befe] text-[#11111b] font-bold px-8 py-3 rounded-xl shadow-lg transition duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                        {t('termsBackToHome')}
                    </Button>
                    <p className="text-[#a6adc8] text-xs font-medium">
                        {t('termsLastUpdate')}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default TermsAndCopyrightModal;
