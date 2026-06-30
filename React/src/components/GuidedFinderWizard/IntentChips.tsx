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
            return 'bg-[#cba6f7]/15 border-[#cba6f7]/40 text-[#cba6f7]';
        }
        if (identifier.includes('office')) {
            return 'bg-[#89b4fa]/15 border-[#89b4fa]/40 text-[#89b4fa]';
        }
        if (identifier.includes('travel')) {
            return 'bg-[#a6e3a1]/15 border-[#a6e3a1]/40 text-[#a6e3a1]';
        }
        if (identifier.includes('budget')) {
            return 'bg-[#f9e2af]/15 border-[#f9e2af]/40 text-[#f9e2af]';
        }
        if (identifier.includes('design')) {
            return 'bg-[#f5c2e7]/15 border-[#f5c2e7]/40 text-[#f5c2e7]';
        }
        if (identifier.includes('performance')) {
            return 'bg-[#fab387]/15 border-[#fab387]/40 text-[#fab387]';
        }
        return 'bg-[#313244]/60 border-[#45475a]/50 text-[#cdd6f4]';
    };

    return (
        <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="text-[#a6adc8] text-xs font-medium select-none">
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
                        className="group inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#313244]/60 hover:bg-[#45475a]/60 text-[#cdd6f4] border border-[#45475a]/50 hover:border-[#f38ba8]/40 text-xs font-semibold transition-all duration-150 cursor-pointer"
                        aria-label={`Remove filter ${filter.label}`}
                    >
                        <span>{filter.label}</span>
                        <X className="w-3 h-3 text-[#a6adc8] group-hover:text-[#f38ba8] transition-colors" />
                    </button>
                );
            })}
            <div className="relative inline-block">
                <button
                    type="button"
                    onClick={() => setShowDropdown(prev => !prev)}
                    className="inline-flex items-center rounded-full border border-dashed border-[#45475a]/80 text-[#a6adc8] hover:border-[#cba6f7]/60 hover:text-[#cba6f7] px-3 py-1 text-xs font-semibold transition-all cursor-pointer bg-transparent focus:outline-none"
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
                        <div className="absolute left-0 mt-1.5 z-20 w-56 rounded-xl border border-[#313244] bg-[#181825]/95 p-1.5 shadow-2xl backdrop-blur-md text-left">
                            <div className="px-2.5 py-1 text-[10px] font-extrabold text-[#585b70] uppercase tracking-wider select-none">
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
                                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#cdd6f4] hover:bg-[#313244]/80 hover:text-[#cba6f7] transition-all flex items-center gap-2.5 cursor-pointer border-0 bg-transparent"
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
                                    <div className="px-2.5 py-2 text-xs font-medium text-[#585b70] italic">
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
