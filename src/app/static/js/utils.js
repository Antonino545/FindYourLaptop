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
