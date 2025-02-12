/**
 * Variabili globali per gestire la paginazione
 */
let currentPage = 0;
const itemsPerPage = 6;
let allLaptops = [];
let isLoading = false;
let hasMoreItems = true;
let link = "";
let budget = "";
let classifierDropdown = "";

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

/**
 * Funzione per recuperare i laptop in base alle categorie selezionate
 * @param {string} category1 - La prima categoria selezionata
 * @param {string} category2 - La seconda categoria selezionata
 * @param {boolean} resetData - Indica se resettare i dati esistenti
 */
async function fetchLaptops(category1, category2, resetData = true) {
    if (resetData) {
        // Resetta gli stati di paginazione quando vengono selezionate nuove categorie
        currentPage = 0;
        allLaptops = [];
        hasMoreItems = true;
        document.getElementById("laptopContainer").innerHTML = "";
    }

    if (!hasMoreItems || isLoading) return;

    // Mostra il caricamento
    document.querySelector(".loading-spinner").style.display = "block";
    isLoading = true;

    try {
        if (!category1 || !category2) {
            return;
        }

        // Concatenare i valori dei dropdown nel formato del nome del file
        const filename = `${category1}_${category2}`;

        // Effettua la richiesta con il nome del file combinato
        const response = await axios.post(`${link}${filename}`);
        let rate = await getExchangeRateUsdToEur();
        let laptops = response.data.map((laptopData) => new Laptop(laptopData));
        laptops = filterLaptopsByBudget(laptops, budget, rate);
        if (!laptops || laptops.length === 0) {
            if (resetData) {
                showNoLaptopsFound();
            }
            hasMoreItems = false;
            return;
        }

        // Memorizza tutti i laptop
        if (resetData) {
            laptops.sort((a, b) => {
                if (b.Year === a.Year) {
                    return b.score - a.score;
                }
                return b.Year - a.Year;
            });
            allLaptops = laptops;
        }

        // Calcola la fetta di laptop da mostrare
        const startIndex = currentPage * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const laptopsToShow = allLaptops.slice(startIndex, endIndex);

        // Aggiorna il flag hasMoreItems
        hasMoreItems = endIndex < allLaptops.length;

        // Renderizza i laptop
        renderLaptops(laptopsToShow, resetData);

        // Incrementa il contatore delle pagine
        currentPage++;
    } finally {
        // Nascondi il caricamento dopo aver recuperato i dati
        document.querySelector(".loading-spinner").style.display = "none";
        isLoading = false;
    }
}

/**
 * Funzione per mostrare il messaggio "No laptops found"
 */
function showNoLaptopsFound() {
    const container = document.getElementById("alertContainer");
    container.innerHTML = "";

    const nolaptop = document.createElement("div");
    nolaptop.innerHTML = `
        <div class="container mt-5">
            <div class="row justify-content-center">
                <div class="col-md-6 text-center">
                    <div class="alert alert-secondary p-5 shadow-sm">
                        <i class="bi bi-laptop fs-1 mb-3 text-muted"></i>
                        <h3 class="text-muted mb-3">Nessun laptop trovato</h3>
                        <p class="text-muted mb-0">Ci dispiace, non abbiamo trovato laptop che corrispondono ai tuoi criteri.</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    container.appendChild(nolaptop);
}

/**
 * Osservatore di intersezione per rilevare quando l'utente raggiunge il fondo della pagina
 */
function createIntersectionObserver() {
    const options = {
        root: null,
        rootMargin: "0px",
        threshold: 0.1,
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting && hasMoreItems && !isLoading) {
                const selectedCategory1 = document.getElementById("headDropdown").value;
                const selectedCategory2 =
                    document.getElementById("modfieDropdown").value;
                fetchLaptops(selectedCategory1, selectedCategory2, false);
            }
        });
    }, options);

    // Crea e osserva un elemento sentinella
    const sentinel = document.createElement("div");
    sentinel.id = "sentinel";
    sentinel.style.height = "20px";
    document.getElementById("laptopContainer").parentNode.appendChild(sentinel);
    observer.observe(sentinel);
}

function selectOption(option) {
    classifierDropdown = option;
    console.log("The type of  classificator is: " + classifierDropdown);
    document.getElementById("option1").classList.remove("btn-primary");
    document.getElementById("option2").classList.remove("btn-primary");
    document.getElementById("option1").classList.add("btn-outline-primary");
    document.getElementById("option2").classList.add("btn-outline-primary");
    document
        .getElementById(
            option === "ClassifiedThresholdBased" ? "option1" : "option2",
        )
        .classList.remove("btn-outline-primary");
    document.getElementById(
        option === "ClassifiedThresholdBased" ? "option1" : "option2",
    )
        .classList.add("btn-primary");
}

/**
 * Listener per il pulsante di invio
 */
document.addEventListener("DOMContentLoaded", function () {
    createIntersectionObserver();
    selectOption('ClassifiedThresholdBased');
    classifierDropdown = "ClassifiedThresholdBased";
    document
        .getElementById("submitBtn")
        .addEventListener("click", async function () {
            const selectedCategory1 = document.getElementById("headDropdown").value;
            const selectedCategory2 = document.getElementById("modfieDropdown").value;

            if (!classifierDropdown) {
                const container = document.getElementById("laptopContainer");
                container.innerHTML = "";
                showAlert("Seleziona una classificazione.", "danger");
                return;
            }
            if (classifierDropdown === "ClassifiedThresholdBased") {
                link = "/data/ClassifiedThresholdBased/";
            } else if (classifierDropdown === "ClassifiedBalancedThresholdBased") {
                link = "/data/ClassifiedBalancedThresholdBased/";
            } else {
                link = "/data/ClassifiedHighScore/";
            }

            // Assicurati che entrambe le categorie siano selezionate e siano diverse
            if (!selectedCategory1 || !selectedCategory2) {
                const container = document.getElementById("laptopContainer");
                container.innerHTML = "";
                showAlert("Seleziona entrambe le categorie.", "danger");
                return;
            }
            if (selectedCategory1 === selectedCategory2) {
                const container = document.getElementById("laptopContainer");
                container.innerHTML = "";
                showAlert("Seleziona due categorie diverse.", "danger");
                return;
            }
            budget = document.getElementById("budgetDropdown").value;
            document.getElementById("alertContainer").innerHTML = "";
            // Recupera i laptop solo se le selezioni sono valide
            await fetchLaptops(selectedCategory1, selectedCategory2, true);
            const laptopContainer = document.getElementById("laptopContainer");
            laptopContainer.scrollIntoView({behavior: "smooth"});
        });
});

/**
 * Funzione per mostrare un messaggio di avviso
 * @param {string} message - Il messaggio da mostrare
 * @param {string} type - Il tipo di avviso (es. 'danger', 'success')
 */
function showAlert(message, type) {
    const alertContainer = document.getElementById("alertContainer");
    alertContainer.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show mt-2" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
}
