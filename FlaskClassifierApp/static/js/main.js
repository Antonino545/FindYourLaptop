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
let classifitorDropdown = "";

function convertPriceToEUR(priceUSD, exchangeRate) {
  return (priceUSD * exchangeRate).toFixed(2);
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
    console.error("Errore nel recupero del tasso di cambio:", error);
    return null;
  }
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
 * Funzione per renderizzare i laptop
 * @param {Array} laptops - Lista di laptop da renderizzare
 * @param {boolean} resetData - Indica se resettare i dati esistenti
 */
function renderLaptops(laptops, resetData = false) {
  const container = document.getElementById("laptopContainer");

  // Funzione per calcolare informazioni sulla CPU
  const getCPUInfo = (() => {
    const cpuCount = {}; // Oggetto per il conteggio delle CPU

    return (cpu) => {
      if (!cpu) return "Informazioni non disponibili per questa CPU";

      const cpuCategories = {
        highPerformance: {
          cpus: ["i7", "i9", "r7", "r9", "xeon"],
          description: `<span class='fw-bold text-success'>⭐ Prestazioni Elevate:</span><br>Ideali per gaming e multitasking`,
        },
        everydayUse: {
          cpus: ["i3", "i5", "r3", "r5"],
          description: `<span class='fw-bold text-primary'>✓ Uso Quotidiano:</span><br>Perfette per lavoro e studio`,
        },
        budget: {
          cpus: ["Celeron", "Pentium", "Athlon"],
          description: `<span class='fw-bold text-secondary'>💰 Budget:</span><br>Ottime per navigazione web`,
        },
        AppleCPU: {
          cpus: ["M1", "M2", "M3"],
          description: `<span class='fw-bold text-secondary'>💰 Budget:</span><br>Prestazioni elevate per lavori professionali`,
        },
      };

      // Individua il tipo di CPU e aggiorna il conteggio
      const cpuType = Object.values(cpuCategories)
        .flatMap((category) => category.cpus)
        .find((c) => cpu.toLowerCase().includes(c.toLowerCase()));

      if (cpuType) {
        cpuCount[cpuType] = (cpuCount[cpuType] || 0) + 1;
      }

      // Restituisce descrizione e conteggio della CPU
      for (let key in cpuCategories) {
        if (
          cpuCategories[key].cpus.some((c) =>
            cpu.toLowerCase().includes(c.toLowerCase()),
          )
        ) {
          return `${cpuCategories[key].description}`;
        }
      }

      return "Informazioni non disponibili per questa CPU";
    };
  })();

  function getWeightCategoryInItalian(value) {
    switch (value) {
      case "Light":
        return "Leggero";
      case "Medium":
        return "Medio";
      case "Heavy":
        return "Pesante";
      case "Very Heavy":
        return "Molto Pesante";
      default:
        return "N/D";
    }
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
      default:
        return "N/D";
    }
  };
  // Funzione per creare un elemento HTML per una proprietà del laptop
  /**
   * Funzione per creare un elemento HTML per una proprietà del laptop
   * @param {string} label - L'etichetta della proprietà
   * @param {string} value - Il valore della proprietà
   * @param {string} [title] - Il titolo del tooltip (opzionale)
   * @returns {string} - L'elemento HTML della proprietà
   */
  const createPropertyItem = (label, value, title = "") => {
    const tooltipButton = title
      ? `
        <button
            type="button"
            class="btn btn-link p-0 text-primary"
            data-bs-toggle="tooltip"
            data-bs-placement="top"
            data-bs-html="true"
            data-bs-custom-class="custom-tooltip"
            title="${title}">
            <i class="bi bi-info-circle fs-5"></i>
        </button>`
      : "";

    return `
<div class="d-flex ">
        <li class="list-group-item col">
            <strong>${label}:</strong><br> ${value || "N/A"} ${tooltipButton}
        </li>
</div>`;
  };

  // Funzione per calcolare la barra di punteggio
  const renderAffinityScore = (score) => {
    const color = score >= 75 ? "#00b894" : score >= 50 ? "#f39c12" : "#d63031";
    return `
            <div class="affinity-score-container mx-1">
                <div class="affinity-score-bar"
                    style="width: ${score ? score + "%" : "0%"}; background-color: ${color};">
                    ${score ? score + "%" : "Not Available"}
                </div>
            </div>`;
  };

  // Azzera i dati se necessario
  if (resetData) container.innerHTML = "";

  // Genera le card per ogni laptop
  laptops.forEach((laptop) => {
    const card = document.createElement("div");
    card.classList.add("col", "mb-4");
    const cardHTML = `
        <div class="card shadow-sm h-100">
            <div class="card-header bg-primary text-white">
                <h5 class="card-title mb-0">${laptop.title || "N/A"}</h5>
            </div>
            <div class="card-body">
                <div class="text-center mb-3 card-image">
                    <a href="${laptop.images}" >
                        <img src="${laptop.images}" alt="Laptop Image" >
                    </a>
                </div>
                <ul class="list-group list-group-flush mt-3">
                    <div class="row row-cols-2">
                        ${createPropertyItem(
                          "Affinity Score",
                          `
                        <div class="d-flex align-items-center">
                            ${renderAffinityScore(laptop.score)}
                            <button
                                type="button"
                                class="btn btn-link p-0 text-primary ms-2"
                                data-bs-toggle="tooltip"
                                data-bs-placement="top"
                                data-bs-html="true"
                                data-bs-custom-class="custom-tooltip"
                                title="Affinità con la categoria ibrida">
                                <i class="bi bi-info-circle fs-5"></i>
                            </button>
                        </div>`,
                        )}
                        ${createPropertyItem("Price", laptop.price && laptop.price !== "0.00" ? `${laptop.price}€` : "N/D", "il prezzo e del tutto indicativo e non corrisponde al prezzo reale dell'oggetto")}
                        ${createPropertyItem("CPU", laptop.CPU ? laptop.CPU.charAt(0).toUpperCase() + laptop.CPU.slice(1) : "N/A", getCPUInfo(laptop.CPU))}
                        ${createPropertyItem("RAM", laptop.RAM ? `${laptop.RAM} GB` : "N/D")}
                        ${createPropertyItem("GPU", laptop.GPU ? laptop.GPU.slice(0, 1).toUpperCase() + laptop.GPU.slice(1) : "N/D")}
                        ${createPropertyItem("GPU Dedicata", laptop.DedicatedGPU ? "Sì" : "No")}
                        ${createPropertyItem("Sistema Operativo", laptop.OS ? laptop.OS.replace("-", " ").replace(/\b\w/g, (char) => char.toUpperCase()) : "N/D")}
                        ${createPropertyItem("Risoluzione", laptop.Resolution && laptop.Resolution !== "Unknown Resolution" ? laptop.Resolution.replace("-", " ") : "N/D", "Qualità dell immagine piu e alta piu e dettagliata")}
                        ${createPropertyItem("Marca", laptop.Brand ? laptop.Brand.replace("-", " ").replace(/\b\w/g, (char) => char.toUpperCase()) : "N/D")}
                        ${createPropertyItem("Anno di uscita", laptop.Year)}
                        ${createPropertyItem("Peso", getWeightCategoryInItalian(laptop.ItemWeight), getInfoForWeight(laptop.ItemWeight))}
                        ${createPropertyItem("Dimensioni", laptop.LaptopMeasurements, "Lunghezza x Larghezza x Altezza in cm")}
                        ${createPropertyItem("Touchscreen", laptop.Touchscreen ? "Sì" : "No", "Presenza di uno schermo touch")}
                        ${createPropertyItem("Dimensione Schermo", laptop.ScreenSize ? `${laptop.ScreenSize} Pollici` : "N/D", "Dimensione dello schermo in pollici")}
                        ${createPropertyItem("Memoria Disponibile", laptop.DiskCapacity ? laptop.DiskCapacity.replace("-", " ") : "N/D")}
                        ${createPropertyItem("Categoria Originale", laptop.Category ? laptop.Category.replace("-", " ") : "N/D")}

                    </div>
                    <a href="https://www.amazon.com/dp/${laptop.asin}" target="_blank" class="btn btn-primary mt-3">Cerca su Amazon</a>
                </ul>
            </div>
        </div>
    `;

    card.innerHTML = cardHTML;
    container.appendChild(card);
  });
  // Inizializza i tooltip dopo che gli elementi sono stati aggiunti al DOM
  const tooltipTriggerList = [].slice.call(
    document.querySelectorAll('[data-bs-toggle="tooltip"]'),
  );
  tooltipTriggerList.forEach((tooltipTriggerEl) => {
    new bootstrap.Tooltip(tooltipTriggerEl, {
      html: true, // Abilita HTML nei tooltip
    });
  });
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
  classifitorDropdown = option;
  document.getElementById("option1").classList.remove("btn-primary");
  document.getElementById("option2").classList.remove("btn-primary");
  document.getElementById("option1").classList.add("btn-outline-primary");
  document.getElementById("option2").classList.add("btn-outline-primary");
  document
    .getElementById(
      option === "ClassifiedThresholdBased" ? "option1" : "option2",
    )
    .classList.remove("btn-outline-primary");
  document
    .getElementById(
      option === "ClassifiedThresholdBased" ? "option1" : "option2",
    )
    .classList.add("btn-primary");
}

/**
 * Listener per il pulsante di invio
 */
document.addEventListener("DOMContentLoaded", function () {
  createIntersectionObserver();
  selectOption();
  classifitorDropdown = "ClassifiedBalancedThresholdBased";
  document
    .getElementById("submitBtn")
    .addEventListener("click", async function () {
      const selectedCategory1 = document.getElementById("headDropdown").value;
      const selectedCategory2 = document.getElementById("modfieDropdown").value;

      if (!classifitorDropdown) {
        const container = document.getElementById("laptopContainer");
        container.innerHTML = "";
        showAlert("Seleziona una classificazione.", "danger");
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
      laptopContainer.scrollIntoView({ behavior: "smooth" });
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
