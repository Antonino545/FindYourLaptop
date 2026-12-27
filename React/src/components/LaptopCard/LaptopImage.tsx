import React, { useState } from 'react';
import { Laptop as LaptopIcon } from 'lucide-react';
import type { Laptop } from '../../types/Laptop';

/** Product photos come on white, so the plate stays white in both themes. */
export const LaptopImage: React.FC<{ laptop: Laptop }> = ({ laptop }) => {
    const [failed, setFailed] = useState(false);

    return (
        <a
            href={laptop.Affiliate_link || "#"}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={laptop.Title}
            className="flex h-40 items-center justify-center rounded-md bg-white p-3"
        >
            {laptop.Images && !failed ? (
                <img
                    src={laptop.Images}
                    alt=""
                    className="max-h-full max-w-full object-contain"
                    loading="lazy"
                    onError={() => setFailed(true)}
                />
            ) : (
                <LaptopIcon className="size-12 text-neutral-300" strokeWidth={1.25} />
            )}
        </a>
    );
};
