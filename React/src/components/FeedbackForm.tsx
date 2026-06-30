import React, { useReducer } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { submitFeedback } from '../utils/laptopApi';
import type { Laptop } from '../types/Laptop';
import { MessageSquare, Send, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

interface FeedbackFormProps {
    query: string;
    searchMode: 'classic' | 'semantic';
    filters: any;
    results: Laptop[];
}

const REASONS = [
    { id: 'results_not_relevant', labelKey: 'feedbackReason1' },
    { id: 'prices_incorrect', labelKey: 'feedbackReason2' },
    { id: 'missing_brands', labelKey: 'feedbackReason3' },
    { id: 'other', labelKey: 'feedbackReason4' }
];

interface FeedbackState {
    selectedReason: string;
    feedbackText: string;
    includeDetails: boolean;
    isSubmitting: boolean;
    submitStatus: 'idle' | 'success' | 'error';
}

type FeedbackAction =
    | { type: 'SET_REASON'; payload: string }
    | { type: 'SET_TEXT'; payload: string }
    | { type: 'SET_INCLUDE_DETAILS'; payload: boolean }
    | { type: 'SUBMIT_START' }
    | { type: 'SUBMIT_SUCCESS' }
    | { type: 'SUBMIT_ERROR' }
    | { type: 'SET_STATUS'; payload: 'idle' | 'success' | 'error' };

const initialState: FeedbackState = {
    selectedReason: '',
    feedbackText: '',
    includeDetails: true,
    isSubmitting: false,
    submitStatus: 'idle'
};

function feedbackReducer(state: FeedbackState, action: FeedbackAction): FeedbackState {
    switch (action.type) {
        case 'SET_REASON':
            return { ...state, selectedReason: action.payload };
        case 'SET_TEXT':
            return { ...state, feedbackText: action.payload };
        case 'SET_INCLUDE_DETAILS':
            return { ...state, includeDetails: action.payload };
        case 'SUBMIT_START':
            return { ...state, isSubmitting: true, submitStatus: 'idle' };
        case 'SUBMIT_SUCCESS':
            return {
                ...state,
                isSubmitting: false,
                submitStatus: 'success',
                feedbackText: '',
                selectedReason: ''
            };
        case 'SUBMIT_ERROR':
            return { ...state, isSubmitting: false, submitStatus: 'error' };
        case 'SET_STATUS':
            return { ...state, submitStatus: action.payload };
        default:
            return state;
    }
}

const FeedbackForm: React.FC<FeedbackFormProps> = ({
    query,
    searchMode,
    filters,
    results
}) => {
    const { t } = useLanguage();
    const [state, dispatch] = useReducer(feedbackReducer, initialState);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!state.feedbackText.trim() && !state.selectedReason) return;

        dispatch({ type: 'SUBMIT_START' });

        // Prepare feedback payload
        const payload = {
            query: searchMode === 'semantic' ? query : 'Classic Category Search',
            feedback: state.feedbackText,
            feedbackReason: state.selectedReason ? t(REASONS.find(r => r.id === state.selectedReason)?.labelKey || '') : 'None',
            searchMode,
            filters: state.includeDetails ? filters : {},
            results: state.includeDetails ? results : []
        };

        const success = await submitFeedback(payload);

        if (success) {
            dispatch({ type: 'SUBMIT_SUCCESS' });
        } else {
            dispatch({ type: 'SUBMIT_ERROR' });
        }
    };

    if (state.submitStatus === 'success') {
        return (
            <div className="mt-8 bg-[#181825]/40 backdrop-blur-md border border-[#313244] rounded-2xl p-6 sm:p-8 text-center shadow-lg animate-reveal max-w-3xl mx-auto">
                <div className="flex justify-center mb-4">
                    <div className="bg-[#22c55e]/10 p-3 rounded-full text-[#22c55e]">
                        <CheckCircle2 className="w-10 h-10" />
                    </div>
                </div>
                <h3 className="text-xl font-bold text-[#cdd6f4] mb-2">
                    {t('feedbackSuccess')}
                </h3>
                <p className="text-sm text-[#a6adc8] mb-6">
                    {t('feedbackSubtitle')}
                </p>
                <button
                    onClick={() => dispatch({ type: 'SET_STATUS', payload: 'idle' })}
                    className="bg-[#313244] hover:bg-[#45475a] text-[#cdd6f4] px-6 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                    type="button"
                >
                    {t('close')}
                </button>
            </div>
        );
    }

    return (
        <div className="mt-12 bg-[#181825]/45 backdrop-blur-md border border-[#313244] hover:border-[#45475a]/80 transition-all rounded-3xl p-6 sm:p-8 shadow-xl max-w-3xl mx-auto animate-reveal relative overflow-hidden">
            {/* Glowing accent decorations */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#cba6f7]/5 to-[#89b4fa]/5 rounded-full blur-2xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-[#f38ba8]/5 to-[#cba6f7]/5 rounded-full blur-2xl pointer-events-none"></div>

            <div className="flex items-center space-x-3 mb-4">
                <div className="bg-[#cba6f7]/10 p-2.5 rounded-2xl text-[#cba6f7]">
                    <MessageSquare className="w-6 h-6" />
                </div>
                <div>
                    <h3 className="text-lg sm:text-xl font-bold text-[#cdd6f4]">
                        {t('feedbackTitle')}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#a6adc8]">
                        {t('feedbackSubtitle')}
                    </p>
                </div>
            </div>

            {/* Dynamic Search Tips Banner */}
            <div className="bg-[#89b4fa]/5 border border-[#89b4fa]/20 rounded-2xl p-4 mb-6 flex items-start space-x-3">
                <div className="text-[#89b4fa] mt-0.5 shrink-0">
                    <Sparkles className="w-5 h-5" />
                </div>
                <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#89b4fa] mb-1">
                        {t('feedbackTipTitle')}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#a6adc8] leading-relaxed">
                        {searchMode === 'semantic' ? t('feedbackTipSemantic') : t('feedbackTipClassic')}
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                {/* Reason Selection */}
                <div>
                    <label className="block text-xs sm:text-sm font-bold text-[#a6adc8] mb-3">
                        {t('feedbackReasonLabel')}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {REASONS.map((reason) => (
                            <button
                                key={reason.id}
                                type="button"
                                onClick={() => dispatch({ type: 'SET_REASON', payload: reason.id })}
                                className={`text-left px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                                    state.selectedReason === reason.id
                                        ? 'bg-[#cba6f7]/10 border-[#cba6f7] text-[#cba6f7] shadow-[0_0_12px_rgba(203,166,247,0.15)]'
                                        : 'bg-[#313244]/40 border-[#45475a] text-[#cdd6f4] hover:bg-[#313244]/80 hover:border-[#585b70]'
                                }`}
                            >
                                {t(reason.labelKey)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Feedback Textarea */}
                <div>
                    <textarea
                        id="feedback-textarea"
                        name="feedback-text"
                        aria-label={t('feedbackPlaceholder')}
                        value={state.feedbackText}
                        onChange={(e) => dispatch({ type: 'SET_TEXT', payload: e.target.value })}
                        placeholder={t('feedbackPlaceholder')}
                        className="w-full min-h-[100px] bg-[#1e1e2e]/50 border border-[#45475a] focus:border-[#cba6f7] text-[#cdd6f4] placeholder-[#585b70] p-4 rounded-2xl text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-[#cba6f7] transition-all resize-y"
                        required={!state.selectedReason}
                    />
                </div>

                {/* Include Details Checkbox */}
                <div className="flex items-start space-x-3 bg-[#313244]/20 border border-[#313244]/55 px-4 py-3.5 rounded-2xl">
                    <input
                        id="include-details"
                        type="checkbox"
                        checked={state.includeDetails}
                        onChange={(e) => dispatch({ type: 'SET_INCLUDE_DETAILS', payload: e.target.checked })}
                        className="rounded text-[#cba6f7] focus:ring-[#cba6f7] bg-[#313244] border-[#45475a] h-4.5 w-4.5 mt-0.5 cursor-pointer accent-[#cba6f7]"
                    />
                    <label htmlFor="include-details" className="text-xs text-[#a6adc8] leading-normal select-none cursor-pointer">
                        {t('feedbackIncludeDetails')}
                        {state.includeDetails && (
                            <span className="block mt-1 text-[10px] text-[#89b4fa] font-semibold">
                                {searchMode === 'semantic' ? `Query: "${query}"` : 'Classic Search'} • {results.length} laptops
                            </span>
                        )}
                    </label>
                </div>

                {/* Error Banner */}
                {state.submitStatus === 'error' && (
                    <div className="bg-[#f38ba8]/10 border border-[#f38ba8]/20 rounded-2xl p-4 flex items-center space-x-3 text-[#f38ba8]">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        <span className="text-xs sm:text-sm font-semibold">{t('feedbackError')}</span>
                    </div>
                )}

                {/* Submit Action */}
                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={state.isSubmitting || (!state.feedbackText.trim() && !state.selectedReason)}
                        className="flex items-center space-x-2 bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] hover:from-[#b4befe] hover:to-[#cba6f7] disabled:from-[#313244] disabled:to-[#313244] disabled:text-[#585b70] disabled:cursor-not-allowed text-[#1e1e2e] font-bold py-3 px-8 rounded-xl text-xs sm:text-sm transition-all shadow-lg hover:shadow-xl active:scale-95 cursor-pointer"
                    >
                        {state.isSubmitting ? (
                            <>
                                <div className="w-4 h-4 border-2 border-t-transparent border-[#1e1e2e] rounded-full animate-spin"></div>
                                <span>{t('feedbackSubmitting')}</span>
                            </>
                        ) : (
                            <>
                                <Send className="w-4 h-4" />
                                <span>{t('feedbackSubmit')}</span>
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default FeedbackForm;
