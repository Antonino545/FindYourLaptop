import React from "react";
import { Link } from "react-router-dom";
import { useLanguage } from '../context/LanguageContext';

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
                    <div className="relative">
                        <select
                            value={language}
                            onChange={e => setLanguage(e.target.value as any)}
                            className="bg-[#313244]/80 text-[#cdd6f4] text-sm sm:text-base font-bold border border-[#45475a] hover:border-[#cba6f7] focus:border-[#cba6f7] focus:ring-1 focus:ring-[#cba6f7] outline-none rounded-xl px-3.5 py-2 cursor-pointer transition-all duration-300 shadow-sm appearance-none pr-8"
                            aria-label="Language selection"
                        >
                            <option value="it" className="bg-[#1e1e2e] text-[#cdd6f4]">🇮🇹 IT</option>
                            <option value="en" className="bg-[#1e1e2e] text-[#cdd6f4]">🇬🇧 EN</option>
                            <option value="es" className="bg-[#1e1e2e] text-[#cdd6f4]">🇪🇸 ES</option>
                            <option value="fr" className="bg-[#1e1e2e] text-[#cdd6f4]">🇫🇷 FR</option>
                            <option value="de" className="bg-[#1e1e2e] text-[#cdd6f4]">🇩🇪 DE</option>
                        </select>
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-[#a6adc8]">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>
                </div>

            </nav>
        </div>
    );
};

export default Navbar;
