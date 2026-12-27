import React from 'react';
import type { Laptop } from '../types/Laptop';
import { useLanguage } from '@/context/LanguageContext';
import { ExternalLink } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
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
    modalTitle: language === 'it' ? 'Scheda tecnica'
      : language === 'es' ? 'Ficha técnica'
      : language === 'fr' ? 'Fiche technique'
      : language === 'de' ? 'Technische Daten'
      : 'Technical specs',
    archivalPrice: language === 'it' ? 'Prezzo storico (catalogo 2023)'
      : language === 'es' ? 'Precio Histórico (Catálogo 2023)'
      : language === 'fr' ? 'Prix Historique (Catalogue 2023)'
      : language === 'de' ? 'Historischer Preis (Katalog 2023)'
      : 'Archival price (2023 catalog)',
    archivalPriceDisclaimer: language === 'it'
      ? 'Prezzo indicativo registrato nel dataset Amazon (aggiornato al 2023). Conservato a soli fini di ricerca, benchmarking accademico e test algoritmico.'
      : language === 'es'
      ? 'Precio indicativo del conjunto de datos de Amazon (actualizado a 2023). Conservado únicamente para fines de investigación académica.'
      : language === 'fr'
      ? 'Prix indicatif issu du dataset Amazon (mis à jour en 2023). Conservé uniquement à des fins de recherche et de benchmark académique.'
      : language === 'de'
      ? 'Richtpreis aus dem Amazon-Datensatz (Stand: 2023). Nur für Forschungs- und Evaluierungszwecke aufbewahrt.'
      : 'Indicative price recorded in the Amazon dataset (updated to 2023). Retained solely for academic research, benchmarking, and algorithmic testing.',
    academicNoticeHeader: language === 'it' ? 'Progetto di tesi accademica'
      : language === 'es' ? 'Proyecto de Tesis Académica'
      : language === 'fr' ? 'Projet de Thèse Académique'
      : language === 'de' ? 'Akademisches Abschlussprojekt'
      : 'Academic thesis project',
    academicNoticeBody: language === 'it'
      ? 'Questo prodotto fa parte del catalogo Amazon storico (aggiornato al 2023) utilizzato per la tesi di laurea in Informatica (2025). Il sistema dimostra classificazione semantica, filtraggio e raccomandazione multilivello.'
      : language === 'es'
      ? 'Este portátil forma parte del catálogo histórico de Amazon (actualizado a 2023) utilizado para la tesis de grado en Informática (2025).'
      : language === 'fr'
      ? 'Cet ordinateur fait partie du catalogue historique Amazon (mis à jour en 2023) utilisé pour la thèse de licence en informatique (2025).'
      : language === 'de'
      ? 'Dieses Notebook ist Teil des historischen Amazon-Katalogs (Stand: 2023) für die Bachelorarbeit in Informatik (2025).'
      : 'This laptop is part of the historical Amazon catalog (updated to 2023) used for the Computer Science Bachelor thesis (2025). Demonstrates semantic scoring and multi-criteria recommendation.',
    viewAmazonBtn: language === 'it' ? 'Vedi su Amazon (archivio)'
      : language === 'es' ? 'Ver en Amazon (Archivo)'
      : language === 'fr' ? 'Voir sur Amazon (Archive)'
      : language === 'de' ? 'Auf Amazon ansehen (Archiv)'
      : 'View on Amazon (archival)',
    matchReasonsHeader: language === 'it' ? 'Perché è adatto'
      : language === 'es' ? 'Puntos Fuertes Detectados'
      : language === 'fr' ? 'Points Forts Détectés'
      : language === 'de' ? 'Erkannte Stärken'
      : 'Why it matches',
    tradeoffsHeader: language === 'it' ? 'Da valutare'
      : language === 'es' ? 'Compromisos a Considerar'
      : language === 'fr' ? 'Compromis à Considérer'
      : language === 'de' ? 'Zu Beachtende Kompromisse'
      : 'Worth considering',
  };

  const hasScreenSize = !!laptop.ScreenSize && parseFloat(String(laptop.ScreenSize)) > 0;
  const specs = [
    { label: 'CPU', value: formatCPUName(laptop.CPU) },
    { label: 'GPU', value: formatGPUName(laptop.GPU, t('gpuIntegrated')) },
    { label: 'RAM', value: laptop.RAM ? `${parseFloat(laptop.RAM)} GB` : t('notAvailable') },
    { label: t('storage'), value: formatStorageName(laptop.Storage) },
    {
      label: t('screen'),
      value: hasScreenSize
        ? `${parseFloat(Number(laptop.ScreenSize).toFixed(1))}" ${laptop.Resolution || ''}`.trim()
        : laptop.Resolution || t('notAvailable')
    },
    { label: t('weight'), value: laptop.ItemWeightKg ? `${parseFloat(Number(laptop.ItemWeightKg).toFixed(2))} kg` : t('notAvailable') },
    { label: t('os'), value: formatOSName(laptop.OS) },
    { label: t('touchscreen'), value: laptop.Touchscreen ? t('yes') : t('no') },
    { label: t('convertible'), value: laptop.Convertible ? t('yes') : t('no') },
    ...(laptop.Year ? [{ label: t('year'), value: String(laptop.Year) }] : []),
    { label: t('brand'), value: laptop.Brand || t('notAvailable') },
    { label: 'ASIN', value: laptop.Product_code || t('notAvailable') },
  ];

  const explanations = [
    { heading: labels.matchReasonsHeader, items: laptop.MatchReasons ?? [] },
    { heading: labels.tradeoffsHeader, items: laptop.Tradeoffs ?? [] },
  ].filter(({ items }) => items.length > 0);

  return (
    <Dialog
      title={labels.modalTitle}
      closeLabel={t('close')}
      onClose={onClose}
      bodyClassName="space-y-6"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>{t('close')}</Button>
          <Button asChild>
            <a href={cleanAmazonUrl} target="_blank" rel="noopener noreferrer">
              {labels.viewAmazonBtn}
              <ExternalLink />
            </a>
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5 sm:flex-row">
        {laptop.Images && (
          <div className="flex h-44 shrink-0 items-center justify-center rounded-md bg-white p-3 sm:w-48">
            <img src={laptop.Images} alt="" className="max-h-full max-w-full object-contain" />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="leading-snug font-semibold">{laptop.Title}</h3>
          <dl className="type-data mt-4 flex flex-wrap gap-x-10 gap-y-3">
            <div>
              <dt className="text-sm text-muted-foreground">{labels.archivalPrice}</dt>
              <dd className="text-2xl font-bold">
                {laptop.Price ? `€${laptop.Price.toLocaleString()}` : t('notAvailable')}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">{t('affinityScore')}</dt>
              <dd className="text-2xl font-bold">{scoreNum > 0 ? `${scoreNum.toFixed(1)}%` : t('notAvailable')}</dd>
            </div>
          </dl>
        </div>
      </div>

      {explanations.length > 0 && (
        <div className={explanations.length > 1 ? 'grid gap-5 sm:grid-cols-2' : ''}>
          {explanations.map(({ heading, items }) => (
            <section key={heading}>
              <h3 className="font-semibold">{heading}</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm marker:text-muted-foreground">
                {items.map((item, idx) => (
                  <li key={idx}>{translateExplanation(item, language)}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <section>
        <h3 className="font-semibold">{t('comparisonSpecs')}</h3>
        <dl className="mt-2 border-t text-sm sm:grid sm:grid-cols-2 sm:gap-x-8">
          {specs.map(({ label, value }) => (
            <div key={label} className="grid grid-cols-[7.5rem_1fr] gap-3 border-b py-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="type-data min-w-0 font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-2 text-sm text-muted-foreground">
        <h3 className="font-semibold text-foreground">{labels.academicNoticeHeader}</h3>
        <p>{labels.academicNoticeBody}</p>
        <p>{labels.archivalPriceDisclaimer}</p>
      </section>
    </Dialog>
  );
};
