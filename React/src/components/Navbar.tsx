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

const Navbar: React.FC = () => {
    const { language, setLanguage } = useLanguage();
    const { theme, setTheme } = useTheme();
    const isDark = theme === 'dark'
        || (theme === 'system' && !!window.matchMedia?.('(prefers-color-scheme: dark)')?.matches);

    return (
        <header className="sticky top-0 z-50 border-b bg-card">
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
                            <SelectValue placeholder="Language" />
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
