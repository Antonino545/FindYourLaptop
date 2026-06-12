/**
 * Funzione per renderizzare i laptop
 * @param {Array} laptops - Lista di laptop da renderizzare
 * @param {boolean} resetData - Indica se resettare i dati esistenti
 */
function renderLaptops(laptops, resetData = false) {
    const container = document.getElementById("laptopContainer");
    console.log(laptops)
    // Icona dinamica per la marca (usa logo Clearbit se possibile, GRANDE)
    function getBrandIconHTML(brand) {
        if (!brand || brand === "N/D") {
        }
        const b = brand.trim().toLowerCase();
        // Mappa brand noti a dominio
        const brandDomains = {
            asus: "asus.com",
            acer: "acer.com",
            hp: "hp.com",
            hewlett: "hp.com",
            dell: "dell.com",
            lenovo: "lenovo.com",
            apple: "apple.com",
            macbook: "apple.com",
            msi: "msi.com",
            huawei: "huawei.com",
            samsung: "samsung.com",
            lg: "lg.com",
            toshiba: "toshiba.com",
            sony: "sony.com",
            vaio: "sony.com",
            razer: "razer.com",
            gigabyte: "gigabyte.com",
            clevo: "clevo.com",
            chuwi: "chuwi.com",
            dynabook: "dynabook.com",
            surface: "microsoft.com",
            microsoft: "microsoft.com"
        };
        let domain = null;
        for (const key in brandDomains) {
            if (b.includes(key)) {
                domain = brandDomains[key];
                break;
            }
        }
        // Mostra sempre l'icona generica se il logo non si carica (onerror fallback)
        if (domain) {
            if (domain ==="msi.com"){
                return `
                <span style="display:inline-block;vertical-align:middle;">
                    <img src="https://storage-asset.msi.com/frontend/imgs/logo.png" alt="${brand}" style="height:24px;width:24px;object-fit:contain;border-radius:5px;background:#fff;margin-right:4px;" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';">
                    <i class="bi bi-building" style="display:none;font-size:28px;vertical-align:middle;"></i>
                </span>
            `;
            }else {
            return `
                <span style="display:inline-block;vertical-align:middle;">
                    <img src="https://logo.clearbit.com/${domain}" alt="${brand}" style="height:24px;width:24px;object-fit:contain;border-radius:5px;background:#fff;margin-right:4px;" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';">
                    <i class="bi bi-building" style="display:none;font-size:28px;vertical-align:middle;"></i>
                </span>
            `;}
        }
        // fallback generica
        return `<i class="bi bi-building" style="font-size:28px;"></i>`;
    }

    // Icona dinamica per OS (ChromeOS usa logo SVG Google)
    function getOSIconHTML(os) {
        if (!os || os === "N/D") return `<i class="bi bi-laptop" style="font-size:24px;"></i>`;
        const o = os.trim().toLowerCase();
        if (o.includes("windows")) return `<i class="bi bi-windows" style="font-size:24px;"></i>`;
        if (o.includes("mac") || o.includes("mac os") || o.includes("apple")) return `<i class="bi bi-apple" style="font-size:24px;"></i>`;
        if (o.includes("chrome") || o.includes("chrome os")) {
            return `<img src="https://www.google.com/chrome/static/Images/chrome-logo-m100.svg" alt="ChromeOS" style="height:24px;width:24px;object-fit:contain;margin-right:4px;vertical-align:middle;">`;
        }
        if (o.includes("linux")) return `<i class="bi bi-terminal" style="font-size:24px;"></i>`;
        return `<i class="bi bi-laptop" style="font-size:24px;"></i>`;
    }

    // Icona per peso (usa icona esterna fornita)
    function getWeightIcon(weight) {
        return `<img src="https://cdn-icons-png.flaticon.com/512/1008/1008002.png" alt="Peso" style="height:24px;width:24px;object-fit:contain;margin-right:2px;vertical-align:middle;">`;
    }

    // Icona per touchscreen (usa icona esterna fornita)
    function getTouchIcon() {
           return `<img src="https://cdn-icons-png.flaticon.com/512/3162/3162532.png" alt="Touchscreen" style="height:24px;width:24px;object-fit:contain;margin-right:2px;vertical-align:middle;">`;

    }

    // Utility per formattare la stringa del processore (CPU)
    function formatCPUName(cpu) {
        if (!cpu || cpu === "N/D" || cpu === "unknown") return "N/D";
        let s = cpu.toLowerCase().trim();

        // Check Intel Core Ultra (iu3-165h, etc.)
        let m = s.match(/^iu([3579])-?(\w+)$/);
        if (m) {
            return `Intel Core Ultra ${m[1]} ${m[2].toUpperCase()}`;
        }
        m = s.match(/^iu([3579])$/);
        if (m) {
            return `Intel Core Ultra ${m[1]}`;
        }

        // Check Intel Core (i3-12700h, etc.)
        m = s.match(/^i([3579])-?(\w+)$/);
        if (m) {
            return `Intel Core i${m[1]}-${m[2].toUpperCase()}`;
        }
        m = s.match(/^i([3579])$/);
        if (m) {
            return `Intel Core i${m[1]}`;
        }

        // Check AMD Ryzen (r5-3500u, r7-5800x, etc.)
        m = s.match(/^r([3579])-?(\w+)$/);
        if (m) {
            return `AMD Ryzen ${m[1]} ${m[2].toUpperCase()}`;
        }
        m = s.match(/^r([3579])$/);
        if (m) {
            return `AMD Ryzen ${m[1]}`;
        }

        // Check Apple M (apple-m2-pro, apple-m1)
        m = s.match(/^apple-m(\d+)(?:-(pro|max|ultra))?$/);
        if (m) {
            let suffix = m[2] ? " " + m[2].charAt(0).toUpperCase() + m[2].slice(1) : "";
            return `Apple M${m[1]}${suffix}`;
        }

        // Check Intel Xeon
        m = s.match(/^xeon-?(\w+)?$/);
        if (m) {
            let model = m[1] ? " " + m[1].toUpperCase() : "";
            return `Intel Xeon${model}`;
        }

        // Check Intel Celeron
        m = s.match(/^celeron-?(\w+)?$/);
        if (m) {
            let model = m[1] ? " " + m[1].toUpperCase() : "";
            return `Intel Celeron${model}`;
        }

        // Check Intel Pentium
        m = s.match(/^pentium-?(\w+)?$/);
        if (m) {
            let model = m[1] ? " " + m[1].toUpperCase() : "";
            return `Intel Pentium${model}`;
        }

        // Check AMD Athlon
        m = s.match(/^athlon-?(\w+)?$/);
        if (m) {
            let model = m[1] ? " " + m[1].toUpperCase() : "";
            return `AMD Athlon${model}`;
        }

        if (s.includes('snapdragon')) {
            return s.split('-').map(word => {
                if (word === 'gen' || word === 'snapdragon') return word.charAt(0).toUpperCase() + word.slice(1);
                return word.toUpperCase();
            }).join(' ').replace('Snapdragon', 'Qualcomm Snapdragon');
        }

        return cpu
            .split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }

    // Utility per formattare la stringa della scheda grafica
    function formatGPUName(gpu) {
        if (!gpu || gpu === "N/D" || gpu === "unknown") return "N/D";
        if (gpu.toLowerCase() === "integrated") return "Grafica Integrata";

        let s = gpu.toLowerCase().trim();
        if (s.startsWith("nvidia-")) s = s.substring(7);
        if (s.startsWith("geforce-")) s = s.substring(8);
        
        let name = s.replace(/-/g, " ").toUpperCase();
        if (name.includes("RTX") || name.includes("GTX") || name.includes("MX") || name.includes("QUADRO") || name.startsWith("GT ")) {
            if (!name.startsWith("GEFORCE")) {
                name = "GeForce " + name;
            }
            name = "NVIDIA " + name;
        } else if (name.includes("RADEON") || name.startsWith("RX") || name.startsWith("VEGA")) {
            if (!name.startsWith("AMD")) {
                name = "AMD " + name;
            }
        } else if (name.includes("ARC")) {
            if (!name.startsWith("INTEL")) {
                name = "Intel " + name;
            }
        }

        return name
            .split(' ')
            .map(word => {
                if (/^\d+[a-zA-Z]*$/.test(word)) return word;
                const upper = word.toUpperCase();
                if (["NVIDIA", "AMD", "INTEL", "RTX", "GTX", "MX", "RX", "SSD", "HDD"].includes(upper)) {
                    return upper;
                }
                return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
            })
            .join(' ');
    }

    // Utility per formattare la stringa del sistema operativo
    function formatOSName(os) {
        if (!os || os === "N/D") return "N/D";
        let s = os.toLowerCase().trim();
        if (s === "windows-10") return "Windows 10";
        if (s === "windows-11") return "Windows 11";
        if (s === "windows-10-pro" || s === "windows-10pro") return "Windows 10 Pro";
        if (s === "windows-11-pro" || s === "windows-11pro") return "Windows 11 Pro";
        if (s === "mac-os" || s === "macos") return "macOS";
        if (s === "chrome-os" || s === "chromeos") return "ChromeOS";
        
        return s
            .replace(/-/g, ' ')
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }

    function formatStorageName(storage) {
        if (!storage || storage === "N/D") return "N/D";
        let clean = storage.toLowerCase().trim();
        clean = clean
            .replace(/(\d+)\s*gb/g, '$1 GB')
            .replace(/(\d+)\s*tb/g, '$1 TB')
            .replace(/ssd/g, 'SSD')
            .replace(/hdd/g, 'HDD')
            .replace(/\+/g, ' + ')
            .replace(/-/g, ' ');
        return clean
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }

    // Badge per le specifiche con label e valore separati
    // La "i" appare solo se c'è un tooltip, ma lo spazio resta sempre per l'allineamento
    const specRow = (iconHTML, label, value, tooltip = "") => `
        <div class="row align-items-center mb-1 gx-1">
            <div class="col-auto d-flex align-items-center">
                ${iconHTML}
                ${
                    tooltip && tooltip.trim() !== ""
                        ? `<span class="ms-1 text-info info-icon"
                              tabindex="0"
                              role="button"
                              data-bs-toggle="tooltip"
                              data-bs-html="true"
                              title="${tooltip}">
                            <i class="bi bi-info-circle"></i>
                        </span>`
                        : `<span class="ms-1 info-placeholder" style="display:inline-block;width:1.25em;"></span>`
                }
            </div>
            <div class="col-5 col-sm-6 col-md-6 col-lg-6 fw-semibold small text-start" style="min-width:90px;">
                ${label}:
            </div>
            <div class="col text-dark small text-break ps-1 text-start">
                ${value}
            </div>
        </div>
    `;

    // Affinity bar compatta e moderna, senza testo numerico separato
    const renderAffinityScore = (score) => {
        const color = score >= 75 ? "bg-success" : score >= 50 ? "bg-warning" : "bg-danger";
        return `
            <div class="mb-2" style="width: 80%;">
                <span class="small text-secondary">Affinità</span>
                <div class="progress" style="height: 12px;">
                    <div class="progress-bar ${color}" role="progressbar" style="width: ${score ? score + "%" : "0%"};" aria-valuenow="${score}" aria-valuemin="0" aria-valuemax="100"></div>
                </div>
            </div>
        `;
    };

    if (resetData) container.innerHTML = "";

    laptops.forEach((laptop, idx) => {
        const card = document.createElement("div");
        card.classList.add("col", "mb-4");

        // Acquista Amazon
        // Acquista (Amazon, Euronics or fallback)
let acquistaHTML = "";
if (laptop.Store && laptop.Store.toLowerCase() === "amazon" && laptop.Affiliate_link) {
    // Amazon with affiliate link
    acquistaHTML = `
        <div class="dropdown">
            <button class="btn btn-primary btn-sm dropdown-toggle w-100" type="button" id="acquistaDropdown${idx}" data-bs-toggle="dropdown" aria-expanded="false">
                <i class="bi bi-cart"></i> Acquista
            </button>
            <ul class="dropdown-menu w-100" aria-labelledby="acquistaDropdown${idx}">
                <li>
                    <a class="dropdown-item d-flex justify-content-between align-items-center" href="${laptop.Affiliate_link}" target="_blank" rel="noopener">
                        <span>
                            <img src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" alt="Amazon" style="height:18px;width:auto;vertical-align:middle;margin-right:4px;">
                        </span>
                        <span class="badge bg-primary ms-2">${laptop.Price && laptop.Price !== "0.00" ? laptop.Price + "€" : "N/D"}</span>
                    </a>
                </li>
            </ul>
        </div>
    `;
} else if (laptop.Store && laptop.Store.toLowerCase() === "euronics" && laptop.Affiliate_link) {
    // Euronics with affiliate link
    acquistaHTML = `
        <div class="dropdown">
            <button class="btn btn-primary btn-sm dropdown-toggle w-100" type="button" id="acquistaDropdown${idx}" data-bs-toggle="dropdown" aria-expanded="false">
                <i class="bi bi-cart"></i> Acquista
            </button>
            <ul class="dropdown-menu w-100" aria-labelledby="acquistaDropdown${idx}">
                <li>
                    <a class="dropdown-item d-flex justify-content-between align-items-center" href="${laptop.Affiliate_link}" target="_blank" rel="noopener">
                        <span>
                            <img src="https://www.euronics.it/on/demandware.static/Sites-euronics-Site/-/default/dw9c358eab/images/logo.svg" alt="Euronics" style="height:18px;width:auto;vertical-align:middle;margin-right:4px;">
                        </span>
                        <span class="badge bg-primary ms-2">${laptop.Price && laptop.Price !== "0.00" ? laptop.Price + "€" : "N/D"}</span>
                    </a>
                </li>
            </ul>
        </div>
    `;
}
else if (laptop.Store && laptop.Store.toLowerCase() === "acer it" && laptop.Affiliate_link) {
    // Euronics with affiliate link
    acquistaHTML = `
        <div class="dropdown">
            <button class="btn btn-primary btn-sm dropdown-toggle w-100" type="button" id="acquistaDropdown${idx}" data-bs-toggle="dropdown" aria-expanded="false">
                <i class="bi bi-cart"></i> Acquista
            </button>
            <ul class="dropdown-menu w-100" aria-labelledby="acquistaDropdown${idx}">
                <li>
                    <a class="dropdown-item d-flex justify-content-between align-items-center" href="${laptop.Affiliate_link}" target="_blank" rel="noopener">
                        <span>
                            <img src="https://static2-ecemea.acer.com/media/logo/default/acer_logo.png" alt="Acer IT" style="height:18px;width:auto;vertical-align:middle;margin-right:4px;">
                        </span>
                        <span class="badge bg-primary ms-2">${laptop.Price && laptop.Price !== "0.00" ? laptop.Price + "€" : "N/D"}</span>
                    </a>
                </li>
            </ul>
        </div>
    `;
}
else if (laptop.Store && laptop.Store.toLowerCase() === "google" && laptop.Affiliate_link) {
    // Google search fallback link
    acquistaHTML = `
        <a class="btn btn-outline-primary btn-sm w-100" href="${laptop.Affiliate_link}" target="_blank" rel="noopener">
            <i class="bi bi-search"></i> ${t('searchGoogle')}
        </a>
    `;
}
else {
    // Not available
    acquistaHTML = `
        <button class="btn btn-secondary btn-sm w-100" type="button" disabled>
            <i class="bi bi-cart-x"></i> Non disponibile
        </button>
    `;
}


        const specsList = `
            <div class="mt-2 mb-2">
${specRow(
  '<i class="bi bi-cpu" style="font-size:24px;"></i>', 
  "Processore", 
  formatCPUName(laptop.CPU), 
  window.getCPUInfo ? getCPUInfo(laptop.CPU) : getCPUInfo(laptop.CPU)
)}
                ${specRow('<i class="bi bi-memory" style="font-size:24px;"></i>', "RAM", laptop.RAM ? laptop.RAM + " GB" : "N/D", window.getRamInfo ? getRamInfo(laptop.RAM) : getRamInfo(laptop.RAM))}
                ${specRow('<i class="bi bi-gpu-card" style="font-size:24px;"></i>', "Scheda Grafica", formatGPUName(laptop.GPU), "Scheda grafica: integrata o dedicata, utile per gaming e grafica.")}
                ${specRow('<i class="bi bi-hdd" style="font-size:24px;"></i>', "Archiviazione", formatStorageName(laptop.Storage), "Capacità e tipo di disco (SSD/HDD)")}
                ${specRow('<i class="bi bi-laptop" style="font-size:24px;"></i>', "Schermo", laptop.ScreenSize ? laptop.ScreenSize + '"' : "N/D", "Dimensione diagonale dello schermo in pollici")}
                ${specRow(getOSIconHTML(laptop.OS), "Sistema Operativo", formatOSName(laptop.OS), "Sistema operativo preinstallato")}
                ${specRow('<i class="bi bi-award" style="font-size:24px;"></i>', "Anno", laptop.Year || "N/D", "Anno di rilascio del modello")}
                ${specRow(getBrandIconHTML(laptop.Brand), "Marca", laptop.Brand, "Produttore del laptop")}
                ${specRow(getWeightIcon(laptop.ItemWeightKg), "Peso", laptop.ItemWeightKg && laptop.ItemWeightKg !== "0" ? laptop.ItemWeightKg + " kg" : "N/D", window.getInfoForWeight ? getInfoForWeight(laptop.ItemWeight) : "Peso del laptop in chilogrammi")}
                ${specRow('<i class="bi bi-rulers" style="font-size:24px;"></i>', "Dimensioni", laptop.LaptopMeasurements && !laptop.LaptopMeasurements.split("x").some(dim => dim === "0") ? laptop.LaptopMeasurements : "N/D", "Dimensioni fisiche del laptop (L x W x H in cm)")}
                ${specRow(getTouchIcon(), "Touchscreen", laptop.Touchscreen ? "Sì" : "No", "Supporto al touchscreen")}
                ${specRow('<i class="bi bi-laptop" style="font-size:24px;"></i>',"Convertibile", laptop.Convertible ? "Sì" : "No", "Design convertibile 2-in-1")}

            </div>
        `;

        const cardHTML = `
        <div class="card h-100 shadow-sm border-0">
            <div class="card-body p-3 d-flex flex-column">
                <div class="text-center mb-2">
                    <a href="${laptop.Images}" target="_blank" style="display:inline-block;">
                        <img src="${laptop.Images}" alt="Laptop Image" class="img-fluid" style="max-height:180px;max-width:95%;object-fit:contain;">
                    </a>
                </div>
                <h6 class="card-title mb-1 text-truncate" style="max-width: 100%;font-size:1.1rem;" title="${laptop.Title || "N/A"}">${laptop.Title || "N/A"}</h6>
                <div class="d-flex align-items-center mb-2 flex-wrap">
                    <span class="fw-bold text-success fs-5 text-nowrap">${laptop.Price && laptop.Price !== "0.00" ? laptop.Price + "€" : "N/D"}</span>
                    <span class="ms-2">${acquistaHTML}</span>
                </div>
                ${renderAffinityScore(laptop.Score)}
                ${specsList}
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
