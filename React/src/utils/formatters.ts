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

    // Fallback: apply global replacements for messy multi-CPU strings using non-duplicating patterns
    s = s.replace(/\b(?:intel\s+core\s+ultra\s+)?iu([3579])-?(\w+)\b/g, (_, gen, model) => {
        return `intel core ultra ${gen} ${model}`;
    });
    s = s.replace(/\b(?:intel\s+core\s+ultra\s+)?iu([3579])\b/g, (_, gen) => {
        return `intel core ultra ${gen}`;
    });
    s = s.replace(/\b(?:intel\s+core\s+)?i([3579])-?(\w+)\b/g, (_, gen, model) => {
        return `intel core i${gen} ${model}`;
    });
    s = s.replace(/\b(?:intel\s+core\s+)?i([3579])\b/g, (_, gen) => {
        return `intel core i${gen}`;
    });
    s = s.replace(/\b(?:amd\s+ryzen\s+)?r([3579])-?(\w+)\b/g, (_, gen, model) => {
        return `amd ryzen ${gen} ${model}`;
    });
    s = s.replace(/\b(?:amd\s+ryzen\s+)?r([3579])\b/g, (_, gen) => {
        return `amd ryzen ${gen}`;
    });
    s = s.replace(/\b(?:intel\s+)?xeon-?(\w+)?\b/g, (_, model) => {
        return `intel xeon ${model || ""}`.trim();
    });
    s = s.replace(/\b(?:intel\s+)?celeron-?(\w+)?\b/g, (_, model) => {
        return `intel celeron ${model || ""}`.trim();
    });
    s = s.replace(/\b(?:intel\s+)?pentium-?(\w+)?\b/g, (_, model) => {
        return `intel pentium ${model || ""}`.trim();
    });
    s = s.replace(/\b(?:amd\s+)?athlon-?(\w+)?\b/g, (_, model) => {
        return `amd athlon ${model || ""}`.trim();
    });

    return s
        .split(/[\s-]+/)
        .map(word => {
            if (!word) return "";
            if (/^[ir][3579]$/i.test(word)) {
                return word.charAt(0).toLowerCase() + word.slice(1);
            }
            const lower = word.toLowerCase();
            if (["intel", "core", "ultra", "amd", "ryzen", "apple", "plus", "xeon", "celeron", "pentium", "athlon", "snapdragon"].includes(lower)) {
                if (lower === "amd") return "AMD";
                return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
            }
            if (/[a-zA-Z]/.test(word) && /\d/.test(word)) {
                return word.toUpperCase();
            }
            if (/^[a-zA-Z]{1,2}$/.test(word) && !["co", "de", "la", "in", "to", "at"].includes(lower)) {
                return word.toUpperCase();
            }
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        })
        .filter(Boolean)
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

export interface CpuPerformance {
    score: number;
    labelKey: string;
    descKey: string;
    color: string;
    bgClass: string;
    borderClass: string;
}

export const getCpuPerformance = (cpu: string, category?: string): CpuPerformance => {
    if (!cpu || cpu === "N/D" || cpu === "unknown") {
        return {
            score: 0,
            labelKey: 'cpuBasicLabel',
            descKey: 'cpuBasicDesc',
            color: 'from-[#f9e2af] to-[#fab387]',
            bgClass: 'bg-[#f9e2af]/10',
            borderClass: 'border-[#f9e2af]/30'
        };
    }
    
    const s = cpu.toLowerCase().trim();
    const cat = category ? category.toLowerCase().trim() : '';
    const isLightUse = ['everyday', 'education', 'office', 'professional', 'travel', 'business'].includes(cat);

    // 1. Extreme Power
    if (
        s.includes('i9') || 
        s.includes('r9') ||
        s.includes('r8') ||
        s.includes('iu9') ||
        s.includes('xeon') || 
        /ryzen.*9/.test(s) ||
        (s.includes('apple-m') && (s.includes('max') || s.includes('ultra')|| s.includes('pro')))
    ) {
        return {
            score: 100,
            labelKey: 'cpuExtremeLabel',
            descKey: 'cpuExtremeDesc',
            color: 'from-[#cba6f7] to-[#f5c2e7]',
            bgClass: 'bg-[#cba6f7]/10',
            borderClass: 'border-[#cba6f7]/30'
        };
    }

    // 2. High Power
    if (
        s.includes('i7') || 
        s.includes('r7') ||
        s.includes('iu7') ||
        s.includes('apple-m') || 
        s.includes('snapdragon') ||
        /ryzen.*7/.test(s)
    ) {
        return {
            score: isLightUse ? 100 : 75,
            labelKey: 'cpuHighLabel',
            descKey: 'cpuHighDesc',
            color: 'from-[#89b4fa] to-[#b4befe]',
            bgClass: 'bg-[#89b4fa]/10',
            borderClass: 'border-[#89b4fa]/30'
        };
    }

    // 3. Standard Power
    if (
        s.includes('i5') || 
        s.includes('r5') ||
        /ryzen.*5/.test(s)
    ) {
        return {
            score: isLightUse ? 100 : 50,
            labelKey: 'cpuStandardLabel',
            descKey: 'cpuStandardDesc',
            color: 'from-[#a6e3a1] to-[#94e2d5]',
            bgClass: 'bg-[#a6e3a1]/10',
            borderClass: 'border-[#a6e3a1]/30'
        };
    }

    // 4. Basic Use
    const isBasicRyzen = s.includes('r3') || /ryzen.*3/.test(s);
    return {
        score: isLightUse ? (isBasicRyzen ? 90 : 80) : 25,
        labelKey: 'cpuBasicLabel',
        descKey: 'cpuBasicDesc',
        color: 'from-[#f9e2af] to-[#fab387]',
        bgClass: 'bg-[#f9e2af]/10',
        borderClass: 'border-[#f9e2af]/30'
    };
};

