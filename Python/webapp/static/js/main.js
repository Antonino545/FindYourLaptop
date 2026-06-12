/**
 * Classe per gestire lo stato dell'applicazione
 */
class AppState {
    constructor() {
        this.currentPage = 0;
        this.itemsPerPage = 6;
        this.allLaptops = [];
        this.isLoading = false;
        this.hasMoreItems = true;
        this.budget = "";
    }

    reset() {
        this.currentPage = 0;
        this.allLaptops = [];
        this.hasMoreItems = true;
    }
}

// Creazione dell'istanza dello stato dell'webapp
const appState = new AppState();
const API_BASE_URL = "/ClassifiedLaptop/";

/**
 * Funzione per recuperare i laptop in base alle categorie selezionate
 * @param {string} category1 - La prima categoria selezionata
 * @param {string} category2 - La seconda categoria selezionata
 * @param {boolean} resetData - Indica se resettare i dati esistenti
 * @param {object} Filters - Filtri aggiuntivi (os, ScreenSize, ram, gpuType)
 * @returns {Promise<void>}
 */
async function fetchLaptops(category1, category2, resetData = true, Filters = {}) {
    // Controllo validità input
    if (!category1 || !category2 || category1 === category2) {
        showAlert("Seleziona due categorie diverse e valide.", "danger");
        return;
    }

    // Controllo stato caricamento
    if (appState.isLoading) {
        console.log("Caricamento già in corso. Richiesta ignorata.");
        return;
    }

    if (!appState.hasMoreItems && !resetData) {
        console.log("Non ci sono altri elementi da caricare.");
        return;
    }

    // Riferimento all'elemento di caricamento
    const loadingSpinner = document.querySelector(".loading-spinner");
    if (!loadingSpinner) {
        console.error("Elemento loading-spinner non trovato nel DOM");
        return;
    }

    // Riferimento al container dei laptop
    const laptopContainer = document.getElementById("laptopContainer");
    if (!laptopContainer) {
        console.error("Elemento laptopContainer non trovato nel DOM");
        return;
    }

    // Mostra il caricamento
    loadingSpinner.style.display = "block";
    appState.isLoading = true;

    try {
        if (resetData) {
            // Resetta gli stati di paginazione quando vxfengono selezionate nuove categorie
            appState.reset();
            laptopContainer.innerHTML = "";
        }


        // Concatenare i valori dei dropdown nel formato del nome del file
        const filename = `${String(category1).trim()}_${String(category2).trim()}`;

        let response;
        try {
            response = await axios.post(`${API_BASE_URL}${filename}`, {}, {
                timeout: 10000 // timeout di 10 secondi
            });
        } catch (error) {
            console.error("Errore durante la richiesta:", error);
            const errorMessage = error.response ?
                `Errore ${error.response.status}: ${error.response.statusText}` :
                "Errore di connessione al server.";
            showAlert(errorMessage, "danger");
            return;
        }

        // Gestione risposta vuota
        if (!response || !response.data || response.data === 'Nodata' ||
            (Array.isArray(response.data) && response.data.length === 0)) {
            console.log("Nessun laptop trovato");
            showNoLaptopsFound();
            return;
        }

        // Ottieni il tasso di cambio
        let rate = await getExchangeRateUsdToEur();
        if (!rate) {
            rate = 0.85; // Tasso di cambio predefinito se l'API non risponde
            console.warn("Impossibile ottenere il tasso di cambio attuale. Utilizzo valore predefinito.");
        }
        // Converti i dati in oggetti Laptop e filtra per budget
        let laptops = Array.isArray(response.data) ?
            response.data.map(laptopData => new Laptop(laptopData)) : [];
        laptops = filterLaptopsByBudget(laptops, appState.budget, rate);

        // Filtri aggiuntivi (incluso OS)
        if (Filters) {
            // Sistema Operativo
            if (Filters.os) {
                laptops = laptops.filter(laptop => {
                    if (!laptop.OS) return false;
                    const os = laptop.OS.toLowerCase();
                    if (Filters.os === "windows") return os.includes("windows");
                    if (Filters.os === "macos") return os.includes("mac-os");
                    if (Filters.os === "chromeos") return os.includes("chrome-os");
                    return false;
                });
            }
            // Screen Size
            if (Filters.ScreenSize) {
                laptops = laptops.filter(laptop => {
                    const size = parseFloat(laptop.ScreenSize);
                    if (!size) return false;
                    if (Filters.ScreenSize === "13") return size <= 13;
                    if (Filters.ScreenSize === "14") return size >= 13.1 && size <= 14.4;
                    if (Filters.ScreenSize === "15") return size >= 14.5 && size <= 15.6;
                    if (Filters.ScreenSize === "16") return size > 15.6;
                    return true;
                });
            }
            // RAM
            if (Filters.ram) {
                laptops = laptops.filter(laptop => {
                    const ram = parseInt(laptop.RAM);
                    if (!ram) return false;
                    if (Filters.ram === "4") return ram === 4;
                    if (Filters.ram === "8") return ram === 8;
                    if (Filters.ram === "16") return ram === 16;
                    if (Filters.ram === "32") return ram >= 32;
                    return true;
                });
            }
            // GPU Type
            if (Filters.gpuType) {
                laptops = laptops.filter(laptop => {
                    if (Filters.gpuType === "integrated") return !laptop.DedicatedGPU;
                    if (Filters.gpuType === "dedicated") return !!laptop.DedicatedGPU;
                    return true;
                });
            }
            // Store
            if (Filters.store) {
                laptops = laptops.filter(laptop => {
                    if (!laptop.Store) return false;
                    return laptop.Store.toLowerCase().includes(Filters.store.toLowerCase());
                });
            }
        }

        if (laptops.length === 0) {
            showNoLaptopsFound();
            return;
        }

        // Memorizza tutti i laptop
        if (resetData) {
            laptops.sort((a, b) => {
                if (b.Year === a.Year) return b.Score - a.Score;
                return b.Year - a.Year;
            });
            appState.allLaptops = laptops;
        }

        // Calcola la fetta di laptop da mostrare
        const startIndex = appState.currentPage * appState.itemsPerPage;
        const endIndex = startIndex + appState.itemsPerPage;
        const laptopsToShow = appState.allLaptops.slice(startIndex, endIndex);

        // Aggiorna il flag hasMoreItems
        appState.hasMoreItems = endIndex < appState.allLaptops.length;

        // Pulisci il contenitore "nessun risultato"
        const noLaptopsContainer = document.getElementById("NoLaptopsFoundcontainer");
        if (noLaptopsContainer) {
            noLaptopsContainer.innerHTML = "";
        }

        // Renderizza i laptop
        renderLaptops(laptopsToShow, resetData);

        // Incrementa il contatore delle pagine
        appState.currentPage++;
    } catch (error) {
        console.error("Errore imprevisto durante il recupero dei laptop:", error);
        showAlert("Si è verificato un errore imprevisto. Riprova più tardi.", "danger");
    } finally {
        // Nascondi il caricamento dopo aver recuperato i dati
        if (loadingSpinner) {
            loadingSpinner.style.display = "none";
        }
        appState.isLoading = false;
    }
}

