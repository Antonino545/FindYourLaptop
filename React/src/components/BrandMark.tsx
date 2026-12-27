import React from 'react';

/** Laptop with a magnifier, the same drawing as public/icon.svg. */
const BrandMark: React.FC<{ className?: string }> = ({ className }) => (
    <svg viewBox="1.6 2.6 12.8 10.8" className={className} aria-hidden="true" fill="none">
        <rect x="3.2" y="3" width="9.6" height="7.4" rx="1.4" fill="currentColor" />
        <rect x="2" y="11.3" width="12" height="1.7" rx=".85" fill="currentColor" />
        <path d="M8.8 7.5L10 8.7" className="stroke-brand" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="7.5" cy="6.2" r="1.7" className="stroke-brand" strokeWidth="1.2" />
    </svg>
);

export default BrandMark;
