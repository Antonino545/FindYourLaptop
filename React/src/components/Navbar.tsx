import React from "react";
import { Link } from "react-router-dom";
import { useLanguage } from '../context/LanguageContext';


const Navbar: React.FC = () => {
    const { language, setLanguage } = useLanguage();
    return (
        <nav className="flex flex-col sm:flex-row items-center justify-between px-4 py-4 sm:py-6 mb-2 sm:mb-12 bg-[#1e1e2e] shadow-lg">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-6">
                <Link to="/">
                  <h1 className="text-2xl sm:text-4xl font-bold text-[#cba6f7] cursor-pointer hover:text-[#b4befe] transition-colors">
                    FindYourLaptop
                  </h1>
                </Link>
            </div>
            <div className="flex items-center gap-4">
                <select
                    value={language}
                    onChange={e => setLanguage(e.target.value as any)}
                    className="bg-[#313244] text-[#cdd6f4] text-lg font-bold border border-[#cba6f7] outline-none rounded-lg px-2 py-1 focus:ring-2 focus:ring-[#cba6f7] cursor-pointer transition duration-150 hover:border-[#f5c2e7]"
                    aria-label="Language selection"
                >
                    <option value="it" className="bg-[#1e1e2e] text-[#cdd6f4]">🇮🇹 Italiano</option>
                    <option value="en" className="bg-[#1e1e2e] text-[#cdd6f4]">🇬🇧 English</option>
                    <option value="es" className="bg-[#1e1e2e] text-[#cdd6f4]">🇪🇸 Español</option>
                    <option value="fr" className="bg-[#1e1e2e] text-[#cdd6f4]">🇫🇷 Français</option>
                    <option value="de" className="bg-[#1e1e2e] text-[#cdd6f4]">🇩🇪 Deutsch</option>
                </select>
            </div>
        </nav>
    );
};

export default Navbar;