/**
 * Funzione per mostrare il messaggio "No laptops found"
 */
function showNoLaptopsFound() {
    const container = document.getElementById("NoLaptopsFoundcontainer");
    if (!container) {
        console.error("Elemento NoLaptopsFoundcontainer non trovato nel DOM");
        return;
    }

    container.innerHTML = `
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
}

/**
 * Osservatore di intersezione per rilevare quando l'utente raggiunge il fondo della pagina
 */
function createIntersectionObserver() {
    const laptopContainer = document.getElementById("laptopContainer");
    if (!laptopContainer) {
        console.error("Elemento laptopContainer non trovato nel DOM");
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                // Verifica che ci siano laptop visualizzati
                if (laptopContainer && laptopContainer.children.length === 0) {
                    return;
                }

                if (entry.isIntersecting && appState.hasMoreItems && !appState.isLoading) {
                    const headDropdown = document.getElementById("headDropdown");
                    const modfieDropdown = document.getElementById("modfieDropdown");

                    if (!headDropdown || !modfieDropdown) {
                        console.error("Elementi dropdown non trovati nel DOM");
                        return;
                    }

                    const selectedCategory1 = headDropdown.value;
                    const selectedCategory2 = modfieDropdown.value;

                    if (selectedCategory1 && selectedCategory2 && selectedCategory1 !== selectedCategory2) {
                        fetchLaptops(selectedCategory1, selectedCategory2, false);
                    }
                }
            });
        },
        {root: null, rootMargin: "100px", threshold: 0.1}
    );

    // Crea e osserva un elemento sentinella
    const parent = laptopContainer.parentNode;
    if (!parent) {
        console.error("Impossibile trovare il parent di laptopContainer");
        return;
    }

    // Rimuovi eventuali sentinel esistenti
    const existingSentinel = document.getElementById("sentinel");
    if (existingSentinel) {
        existingSentinel.remove();
    }

    const sentinel = document.createElement("div");
    sentinel.id = "sentinel";
    sentinel.style.height = "20px";
    parent.appendChild(sentinel);
    observer.observe(sentinel);
}

/**
 * Verifica la validità delle categorie selezionate
 * @returns {boolean} - true se valide, false altrimenti
 */
function validateCategories() {
    const headDropdown = document.getElementById("headDropdown");
    const modfieDropdown = document.getElementById("modfieDropdown");

    if (!headDropdown || !modfieDropdown) {
        showAlert("Errore: elementi dropdown non trovati.", "danger");
        return false;
    }

    const selectedCategory1 = headDropdown.value;
    const selectedCategory2 = modfieDropdown.value;

    if (!selectedCategory1 || !selectedCategory2) {
        showAlert("Seleziona entrambe le categorie.", "danger");
        return false;
    }

    if (selectedCategory1 === selectedCategory2) {
        showAlert("Seleziona due categorie diverse.", "danger");
        return false;
    }

    return true;
}

/**
 * Funzione per mostrare un messaggio di avviso
 * @param {string} message - Il messaggio da mostrare
 * @param {string} type - Il tipo di avviso (es. 'danger', 'success')
 */
function showAlert(message, type) {
    const alertContainer = document.getElementById("alertContainer");
    if (!alertContainer) {
        console.error("Elemento alertContainer non trovato nel DOM");
        return;
    }
    alertContainer.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show mt-2" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
}

/**
 * Inizializzazione dell'applicazione quando il DOM è completamente caricato
 */
document.addEventListener("DOMContentLoaded", function () {
    try {
        createIntersectionObserver();

        const submitBtn = document.getElementById("submitBtn");
        if (!submitBtn) {
            console.error("Elemento submitBtn non trovato nel DOM");
            return;
        }

        submitBtn.addEventListener("click", async function () {
            const laptopContainer = document.getElementById("laptopContainer");
            if (!laptopContainer) {
                console.error("Elemento laptopContainer non trovato nel DOM");
                return;
            }

            laptopContainer.innerHTML = "";

            if (!validateCategories()) return;

            const alertContainer = document.getElementById("alertContainer");
            if (alertContainer) {
                alertContainer.innerHTML = "";
            }

            const budgetDropdown = document.getElementById("budgetDropdown");
            if (budgetDropdown) {
                appState.budget = budgetDropdown.value;
            }

            // Recupera tutti i filtri avanzati in extraFilters
            const osDropdown = document.getElementById("osDropdown");
            const ScreenSizeDropdown = document.getElementById("ScreenSizeDropdown");
            const ramDropdown = document.getElementById("ramDropdown");
            const gpuDropdown = document.getElementById("gpuDropdown");
            const storeDropdown = document.getElementById("storeDropdown");
            const extraFilters = {
                os: osDropdown ? osDropdown.value.toLowerCase() : "",
                ScreenSize: ScreenSizeDropdown ? ScreenSizeDropdown.value : "",
                ram: ramDropdown ? ramDropdown.value : "",
                gpuType: gpuDropdown ? gpuDropdown.value : "",
                store: storeDropdown ? storeDropdown.value : ""
            };

            // Recupera i laptop
            const headDropdown = document.getElementById("headDropdown");
            const modfieDropdown = document.getElementById("modfieDropdown");

            if (!headDropdown || !modfieDropdown) {
                console.error("Elementi dropdown non trovati nel DOM");
                return;
            }

            const selectedCategory1 = headDropdown.value;
            const selectedCategory2 = modfieDropdown.value;

            await fetchLaptops(selectedCategory1, selectedCategory2, true, extraFilters);

            // Scroll alla sezione dei risultati
            laptopContainer.scrollIntoView({behavior: "smooth"});
        });
    } catch (error) {
        console.error("Errore durante l'inizializzazione dell'applicazione:", error);
    }
});