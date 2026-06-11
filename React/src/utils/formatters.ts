export const formatCPUName = (cpu: string): string => {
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
};

export const formatGPUName = (gpu: string, fallbackIntegrated: string = "Integrated"): string => {
    if (!gpu || gpu === "N/D" || gpu === "unknown") return "N/D";
    if (gpu.toLowerCase() === "integrated") return fallbackIntegrated;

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
        name = "AMD " + name;
    } else if (name.includes("ARC")) {
        name = "Intel " + name;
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
};

export const formatOSName = (os: string): string => {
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
};

export const formatStorageName = (storage: string): string => {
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
};
