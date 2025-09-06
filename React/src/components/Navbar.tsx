import React from "react";
import { useLanguage } from '../context/LanguageContext';


const Navbar: React.FC = () => {
    const { language, setLanguage, t } = useLanguage();
    return (
        <nav className="flex flex-col sm:flex-row items-center justify-between px-4 py-4 sm:py-6 mb-2 sm:mb-12 bg-gradient-to-r from-slate-900 via-purple-900 to-slate-900  shadow-lg">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-6">
                <h1 className="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                    FindYourLaptop
                </h1>
            </div>
            <div className="flex items-center gap-4">
                <select
                    value={language}
                    onChange={e => setLanguage(e.target.value as 'it' | 'en')}
                    className="bg-transparent text-white text-lg font-bold border-none outline-none cursor-pointer"
                    aria-label="Seleziona lingua"
                >
                    <option value="it">{t('langItalian')} Italiano</option>
                    <option value="en">{t('langEnglish')} English</option>
                </select>
            </div>
        </nav>
    );
};

export default Navbar;
