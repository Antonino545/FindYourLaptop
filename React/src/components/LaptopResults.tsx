import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';
import LaptopCard from './LaptopCard';
import FeedbackForm from './FeedbackForm';
import type { Laptop } from '../types/Laptop';
import { ChevronDown, X } from 'lucide-react';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { tierAdjustedScore, type Budget } from '../utils/budgetTier';
import { getDetectedTags } from './GuidedFinderWizard/semanticQuery';

interface LaptopResultsProps {
  comparisonList: Laptop[];
  onToggleCompare: (laptop: Laptop) => void;
  semanticQuery: string;
  searchMode: 'classic' | 'semantic';
  filters: any;
}

const COPY = {
  it: {
    count: (n: number) => n === 1 ? '1 portatile trovato' : `${n} portatili trovati`,
    tier: (from: number, to: number) => `Prima i modelli tra ${from} e ${to} €, la fascia che hai scelto.`,
    brand: 'Marca', clear: 'Azzera', noBrands: 'Nessuna marca', sortBy: 'Ordina per', removeBrand: 'Togli',
    score: 'Compatibilità', priceAsc: 'Prezzo crescente', priceDesc: 'Prezzo decrescente', year: 'Più recenti',
    feedback: 'Risultati poco utili?',
    empty: 'Nessun portatile corrisponde alle marche selezionate.', resetBrands: 'Azzera filtri marca',
    note: "Prototipo accademico (tesi 2025), senza scopo commerciale. Specifiche e prezzi vengono da un catalogo Amazon storico aggiornato al 2023 e sono conservati a fini di ricerca."
  },
  en: {
    count: (n: number) => n === 1 ? '1 laptop found' : `${n} laptops found`,
    tier: (from: number, to: number) => `Models between €${from} and €${to} first, the range you picked.`,
    brand: 'Brand', clear: 'Clear', noBrands: 'No brands', sortBy: 'Sort by', removeBrand: 'Remove',
    score: 'Compatibility', priceAsc: 'Price: low to high', priceDesc: 'Price: high to low', year: 'Newest',
    feedback: 'Results not helpful?',
    empty: 'No laptops match the selected brands.', resetBrands: 'Reset brand filters',
    note: 'Academic prototype (2025 thesis), non-commercial. Specifications and prices come from a historical Amazon catalog updated to 2023 and are kept for research purposes.'
  },
  es: {
    count: (n: number) => n === 1 ? '1 portátil encontrado' : `${n} portátiles encontrados`,
    tier: (from: number, to: number) => `Primero los modelos entre ${from} y ${to} €, el rango que has elegido.`,
    brand: 'Marca', clear: 'Limpiar', noBrands: 'Sin marcas', sortBy: 'Ordenar por', removeBrand: 'Quitar',
    score: 'Compatibilidad', priceAsc: 'Precio: menor a mayor', priceDesc: 'Precio: mayor a menor', year: 'Más nuevos',
    feedback: '¿Resultados poco útiles?',
    empty: 'Ningún portátil coincide con las marcas seleccionadas.', resetBrands: 'Restablecer filtros de marca',
    note: 'Prototipo académico (tesis 2025), sin fines comerciales. Las especificaciones y los precios proceden de un catálogo histórico de Amazon actualizado a 2023 y se conservan para investigación.'
  },
  fr: {
    count: (n: number) => n === 1 ? '1 ordinateur trouvé' : `${n} ordinateurs trouvés`,
    tier: (from: number, to: number) => `D'abord les modèles entre ${from} et ${to} €, la gamme que vous avez choisie.`,
    brand: 'Marque', clear: 'Effacer', noBrands: 'Aucune marque', sortBy: 'Trier par', removeBrand: 'Retirer',
    score: 'Compatibilité', priceAsc: 'Prix croissant', priceDesc: 'Prix décroissant', year: 'Plus récents',
    feedback: 'Résultats peu utiles ?',
    empty: 'Aucun ordinateur ne correspond aux marques sélectionnées.', resetBrands: 'Réinitialiser les marques',
    note: "Prototype académique (thèse 2025), non commercial. Les spécifications et les prix proviennent d'un catalogue Amazon historique mis à jour en 2023 et sont conservés à des fins de recherche."
  },
  de: {
    count: (n: number) => n === 1 ? '1 Laptop gefunden' : `${n} Laptops gefunden`,
    tier: (from: number, to: number) => `Zuerst Modelle zwischen ${from} und ${to} €, deine gewählte Preisklasse.`,
    brand: 'Marke', clear: 'Leeren', noBrands: 'Keine Marken', sortBy: 'Sortieren nach', removeBrand: 'Entfernen',
    score: 'Übereinstimmung', priceAsc: 'Preis aufsteigend', priceDesc: 'Preis absteigend', year: 'Neueste',
    feedback: 'Ergebnisse nicht hilfreich?',
    empty: 'Kein Laptop entspricht den ausgewählten Marken.', resetBrands: 'Markenfilter zurücksetzen',
    note: 'Akademischer Prototyp (Abschlussarbeit 2025), nicht kommerziell. Spezifikationen und Preise stammen aus einem historischen Amazon-Katalog (Stand 2023) und dienen Forschungszwecken.'
  }
};

