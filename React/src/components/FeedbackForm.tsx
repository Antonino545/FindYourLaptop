import React, { useReducer } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { submitFeedback } from '../utils/laptopApi';
import type { Laptop } from '../types/Laptop';
import { Button } from './ui/button';
import { Chip } from './ui/chip';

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
        const searchLabel = searchMode === 'semantic' ? query : 'Classic Category Search';
        const payload = {
            query: state.includeDetails ? searchLabel : '',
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
            <div role="status" className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-5 sm:p-6">
                <p className="font-semibold">{t('feedbackSuccess')}</p>
                <Button variant="outline" size="sm" onClick={() => dispatch({ type: 'SET_STATUS', payload: 'idle' })}>
                    {t('close')}
                </Button>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="rounded-lg border bg-card p-5 sm:p-8">
            <div className="max-w-2xl space-y-6">
                <div>
                    <h3 className="text-xl font-bold">{t('feedbackTitle')}</h3>
                    <p className="mt-1 text-muted-foreground">{t('feedbackSubtitle')}</p>
                    <p className="mt-3 text-sm">
                        <strong className="font-semibold">{t('feedbackTipTitle').replace('💡 ', '')}</strong>{' '}
                        {t(searchMode === 'semantic' ? 'feedbackTipSemantic' : 'feedbackTipClassic')}
                    </p>
                </div>

                <fieldset>
                    <legend className="text-sm font-semibold">{t('feedbackReasonLabel')}</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {REASONS.map((reason) => (
                            <Chip
                                key={reason.id}
                                selected={state.selectedReason === reason.id}
                                onClick={() => dispatch({ type: 'SET_REASON', payload: reason.id })}
                            >
                                {t(reason.labelKey)}
                            </Chip>
                        ))}
                    </div>
                </fieldset>

                <textarea
                    id="feedback-textarea"
                    name="feedback-text"
                    aria-label={t('feedbackPlaceholder')}
                    value={state.feedbackText}
                    onChange={(e) => dispatch({ type: 'SET_TEXT', payload: e.target.value })}
                    placeholder={t('feedbackPlaceholder')}
                    className="block min-h-28 w-full resize-y rounded-md border border-input bg-transparent p-3 placeholder:text-muted-foreground"
                    required={!state.selectedReason}
                />

                <label htmlFor="include-details" className="flex items-start gap-3 text-sm">
                    <input
                        id="include-details"
                        type="checkbox"
                        checked={state.includeDetails}
                        onChange={(e) => dispatch({ type: 'SET_INCLUDE_DETAILS', payload: e.target.checked })}
                        className="mt-0.5 size-4 shrink-0 accent-foreground"
                    />
                    <span>
                        {t('feedbackIncludeDetails')}
                        {state.includeDetails && searchMode === 'semantic' && query && (
                            <span className="block text-muted-foreground">“{query}”</span>
                        )}
                    </span>
                </label>

                {state.submitStatus === 'error' && (
                    <p role="alert" className="text-sm font-semibold text-destructive">{t('feedbackError')}</p>
                )}

                <Button
                    type="submit"
                    disabled={state.isSubmitting || (!state.feedbackText.trim() && !state.selectedReason)}
                >
                    {t(state.isSubmitting ? 'feedbackSubmitting' : 'feedbackSubmit')}
                </Button>
            </div>
        </form>
    );
};

export default FeedbackForm;
