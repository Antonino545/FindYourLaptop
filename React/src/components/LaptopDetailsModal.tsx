import React from 'react';
import type { Laptop } from '../types/Laptop';
import { useLanguage } from '@/context/LanguageContext';
import {
  X,
  Cpu,
  HardDrive,
  Monitor,
  Zap,
  Weight,
  Layers,
  Calendar,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Info
} from 'lucide-react';
import { formatCPUName, formatGPUName, formatOSName, formatStorageName } from '../utils/formatters';
import { translateExplanation } from '../utils/matchExplanationTranslations';

interface LaptopDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  laptop: Laptop;
}

export const LaptopDetailsModal: React.FC<LaptopDetailsModalProps> = ({ isOpen, onClose, laptop }) => {
  const { t, language } = useLanguage();

  if (!isOpen || !laptop) return null;

  // Clean unmonetized Amazon URL (direct ASIN or search query, without affiliate tags)
  const cleanAmazonUrl = laptop.Product_code && laptop.Product_code.length >= 8
    ? `https://www.amazon.com/dp/${laptop.Product_code}`
    : `https://www.amazon.com/s?k=${encodeURIComponent(laptop.Title)}`;

  const scoreNum = Number(laptop.Score) || 0;

  const labels = {
    modalTitle: language === 'it' ? 'Scheda Tecnica & Benchmark'
      : language === 'es' ? 'Ficha Técnica y Benchmark'
      : language === 'fr' ? 'Fiche Technique & Évaluation'
      : language === 'de' ? 'Technische Daten & Bewertung'
      : 'Technical Specs & Benchmark',
    archivalPrice: language === 'it' ? 'Prezzo Storico (Catalogo 2023)'
      : language === 'es' ? 'Precio Histórico (Catálogo 2023)'
      : language === 'fr' ? 'Prix Historique (Catalogue 2023)'
      : language === 'de' ? 'Historischer Preis (Katalog 2023)'
      : 'Archival Price (2023 Catalog)',
    archivalPriceDisclaimer: language === 'it'
      ? '*Prezzo indicativo registrato nel dataset Amazon (aggiornato al 2023). Conservato a soli fini di ricerca, benchmarking accademico e test algoritmico.'
      : language === 'es'
      ? '*Precio indicativo del conjunto de datos de Amazon (actualizado a 2023). Conservado únicamente para fines de investigación académica.'
      : language === 'fr'
      ? '*Prix indicatif issu du dataset Amazon (mis à jour en 2023). Conservé uniquement à des fins de recherche et de benchmark académique.'
      : language === 'de'
      ? '*Richtpreis aus dem Amazon-Datensatz (Stand: 2023). Nur für Forschungs- und Evaluierungszwecke aufbewahrt.'
      : '*Indicative price recorded in the Amazon dataset (updated to 2023). Retained solely for academic research, benchmarking, and algorithmic testing.',
    academicNoticeHeader: language === 'it' ? 'Progetto di Tesi Accademica'
      : language === 'es' ? 'Proyecto de Tesis Académica'
      : language === 'fr' ? 'Projet de Thèse Académique'
      : language === 'de' ? 'Akademisches Abschlussprojekt'
      : 'Academic Thesis Project',
    academicNoticeBody: language === 'it'
      ? 'Questo prodotto fa parte del catalogo Amazon storico (aggiornato al 2023) utilizzato per la tesi di laurea in Informatica (2025). Il sistema dimostra classificazione semantica, filtraggio e raccomandazione multilivello.'
      : language === 'es'
      ? 'Este portátil forma parte del catálogo histórico de Amazon (actualizado a 2023) utilizado para la tesis de grado en Informática (2025).'
      : language === 'fr'
      ? 'Cet ordinateur fait partie du catalogue historique Amazon (mis à jour en 2023) utilisé pour la thèse de licence en informatique (2025).'
      : language === 'de'
      ? 'Dieses Notebook ist Teil des historischen Amazon-Katalogs (Stand: 2023) für die Bachelorarbeit in Informatik (2025).'
      : 'This laptop is part of the historical Amazon catalog (updated to 2023) used for the Computer Science Bachelor thesis (2025). Demonstrates semantic scoring and multi-criteria recommendation.',
    viewAmazonBtn: language === 'it' ? 'Vedi Scheda su Amazon (Archivio)'
      : language === 'es' ? 'Ver en Amazon (Archivo)'
      : language === 'fr' ? 'Voir sur Amazon (Archive)'
      : language === 'de' ? 'Auf Amazon ansehen (Archiv)'
      : 'View on Amazon (Archival)',
    matchReasonsHeader: language === 'it' ? 'Punti di Forza Rilevati'
      : language === 'es' ? 'Puntos Fuertes Detectados'
      : language === 'fr' ? 'Points Forts Détectés'
      : language === 'de' ? 'Erkannte Stärken'
      : 'Algorithmic Match Highlights',
    tradeoffsHeader: language === 'it' ? 'Compromessi da Considerare'
      : language === 'es' ? 'Compromisos a Considerar'
      : language === 'fr' ? 'Compromis à Considérer'
      : language === 'de' ? 'Zu Beachtende Kompromisse'
      : 'Tradeoffs to Consider',
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-background border border-border rounded-2xl w-full max-w-2xl my-auto shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between bg-card/60 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
              {laptop.Brand || 'Laptop'}
            </span>
            <h3 className="text-sm sm:text-base font-bold text-foreground truncate max-w-xs sm:max-w-md">
              {labels.modalTitle}
            </h3>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted transition-colors cursor-pointer border-0 bg-transparent"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Main Top Banner: Image + Title + Score & Price */}
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
            <div className="w-full sm:w-36 h-36 bg-white rounded-xl p-3 flex items-center justify-center border border-border shrink-0 shadow-xs">
              {laptop.Images ? (
                <img
                  src={laptop.Images}
                  alt={laptop.Title}
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-3xl">💻</span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="text-sm sm:text-base font-bold text-foreground leading-snug line-clamp-2 mb-2">
                {laptop.Title}
              </h4>

              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                  ASIN: {laptop.Product_code || 'N/A'}
                </span>
                {laptop.Year && (
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-primary" />
                    {laptop.Year}
                  </span>
                )}
                {laptop.Category && (
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border flex items-center gap-1">
                    <Layers className="w-3 h-3 text-primary" />
                    {laptop.Category}
                  </span>
                )}
              </div>

              {/* Price & Score row */}
              <div className="flex items-baseline justify-between gap-4 p-3 rounded-xl bg-card border border-border">
                <div>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block">
                    {labels.archivalPrice}
                  </span>
                  <span className="text-xl sm:text-2xl font-bold font-display text-primary">
                    {laptop.Price ? `€${laptop.Price.toLocaleString()}*` : t('notAvailable')}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block">
                    {t('affinityScore') || 'Affinity Score'}
                  </span>
                  <span className="text-xl sm:text-2xl font-bold font-display text-emerald-600 dark:text-emerald-400">
                    {scoreNum > 0 ? `${scoreNum.toFixed(1)}%` : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Technical Specifications Grid */}
          <div className="space-y-2">
            <h5 className="text-xs font-mono font-semibold text-primary uppercase tracking-wider">
              {language === 'it' ? 'Specifiche Dettagliate' : 'Detailed Specifications'}
            </h5>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-lg bg-card/60 border border-border">
                <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 mb-1">
                  <Cpu className="w-3 h-3 text-primary" /> CPU
                </span>
                <span className="text-xs font-bold text-foreground block truncate">
                  {formatCPUName(laptop.CPU)}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-card/60 border border-border">
                <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 mb-1">
                  <Zap className="w-3 h-3 text-[#3b82f6]" /> RAM
                </span>
                <span className="text-xs font-bold text-foreground block">
                  {laptop.RAM ? `${parseFloat(laptop.RAM)} GB` : t('notAvailable')}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-card/60 border border-border">
                <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 mb-1">
                  <HardDrive className="w-3 h-3 text-emerald-500" /> Storage
                </span>
                <span className="text-xs font-bold text-foreground block truncate">
                  {formatStorageName(laptop.Storage)}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-card/60 border border-border">
                <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 mb-1">
                  <Monitor className="w-3 h-3 text-[#a855f7]" /> GPU
                </span>
                <span className="text-xs font-bold text-foreground block truncate">
                  {formatGPUName(laptop.GPU, t('gpuIntegrated'))}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-card/60 border border-border">
                <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 mb-1">
                  <Monitor className="w-3 h-3 text-primary" /> Display
                </span>
                <span className="text-xs font-bold text-foreground block truncate">
                  {(laptop.ScreenSize && parseFloat(String(laptop.ScreenSize)) > 0)
                    ? `${parseFloat(Number(laptop.ScreenSize).toFixed(1))}" ${laptop.Resolution || ''}`.trim()
                    : laptop.Resolution || t('notAvailable')}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-card/60 border border-border">
                <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 mb-1">
                  <Weight className="w-3 h-3 text-[#f59e0b]" /> {t('weight') || 'Weight'}
                </span>
                <span className="text-xs font-bold text-foreground block truncate">
                  {laptop.ItemWeightKg ? `${laptop.ItemWeightKg} kg` : t('notAvailable')}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-card/60 border border-border col-span-2 sm:col-span-3">
                <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 mb-1">
                  <Info className="w-3 h-3 text-primary" /> Sistema Operativo
                </span>
                <span className="text-xs font-bold text-foreground block truncate">
                  {formatOSName(laptop.OS)}
                </span>
              </div>
            </div>
          </div>

          {/* Match Reasons & Tradeoffs (if present) */}
          {((laptop.MatchReasons && laptop.MatchReasons.length > 0) || (laptop.Tradeoffs && laptop.Tradeoffs.length > 0)) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {laptop.MatchReasons && laptop.MatchReasons.length > 0 && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <h6 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mb-2 font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {labels.matchReasonsHeader}
                  </h6>
                  <ul className="space-y-1 text-xs text-foreground/90">
                    {laptop.MatchReasons.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-emerald-500 mt-0.5">•</span>
                        <span>{translateExplanation(reason, language)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {laptop.Tradeoffs && laptop.Tradeoffs.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <h6 className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mb-2 font-mono">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {labels.tradeoffsHeader}
                  </h6>
                  <ul className="space-y-1 text-xs text-foreground/90">
                    {laptop.Tradeoffs.map((tradeoff, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-amber-500 mt-0.5">•</span>
                        <span>{translateExplanation(tradeoff, language)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Academic Prototype Notice */}
          <div className="p-3.5 rounded-xl bg-card border border-border flex items-start gap-3">
            <span className="text-base select-none">🎓</span>
            <div className="space-y-1 text-xs">
              <span className="font-bold text-primary font-mono block">
                {labels.academicNoticeHeader}
              </span>
              <p className="text-muted-foreground leading-relaxed text-[11px]">
                {labels.academicNoticeBody}
              </p>
              <p className="text-muted-foreground/80 italic text-[10px] pt-1">
                {labels.archivalPriceDisclaimer}
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer with Clean Archival Link & Close button */}
        <div className="p-4 border-t border-border bg-card/60 flex flex-col sm:flex-row items-center justify-between gap-3 sticky bottom-0">
          <span className="text-[10px] font-mono text-muted-foreground text-center sm:text-left">
            Amazon Laptop Catalog · Historical Data (updated 2023)
          </span>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              type="button"
              className="px-4 py-2 rounded-lg text-xs font-mono font-medium border border-border hover:bg-muted text-foreground transition-colors cursor-pointer w-full sm:w-auto"
            >
              {language === 'it' ? 'Chiudi' : 'Close'}
            </button>
            <a
              href={cleanAmazonUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto"
            >
              <button
                type="button"
                className="w-full sm:w-auto px-4 py-2 rounded-lg text-xs font-mono font-bold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer border-0"
              >
                <span>{labels.viewAmazonBtn}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
