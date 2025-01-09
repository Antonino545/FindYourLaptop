/**
 * Variabili globali per gestire la paginazione
 */
let currentPage = 0;
const itemsPerPage = 6;
let allLaptops = [];
let isLoading = false;
let hasMoreItems = true;
let link = "";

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
        document.getElementById('laptopContainer').innerHTML = '';
    }

    if (!hasMoreItems || isLoading) return;

    // Mostra il caricamento
    document.querySelector('.loading-spinner').style.display = 'block';
    isLoading = true;

    try {
        if (!category1 || !category2) {
            return
        }
        // Concatenare i valori dei dropdown nel formato del nome del file
        const filename = `${category1}_${category2}`;

        // Effettua la richiesta con il nome del file combinato
        const response = await axios.post(`${link}${filename}`);
        const laptops = response.data;

        if (laptops == null || laptops.length === 0) {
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
        document.querySelector('.loading-spinner').style.display = 'none';
        isLoading = false;
    }
}

/**
 * Funzione per mostrare il messaggio "No laptops found"
 */
function showNoLaptopsFound() {
    const container = document.getElementById('laptopContainer');
    container.innerHTML = '';
    const nolaptop = document.createElement('div');
    nolaptop.innerHTML = `<h1 class="text-center">No laptops found</h1>`;
    container.appendChild(nolaptop);
}

/**
 * Funzione per renderizzare le card dei laptop
 * @param {Array} laptops - Array di oggetti laptop da renderizzare
 * @param {boolean} resetData - Indica se resettare i dati esistenti
 */
function renderLaptops(laptops, resetData = false) {
    const container = document.getElementById('laptopContainer');
    laptops.forEach(laptop => {
        const card = document.createElement('div');
        card.classList.add('col-md-4', 'mb-4');
        if (laptop.ScreenSize === 0)
            laptop.ScreenSize = "N/A";
        const cardHTML = `
            <div class="card shadow-sm h-100">
                <div class="card-header bg-primary text-white">
                    <h5 class="card-title mb-0">${laptop.title}</h5>
                </div>
                <div class="card-body">
                    <div class="text-center mb-3 card-image">
                        <a href="${laptop.images}" target="_blank">
                            <img src="${laptop.images}" alt="Main Image">
                        </a>
                    </div>
                    <ul class="list-group list-group-flush mt-3">
<div class="row row-cols-2">



<li class="list-group-item col">
  <strong>Affinity Score:</strong>
  <div class="affinity-score-container">
    <div class="affinity-score-bar" style="width: ${laptop.score ? laptop.score + '%' : '0%'}; background-color: ${laptop.score >= 75 ? '#00b894' : laptop.score >= 50 ? '#f39c12' : '#d63031'};">
      ${laptop.score ? laptop.score + '%' : 'Not Available'}
    </div>
  </div>
</li>

    <li class="list-group-item col"><strong>CPU:</strong><br> ${laptop.CPU ? laptop.CPU.charAt(0).toUpperCase() + laptop.CPU.slice(1) : 'N/A'}</li>
    <li class="list-group-item col"><strong>RAM:</strong><br> ${laptop.RAM ? laptop.RAM + ' GB' : 'N/A'}</li>
    <li class="list-group-item col"><strong>Disk Capacity:</strong><br> ${laptop.DiskCapacity ? laptop.DiskCapacity.charAt(0).toUpperCase() + laptop.DiskCapacity.slice(1).replace("-", " ") : 'N/A'}</li>
    <li class="list-group-item col"><strong>GPU:</strong><br> ${laptop.GPU ? laptop.GPU.charAt(0).toUpperCase() + laptop.GPU.slice(1).replace("-", " ") : 'N/A'}</li>
    <li class="list-group-item col"><strong>DedicatedGPU:</strong><br> ${laptop.DedicatedGPU ? 'Yes' : 'No'}</li>
    <li class="list-group-item col"><strong>Screen Size:</strong><br> ${laptop.ScreenSize ? laptop.ScreenSize + ' inches' : 'N/A'}</li>
    <li class="list-group-item col"><strong>Resolution:</strong><br> ${laptop.Resolution ? laptop.Resolution.charAt(0).toUpperCase() + laptop.Resolution.slice(1).replace("-", " ") : 'N/A'}</li>
    <li class="list-group-item col"><strong>OS:</strong><br> ${laptop.OS ? laptop.OS.replace("-", " ").charAt(0).toUpperCase() + laptop.OS.replace("-", " ").slice(1) : 'N/A'}</li>
    <li class="list-group-item col"><strong>Brand:</strong><br> ${laptop.Brand ? laptop.Brand.charAt(0).toUpperCase() + laptop.Brand.slice(1).replace("-", " ") : 'N/A'}</li>
    <li class="list-group-item col"><strong>Year:</strong><br> ${laptop.Year ? laptop.Year : 'N/A'}</li>
    <li class="list-group-item col"><strong>Weight:</strong><br> ${laptop.ItemWeight ? laptop.ItemWeight.charAt(0).toUpperCase() + laptop.ItemWeight.slice(1).replace("-", " ") : 'N/A'}</li>
    <li class="list-group-item col"><strong>Length:</strong><br> ${laptop.Length ? laptop.Length.charAt(0).toUpperCase() + laptop.Length.slice(1).replace("-", " ") : 'N/A'}</li>
    <li class="list-group-item col"><strong>Width:</strong><br> ${laptop.Width ? laptop.Width.charAt(0).toUpperCase() + laptop.Width.slice(1).replace("-", " ") : 'N/A'}</li>
    <li class="list-group-item col"><strong>Thickness:</strong><br> ${laptop.Height ? laptop.Height.charAt(0).toUpperCase() + laptop.Height.slice(1).replace("-", " ") : 'N/A'}</li>
    <li class="list-group-item col"><strong>Touchscreen:</strong><br> ${laptop.Touchscreen ? 'Yes' : 'No'}</li>
    <li class="list-group-item col"><strong>Original Category:</strong><br> ${laptop.Category ? laptop.Category.charAt(0).toUpperCase() + laptop.Category.slice(1).replace("-", " ") : 'N/A'}</li>
</div>
                    </ul>
                </div>
            </div>
        `;

        card.innerHTML = cardHTML;
        container.appendChild(card);
    });
}

