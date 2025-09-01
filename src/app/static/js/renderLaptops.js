/**
 * Funzione per renderizzare i laptop
 * @param {Array} laptops - Lista di laptop da renderizzare
 * @param {boolean} resetData - Indica se resettare i dati esistenti
 */
function renderLaptops(laptops, resetData = false) {
    const container = document.getElementById("laptopContainer");

    // Funzione compatta per badge specifiche
    const specBadge = (icon, label, value, tooltip = "") => `
        <span class="badge rounded-pill bg-light text-dark border me-1 mb-1 text-truncate" style="max-width:140px;overflow:hidden;" ${tooltip ? `data-bs-toggle="tooltip" title="${tooltip}"` : ""}>
            <i class="bi ${icon} me-1"></i>${label ? `<span class="fw-semibold">${label}:</span>` : ""} <span class="text-truncate">${value}</span>
        </span>
    `;

    // Barra affinity migliorata
    const renderAffinityScore = (score) => {
        const color = score >= 75 ? "#00b894" : score >= 50 ? "#f39c12" : "#d63031";
        return `
                <div class="affinity-score-bar" style="
                    width:${score ? score + "%" : "0%"};
                    background: linear-gradient(90deg, ${color} 70%, #fff 100%);
            <div class="mb-2" style="width: 80%;">
                    display:flex;
                <div class="progress" style="height: 12px;">
                    <div class="progress-bar ${color}" role="progressbar" style="width: ${score ? score + "%" : "0%"};" aria-valuenow="${score}" aria-valuemin="0" aria-valuemax="100"></div>
                    color:#fff;
                    padding-right:18px;
                    transition:width 0.5s;
                    border-radius:12px;
                    box-shadow:0 2px 8px rgba(0,0,0,0.07);
                ">
                    <span style="position:absolute;left:16px;top:50%;transform:translateY(-50%);color:#222;font-size:1rem;font-weight:600;">
                        Affinity
                    </span>
                    <span>${score ? score + "%" : "N/A"}</span>
                </div>
            </div>
        `;
    };

    // Azzera i dati se necessario
    if (resetData) container.innerHTML = "";

    // Genera le card per ogni laptop
    laptops.forEach((laptop, idx) => {
        const card = document.createElement("div");
        card.classList.add("col", "mb-4");

        // Acquista Amazon
        let acquistaHTML = "";
        if (laptop.asin && laptop.asin.length > 0) {
            acquistaHTML = `
                <div class="dropdown">
                    <button class="btn btn-success btn-sm dropdown-toggle w-100" type="button" id="acquistaDropdown${idx}" data-bs-toggle="dropdown" aria-expanded="false">
                        <i class="bi bi-cart"></i> Acquista
                    </button>
                    <ul class="dropdown-menu w-100" aria-labelledby="acquistaDropdown${idx}">
                        <li>
                            <a class="dropdown-item d-flex justify-content-between align-items-center" href="https://www.amazon.com/dp/${laptop.asin}" target="_blank" rel="noopener">
                                <span>Amazon</span>
                                <span class="badge bg-primary ms-2">${laptop.price && laptop.price !== "0.00" ? laptop.price + "€" : "N/D"}</span>
                            </a>
        // Lista specifiche leggibile, senza la riga Score
                    </ul>
                </div>
            `;
        } else {
            acquistaHTML = `
                <button class="btn btn-secondary btn-sm w-100" type="button" disabled>
                    <i class="bi bi-cart-x"></i> Non disponibile
                </button>
            `;
        }

        // Specifiche principali in tabella compatta
        const specsTable = `
            <table class="table table-sm mb-2" style="table-layout:fixed;">
                <tbody>
                    <tr>
                        <td class="p-1 align-middle" style="width:50%;">${specBadge("bi-cpu", "", laptop.CPU, window.getCPUInfo ? getCPUInfo(laptop.CPU) : "")}</td>
                        <td class="p-1 align-middle" style="width:50%;">${specBadge("bi-memory", "", laptop.RAM ? laptop.RAM + "GB" : "N/D", window.getRamInfo ? getRamInfo(laptop.RAM) : "")}</td>
                    </tr>
                    <tr>
                        <td class="p-1 align-middle">${specBadge("bi-gpu-card", "", laptop.GPU ? laptop.GPU : "N/D")}</td>
                        <td class="p-1 align-middle">${specBadge("bi-hdd", "", laptop.DiskCapacity ? laptop.DiskCapacity : "N/D")}</td>
                    </tr>
                    <tr>
                        <td class="p-1 align-middle">${specBadge("bi-laptop", "", laptop.ScreenSize ? laptop.ScreenSize + '"': "N/D")}</td>
                        <td class="p-1 align-middle">${specBadge("bi-windows", "", laptop.OS ? laptop.OS : "N/D")}</td>
                    </tr>
                    <tr>
                        <td class="p-1 align-middle">${specBadge("bi-calendar", "", laptop.Year || "N/D")}</td>
                    </tr>
                </tbody>
            </table>
        `;

        // Card con immagine grande e affinity bar migliorata
        const cardHTML = `
        <div class="card h-100 shadow-sm border-0">
            <div class="card-body p-3 d-flex flex-column">
                <div class="text-center mb-2">
                    <a href="${laptop.images}" target="_blank" style="display:inline-block;">
                        <img src="${laptop.images}" alt="Laptop Image" class="img-fluid rounded shadow-sm" style="max-height:180px;max-width:95%;object-fit:contain;">
                    </a>
                </div>
                <h6 class="card-title mb-1 text-truncate" style="max-width: 100%;font-size:1.1rem;" title="${laptop.title || "N/A"}">${laptop.title || "N/A"}</h6>
                <div class="d-flex align-items-center mb-2 flex-wrap">
                    <span class="fw-bold text-success fs-5 text-nowrap">${laptop.price && laptop.price !== "0.00" ? laptop.price + "€" : "N/D"}</span>
                    <span class="ms-2">${acquistaHTML}</span>
                </div>
                ${renderAffinityScore(laptop.score)}
                <div class="mt-2">
                    ${specsTable}
                </div>
                <div class="d-flex flex-wrap mt-auto small" style="overflow:hidden;">
                    ${specBadge("bi-person-badge", "", laptop.Brand)}
                    ${specBadge("bi-weight", "", window.getWeightCategoryInItalian ? getWeightCategoryInItalian(laptop.ItemWeight) : laptop.ItemWeight)}
                    ${specBadge("bi-rulers", "", laptop.LaptopMeasurements && !laptop.LaptopMeasurements.split("x").some(dim => dim === "0") ? laptop.LaptopMeasurements : "N/D")}
                    ${specBadge("bi-touch", "Touch", laptop.Touchscreen ? "Sì" : "No")}
                    ${specBadge("bi-list-stars", "Cat.", laptop.Category)}
                </div>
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
            html: true,
        });
    });
}
