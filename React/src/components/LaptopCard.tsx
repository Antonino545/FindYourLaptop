import React from "react";
import type { Laptop } from "../types/Laptop";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Props {
    laptop: Laptop;
}

const LaptopCard: React.FC<Props> = ({ laptop }) => {
    const score = laptop.Score || 0;

    const specs = [
        { icon: "bi-cpu", label: "CPU", value: laptop.CPU },
        { icon: "bi-memory", label: "RAM", value: laptop.RAM ? laptop.RAM + " GB" : "N/D" },
        { icon: "bi-gpu-card", label: "GPU", value: formatGPUName(laptop.GPU)  },
        { icon: "bi-hdd", label: "Storage", value: formatStorageName(laptop.Storage) },
        { icon: "bi-laptop", label: "Screen",     value: laptop.ScreenSize != null ? String(laptop.ScreenSize).replace('"', '') : "N/D"},
        { icon: "bi-windows", label: "OS", value: formatOSName(laptop.OS)  },
        { icon: "bi-award", label: "Year",   value: laptop.Year && laptop.Year !== 0 ? laptop.Year.toString() : "N/D"},
        { icon: "bi-building", label: "Brand", value: laptop.Brand },
        { icon: "bi-weight", label: "Weight", value: laptop.ItemWeightKg ? `${laptop.ItemWeightKg} kg` : "N/D" },
        { icon: "bi-arrows-fullscreen", label: "Resolution", value: laptop.Resolution || "N/D" },
        { icon: "bi-touch", label: "Touchscreen", value: laptop.Touchscreen ? "Yes" : "No" },
        { icon: "bi-box-seam", label: "Convertible", value: laptop.Convertible ? "Yes" : "No" },

    ];

    return (
        <Card className="h-full shadow-lg rounded-xl overflow-hidden">
            <CardContent className="flex flex-col p-4 gap-4">

                {/* Image */}
                <div className="flex justify-center items-center bg-gray-50 rounded-xl p-4">
                    <a href={laptop.Images} target="_blank" rel="noopener noreferrer">
                        <img
                            src={laptop.Images}
                            alt={laptop.Title}
                            className="max-h-44 w-auto object-contain"
                            loading="lazy"
                        />
                    </a>
                </div>

                {/* Title & Price */}
                <div className="flex flex-col gap-2">
                    <h3 className="text-lg font-bold truncate">{laptop.Title}</h3>
                    <div className="flex gap-2 items-center flex-wrap">
                        <span className="text-green-600 font-bold text-lg">{laptop.Price ? `${laptop.Price}€` : "N/D"}</span>
                        {laptop.Affiliate_link ? (
                            <Button asChild size="sm" className="flex-1  flex items-center justify-center gap-1 border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 py-1 px-2 text-sm">
                                <a href={laptop.Affiliate_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1">
                                    Buy
                                    {/* Store logo */}
                                    {laptop.Store === "Acer" && (
                                        <img src="https://static2-ecemea.acer.com/media/logo/default/acer_logo.png" alt="Acer" className="h-3 w-auto" />
                                    )}
                                    {laptop.Store === "Euronics" && (
                                        <img src="https://www.euronics.it/on/demandware.static/Sites-euronics-Site/-/default/dw9c358eab/images/logo.svg" alt="Euronics" className="h-3 w-auto" />
                                    )}
                                    {laptop.Store === "Amazon" && (
                                        <img src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" alt="Amazon" className="h-3 w-auto" />
                                    )}
                                    {laptop.Store === "It" && (
                                        <img src="https://upload.wikimedia.org/wikipedia/commons/2/2c/It_logo.svg" alt="It" className="h-3 w-auto" />
                                    )}
                                </a>
                            </Button>

                        ) : (
                            <Button className="flex-1 min-w-[120px]" variant="secondary" disabled>
                                Not Available
                            </Button>
                        )}
                    </div>
                </div>


                    <div className="w-4/5">
                        <span className="text-xs text-gray-500">Affinity</span>
                        <div className="w-full h-3 rounded-full bg-gray-200 mt-1 overflow-hidden">
                            <div
                                className={`h-full transition-all duration-500 ${
                                    score >= 75
                                        ? "bg-green-500"
                                        : score >= 50
                                            ? "bg-yellow-400"
                                            : "bg-red-500"
                                }`}
                                style={{ width: `${score}%` }}
                            ></div>
                        </div>
                    </div>


                {/* Specs */}
                <div className="flex flex-col gap-2">
                    {specs.map((spec, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                                <i className={`bi ${spec.icon} text-gray-500`} style={{ fontSize: 16 }}></i>
                                <span className="font-semibold text-sm">{spec.label}:</span>
                            </div>
                            <div className="text-sm text-gray-800 truncate">{spec.value || "N/D"}</div>
                        </div>
                    ))}
                </div>

            </CardContent>
        </Card>
    );
};

function formatGPUName(gpu: string) {
    if (!gpu || gpu === "N/D") return "N/D";
    return gpu
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

// Utility per formattare la stringa del sistema operativo
function formatOSName(os: string) {
    if (!os || os === "N/D") return "N/D";
    return os
        .replace(/-/g, ' ')
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}
function formatStorageName(storage: string) {
    if (!storage || storage === "N/D") return "N/D";
    return storage
        .replace('tb', ' TB')
        .replace('ssd', 'SSD')
        .replace('hdd', 'HDD')
        .replace(/-/g, ' ')
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

export default LaptopCard;
