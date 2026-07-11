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
            <nav className="flex flex-row items-center justify-between px-6 py-4 bg-background/60 backdrop-blur-xl border border-primary/20 shadow-[0_4px_30px_rgba(0,0,0,0.1)] rounded-2xl transition-all duration-300">                
                {/* Logo / Title */}
                <div className="flex items-center gap-3">
                    <Link to="/" className="no-underline">
                        <div className="flex items-center gap-2.5">
                            <img src="/logo.png" alt="FindYourLaptop Logo" className="w-12 h-12 rounded-xl object-contain drop-shadow-md hover:scale-105 transition-transform duration-300 border-none outline-none" />
                            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-primary via-[#3b82f6] to-primary/80 bg-clip-text text-transparent hover:brightness-110 transition-all duration-300 cursor-pointer select-none">
                                FindYourLaptop
                            </h1>
                        </div>
                    </Link>
                </div>

                {/* Controls - Theme & Language Selection */}
                <div className="flex items-center gap-2 sm:gap-4">
                    <button
                        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                        className="p-2 sm:p-2.5 rounded-xl bg-border/40 hover:bg-border/80 text-foreground border border-input hover:border-primary transition-all duration-300 cursor-pointer shadow-sm"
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
                            className="bg-border/80 text-foreground text-xs sm:text-sm font-bold border border-input hover:border-primary focus:border-primary focus:ring-1 focus:ring-primary rounded-xl px-3 py-1.5 cursor-pointer transition-all duration-300 shadow-sm w-[90px] sm:w-[100px] h-[36px]"
                            aria-label="Language selection"
                        >
                            <SelectValue placeholder="Language" />
                        </SelectTrigger>
                        <SelectContent className="bg-background border border-border text-foreground rounded-xl shadow-2xl z-50">
                            <SelectItem value="it" className="focus:bg-border focus:text-primary text-foreground font-bold py-1.5 cursor-pointer">
                                🇮🇹 IT
                            </SelectItem>
                            <SelectItem value="en" className="focus:bg-border focus:text-primary text-foreground font-bold py-1.5 cursor-pointer">
                                🇬🇧 EN
                            </SelectItem>
                            <SelectItem value="es" className="focus:bg-border focus:text-primary text-foreground font-bold py-1.5 cursor-pointer">
                                🇪🇸 ES
                            </SelectItem>
                            <SelectItem value="fr" className="focus:bg-border focus:text-primary text-foreground font-bold py-1.5 cursor-pointer">
                                🇫🇷 FR
                            </SelectItem>
                            <SelectItem value="de" className="focus:bg-border focus:text-primary text-foreground font-bold py-1.5 cursor-pointer">
                                🇩🇪 DE
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

            </nav>
        </div>
    );
};

export default Navbar;
