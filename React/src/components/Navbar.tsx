import React from "react";
import { Link } from "react-router-dom";
import { useLanguage, type Language } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';
import { Button } from "./ui/button";
import BrandMark from "./BrandMark";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./ui/select";

const LANGUAGES: { value: Language; label: string }[] = [
    { value: 'it', label: 'Italiano' },
    { value: 'en', label: 'English' },
    { value: 'es', label: 'Español' },
    { value: 'fr', label: 'Français' },
    { value: 'de', label: 'Deutsch' },
];

const PROTOTYPE_BANNER: Record<Language, { title: string; detail: string }> = {
    it: { title: 'Prototipo universitario', detail: 'Progetto di tesi 2025, non è un negozio. Prezzi e specifiche fermi al 2023.' },
    en: { title: 'University prototype', detail: '2025 thesis project, not a store. Prices and specs date from 2023.' },
    es: { title: 'Prototipo universitario', detail: 'Proyecto de tesis 2025, no es una tienda. Precios y especificaciones de 2023.' },
    fr: { title: 'Prototype universitaire', detail: "Projet de thèse 2025, ce n'est pas une boutique. Prix et spécifications de 2023." },
    de: { title: 'Universitärer Prototyp', detail: 'Abschlussarbeit 2025, kein Shop. Preise und Daten von 2023.' },
};

const Navbar: React.FC = () => {
    const { language, setLanguage } = useLanguage();
    const { theme, setTheme } = useTheme();
    const isDark = theme === 'dark'
        || (theme === 'system' && !!window.matchMedia?.('(prefers-color-scheme: dark)')?.matches);

    return (
        <header className="sticky top-0 z-50 border-b bg-card">
            <div role="note" className="bg-primary px-4 py-2 text-center text-sm text-primary-foreground">
                <strong className="font-bold">{PROTOTYPE_BANNER[language].title}</strong>
                <span aria-hidden="true"> · </span>
                <span>{PROTOTYPE_BANNER[language].detail}</span>
            </div>
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                <Link to="/" className="flex items-center gap-2.5 text-lg font-bold">
                    <span className="flex size-8 items-center justify-center rounded-sm bg-brand text-white">
                        <BrandMark className="size-6" />
                    </span>
                    FindYourLaptop
                </Link>

                <div className="flex items-center gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setTheme(isDark ? "light" : "dark")}
                        aria-label="Toggle theme"
                    >
                        {isDark ? <Sun /> : <Moon />}
                    </Button>
                    <Select value={language} onValueChange={(val) => setLanguage(val as Language)}>
                        <SelectTrigger className="border-transparent hover:border-transparent hover:bg-muted" aria-label="Language selection">
                            <SelectValue placeholder="Language">
                                {/* The full name does not fit next to the logo on the narrowest phones */}
                                <span className="uppercase min-[400px]:hidden">{language}</span>
                                <span className="hidden min-[400px]:inline">
                                    {LANGUAGES.find(({ value }) => value === language)?.label}
                                </span>
                            </SelectValue>
                        </SelectTrigger>
                        <SelectContent align="end">
                            {LANGUAGES.map(({ value, label }) => (
                                <SelectItem key={value} value={value}>{label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </header>
    );
};

export default Navbar;
