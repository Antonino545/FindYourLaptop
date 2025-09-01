/**
 * Funzione per renderizzare i laptop
 * @param {Array} laptops - Lista di laptop da renderizzare
 * @param {boolean} resetData - Indica se resettare i dati esistenti
 */
function renderLaptops(laptops, resetData = false) {
    const container = document.getElementById("laptopContainer");

    // Funzione compatta per badge specifiche
    const specBadge = (icon, label, value, tooltip = "") => `
        <span class="badge rounded-pill bg-light text-dark border me-1 mb-1" ${tooltip ? `data-bs-toggle="tooltip" title="${tooltip}"` : ""}>
            <i class="bi ${icon} me-1"></i>${label ? `<span class="fw-semibold">${label}:</span>` : ""} ${value}
        </span>
    `;

    // Barra punteggio compatta
    const renderAffinityScore = (score) => {
        const color = score >= 75 ? "#00b894" : score >= 50 ? "#f39c12" : "#d63031";
        return `
            <div class="progress" style="height: 18px;">
                <div class="progress-bar" role="progressbar" style="width: ${score ? score + "%" : "0%"}; background-color: ${color};" aria-valuenow="${score}" aria-valuemin="0" aria-valuemax="100">
                    ${score ? score + "%" : "N/A"}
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
                        </li>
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
            <table class="table table-sm mb-2">
                <tbody>
                    <tr>
                        <td>${specBadge("bi-cpu", "", laptop.CPU, window.getCPUInfo ? getCPUInfo(laptop.CPU) : "")}</td>
                        <td>${specBadge("bi-memory", "", laptop.RAM ? laptop.RAM + "GB" : "N/D", window.getRamInfo ? getRamInfo(laptop.RAM) : "")}</td>
                    </tr>
                    <tr>
                        <td>${specBadge("bi-gpu-card", "", laptop.GPU ? laptop.GPU : "N/D")}</td>
                        <td>${specBadge("bi-hdd", "", laptop.DiskCapacity ? laptop.DiskCapacity : "N/D")}</td>
                    </tr>
                    <tr>
                        <td>${specBadge("bi-laptop", "", laptop.ScreenSize ? laptop.ScreenSize + '"': "N/D")}</td>
                        <td>${specBadge("bi-windows", "", laptop.OS ? laptop.OS : "N/D")}</td>
                    </tr>
                    <tr>
                        <td>${specBadge("bi-award", "Score", laptop.score)}</td>
                        <td>${specBadge("bi-calendar", "", laptop.Year || "N/D")}</td>
                    </tr>
                </tbody>
            </table>
        `;

        // Card compatta
        const cardHTML = `
        <div class="card h-100 shadow-sm border-0">
            <div class="card-body p-2 d-flex flex-column">
                <div class="d-flex align-items-center mb-2">
                    <div class="flex-shrink-0 me-2" style="width: 70px;">
                        <a href="${laptop.images}" target="_blank">
                            <img src="${laptop.images}" alt="Laptop Image" class="img-fluid rounded" style="max-height:60px;object-fit:contain;">
                        </a>
                    </div>
                    <div class="flex-grow-1">
                        <h6 class="card-title mb-1 text-truncate" title="${laptop.title || "N/A"}">${laptop.title || "N/A"}</h6>
                        <div class="d-flex align-items-center mb-1">
                            <span class="fw-bold text-success fs-6">${laptop.price && laptop.price !== "0.00" ? laptop.price + "€" : "N/D"}</span>
                            <span class="ms-2">${acquistaHTML}</span>
                        </div>
                        ${renderAffinityScore(laptop.score)}
                    </div>
                </div>
                <div>
                    ${specsTable}
                </div>
                <div class="d-flex flex-wrap mt-auto small">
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
