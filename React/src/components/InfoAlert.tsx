import React from "react";
import { useLanguage } from "../context/LanguageContext";
import { Lightbulb, Star, DollarSign, SlidersHorizontal, Info } from "lucide-react";

const InfoAlert: React.FC = () => {
    const { t } = useLanguage();

    const steps = [
        { icon: <Star className="text-yellow-400" size={24} />, title: t("categories"), desc: t("categoriesDesc"), color: "yellow" },
        { icon: <DollarSign className="text-green-500" size={24} />, title: t("budget"), desc: t("budgetDesc"), color: "green" },
        { icon: <SlidersHorizontal className="text-blue-500" size={24} />, title: t("advancedFilters"), desc: t("advancedFiltersDesc"), color: "blue" },
    ];

    return (
        <div>

            {/* Header */}
            <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-gradient-to-tr from-blue-100 to-blue-300 flex items-center justify-center shadow-md">
                    <Lightbulb className="text-blue-600" size={28} />
                </div>
                <div className="flex-1">
                    <h2 className="text-lg md:text-2xl font-bold text-blue-700">{t("howToFind")}</h2>
                    <p className="text-sm md:text-base text-gray-600">{t("stepsIntro")}</p>
                </div>
            </div>

            {/* Steps */}
            <div className="flex flex-col sm:flex-row gap-3 overflow-x-auto">
                {steps.map((step, idx) => (
                    <div
                        key={idx}
                        className={`flex flex-col sm:flex-row items-start sm:items-center flex-shrink-0 w-full sm:w-1/3 bg-white border rounded-xl p-3 shadow-sm hover:shadow-lg transition-transform duration-200 hover:-translate-y-0.5`}
                    >
                        <div className="mb-2 sm:mb-0 sm:mr-3">{step.icon}</div>
                        <div>
                            <div className="font-semibold text-sm md:text-base">{step.title}</div>
                            <div className="text-xs md:text-sm text-gray-500">{step.desc}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Info note */}
            <div className="mt-4 flex items-center gap-2 bg-blue-50 border border-blue-200 p-3 rounded-lg shadow-sm">
                <Info className="text-blue-500" size={20} />
                <p className="text-sm md:text-base text-gray-700">{t("resultsInfo")}</p>
            </div>
        </div>
    );
};

export default InfoAlert;
