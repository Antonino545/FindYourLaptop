import { LanguageProvider } from './context/LanguageContext';
import { AppStateProvider } from './context/AppStateContext';
import Navbar from './components/Navbar';
import InfoAlert from './components/InfoAlert';
import AlertContainer from './components/AlertContainer';
import UsageStep from './components/UsageStep';
import AdvancedFilters from './components/AdvancedFilters';
import BudgetStep from './components/BudgetStep';
import SubmitButton from './components/SubmitButton';
import LaptopResults from './components/LaptopResults';
import Footer from './components/Footer';
import {Card, CardContent} from "@/components/ui/card.tsx";

function App() {
    return (
        <LanguageProvider>
            <AppStateProvider>
                <Navbar />
                <div className="min-h-screen w-full bg-background flex flex-col items-center pt-10">
                    <div className="w-full sm:w-full md:w-[90%] mx-auto flex flex-col items-center gap-6">
                        {/* InfoAlert Card */}
                        <Card className="w-full md:w-[100%] rounded-2xl shadow-lg">
                            <CardContent className="p-6 md:p-8">
                                <InfoAlert />
                            </CardContent>
                        </Card>

                        {/* Alert Container */}
                        <AlertContainer />

                        {/* Usage + AdvancedFilters Card */}
                        <Card className="w-full md:w-[100%] rounded-2xl shadow-lg">
                            <CardContent className="p-6 md:p-8 flex flex-col gap-4">
                                <UsageStep />
                                <AdvancedFilters />
                            </CardContent>
                        </Card>
                        <Card className="w-full md:w-[100%] rounded-2xl shadow-lg">
                            <CardContent className="p-6 md:p-8 flex flex-col gap-4">
                                <BudgetStep />
                            </CardContent>
                        </Card>




                        {/* Submit Button */}
                        <SubmitButton />
                    </div>

                    <div className="w-full max-w-5xl mt-6 mx-auto px-2">
                        <LaptopResults />
                    </div>
                </div>
                <Footer />
            </AppStateProvider>
        </LanguageProvider>
    );
}

export default App;

