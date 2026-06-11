import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

interface AlertProps {
    title: string;
    description: string;
    suggestion?: string;
    actionLabel?: string;
    onAction?: () => void;
    icon?: React.ReactNode;
    className?: string;
}

const Alert: React.FC<AlertProps> = ({
                                         title,
                                         description,
                                         suggestion,
                                         actionLabel,
                                         onAction,
                                         icon,
                                         className = ""
                                     }) => {
    const { t } = useLanguage();
    const defaultIcon = (
        <svg
            className="w-12 h-12 text-white/80"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
        >
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.5-1.01-5.986-2.709M15 3H9v2.191A7.962 7.962 0 0112 7c2.34 0 4.5 1.01 5.986 2.709V3z"
            />
        </svg>
    );

    return (
        <div className={`flex justify-center items-center mt-12 px-4 ${className}`}>
            <div
                className="max-w-lg w-full rounded-2xl overflow-hidden border shadow-xl"
                style={{
                    background: "rgba(120, 140, 255, 0.25)",
                    backdropFilter: "blur(20px)",
                    WebkitBackdropFilter: "blur(20px)",
                    borderColor: "rgba(120, 140, 255, 0.3)"
                }}
            >
                <div className="p-8 text-center">
                    {/* Icon */}
                    <div className="flex justify-center mb-6">
                        <div
                            className="p-4 rounded-full"
                            style={{
                                background: "rgba(255, 255, 255, 0.15)",
                                backdropFilter: "blur(10px)"
                            }}
                        >
                            {icon || defaultIcon}
                        </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-2xl font-bold text-white mb-3">
                        {title}
                    </h3>

                    {/* Description */}
                    <p className="text-white/80 text-base leading-relaxed mb-6">
                        {description}
                    </p>

                    {/* Suggestion */}
                    {suggestion && (
                        <div className="space-y-2 text-sm mb-6">
                            <div
                                className="p-3 rounded-lg text-left"
                                style={{
                                    background: "rgba(255, 255, 255, 0.1)",
                                    backdropFilter: "blur(10px)"
                                }}
                            >
                                <div className="flex items-center text-white/90">
                                    <span className="mr-2">💡</span>
                                    <span className="font-medium">{t('suggestionLabel')}</span>
                                </div>
                                <div className="text-white/70 mt-1 ml-6">
                                    {suggestion}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action Button */}
                    {actionLabel && onAction && (
                        <button
                            className="px-6 py-3 rounded-xl font-semibold text-white transition-all duration-200 hover:scale-105 active:scale-95"
                            style={{
                                background: "rgba(255, 255, 255, 0.2)",
                                backdropFilter: "blur(10px)",
                                border: "1px solid rgba(255, 255, 255, 0.3)"
                            }}
                            onClick={onAction}
                        >
                            {actionLabel}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Alert;