/**
 * Osservatore di intersezione per rilevare quando l'utente raggiunge il fondo della pagina
 */
function createIntersectionObserver() {
    const options = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && hasMoreItems && !isLoading) {
                const selectedCategory1 = document.getElementById('headDropdown').value;
                const selectedCategory2 = document.getElementById('modfieDropdown').value;
                fetchLaptops(selectedCategory1, selectedCategory2, false);
            }
        });
    }, options);

    // Crea e osserva un elemento sentinella
    const sentinel = document.createElement('div');
    sentinel.id = 'sentinel';
    sentinel.style.height = '20px';
    document.getElementById('laptopContainer').parentNode.appendChild(sentinel);
    observer.observe(sentinel);
}

/**
 * Listener per il pulsante di invio
 */
document.addEventListener('DOMContentLoaded', function () {
    createIntersectionObserver();

    document.getElementById('submitBtn').addEventListener('click', async function () {
        const selectedCategory1 = document.getElementById('headDropdown').value;
        const selectedCategory2 = document.getElementById('modfieDropdown').value;
        const classifitorDropdown = document.getElementById('classifitorDropdown').value;

        if (!classifitorDropdown) {
            const container = document.getElementById('laptopContainer');
            container.innerHTML = '';
            showAlert('Seleziona una classificazione.', 'danger');
            return;
        }
        if (classifitorDropdown === "ClassifiedThresholdBased") {
            link = "/data/ClassifiedThresholdBased/";
        } else if (classifitorDropdown === "ClassifiedBalancedThresholdBased") {
            link = "/data/ClassifiedBalancedThresholdBased/";
        } else {
            link = "/data/ClassifiedHighScore/";
        }
        // Assicurati che entrambe le categorie siano selezionate e siano diverse
        if (!selectedCategory1 || !selectedCategory2) {
            const container = document.getElementById('laptopContainer');
            container.innerHTML = '';
            showAlert('Seleziona entrambe le categorie.', 'danger');
            return;
        }
        if (selectedCategory1 === selectedCategory2) {
            const container = document.getElementById('laptopContainer');
            container.innerHTML = '';
            showAlert('Seleziona due categorie diverse.', 'danger');
            return;
        }

        // Recupera i laptop solo se le selezioni sono valide
        await fetchLaptops(selectedCategory1, selectedCategory2, true);
        const laptopContainer = document.getElementById('laptopContainer');
        laptopContainer.scrollIntoView({behavior: 'smooth'});
    });
});

function showAlert(message, type) {
    const alertContainer = document.getElementById('alertContainer');
    alertContainer.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show mt-2" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
}