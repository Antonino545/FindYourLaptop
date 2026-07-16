import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLanguage } from '../context/LanguageContext';
import LaptopCard from './LaptopCard';
import FeedbackForm from './FeedbackForm';
import type { Laptop } from '../types/Laptop';
import { ChevronDown, SlidersHorizontal, ArrowUpDown, MessageSquare } from 'lucide-react';
import { getDetectedTags } from './GuidedFinderWizard/semanticQuery';

interface LaptopResultsProps {
  comparisonList: Laptop[];
  onToggleCompare: (laptop: Laptop) => void;
  semanticQuery: string;
  searchMode: 'classic' | 'semantic';
  filters: any;
}

const LaptopResults: React.FC<LaptopResultsProps> = ({ 
  comparisonList, 
  onToggleCompare,
  semanticQuery,
  searchMode,
  filters
}) => {
  const { laptops, loading } = useAppState();
  const { language } = useLanguage();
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
  const [onSaleOnly, setOnSaleOnly] = useState<boolean>(false);
  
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
  }, [sortBy, selectedBrands, onSaleOnly]);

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

  // Filter laptops by selected brands and on-sale toggle
  const filteredLaptops = useMemo(() => {
    return laptops.filter(laptop => {
      if (selectedBrands.length > 0) {
        const brand = normalizeBrand(laptop.Brand || '');
        if (!selectedBrands.includes(brand)) return false;
      }
      if (onSaleOnly) {
        if (!laptop.OldPrice || laptop.OldPrice <= laptop.Price || laptop.Price <= 0) return false;
      }
      return true;
    });
  }, [laptops, selectedBrands, onSaleOnly]);

  // Sort laptops
  const sortedLaptops = useMemo(() => {
    const list = [...filteredLaptops];
    if (sortBy === 'priceAsc') {
      list.sort((a, b) => (a.Price || 0) - (b.Price || 0));
    } else if (sortBy === 'priceDesc') {
      list.sort((a, b) => (b.Price || 0) - (a.Price || 0));
    } else if (sortBy === 'year') {
      list.sort((a, b) => (b.Year || 0) - (a.Year || 0));
    } else if (sortBy === 'discount') {
      list.sort((a, b) => {
        const discA = a.OldPrice && a.OldPrice > a.Price ? ((a.OldPrice - a.Price) / a.OldPrice) : 0;
        const discB = b.OldPrice && b.OldPrice > b.Price ? ((b.OldPrice - b.Price) / b.OldPrice) : 0;
        return discB - discA;
      });
    } else {
      // score (default)
      list.sort((a, b) => b.Score - a.Score);
    }
    return list;
  }, [filteredLaptops, sortBy]);

  // Slice the sorted laptops directly to render individual cards
  const visibleLaptops = useMemo(() => {
    return sortedLaptops.slice(0, displayLimit);
  }, [sortedLaptops, displayLimit]);

  // Early return if loading or no results (must be declared AFTER all hook calls)
  if (loading || laptops.length === 0) return null;

  return (
    <div id="results-section" className="mt-8">
      {/* Results Header / Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card/60 backdrop-blur-md border border-border p-4 rounded-md mb-6 relative z-30">
        
        {/* Results count label */}
        <div className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider">
          {language === 'it' 
            ? `Ho trovato ${filteredLaptops.length} portatili` 
            : language === 'es'
            ? `He encontrado ${filteredLaptops.length} portátiles`
            : language === 'fr'
            ? `J'ai trouvé ${filteredLaptops.length} ordinateurs`
            : language === 'de'
            ? `Ich habe ${filteredLaptops.length} Laptops gefunden`
            : `I found ${filteredLaptops.length} laptops`}
          {selectedBrands.length > 0 && (
            <span className="text-[10px] text-primary ml-2 lowercase font-sans">
              ({language === 'it' ? 'filtrati' : language === 'es' ? 'filtrados' : language === 'fr' ? 'filtrés' : language === 'de' ? 'gefiltert' : 'filtered'})
            </span>
          )}
        </div>

        {/* Controls layout */}
        <div className="grid grid-cols-2 gap-2 w-full md:flex md:flex-wrap md:items-center md:gap-3 md:w-auto">
          
          {/* Brand Selection Dropdown */}
          <div className="relative w-full md:w-auto" ref={dropdownRef}>
            <button
              onClick={() => setShowBrandDropdown(prev => !prev)}
              className="flex items-center justify-between md:justify-start space-x-2 bg-transparent border border-border hover:border-primary/50 text-foreground px-4 py-2 rounded-md text-xs font-mono font-medium transition-all focus:outline-none cursor-pointer w-full"
              type="button"
            >
              <div className="flex items-center space-x-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                <span>
                  {language === 'it' ? 'MARCA' : language === 'es' ? 'MARCA' : language === 'fr' ? 'MARQUE' : language === 'de' ? 'MARKE' : 'BRAND'} 
                  {selectedBrands.length > 0 ? ` (${selectedBrands.length})` : ''}
                </span>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${showBrandDropdown ? 'transform rotate-180' : ''}`} />
            </button>

            {showBrandDropdown && (
              <div className="absolute left-0 md:right-0 md:left-auto mt-2 w-56 bg-background border border-border rounded-md shadow-lg z-50 p-3 max-h-72 overflow-y-auto">
                <div className="flex justify-between items-center mb-2 pb-2 border-b border-border">
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider font-mono">
                    {language === 'it' ? 'Marca' : language === 'es' ? 'Marca' : language === 'fr' ? 'Marque' : language === 'de' ? 'Marke' : 'Brand'}
                  </span>
                  {selectedBrands.length > 0 && (
                    <button
                      onClick={handleClearBrands}
                      className="text-[10px] font-mono font-medium text-destructive hover:underline cursor-pointer"
                      type="button"
                    >
                      {language === 'it' ? 'CLEAR' : language === 'es' ? 'LIMPIAR' : language === 'fr' ? 'EFFACER' : language === 'de' ? 'LEER' : 'CLEAR'}
                    </button>
                  )}
                </div>
                {availableBrands.length === 0 ? (
                  <div className="text-xs font-mono text-muted-foreground py-2 text-center">
                    {language === 'it' ? 'Nessuna marca' : language === 'es' ? 'No marcas' : language === 'fr' ? 'Pas de marques' : language === 'de' ? 'Keine Marken' : 'No brands'}
                  </div>
                ) : (
                  <div className="space-y-1.5 py-1">
                    {availableBrands.map(brand => (
                      <label 
                        key={brand} 
                        className="flex items-center space-x-2.5 px-2 py-1.5 hover:bg-muted rounded-sm cursor-pointer text-xs font-mono text-foreground transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedBrands.includes(brand)}
                          onChange={() => handleBrandToggle(brand)}
                          className="rounded-sm text-primary focus:ring-0 bg-transparent border-border h-3.5 w-3.5"
                        />
                        <span className="truncate">{brand}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sort Selection */}
          <div className="flex items-center space-x-2 w-full md:w-auto">
            <span className="text-xs font-semibold text-muted-foreground hidden md:inline">
              {language === 'it' 
                ? 'Ordino per:' 
                : language === 'es' 
                ? 'Ordeno por:' 
                : language === 'fr' 
                ? 'Trier par :' 
                : language === 'de' 
                ? 'Sortieren nach:' 
                : 'Sort by:'}
            </span>
            <div className="relative w-full">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none bg-transparent border border-border focus:border-primary/50 text-foreground pl-9 pr-8 py-2 rounded-md text-xs font-mono font-medium focus:outline-none transition-all cursor-pointer w-full"
              >
                <option value="score">
                  {language === 'it' 
                    ? 'Punteggio Affinità' 
                    : language === 'es' 
                    ? 'Puntuación de Afinidad' 
                    : language === 'fr' 
                    ? 'Score d\'Affinité' 
                    : language === 'de' 
                    ? 'Übereinstimmungs-Score' 
                    : 'Affinity Score'}
                </option>
                <option value="priceAsc">
                  {language === 'it' 
                    ? 'Prezzo: Crescente' 
                    : language === 'es' 
                    ? 'Precio: Menor a Mayor' 
                    : language === 'fr' 
                    ? 'Prix : du - au +' 
                    : language === 'de' 
                    ? 'Preis: Niedrig bis Hoch' 
                    : 'Price: Low to High'}
                </option>
                <option value="priceDesc">
                  {language === 'it' 
                    ? 'Prezzo: Decrescente' 
                    : language === 'es' 
                    ? 'Precio: Mayor a Menor' 
                    : language === 'fr' 
                    ? 'Prix : du + au -' 
                    : language === 'de' 
                    ? 'Preis: Hoch bis Niedrig' 
                    : 'Price: High to Low'}
                </option>
                <option value="year">
                  {language === 'it' 
                    ? 'Anno: Più Recenti' 
                    : language === 'es' 
                    ? 'Año: Más Nuevos' 
                    : language === 'fr' 
                    ? 'Année : Plus Récents' 
                    : language === 'de' 
                    ? 'Jahr: Neueste' 
                    : 'Year: Newest'}
                </option>
                <option value="discount">
                  {language === 'it'
                    ? 'Sconto Maggiore'
                    : language === 'es'
                    ? 'Mayor Descuento'
                    : language === 'fr'
                    ? 'Remise Maximale'
                    : language === 'de'
                    ? 'Größter Rabatt'
                    : 'Biggest Discount'}
                </option>
              </select>
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-primary">
                <ArrowUpDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* On Sale Only Toggle */}
          <button
            onClick={() => setOnSaleOnly(prev => !prev)}
            className={`flex items-center justify-center gap-2 border px-4 py-2 rounded-md text-xs font-mono font-medium transition-all focus:outline-none cursor-pointer w-full md:w-auto ${
              onSaleOnly
                ? 'bg-destructive/10 border-destructive text-destructive'
                : 'bg-transparent border-border text-foreground hover:border-destructive'
            }`}
            type="button"
            title={language === 'it' ? 'Mostra solo offerte' : 'Show sale items only'}
          >
            <span>
              {language === 'it' ? 'IN OFFERTA' : language === 'es' ? 'EN OFERTA' : language === 'fr' ? 'EN PROMO' : language === 'de' ? 'IM ANGEBOT' : 'ON SALE'}
            </span>
            {onSaleOnly && (
              <span className="bg-destructive text-primary-foreground text-[9px] font-semibold px-1 rounded-sm">
                ON
              </span>
            )}
          </button>

          {/* Feedback Toggle Button */}
          <button
            onClick={() => setShowFeedback(prev => !prev)}
            className={`flex items-center justify-center space-x-2 border px-4 py-2 rounded-md text-xs font-mono font-medium transition-all focus:outline-none cursor-pointer w-full md:w-auto ${
              showFeedback 
                ? 'border-primary text-primary bg-primary/10' 
                : 'border-border bg-transparent text-foreground hover:border-primary/50'
            }`}
            type="button"
          >
            <MessageSquare className="w-3.5 h-3.5 text-primary" />
            <span>
              {language === 'it' ? 'FEEDBACK?' : language === 'es' ? '¿COMENTARIOS?' : language === 'fr' ? 'COMMENTAIRES ?' : language === 'de' ? 'FEEDBACK?' : 'FEEDBACK?'}
            </span>
          </button>

        </div>
      </div>

      {/* Collapsible Feedback Form */}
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

      {/* Laptops Grid */}
      {sortedLaptops.length === 0 ? (
        <div className="bg-card border border-border rounded-md p-12 text-center text-muted-foreground font-mono text-xs">
          <p className="font-semibold mb-2">
            {language === 'it' 
              ? 'Nessun computer corrisponde alle marche selezionate.' 
              : language === 'es'
              ? 'Ningún portátil coincide con las marcas seleccionadas.'
              : language === 'fr'
              ? 'Aucun ordinateur ne correspond aux marques sélectionnées.'
              : language === 'de'
              ? 'Kein Laptop entspricht den ausgewählten Marken.'
              : 'No laptops match the selected brands.'}
          </p>
          <button
            onClick={handleClearBrands}
            className="text-sm text-primary hover:underline font-semibold cursor-pointer"
            type="button"
          >
            {language === 'it' 
              ? 'Azzera i miei filtri marca' 
              : language === 'es' 
              ? 'Restablecer mis filtros de marca' 
              : language === 'fr' 
              ? 'Réinitialiser mes filtres de marque' 
              : language === 'de' 
              ? 'Meine Markenfilter zurücksetzen' 
              : 'Reset my brand filters'}
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
            <div ref={sentinelRef} className="flex justify-center items-center py-12">
              <div className="w-8 h-8 border-2 border-t-transparent border-primary rounded-full animate-spin"></div>
            </div>
          )}

          {/* Affiliate & Data Disclosure Footnote */}
          <div className="mt-8 px-4 py-3 rounded-md bg-card/45 border border-border text-[10px] text-muted-foreground leading-relaxed text-center select-none font-mono">
            📢 {language === 'it' 
              ? "Affiliazione: In qualità di partner, potremmo ricevere una commissione per gli acquisti idonei tramite i nostri link, senza costi aggiuntivi." 
              : language === 'es'
              ? "Afiliación: Como socio afiliado, podemos ganar una comisión por compras elegibles a través de nuestros enlaces, sin costo adicional."
              : language === 'fr'
              ? "Affiliation : En tant que partenaire affilié, nous pouvons recevoir une commission pour les achats éligibles via nos liens, sans frais supplémentaires."
              : language === 'de'
              ? "Partnerprogramm: Als Partner können wir an qualifizierten Käufen über unsere Links eine Provision verdienen, ohne zusätzliche Kosten."
              : "Affiliate Disclosure: As an affiliate partner, we may earn a commission on qualifying purchases made through our links, at no extra cost to you."
            }
          </div>
        </>
      )}
    </div>
  );
};

export default LaptopResults;
