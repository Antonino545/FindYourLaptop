const getCPUInfo = (() => {
    const cpuCategories = {
        highPerformance: {
            cpus: ["i7", "i9", "r7", "r9", "xeon"],
            description: "⭐ Prestazioni Elevate: Ideali per gaming e multitasking",
        },
        everydayUse: {
            cpus: ["i3", "i5", "r3", "r5"],
            description: "✓ Uso Quotidiano: Perfette per lavoro e studio",
        },
        budget: {
            cpus: ["Celeron", "Pentium", "Athlon"],
            description: "💰 Budget: Soluzioni economiche per uso web e multimediale",
        },
        AppleCPU: {
            cpus: ["M1", "M2", "M3", "M4", "M5"],
            description:
                "🍏 CPU Apple: Prestazioni elevate e ottimizzazione software",
        },
    };

    return (cpu) => {
        if (!cpu) return "Informazioni non disponibili per questa CPU";

        for (let key in cpuCategories) {
            if (
                cpuCategories[key].cpus.some((c) =>
                    cpu.toLowerCase().includes(c.toLowerCase()),
                )
            ) {
                return cpuCategories[key].description;
            }
        }

        return "Informazioni non disponibili per questa CPU";
    };
})();


function getWeightCategoryInItalian(value) {
    const weightCategories = {
        Light: "Leggero",
        Medium: "Medio",
        Heavy: "Pesante",
        "Very Heavy": "Molto Pesante",
    };

    return weightCategories[value] || "N/D";
}

const getInfoForWeight = (weight) => {
    switch (weight) {
        case "Light":
            return "Leggero: < 1.5 kg";
        case "Medium":
            return "Medio: 1.5 - 2.5 kg";
        case "Heavy":
            return "Pesante: 2.5 - 3.5 kg";
        case "Very Heavy":
            return "Molto Pesante: > 3.5 kg";
        case "N/D":
            return "Informazioni non disponibili per il peso";
    }
};
const getRamInfo = (ram) => {
    // Gestione dei valori non validi
    if (!ram || isNaN(parseInt(ram))) {
        return "Informazioni non disponibili per questa RAM";
    }

    // Converti a numero per sicurezza
    const ramSize = parseInt(ram);

    if (ramSize < 4) {
        return "Sufficiente solo per operazioni di base e navigazione leggera";
    } else if (ramSize >= 4 && ramSize < 8) {
        return "Adeguato per navigazione web e applicazioni d'ufficio di base";
    } else if (ramSize === 8) {
        return "Ottimo per uso quotidiano e multitasking moderato";
    } else if (ramSize > 8 && ramSize <= 16) {
        return "Perfetto per multitasking avanzato e applicazioni più esigenti";
    } else if (ramSize > 16 && ramSize <= 32) {
        return "Eccellente per gaming, editing video e grafica professionale";
    } else {
        return "Prestazioni di alto livello per workstation professionali, rendering 3D e virtualizzazione";
    }
};

function convertPriceToEUR(priceUSD, exchangeRate) {
    return (priceUSD * exchangeRate).toFixed(2);
}

async function getExchangeRateUsdToEur() {
    try {
        // Fetch dell'API per il tasso di cambio
        const response = await fetch(
            "https://api.exchangerate-api.com/v4/latest/USD",
        );
        if (!response.ok) {
            throw new Error("Errore nel recupero dei tassi di cambio");
        }

        const exchangeData = await response.json();
        // Tasso di cambio USD -> EUR
        return exchangeData.rates.EUR;
    } catch (error) {
        return null;
    }
}

function filterLaptopsByBudget(laptops, budget, rate) {
    // Convert prices to EUR
    laptops.forEach((laptop) => {
        laptop.price = convertPriceToEUR(laptop.price, rate);
    });

    // Filtra in base al budget selezionato
    let filteredLaptops;
    switch (budget) {
        case "VeryLow":
            filteredLaptops = laptops.filter(
                (laptop) => laptop.price < 300 && laptop.price > 0,
            );
            break;
        case "Low":
            filteredLaptops = laptops.filter(
                (laptop) => laptop.price >= 300 && laptop.price < 600,
            );
            break;
        case "Medium":
            filteredLaptops = laptops.filter(
                (laptop) => laptop.price >= 600 && laptop.price <= 1000,
            );
            break;
        case "High":
            filteredLaptops = laptops.filter(
                (laptop) => laptop.price > 1000 && laptop.price <= 1500,
            );
            break;
        case "VeryHigh":
            filteredLaptops = laptops.filter(
                (laptop) => laptop.price > 1500 && laptop.price <= 2000,
            );
            break;
        case "UltraHigh":
            filteredLaptops = laptops.filter((laptop) => laptop.price > 2000);
            break;
        default:
            // Se l'opzione è "", mostra tutti
            filteredLaptops = laptops;
            break;
    }

    return filteredLaptops;
}