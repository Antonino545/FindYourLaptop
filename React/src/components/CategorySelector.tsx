import type { FC } from 'react';

export interface Category {
    id: string;
    title: string;
    description: string;
    icon: any;
    color: string;
}

export interface CategorySelectorProps {
    selectedCategories: {
        primary: string | null;
        secondary: string | null;
    };
    handleCategorySelect: (categoryId: string) => void;
    categories: Category[];
}

const CategorySelector: FC<CategorySelectorProps> = ({ selectedCategories, handleCategorySelect, categories }) => (
    <div className="mb-12">
        <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-4">
                Per cosa userai il tuo laptop?
            </h2>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-lg text-gray-300">
                <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"></div>
                    <span>Seleziona l'utilizzo <strong className="text-yellow-400">principale</strong></span>
                </div>
                <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full"></div>
                    <span>Poi quello <strong className="text-blue-400">secondario</strong></span>
                </div>
            </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {categories.map((category) => {
                const IconComponent = category.icon;
                const isPrimary = selectedCategories.primary === category.id;
                const isSecondary = selectedCategories.secondary === category.id;
                const isSelected = isPrimary || isSecondary;

                return (
                    <div
                        key={category.id}
                        onClick={() => handleCategorySelect(category.id)}
                        className={`group cursor-pointer transform transition-all duration-300 hover:scale-105 ${isSelected ? 'scale-105 p-2' : ''} ${isPrimary ? 'ring-4 ring-yellow-400/70 rounded-2xl' : isSecondary ? 'ring-4 ring-blue-400/70 rounded-2xl' : ''}`}
                    >
                        <div className={`relative overflow-hidden rounded-2xl p-6 bg-gradient-to-r ${category.color} shadow-2xl hover:shadow-3xl transition-all duration-300`}>
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors duration-300"></div>
                            <div className="relative z-10">
                                <div className="flex items-start space-x-4">
                                    <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                                        <IconComponent className="w-8 h-8 text-white" />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-xl font-bold text-white mb-2">
                                            {category.title}
                                        </h3>
                                        <p className="text-white/90 text-sm leading-relaxed">
                                            {category.description}
                                        </p>
                                    </div>
                                </div>
                                {isPrimary && (
                                    <div className="absolute top-4 right-4">
                                        <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                                            PRINCIPALE
                                        </div>
                                    </div>
                                )}
                                {isSecondary && (
                                    <div className="absolute top-4 right-4">
                                        <div className="bg-gradient-to-r from-blue-400 to-cyan-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                                            SECONDARIO
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
        {/* Progress indicator */}
        <div className="mt-8 flex justify-center">
            <div className="bg-white/10 backdrop-blur-md rounded-full p-4 border border-white/20">
                <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full transition-all duration-300 ${selectedCategories.primary ? 'bg-yellow-400' : 'bg-gray-400'}`}></div>
                        <span className="text-white text-sm">Principale</span>
                    </div>
                    <div className="w-8 h-0.5 bg-gray-400"></div>
                    <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full transition-all duration-300 ${selectedCategories.secondary ? 'bg-blue-400' : 'bg-gray-400'}`}></div>
                        <span className="text-white text-sm">Secondario</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

export default CategorySelector;