const LaptopResults: React.FC<LaptopResultsProps> = ({ 
  comparisonList, 
  onToggleCompare,
  semanticQuery,
  searchMode,
  filters
}) => {
  const { laptops, loading } = useAppState();
  const { t, language } = useLanguage();
  const copy = COPY[language];
  const { max: budgetMax, tierFrom = 0 } = filters.budget as Budget;
  const [showFeedback, setShowFeedback] = useState(false);

  const activeTags = useMemo(() => {
    return getDetectedTags(semanticQuery).map(tag => {
      const match = tag.label.match(/^([^\p{L}\p{N}\s]+)\s+(.+)$/u);
      const emoji = match ? match[1] : '';
      const label = match ? match[2] : tag.label;
      const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return { id, label, emoji };
    });
  }, [semanticQuery]);

  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('score');
  const [showBrandDropdown, setShowBrandDropdown] = useState<boolean>(false);
  const [displayLimit, setDisplayLimit] = useState<number>(9);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowBrandDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Smooth scroll to results when they load
  useEffect(() => {
    if (!loading && laptops.length > 0) {
      const timer = setTimeout(() => {
        const element = document.getElementById('results-section');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150); // Small delay to let the DOM fully mount
      return () => clearTimeout(timer);
    }
  }, [laptops.length, loading]);

  // Helper to clean and group brand names
  const normalizeBrand = (brand: string): string => {
    let b = brand.trim();
    // Remove common suffixes like Inc, Co, Ltd, Corp, Corporation
    b = b.replace(/\s+(inc\.?|co\.?|ltd\.?|corp\.?|corporation)$/i, '');
    const bLower = b.toLowerCase();
    if (bLower.includes('asus')) return 'ASUS';
    if (bLower.includes('lenovo')) return 'Lenovo';
    if (bLower.includes('apple')) return 'Apple';
    if (bLower.includes('dell')) return 'Dell';
    if (bLower.includes('hp') || bLower.includes('hewlett')) return 'HP';
    if (bLower.includes('acer')) return 'Acer';
    if (bLower.includes('msi')) return 'MSI';
    if (bLower.includes('gigabyte')) return 'Gigabyte';
    if (bLower.includes('samsung')) return 'Samsung';
    if (bLower.includes('microsoft')) return 'Microsoft';
    return b.charAt(0).toUpperCase() + b.slice(1);
  };

  // Extract available brands dynamically and sort them
  const availableBrands = useMemo(() => {
    const brandsSet = new Set<string>();
    laptops.forEach(laptop => {
      if (laptop.Brand) {
        brandsSet.add(normalizeBrand(laptop.Brand));
      }
    });
    return Array.from(brandsSet).sort();
  }, [laptops]);

  // Reset selected brands and display limit if laptops list changes (so we don't hold filters/limit from previous searches)
  useEffect(() => {
    setSelectedBrands([]);
    setDisplayLimit(9);
  }, [laptops]);

  // Reset display limit when sorting or brand filters change
  useEffect(() => {
    setDisplayLimit(9);
  }, [sortBy, selectedBrands]);

  // Infinite scroll logic using IntersectionObserver
  useEffect(() => {
    if (loading || laptops.length === 0) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDisplayLimit(prev => prev + 9);
        }
      },
      {
        rootMargin: '250px', // trigger loading a bit before reaching the bottom for a seamless feel
      }
    );

    const currentSentinel = sentinelRef.current;
    if (currentSentinel) {
      observer.observe(currentSentinel);
    }

    return () => {
      if (currentSentinel) {
        observer.unobserve(currentSentinel);
      }
    };
  }, [loading, laptops.length, displayLimit]);

  // Handle brand selection toggle
  const handleBrandToggle = (brand: string) => {
    setSelectedBrands(prev => {
      if (prev.includes(brand)) {
        return prev.filter(b => b !== brand);
      } else {
        return [...prev, brand];
      }
    });
  };

  const handleClearBrands = () => {
    setSelectedBrands([]);
  };

  // Filter laptops by selected brands
  const filteredLaptops = useMemo(() => {
    return laptops.filter(laptop => {
      if (selectedBrands.length > 0) {
        const brand = normalizeBrand(laptop.Brand || '');
        if (!selectedBrands.includes(brand)) return false;
      }
      return true;
    });
  }, [laptops, selectedBrands]);

  // Sort laptops
  const sortedLaptops = useMemo(() => {
    const list = [...filteredLaptops];
    if (sortBy === 'priceAsc') {
      list.sort((a, b) => (a.Price || 0) - (b.Price || 0));
    } else if (sortBy === 'priceDesc') {
      list.sort((a, b) => (b.Price || 0) - (a.Price || 0));
    } else if (sortBy === 'year') {
      list.sort((a, b) => (b.Year || 0) - (a.Year || 0));
    } else {
      // score (default)
      list.sort((a, b) => tierAdjustedScore(b, tierFrom) - tierAdjustedScore(a, tierFrom));
    }
    return list;
  }, [filteredLaptops, sortBy, tierFrom]);

  // Slice the sorted laptops directly to render individual cards
  const visibleLaptops = useMemo(() => {
    return sortedLaptops.slice(0, displayLimit);
  }, [sortedLaptops, displayLimit]);

  // Early return if loading or no results (must be declared AFTER all hook calls)
  if (loading || laptops.length === 0) return null;

  return (
    <section id="results-section" className="scroll-mt-36 pt-4">
      <div className="mb-5 space-y-3">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 aria-live="polite" className="type-wide text-2xl font-bold">
              {copy.count(filteredLaptops.length)}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {tierFrom > 1 && sortBy === 'score' && <>{copy.tier(tierFrom, budgetMax)} </>}
              <Button
                variant="link"
                size="inline"
                className="font-normal text-muted-foreground hover:text-foreground"
                aria-expanded={showFeedback}
                onClick={() => setShowFeedback(prev => !prev)}
              >
                {copy.feedback}
              </Button>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm md:flex">
            <div className="min-w-0 space-y-1 md:w-40" ref={dropdownRef}>
              <span id="brand-filter-label" className="block text-muted-foreground">{copy.brand}</span>
              <div className="relative">
                <button
                  type="button"
                  id="brand-filter"
                  aria-labelledby="brand-filter-label brand-filter"
                  aria-expanded={showBrandDropdown}
                  onClick={() => setShowBrandDropdown(prev => !prev)}
                  className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 transition-colors hover:border-foreground"
                >
                  <span className="truncate">
                    {selectedBrands.length === 0 ? t('brandAll') : selectedBrands.join(', ')}
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground opacity-50" />
                </button>
                {showBrandDropdown && (
                  <div className="absolute left-0 z-40 mt-1 max-h-72 w-56 overflow-y-auto rounded-md border border-input bg-popover p-1 text-sm shadow-sm md:right-0 md:left-auto">
                    {availableBrands.length === 0 ? (
                      <p className="px-2 py-2 text-muted-foreground">{copy.noBrands}</p>
                    ) : (
                      availableBrands.map(brand => (
                        <label
                          key={brand}
                          className="flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-2 transition-colors hover:bg-muted"
                        >
                          <input
                            type="checkbox"
                            checked={selectedBrands.includes(brand)}
                            onChange={() => handleBrandToggle(brand)}
                            className="size-4 accent-foreground"
                          />
                          <span className="truncate">{brand}</span>
                        </label>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            <label className="min-w-0 space-y-1 md:w-48">
              <span className="block text-muted-foreground">{copy.sortBy}</span>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger aria-label={copy.sortBy} className="w-full bg-card [&>span]:truncate">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="score">{copy.score}</SelectItem>
                  <SelectItem value="priceAsc">{copy.priceAsc}</SelectItem>
                  <SelectItem value="priceDesc">{copy.priceDesc}</SelectItem>
                  <SelectItem value="year">{copy.year}</SelectItem>
                </SelectContent>
              </Select>
            </label>
          </div>
        </div>

        {selectedBrands.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {selectedBrands.map(brand => (
              <button
                key={brand}
                type="button"
                aria-label={`${copy.removeBrand} ${brand}`}
                onClick={() => handleBrandToggle(brand)}
                className="inline-flex min-h-8 items-center gap-2 rounded-sm bg-highlight px-2.5 font-semibold text-highlight-foreground"
              >
                {brand}
                <X className="size-3.5 opacity-65" />
              </button>
            ))}
            <Button variant="link" size="inline" className="ml-1" onClick={handleClearBrands}>{copy.clear}</Button>
          </div>
        )}
      </div>

      {showFeedback && (
        <div className="mb-8">
          <FeedbackForm
            query={semanticQuery}
            searchMode={searchMode}
            filters={filters}
            results={laptops}
          />
        </div>
      )}

      {sortedLaptops.length === 0 ? (
        <div className="border-y py-12">
          <p className="font-semibold">{copy.empty}</p>
          <Button variant="link" size="inline" className="mt-2" onClick={handleClearBrands}>
            {copy.resetBrands}
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {visibleLaptops.map((laptop) => (
              <LaptopCard
                laptop={laptop}
                key={laptop.Product_code}
                comparisonList={comparisonList}
                onToggleCompare={onToggleCompare}
                activeTags={activeTags}
              />
            ))}
          </div>
          {displayLimit < sortedLaptops.length && (
            <div ref={sentinelRef} className="h-24" />
          )}

          <p className="mt-8 max-w-3xl text-sm text-muted-foreground">{copy.note}</p>
        </>
      )}
    </section>
  );
};

export default LaptopResults;
