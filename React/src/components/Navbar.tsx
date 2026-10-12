import React from "react";
import { Link } from "react-router-dom";
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./ui/select";

const Navbar: React.FC = () => {
    const { language, setLanguage } = useLanguage();
    const { theme, setTheme } = useTheme();
    
    return (
        <div className="w-full px-2 sm:px-4 max-w-7xl mx-auto pt-4 mb-2 sm:mb-8 sticky top-0 z-50">
            <nav className="flex flex-row items-center justify-between px-6 py-3.5 bg-background/80 backdrop-blur-md border border-border rounded-full transition-all duration-300">                
                {/* Logo / Title */}
                <div className="flex items-center gap-3">
                    <Link to="/" className="no-underline">
                        <div className="flex items-center gap-2.5">
                            <img src="/logo.png" alt="FindYourLaptop Logo" className="w-9 h-9 rounded-md object-contain hover:scale-105 transition-transform duration-200" />
                            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
                                <h1 className="text-lg sm:text-xl font-semibold tracking-tight font-display text-foreground hover:text-primary transition-colors duration-200 cursor-pointer select-none">
                                    FindYourLaptop
                                </h1>
                                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-primary/10 text-primary border border-primary/20 select-none">
                                    Academic Prototype · 2025
                                </span>
                            </div>
                        </div>
                    </Link>
                </div>

                {/* Controls - Theme & Language Selection */}
                <div className="flex items-center gap-2 sm:gap-3">
                    <button
                        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                        className="p-2 rounded-full bg-transparent hover:bg-muted text-foreground border border-border hover:border-primary/50 transition-all duration-200 cursor-pointer"
                        aria-label="Toggle theme"
                    >
                        {theme === "dark" ? (
                            <Sun className="w-4 h-4" />
                        ) : (
                            <Moon className="w-4 h-4" />
                        )}
                    </button>
                    <Select
                        value={language}
                        onValueChange={(val) => setLanguage(val as any)}
                    >
                        <SelectTrigger 
                            className="bg-transparent text-foreground text-xs font-mono font-medium border border-border hover:border-primary focus:border-primary focus:ring-0 rounded-full px-4 py-1.5 cursor-pointer transition-all duration-200 w-[90px] sm:w-[100px] h-[36px]"
                            aria-label="Language selection"
                        >
                            <SelectValue placeholder="Language" />
                        </SelectTrigger>
                        <SelectContent className="bg-background border border-border text-foreground rounded-md shadow-lg z-50 font-mono text-xs">
                            <SelectItem value="it" className="focus:bg-muted focus:text-primary text-foreground font-semibold py-1.5 cursor-pointer">
                                IT
                            </SelectItem>
                            <SelectItem value="en" className="focus:bg-muted focus:text-primary text-foreground font-semibold py-1.5 cursor-pointer">
                                EN
                            </SelectItem>
                            <SelectItem value="es" className="focus:bg-muted focus:text-primary text-foreground font-semibold py-1.5 cursor-pointer">
                                ES
                            </SelectItem>
                            <SelectItem value="fr" className="focus:bg-muted focus:text-primary text-foreground font-semibold py-1.5 cursor-pointer">
                                FR
                            </SelectItem>
                            <SelectItem value="de" className="focus:bg-muted focus:text-primary text-foreground font-semibold py-1.5 cursor-pointer">
                                DE
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

            </nav>
        </div>
    );
};

export default Navbar;
