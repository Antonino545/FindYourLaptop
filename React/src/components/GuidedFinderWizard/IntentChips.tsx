import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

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
}

export const IntentChips = ({
    detectedTags,
    availableTags,
    onRemoveTag,
    onAddTag,
    activeFilters = [],
    onRemoveFilter
}: IntentChipsProps) => {
    const [removingIds, setRemovingIds] = useState<string[]>([]);
    const [showDropdown, setShowDropdown] = useState(false);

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

    const getTagColors = (id: string, label: string) => {
        const identifier = `${id} ${label}`.toLowerCase();
        if (identifier.includes('gaming')) {
            return 'bg-primary/15 border-primary/40 text-primary';
        }
        if (identifier.includes('office')) {
            return 'bg-[#3b82f6]/15 border-[#3b82f6]/40 text-[#3b82f6]';
        }
        if (identifier.includes('travel')) {
            return 'bg-[#10b981]/15 border-[#10b981]/40 text-[#10b981]';
        }
        if (identifier.includes('budget')) {
            return 'bg-[#f59e0b]/15 border-[#f59e0b]/40 text-[#f59e0b]';
        }
        if (identifier.includes('design')) {
            return 'bg-[#ec4899]/15 border-[#ec4899]/40 text-[#ec4899]';
        }
        if (identifier.includes('performance')) {
            return 'bg-[#f97316]/15 border-[#f97316]/40 text-[#f97316]';
        }
        return 'bg-border/60 border-input/50 text-foreground';
    };

    return (
        <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="text-muted-foreground text-xs font-medium select-none">
                Detected &rarr;
            </span>
            {detectedTags.map((tag) => {
                const isRemoving = removingIds.includes(tag.id);
                const colorClasses = getTagColors(tag.id, tag.label);
                return (
                    <div
                        key={tag.id}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-150 ease-out transform ${colorClasses} ${
                            isRemoving ? 'opacity-0 scale-95 pointer-events-none' : 'opacity-100 scale-100'
                        }`}
                    >
                        <span className="flex items-center gap-1.5">
                            {tag.emoji ? (
                                <span className="text-sm select-none">{tag.emoji}</span>
                            ) : (
                                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                            )}
                            <span>{tag.label}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemove(tag.id)}
                          className="focus:outline-none text-inherit opacity-50 hover:opacity-100 transition-opacity cursor-pointer inline-flex items-center justify-center p-0.5"
                          aria-label={`Remove ${tag.label}`}
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                    </div>
                );
            })}
            {activeFilters.map((filter) => {
                return (
                    <button
                        key={`filter-${filter.type}`}
                        type="button"
                        onClick={() => onRemoveFilter && onRemoveFilter(filter.type, filter.value)}
                        className="group inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-border/60 hover:bg-input/60 text-foreground border border-input/50 hover:border-[#ef4444]/40 text-xs font-semibold transition-all duration-150 cursor-pointer"
                        aria-label={`Remove filter ${filter.label}`}
                    >
                        <span>{filter.label}</span>
                        <X className="w-3 h-3 text-muted-foreground group-hover:text-[#ef4444] transition-colors" />
                    </button>
                );
            })}
            <div className="relative inline-block">
                <button
                    type="button"
                    onClick={() => setShowDropdown(prev => !prev)}
                    className="inline-flex items-center rounded-full border border-dashed border-input/80 text-muted-foreground hover:border-primary/60 hover:text-primary px-3 py-1 text-xs font-semibold transition-all cursor-pointer bg-transparent focus:outline-none"
                >
                    + Add
                </button>
                {showDropdown && (
                    <>
                        <button
                            type="button"
                            aria-label="Close dropdown overlay"
                            className="fixed inset-0 z-10 cursor-default bg-transparent border-0 w-full h-full"
                            onClick={() => setShowDropdown(false)}
                        />
                        <div className="absolute left-0 mt-1.5 z-20 w-56 rounded-xl border border-border bg-card/95 p-1.5 shadow-2xl backdrop-blur-md text-left">
                            <div className="px-2.5 py-1 text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider select-none">
                                Select tag to add
                            </div>
                            <div className="max-h-48 overflow-y-auto space-y-0.5 mt-1 scrollbar-thin">
                                {availableTags.map((tag) => (
                                    <button
                                        key={tag.id}
                                        type="button"
                                        onClick={() => {
                                            onAddTag(tag);
                                            setShowDropdown(false);
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold text-foreground hover:bg-border/80 hover:text-primary transition-all flex items-center gap-2.5 cursor-pointer border-0 bg-transparent"
                                    >
                                        {tag.emoji ? (
                                            <span className="text-sm select-none">{tag.emoji}</span>
                                        ) : (
                                            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                                        )}
                                        <span>{tag.label}</span>
                                    </button>
                                ))}
                                {availableTags.length === 0 && (
                                    <div className="px-2.5 py-2 text-xs font-medium text-muted-foreground italic">
                                        All tags active
                                    </div>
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