export interface GpuPerformance {
    score: number;
    labelKey: string;
    descKey: string;
    color: string;
    bgClass: string;
    borderClass: string;
}

export const getGpuPerformance = (gpu: string, category?: string): GpuPerformance => {
    if (!gpu || gpu === "N/D" || gpu === "unknown") {
        return {
            score: 0,
            labelKey: 'gpuBasicLabel',
            descKey: 'gpuBasicDesc',
            color: 'from-[#f9e2af] to-[#fab387]',
            bgClass: 'bg-[#f9e2af]/10',
            borderClass: 'border-[#f9e2af]/30'
        };
    }
    
    const s = gpu.toLowerCase().trim();
    const cat = category ? category.toLowerCase().trim() : '';
    const isLightUse = ['everyday', 'education', 'office', 'professional', 'travel', 'business'].includes(cat);

    // 1. Extreme Graphics
    if (
        s.includes('4090') || 
        s.includes('4080') || 
        s.includes('3080') ||
        s.includes('7900') ||
        (s.includes('apple-m') && (s.includes('max') || s.includes('ultra')))
    ) {
        return {
            score: 100,
            labelKey: 'gpuExtremeLabel',
            descKey: 'gpuExtremeDesc',
            color: 'from-[#cba6f7] to-[#f5c2e7]',
            bgClass: 'bg-[#cba6f7]/10',
            borderClass: 'border-[#cba6f7]/30'
        };
    }

    // 2. High Graphics
    if (
        s.includes('rtx') || 
        s.includes('4070') || 
        s.includes('4060') || 
        s.includes('4050') || 
        s.includes('3070') || 
        s.includes('3060') || 
        s.includes('3050') || 
        s.includes('7600') || 
        s.includes('6600') ||
        (s.includes('apple-m') && s.includes('pro'))
    ) {
        return {
            score: isLightUse ? 100 : 75,
            labelKey: 'gpuHighLabel',
            descKey: 'gpuHighDesc',
            color: 'from-[#89b4fa] to-[#b4befe]',
            bgClass: 'bg-[#89b4fa]/10',
            borderClass: 'border-[#89b4fa]/30'
        };
    }

    // 3. Standard Graphics
    if (
        s.includes('gtx') || 
        s.includes('1660') || 
        s.includes('1650') || 
        s.includes('mx') || 
        s.includes('arc') ||
        s.includes('apple-m')
    ) {
        return {
            score: isLightUse ? 100 : 50,
            labelKey: 'gpuStandardLabel',
            descKey: 'gpuStandardDesc',
            color: 'from-[#a6e3a1] to-[#94e2d5]',
            bgClass: 'bg-[#a6e3a1]/10',
            borderClass: 'border-[#a6e3a1]/30'
        };
    }

    // 4. Basic Graphics
    return {
        score: isLightUse ? 100 : 25,
        labelKey: 'gpuBasicLabel',
        descKey: 'gpuBasicDesc',
        color: 'from-[#f9e2af] to-[#fab387]',
        bgClass: 'bg-[#f9e2af]/10',
        borderClass: 'border-[#f9e2af]/30'
    };
};

export const parseStorageToGb = (storageStr: string): number => {
    if (!storageStr || storageStr === "N/D") return 0;
    const s = storageStr.toLowerCase().trim();
    let totalGb = 0;
    const matches = s.matchAll(/(\d+(?:\.\d+)?)\s*(gb|tb)/g);
    for (const match of matches) {
        const num = parseFloat(match[1]);
        const unit = match[2];
        if (unit === 'tb') {
            totalGb += num * 1024;
        } else {
            totalGb += num;
        }
    }
    if (totalGb > 0) return totalGb;
    
    const numMatch = s.match(/(\d+)/);
    if (numMatch) {
        const val = parseFloat(numMatch[1]);
        if (s.includes('tb')) return val * 1024;
        return val;
    }
    return 0;
};
