import React from "react";
import { Link } from "react-router-dom";
import { useLanguage } from '../context/LanguageContext';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./ui/select";

const Navbar: React.FC = () => {
    const { language, setLanguage } = useLanguage();
    
    return (
        <div className="w-full px-2 sm:px-4 max-w-7xl mx-auto pt-4 mb-2 sm:mb-8">
            <nav className="flex flex-row items-center justify-between px-6 py-4 bg-[#1e1e2e]/70 backdrop-blur-md border border-[#313244]/80 shadow-2xl rounded-2xl transition-all duration-300">
                
                {/* Logo / Title */}
                <div className="flex items-center gap-3">
                    <Link to="/" className="no-underline">
                        <div className="flex items-center gap-2.5">
                            <img src="/logo.png" alt="FindYourLaptop Logo" className="w-12 h-12 rounded-xl object-contain shadow-lg hover:scale-105 transition-transform duration-300" />
                            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] bg-clip-text text-transparent hover:brightness-110 transition-all duration-300 cursor-pointer select-none">
                                FindYourLaptop
                            </h1>
                        </div>
                    </Link>
                </div>

                {/* Controls - Language Selection */}
                <div className="flex items-center gap-4">
                    <Select
                        value={language}
                        onValueChange={(val) => setLanguage(val as any)}
                    >
                        <SelectTrigger 
                            className="bg-[#313244]/80 text-[#cdd6f4] text-xs sm:text-sm font-bold border border-[#45475a] hover:border-[#cba6f7] focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] rounded-xl px-3 py-1.5 cursor-pointer transition-all duration-300 shadow-sm w-[90px] sm:w-[100px] h-[36px]"
                            aria-label="Language selection"
                        >
                            <SelectValue placeholder="Language" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1e1e2e] border border-[#313244] text-[#cdd6f4] rounded-xl shadow-2xl z-50">
                            <SelectItem value="it" className="focus:bg-[#313244] focus:text-[#cba6f7] text-[#cdd6f4] font-bold py-1.5 cursor-pointer">
                                🇮🇹 IT
                            </SelectItem>
                            <SelectItem value="en" className="focus:bg-[#313244] focus:text-[#cba6f7] text-[#cdd6f4] font-bold py-1.5 cursor-pointer">
                                🇬🇧 EN
                            </SelectItem>
                            <SelectItem value="es" className="focus:bg-[#313244] focus:text-[#cba6f7] text-[#cdd6f4] font-bold py-1.5 cursor-pointer">
                                🇪🇸 ES
                            </SelectItem>
                            <SelectItem value="fr" className="focus:bg-[#313244] focus:text-[#cba6f7] text-[#cdd6f4] font-bold py-1.5 cursor-pointer">
                                🇫🇷 FR
                            </SelectItem>
                            <SelectItem value="de" className="focus:bg-[#313244] focus:text-[#cba6f7] text-[#cdd6f4] font-bold py-1.5 cursor-pointer">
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
