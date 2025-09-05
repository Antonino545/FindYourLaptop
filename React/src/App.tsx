import { LanguageProvider } from './context/LanguageContext';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import LaptopResults from './components/LaptopResults';
import Footer from './components/Footer';
import CategorySelector from './components/CategorySelector';
import AdvancedFilters from './components/AdvancedFilters';
import BudgetSelector from './components/BudgetSelector';
import SearchButton from './components/SearchButton';
import SelectedFiltersSummary from './components/SelectedFiltersSummary';
import { useState } from 'react';
import { Briefcase, PenTool, Gamepad2, Monitor, Book, Plane, UserSquare, Building2 } from 'lucide-react';

const categories = [
    {
        id: 'Workstation',
        title: 'Workstation',
        description: 'Alte prestazioni',
        icon: Briefcase,
        color: 'from-blue-800 to-gray-600',
        emoji: '💼'
    },
    {
        id: 'Creative',
        title: 'Creativo',
        description: 'Grafica, video, design',
        icon: PenTool,
        color: 'from-orange-500 to-pink-500',
        emoji: '🎨'
    },
    {
        id: 'Travel',
        title: 'Viaggio',
        description: 'Portabilità e autonomia',
        icon: Plane,
        color: 'from-teal-400 to-blue-400',
        emoji: '✈️'
    },
    {
        id: 'Education',
        title: 'Studio',
        description: 'Per studenti',
        icon: Book,
        color: 'from-green-500 to-teal-500',
        emoji: '📚'
    },
    {
        id: 'Everyday',
        title: 'Quotidiano',
        description: 'Uso di tutti i giorni',
        icon: Monitor,
        color: 'from-gray-400 to-blue-400',
        emoji: '💻'
    },
    {
        id: 'Gaming',
        title: 'Gaming',
        description: 'Videogiochi',
        icon: Gamepad2,
        color: 'from-purple-500 to-pink-500',
        emoji: '🎮'
    },

    {
        id: 'Professional',
        title: 'Professionale',
        description: "Lavoro d'ufficio",
        icon: UserSquare,
        color: 'from-cyan-500 to-blue-500',
        emoji: '🧑‍💼'
    },
    {
        id: 'Business',
        title: 'Business',
        description: 'Produttività aziendale',
        icon: Building2,
        color: 'from-indigo-500 to-blue-700',
        emoji: '🏢'
    }
];

const osOptions = ['Windows 11', 'macOS', 'Linux', 'Chrome OS'];
const ramOptions = ['8GB', '16GB', '32GB', '64GB+'];
const storageOptions = ['256GB SSD', '512GB SSD', '1TB SSD', '2TB+ SSD', 'HDD + SSD'];
const processorOptions = ['Intel Core i3', 'Intel Core i5', 'Intel Core i7', 'Intel Core i9', 'AMD Ryzen 5', 'AMD Ryzen 7', 'AMD Ryzen 9', 'Apple M1/M2/M3'];
const graphicsOptions = ['Integrata', 'NVIDIA GTX', 'NVIDIA RTX', 'AMD Radeon', 'Apple GPU'];

function MainApp() {
    const [selectedCategories, setSelectedCategories] = useState({
        primary: null as string | null,
        secondary: null as string | null
    });
    const [filters, setFilters] = useState({
        os: '',
        ram: '',
        storage: '',
        processor: '',
        graphics: '',
        budget: { min: 300, max: 3000 }
    });
    const [showFilters, setShowFilters] = useState(false);
    const { setAlert, setLoading, setLaptops, loading } = useAppState();

    // Handlers
    const handleCategorySelect = (categoryId: string) => {
        if (!selectedCategories.primary) {
            setSelectedCategories(prev => ({ ...prev, primary: categoryId }));
        } else if (selectedCategories.primary === categoryId) {
            setSelectedCategories(prev => ({ ...prev, primary: null, secondary: prev.secondary === categoryId ? null : prev.secondary }));
        } else if (!selectedCategories.secondary) {
            setSelectedCategories(prev => ({ ...prev, secondary: categoryId }));
        } else if (selectedCategories.secondary === categoryId) {
            setSelectedCategories(prev => ({ ...prev, secondary: null }));
        } else {
            setSelectedCategories(prev => ({ ...prev, secondary: categoryId }));
        }
    };

    const handleFilterChange = (filterType: string, value: string) => {
        setFilters(prev => ({ ...prev, [filterType]: value }));
    };

    const handleBudgetChange = (type: string, value: string) => {
        setFilters(prev => ({
            ...prev,
            budget: {
                ...prev.budget,
                [type]: parseInt(value)
            }
        }));
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
            <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8 max-w-full sm:max-w-7xl">
                {/* Header */}
                <div className="text-center mb-8 sm:mb-12 px-2">
                    <h1 className="text-3xl sm:text-5xl font-bold text-white mb-2 sm:mb-4 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                        FindYourLaptop
                    </h1>
                    <p className="text-base sm:text-xl text-gray-300 max-w-full sm:max-w-2xl mx-auto">
                        Trova il laptop perfetto per le tue esigenze con il nostro sistema di raccomandazione intelligente
                    </p>
                </div>
                {/* Categories Section */}
                <CategorySelector
                    selectedCategories={selectedCategories}
                    handleCategorySelect={handleCategorySelect}
                    categories={categories}
                />
                {/* Filters Section */}
                <AdvancedFilters
                    showFilters={showFilters}
                    setShowFilters={setShowFilters}
                    filters={filters}
                    handleFilterChange={handleFilterChange}
                    osOptions={osOptions}
                    ramOptions={ramOptions}
                    storageOptions={storageOptions}
                    processorOptions={processorOptions}
                    graphicsOptions={graphicsOptions}
                />
                {/* Budget Section */}
                <BudgetSelector
                    filters={filters}
                    handleBudgetChange={handleBudgetChange}
                />
                {/* Search Button */}
                <div className="w-full flex justify-center mb-4">
                    <SearchButton
                        selectedCategories={selectedCategories}
                        filters={filters}
                        setAlert={setAlert}
                        setLoading={setLoading}
                        setLaptops={setLaptops}
                        loading={loading}
                    />
                </div>
                {/* Selected filters summary */}
                <SelectedFiltersSummary
                    selectedCategories={selectedCategories}
                    categories={categories}
                    filters={filters}
                />
                {/* Results Section */}
                    <LaptopResults />

                <Footer />
            </div>
        </div>
    );
}

function App() {
    return (
        <LanguageProvider>
            <AppStateProvider>
                <MainApp />
            </AppStateProvider>
        </LanguageProvider>
    );
}

export default App;
