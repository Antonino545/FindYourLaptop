import React from 'react';

const KEY_ROWS = [
    { y: 187, keys: 13 },
    { y: 194.5, keys: 13 },
    { y: 202, keys: 12 },
    { y: 209.5, keys: 11 }
];

/** The keyboard deck widens towards the viewer: half its width at a given height. */
const deckHalfWidth = (y: number) => 112 + (y - 180) * 0.55;

/** Laptop showing a results list, with one spec under the magnifier. */
const HeroIllustration: React.FC<{ className?: string }> = ({ className }) => (
    <svg viewBox="0 0 330 262" className={className} aria-hidden="true" fill="none">
        {/* Lid and screen */}
        <rect x="42" y="8" width="236" height="164" rx="13" fill="#14213a" />
        <rect x="51" y="18" width="218" height="142" rx="5" fill="#fff" />
        <circle cx="160" cy="13" r="1.7" fill="#6f83a8" />

        {/* Search field on screen */}
        <rect x="62" y="28" width="150" height="17" rx="5" fill="#e6eefc" />
        <rect x="69" y="34.5" width="72" height="4" rx="2" fill="#7f95bd" />
        <rect x="217" y="28" width="41" height="17" rx="5" fill="#1a6ff0" />
        <rect x="227" y="34.5" width="21" height="4" rx="2" fill="#fff" />

        {/* Three results: picture, name, spec, price */}
        {[54, 89, 124].map((y, row) => (
            <g key={y}>
                <rect x="62" y={y} width="196" height="29" rx="5" fill={row === 0 ? '#dbe7ff' : '#f3f5f9'} />
                <rect x="71" y={y + 7} width="20" height="12" rx="2" fill="#14213a" />
                <rect x="73" y={y + 9} width="16" height="8" rx="1" fill={['#5b9bff', '#9fc3ff', '#8fa3c7'][row]} />
                <rect x="68" y={y + 20} width="26" height="2.4" rx="1.2" fill="#14213a" />
                <rect x="104" y={y + 8} width={[74, 58, 66][row]} height="4.5" rx="2.2" fill="#14213a" />
                <rect x="104" y={y + 17} width={[48, 62, 40][row]} height="3.5" rx="1.7" fill="#8fa3c7" />
                <rect x="222" y={y + 11} width="26" height="6" rx="3" fill={row === 0 ? '#1a6ff0' : '#b6c4dd'} />
            </g>
        ))}

        {/* Hinge, keyboard deck, trackpad, front edge */}
        <rect x="58" y="171" width="204" height="7" fill="#0b1427" />
        <path d="M46 176h228l34 56H12z" fill="#dfe8f8" />
        {KEY_ROWS.map(({ y, keys }) => {
            const half = deckHalfWidth(y) - 8;
            const step = (half * 2) / keys;
            return Array.from({ length: keys }, (_, i) => (
                <rect key={`${y}-${i}`} x={160 - half + i * step + 1} y={y - 4.5} width={step - 2} height="5.6" rx="1.4" fill="#33456b" />
            ));
        })}
        <path d="M130 215h60l3 13h-66z" fill="#c3d2ec" />
        <path d="M12 232h296v4a9 9 0 0 1-9 9H21a9 9 0 0 1-9-9z" fill="#a9bcdd" />
        <path d="M136 232h48a5 5 0 0 1-5 5h-38a5 5 0 0 1-5-5z" fill="#8199c4" />

        {/* Magnifier over the hardware: a processor */}
        <path d="M282 208l27 31" stroke="#0b1427" strokeWidth="15" strokeLinecap="round" />
        <path d="M291 218l18 21" stroke="#5b9bff" strokeWidth="7" strokeLinecap="round" />
        <circle cx="252" cy="172" r="43" fill="#eaf2ff" stroke="#0b1427" strokeWidth="9" />
        <path d="M241 143v58M252 143v58M263 143v58M223 161h58M223 172h58M223 183h58" stroke="#8199c4" strokeWidth="3.4" strokeLinecap="round" />
        <rect x="231" y="151" width="42" height="42" rx="6" fill="#14213a" />
        <rect x="239" y="159" width="26" height="26" rx="3" fill="#1a6ff0" />
        <path d="M245 178v-7h6v-5h8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="259" cy="166" r="2.3" fill="#fff" />
        <circle cx="245" cy="178" r="2.3" fill="#fff" />
        <path d="M221 160a33 33 0 0 1 17-18" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </svg>
);

export default HeroIllustration;
