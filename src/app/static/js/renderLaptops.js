/**
 * Funzione per renderizzare i laptop
 * @param {Array} laptops - Lista di laptop da renderizzare
 * @param {boolean} resetData - Indica se resettare i dati esistenti
 */
function renderLaptops(laptops, resetData = false) {
    const container = document.getElementById("laptopContainer");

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
            class="btn btn-link p-0 m-0 text-primary"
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
        <li class="list-group-item col list-components">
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
                <h6 class="card-title mb-0 " title="${laptop.title || "N/A"}">${laptop.title || "N/A"}</h6>
            </div>
            <div class="card-body">
                <div class="text-center mb-3 card-image">
                    <a href="${laptop.images}" >
                        <img src="${laptop.images}" alt="Laptop Image" >
                    </a>
                </div>
                <ul class="list-group list-group-flush mt-3">
                    <div class="row  row-cols-2">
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
                        ${createPropertyItem("Prezzo", laptop.price && laptop.price !== "0.00" ? `${laptop.price}€` : "N/D", "il prezzo e del tutto indicativo e non corrisponde al prezzo reale dell'oggetto")}
                        ${createPropertyItem("Processore", laptop.CPU ? laptop.CPU.charAt(0).toUpperCase() + laptop.CPU.slice(1) : "N/A", getCPUInfo(laptop.CPU))}
                        ${createPropertyItem("RAM", laptop.RAM ? `${laptop.RAM} GB` : "N/D", getRamInfo(laptop.RAM))}
                        ${createPropertyItem("Scheda grafica", laptop.GPU ? laptop.GPU.charAt(0).toUpperCase() + laptop.GPU.slice(1).replace(/-/g, " ") : "N/D")}
                        ${createPropertyItem("GPU Dedicata", laptop.DedicatedGPU ? "Sì" : "No")}
                        ${createPropertyItem("Sistema Operativo", laptop.OS ? laptop.OS.replace("-", " ").replace(/\b\w/g, (char) => char.toUpperCase()) : "N/D")}
                        ${createPropertyItem("Risoluzione", laptop.Resolution && laptop.Resolution !== "Unknown Resolution" ? laptop.Resolution.replace("-", " ") : "N/D", "Qualità dell immagine piu e alta piu e dettagliata")}
                        ${createPropertyItem("Marca", laptop.Brand ? laptop.Brand.replace("-", " ").replace(/\b\w/g, (char) => char.toUpperCase()) : "N/D")}
                        ${createPropertyItem("Anno di uscita", laptop.Year)}
                        ${createPropertyItem("Peso", getWeightCategoryInItalian(laptop.ItemWeight), getInfoForWeight(laptop.ItemWeight))}
                        ${createPropertyItem(
            "Dimensioni",
            laptop.LaptopMeasurements.split("x").some(dim => dim === "0") ? "N/D" : laptop.LaptopMeasurements,
            "Lunghezza x Larghezza x Altezza in cm"
        )}
                        ${createPropertyItem("Touchscreen", laptop.Touchscreen ? "Sì" : "No", "Presenza di uno schermo touch")}
                        ${createPropertyItem("Dim. Schermo", laptop.ScreenSize ? `${laptop.ScreenSize} Pollici` : "N/D", "Dimensione dello schermo in pollici")}
                        ${createPropertyItem("Archiviazione", laptop.DiskCapacity ? laptop.DiskCapacity.replace("-", " ") : "N/D")}
                        ${createPropertyItem("Categoria Orig.", laptop.Category ? laptop.Category.replace("-", " ") : "N/D")}

                    </div>
                <a href="https://www.google.it/search?q=${laptop.title.length > 50 ? laptop.title.substring(0, 50) + '...' : laptop.title}" class="btn btn-primary mt-3">Cerca su Google</a>                </ul>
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
