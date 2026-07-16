import React from 'react';
import type { Laptop } from '../../types/Laptop';

interface LaptopImageProps {
    laptop: Laptop;
    score: number;
    imageLoaded: boolean;
    setImageLoaded: (loaded: boolean) => void;
    affinityScoreLabel: string;
    seeWhyItMatchesLabel: string;
    scoreBadgeClasses: string;
}

export const LaptopImage: React.FC<LaptopImageProps> = ({
    laptop,
    score,
    setImageLoaded,
    affinityScoreLabel,
    seeWhyItMatchesLabel,
    scoreBadgeClasses
}) => {
    const displayScore = Math.round(score);
    return (
        <div className="relative flex justify-center items-center bg-card rounded-2xl p-3 shadow-[inset_0_2px_8px_rgba(0,0,0,0.55)] min-h-[100px] sm:min-h-[120px] transition-all duration-300 hover:shadow-md group">
            {score >= 60 ? (
                <div className={`absolute top-2 left-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-sm flex items-center gap-1.5 z-10 border backdrop-blur-xs select-none ${scoreBadgeClasses}`}>
                    <span>{displayScore}%</span>
                    <span className="text-[8px] opacity-85 uppercase tracking-wider font-extrabold">{affinityScoreLabel}</span>
                </div>
            ) : (
                <div className="absolute top-2 left-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-sm flex items-center gap-1.5 z-10 border backdrop-blur-xs select-none bg-background/85 text-muted-foreground border-border/55 hover:border-muted-foreground/35 transition-colors">
                    <span>{seeWhyItMatchesLabel}</span>
                </div>
            )}

            <a href={laptop.Affiliate_link || "#"} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-full h-full">
                <img
                    src={laptop.Images}
                    alt={laptop.Title}
                    className="max-h-20 sm:max-h-24 w-auto object-contain transition-all duration-500 ease-out cursor-pointer filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.15)] group-hover:scale-110 group-hover:-rotate-1 group-hover:drop-shadow-[0_8px_16px_rgba(0,0,0,0.25)]"
                    loading="lazy"
                    onLoad={() => setImageLoaded(true)}
                    onError={() => setImageLoaded(true)}
                />
            </a>
        </div>
    );
};
