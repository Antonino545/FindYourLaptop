import { useState, useEffect } from 'react';
import { Plus, X } from 'lucide-react';

export interface Tag {
    id: string;
    label: string;
    emoji: string;
}

export interface ActiveFilter {
    type: string;
    value: string;
    label: string;
}

export interface IntentChipsProps {
    detectedTags: Tag[];
    availableTags: Tag[];
    onRemoveTag: (id: string) => void;
    onAddTag: (tag: Tag) => void;
    activeFilters?: ActiveFilter[];
    onRemoveFilter?: (type: string, value: string) => void;
    labels?: IntentChipsLabels;
}

export interface IntentChipsLabels {
    detected: string;
    add: string;
    selectTag: string;
    allActive: string;
    remove: string;
}

const DEFAULT_LABELS: IntentChipsLabels = {
    detected: 'From your request',
    add: 'Add',
    selectTag: 'Add a use',
    allActive: 'All uses are already added',
    remove: 'Remove'
};

/** Matches sm:w-60 plus a little air from the edge */
const MENU_WIDTH = 256;

export const IntentChips = ({
    detectedTags,
    availableTags,
    onRemoveTag,
    onAddTag,
    activeFilters = [],
    onRemoveFilter,
    labels = DEFAULT_LABELS
}: IntentChipsProps) => {
    const [removingIds, setRemovingIds] = useState<string[]>([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [opensLeft, setOpensLeft] = useState(false);

    // Clear any IDs that are no longer in detectedTags to avoid memory leaks or stale state
    useEffect(() => {
        setRemovingIds((prev) => prev.filter((id) => detectedTags.some((tag) => tag.id === id)));
    }, [detectedTags]);

    const hasTags = detectedTags && detectedTags.length > 0;
    const hasFilters = activeFilters && activeFilters.length > 0;

    if (!hasTags && !hasFilters) {
        return null;
    }

    const handleRemove = (id: string) => {
        setRemovingIds((prev) => [...prev, id]);
        setTimeout(() => {
            onRemoveTag(id);
        }, 150); // duration-150 matches the 150ms delay
    };

    return (
        <div className="relative flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-1 text-muted-foreground">{labels.detected}</span>
            {/* Highlighted like a marker on paper: these are the words the search understood */}
            {detectedTags.map((tag) => (
                <div
                    key={tag.id}
                    className={`inline-flex min-h-8 items-center rounded-sm bg-highlight pl-2.5 font-semibold text-highlight-foreground transition duration-150 ease-out ${
                        removingIds.includes(tag.id) ? 'pointer-events-none scale-95 opacity-0' : 'scale-100 opacity-100'
                    }`}
                >
                    <span>{tag.label}</span>
                    <button
                        type="button"
                        onClick={() => handleRemove(tag.id)}
                        className="inline-flex size-8 items-center justify-center opacity-65 transition-opacity hover:opacity-100"
                        aria-label={`${labels.remove} ${tag.label}`}
                    >
                        <X className="size-3.5" />
                    </button>
                </div>
            ))}
            {activeFilters.map((filter) => (
                <button
                    key={`filter-${filter.type}`}
                    type="button"
                    onClick={() => onRemoveFilter && onRemoveFilter(filter.type, filter.value)}
                    className="group inline-flex min-h-8 items-center gap-2 rounded-sm bg-highlight px-2.5 font-semibold text-highlight-foreground"
                    aria-label={`${labels.remove} ${filter.label}`}
                >
                    <span>{filter.label}</span>
                    <X className="size-3.5 opacity-65 transition-opacity group-hover:opacity-100" />
                </button>
            ))}
            {/* On a phone the menu spans the row; from sm up it hangs from the button, on the side with room */}
            <div className="sm:relative">
                <button
                    type="button"
                    aria-expanded={showDropdown}
                    onClick={event => {
                        const { left } = event.currentTarget.getBoundingClientRect();
                        setOpensLeft(left + MENU_WIDTH > document.documentElement.clientWidth);
                        setShowDropdown(prev => !prev);
                    }}
                    className="inline-flex min-h-8 items-center gap-1 rounded-sm border border-input px-2.5 font-semibold transition-colors hover:border-foreground"
                >
                    <Plus className="size-3.5" />
                    {labels.add}
                </button>
                {showDropdown && (
                    <>
                        <button
                            type="button"
                            tabIndex={-1}
                            aria-label="Close dropdown overlay"
                            className="fixed inset-0 z-10 cursor-default!"
                            onClick={() => setShowDropdown(false)}
                        />
                        <div className={`absolute inset-x-0 z-20 mt-1 sm:w-60 ${opensLeft ? 'sm:left-auto' : 'sm:right-auto'} rounded-md border border-input bg-popover p-1 shadow-sm`}>
                            <p className="px-2 py-1.5 text-xs text-muted-foreground">{labels.selectTag}</p>
                            <div className="max-h-56 overflow-y-auto">
                                {availableTags.map((tag) => (
                                    <button
                                        key={tag.id}
                                        type="button"
                                        onClick={() => {
                                            onAddTag(tag);
                                            setShowDropdown(false);
                                        }}
                                        className="w-full rounded-sm px-2 py-2 text-left transition-colors hover:bg-muted"
                                    >
                                        {tag.label}
                                    </button>
                                ))}
                                {availableTags.length === 0 && (
                                    <p className="px-2 py-2">{labels.allActive}</p>
                                )}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default IntentChips;
