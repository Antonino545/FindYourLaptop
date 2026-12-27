import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import IntentChips from '../components/GuidedFinderWizard/IntentChips';

describe('IntentChips', () => {
    const mockOnRemoveTag = vi.fn();
    const mockOnAddTag = vi.fn();

    const sampleTags = [
        { id: 'gaming', label: 'Gaming', emoji: '🎮' },
        { id: 'office-business', label: 'Office & Business', emoji: '📁' },
        { id: 'unknown-tag', label: 'Some custom tag', emoji: '🌟' }
    ];

    it('renders nothing when detectedTags is empty or null', () => {
        const { container } = render(
            <IntentChips
                detectedTags={[]}
                availableTags={[]}
                onRemoveTag={mockOnRemoveTag}
                onAddTag={mockOnAddTag}
            />
        );
        expect(container.firstChild).toBeNull();
    });

    it('renders the label, tags and "Add" button when tags are provided', () => {
        render(
            <IntentChips
                detectedTags={sampleTags}
                availableTags={[]}
                onRemoveTag={mockOnRemoveTag}
                onAddTag={mockOnAddTag}
            />
        );

        expect(screen.getByText('From your request')).toBeInTheDocument();
        expect(screen.getByText('Gaming')).toBeInTheDocument();
        expect(screen.getByText('Office & Business')).toBeInTheDocument();
        expect(screen.getByText('Some custom tag')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
    });

    it('marks every detected tag with the highlight color', () => {
        render(
            <IntentChips
                detectedTags={sampleTags}
                availableTags={[]}
                onRemoveTag={mockOnRemoveTag}
                onAddTag={mockOnAddTag}
            />
        );

        for (const { label } of sampleTags) {
            expect(screen.getByText(label).closest('div')).toHaveClass('bg-highlight');
        }
    });

    it('opens the dropdown when "Add" is clicked and calls onAddTag when a tag option is selected', () => {
        const availableTags = [
            { id: 'design-editing', label: 'Design & Editing', emoji: '🎨' }
        ];
        render(
            <IntentChips
                detectedTags={sampleTags}
                availableTags={availableTags}
                onRemoveTag={mockOnRemoveTag}
                onAddTag={mockOnAddTag}
            />
        );

        // Click "Add" to open dropdown
        const addButton = screen.getByRole('button', { name: 'Add' });
        fireEvent.click(addButton);

        // Dropdown option should be visible
        const tagOption = screen.getByText('Design & Editing');
        expect(tagOption).toBeInTheDocument();

        // Click the option
        fireEvent.click(tagOption);

        // Expect onAddTag to be called with the selected tag
        expect(mockOnAddTag).toHaveBeenCalledWith({ id: 'design-editing', label: 'Design & Editing', emoji: '🎨' });
    });

    it('triggers removal animation and calls onRemoveTag after 150ms', () => {
        vi.useFakeTimers();
        render(
            <IntentChips
                detectedTags={sampleTags}
                availableTags={[]}
                onRemoveTag={mockOnRemoveTag}
                onAddTag={mockOnAddTag}
            />
        );

        const gamingTagContainer = screen.getByText('Gaming').closest('div');
        const removeButtons = screen.getAllByRole('button');
        // The remove button is the SVG parent button inside each tag
        const removeGamingBtn = removeButtons.find(btn => btn.getAttribute('aria-label') === 'Remove Gaming');
        
        expect(removeGamingBtn).toBeDefined();
        expect(gamingTagContainer).toHaveClass('opacity-100');

        fireEvent.click(removeGamingBtn!);

        // It should immediately add the opacity-0 scale-95 transition-out classes
        expect(gamingTagContainer).toHaveClass('opacity-0');
        expect(gamingTagContainer).toHaveClass('scale-95');

        // onRemoveTag shouldn't be called yet
        expect(mockOnRemoveTag).not.toHaveBeenCalled();

        // Advance timers by 150ms
        act(() => {
            vi.advanceTimersByTime(150);
        });

        // onRemoveTag should now be called
        expect(mockOnRemoveTag).toHaveBeenCalledWith('gaming');
        
        vi.useRealTimers();
    });
});
