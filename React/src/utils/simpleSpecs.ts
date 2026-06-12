import type { Laptop } from '../types/Laptop';
import { getCpuPerformance } from './formatters';

export interface SimpleExplanation {
  label: string;
  value: string;
}

export function getSimpleSpecExplanations(
  laptop: Laptop,
  lang: string
): Record<string, SimpleExplanation> {
  const isIt = lang === 'it';
  const isEs = lang === 'es';
  const isFr = lang === 'fr';
  const isDe = lang === 'de';

  // Professional labels that translate technical specs into functional areas
  const labels = {
    cpu: isIt ? 'Velocità e Reattività' : isEs ? 'Velocidad y Multitarea' : isFr ? 'Vitesse et Réactivité' : isDe ? 'Geschwindigkeit & Leistung' : 'Speed & Responsiveness',
    ram: isIt ? 'Memoria di Lavoro' : isEs ? 'Memoria de Trabajo' : isFr ? 'Mémoire Vive' : isDe ? 'Arbeitsspeicher' : 'System Memory',
    gpu: isIt ? 'Grafica e Giochi' : isEs ? 'Gráficos y Juegos' : isFr ? 'Graphismes et Jeux' : isDe ? 'Grafik & Spiele' : 'Graphics & Gaming',
    storage: isIt ? 'Archiviazione Documenti' : isEs ? 'Almacenamiento de Archivos' : isFr ? 'Stockage de Fichiers' : isDe ? 'Speicherplatz' : 'File Storage',
    weight: isIt ? 'Peso e Trasporto' : isEs ? 'Peso y Transporte' : isFr ? 'Poids et Transport' : isDe ? 'Gewicht & Transport' : 'Weight & Portability'
  };

  // 1. CPU Speed & Responsiveness explanation
  const cpuPerf = getCpuPerformance(laptop.CPU);
  let cpuVal = '';
  if (cpuPerf.score >= 70) {
    cpuVal = isIt
      ? 'Gestisce montaggio video pesante, gaming e programmi scolastici complessi senza rallentamenti.'
      : isEs
      ? 'Maneja edición de video, juegos y programas de programación complejos sin esfuerzo.'
      : isFr
      ? 'Gère le montage vidéo lourd, les jeux et les programmes scolaires complexes sans effort.'
      : isDe
      ? 'Verarbeitet problemlos schwere Videobearbeitung, Spiele und komplexe Programmieraufgaben.'
      : 'Handles heavy video editing, gaming, and complex school coding programs effortlessly.';
  } else if (cpuPerf.score >= 40) {
    cpuVal = isIt
      ? 'Ideale per ricerche, video-lezioni online e produttività scolastica quotidiana.'
      : isEs
      ? 'Ideal para investigación, clases por video en línea y tareas escolares diarias.'
      : isFr
      ? 'Idéal pour les recherches, les cours en vidéo et la productivité scolaire quotidienne.'
      : isDe
      ? 'Ideal für Recherchen, Online-Unterricht und alltägliche Schulaufgaben.'
      : 'Perfect for research, online video lessons, and standard school multitasking.';
  } else {
    cpuVal = isIt
      ? 'Adatto per scrivere documenti, prendere appunti e navigazione web di base.'
      : isEs
      ? 'Adecuado para escribir documentos, tomar notas y navegación web básica.'
      : isFr
      ? 'Convient pour rédiger des documents, prendre des notes et naviguer sur le web.'
      : isDe
      ? 'Geeignet für das Schreiben von Dokumenten, Mitschreiben und einfaches Internetsurfen.'
      : 'Suitable for basic note-taking, writing documents, and web surfing.';
  }

  // 2. RAM / System Memory explanation
  let ramVal = '';
  const ramNum = parseFloat(String(laptop.RAM));
  if (isNaN(ramNum) || ramNum >= 16) {
    ramVal = isIt
      ? 'Consente di tenere aperti molti programmi e schede internet contemporaneamente.'
      : isEs
      ? 'Permite tener abiertos muchos programas y pestañas de internet al mismo tiempo.'
      : isFr
      ? 'Permet de garder de nombreux programmes et onglets internet ouverts en même temps.'
      : isDe
      ? 'Ermöglicht das gleichzeitige Offenhalten vieler Programme und Browser-Tabs.'
      : 'Excellent for opening many web pages and documents simultaneously without lagging.';
  } else if (ramNum >= 8) {
    ramVal = isIt
      ? 'Ottimo per lezioni online e compiti quotidiani.'
      : isEs
      ? 'Excelente para clases en línea y tareas cotidianas.'
      : isFr
      ? 'Idéal pour les cours en ligne et les devoirs quotidiens.'
      : isDe
      ? 'Gut für Online-Unterricht und alltägliche Aufgaben.'
      : 'Good for everyday student multitasking and online classes.';
  } else {
    ramVal = isIt
      ? 'Consigliato per compiti semplici, un programma alla volta.'
      : isEs
      ? 'Recomendado para tareas sencillas, un programa a la vez.'
      : isFr
      ? 'Recommandé pour des tâches simples, un programme à la fois.'
      : isDe
      ? 'Empfohlen für einfache Aufgaben, jeweils ein Programm.'
      : 'Recommended for simple single-task schoolwork.';
  }

  // 3. GPU / Graphics & Gaming explanation
  let gpuVal = '';
  const gpuName = String(laptop.GPU).toLowerCase();
  const hasDedicated = !!laptop.DedicatedGPU;
  const hasCasual = gpuName.includes('iris') || gpuName.includes('xe') || gpuName.includes('radeon');
  
  if (hasDedicated) {
    gpuVal = isIt
      ? 'Adatto per giochi 3D (Minecraft, Fortnite) e programmi di disegno.'
      : isEs
      ? 'Adecuado para juegos 3D (Minecraft, Fortnite) y software de diseño.'
      : isFr
      ? 'Convient pour les jeux 3D (Minecraft, Fortnite) et les logiciels de dessin.'
      : isDe
      ? 'Geeignet für 3D-Spiele (Minecraft, Fortnite) und Design-Software.'
      : 'Handles 3D games (Minecraft, Fortnite) and design software smoothly.';
  } else if (hasCasual) {
    gpuVal = isIt
      ? 'Ottimo per Roblox, giochi leggeri e riproduzione video in alta definizione.'
      : isEs
      ? 'Excelente para Roblox, juegos ligeros y reproducción de video en alta definición.'
      : isFr
      ? 'Idéal pour Roblox, les jeux légers et la lecture de vidéos en haute définition.'
      : isDe
      ? 'Gut für Roblox, Gelegenheitsspiele und hochauflösende Videowiedergabe.'
      : 'Great for Roblox, casual games, and high-definition video playback.';
  } else {
    gpuVal = isIt
      ? 'Pensato per navigazione web, ricerche scolastiche e riproduzione video.'
      : isEs
      ? 'Diseñado para navegación web, investigaciones escolares y reproducción de video.'
      : isFr
      ? 'Conçu pour la navigation web, les recherches scolaires et la lecture de vidéos.'
      : isDe
      ? 'Konzipiert für Internetsurfen, Schulrecherchen und Videowiedergabe.'
      : 'Designed for web browsing, school research, and watching videos.';
  }

  // 4. Storage explanation
  let storageVal = '';
  const storageStr = String(laptop.Storage).toLowerCase();
  const isLargeStorage = storageStr.includes('1tb') || storageStr.includes('1 tb') || storageStr.includes('512');
  const isMediumStorage = storageStr.includes('256');
  
  if (isLargeStorage) {
    storageVal = isIt
      ? 'Spazio generoso — contiene tutti i documenti scolastici, foto e applicazioni.'
      : isEs
      ? 'Espacio amplio: contiene todos los documentos escolares, fotos y aplicaciones.'
      : isFr
      ? 'Grand espace — contient tous les documents scolaires, photos et applications.'
      : isDe
      ? 'Großer Speicherplatz — bietet Platz für alle Schuldateien, Fotos und Apps.'
      : 'Large space — holds all school documents, heavy apps, and personal photos.';
  } else if (isMediumStorage) {
    storageVal = isIt
      ? 'Spazio standard — sufficiente per i compiti e i programmi essenziali.'
      : isEs
      ? 'Espacio estándar: suficiente para tareas y programas esenciales.'
      : isFr
      ? 'Espace standard — suffisant pour les devoirs et les programmes essentiels.'
      : isDe
      ? 'Standardspeicher — ausreichend für Hausaufgaben und wichtige Programme.'
      : 'Standard space — plenty of room for schoolwork and essential programs.';
  } else {
    storageVal = isIt
      ? 'Spazio limitato — consigliato per chi usa documenti online (Cloud).'
      : isEs
      ? 'Espacio de almacenamiento limitado: recomendado para quienes usan la nube.'
      : isFr
      ? 'Espace limité — recommandé pour ceux qui utilisent des documents en ligne (Cloud).'
      : isDe
      ? 'Geringer Speicher — am besten für Online- und Cloud-Dokumente.'
      : 'Basic space — best for online/cloud storage documents.';
  }

  // 5. Weight explanation
  let weightVal = '';
  const weightNum = parseFloat(String(laptop.ItemWeightKg));
  if (isNaN(weightNum) || weightNum <= 1.4) {
    weightVal = isIt
      ? 'Molto leggero — comodo da trasportare in uno zaino scolastico.'
      : isEs
      ? 'Muy ligero: cómodo de llevar en una mochila escolar.'
      : isFr
      ? 'Très léger — confortable à transporter dans un sac à dos scolaire.'
      : isDe
      ? 'Sehr leicht — bequem im Schulrucksack zu tragen.'
      : 'Very lightweight — comfortable to carry in a school backpack.';
  } else if (weightNum <= 1.8) {
    weightVal = isIt
      ? 'Peso medio — facile da spostare in casa o in classe.'
      : isEs
      ? 'Peso medio: fácil de mover en casa o en clase.'
      : isFr
      ? 'Poids moyen — facile à déplacer à la maison ou en classe.'
      : isDe
      ? 'Standardgewicht — einfach zu Hause oder im Klassenzimmer zu bewegen.'
      : 'Standard weight — easy to move around the house or classroom.';
  } else {
    weightVal = isIt
      ? 'Indicato principalmente per un uso fisso sulla scrivania.'
      : isEs
      ? 'Indicado principalmente para un uso fijo en el escritorio.'
      : isFr
      ? 'Indiqué principalement pour un usage fixe sur le bureau.'
      : isDe
      ? 'Hauptsächlich für die stationäre Nutzung auf dem Schreibtisch geeignet.'
      : 'Best suited for desk use at home.';
  }

  return {
    CPU: { label: labels.cpu, value: cpuVal },
    RAM: { label: labels.ram, value: ramVal },
    GPU: { label: labels.gpu, value: gpuVal },
    Storage: { label: labels.storage, value: storageVal },
    Weight: { label: labels.weight, value: weightVal }
  };
}

export function getSimpleModeLabels(lang: string): { simple: string; tech: string } {
  const isIt = lang === 'it';
  const isEs = lang === 'es';
  const isFr = lang === 'fr';
  const isDe = lang === 'de';

  return {
    simple: isIt
      ? 'Spiegazione Semplice'
      : isEs
      ? 'Explicación Sencilla'
      : isFr
      ? 'Explications Simples'
      : isDe
      ? 'Einfache Erklärung'
      : 'Simplified View',
    tech: isIt
      ? 'Specifiche Tecniche'
      : isEs
      ? 'Especificaciones Técnicas'
      : isFr
      ? 'Spécifications Techniques'
      : isDe
      ? 'Technische Details'
      : 'Technical Specs'
  };
}
