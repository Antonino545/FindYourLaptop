import React, { useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";

const seoData: Record<string, {
  title: string;
  subtitle: string;
  faqs: { q: string; a: string }[];
}> = {
  it: {
    title: "Domande Frequenti",
    subtitle: "Tutto quello che c'è da sapere sulla scelta del laptop ideale con l'IA",
    faqs: [
      {
        q: "Come funziona la ricerca di portatili basata su IA?",
        a: "A differenza dei filtri tradizionali, la nostra ricerca semantica utilizza l'Intelligenza Artificiale per comprendere il linguaggio naturale. Puoi descrivere le tue esigenze reali (es. 'un computer portatile leggero per l'università che possa far girare programmi di grafica') e l'algoritmo troverà i modelli perfetti analizzando i concetti, non solo le parole chiave."
      },
      {
        q: "Quanta memoria RAM è consigliata per il mio uso?",
        a: "Per l'uso quotidiano (navigazione, ufficio, visione film), 8 GB di RAM sono perfetti. Se ti occupi di programmazione, montaggio video, fotoritocco pesante o gaming, ti raccomandiamo vivamente 16 GB o più per evitare rallentamenti."
      },
      {
        q: "Ho bisogno di una scheda video (GPU) dedicata?",
        a: "Se usi il computer per scrivere, navigare o lavorare su fogli di calcolo, la GPU integrata (Intel Iris o AMD Radeon) è ideale perché consuma meno e aumenta l'autonomia della batteria. Se invece fai gaming 3D, modellazione 3D o montaggio video professionale, una GPU dedicata (NVIDIA RTX) è indispensabile."
      },
      {
        q: "Come viene valutata la qualità delle raccomandazioni?",
        a: "Il sistema impiega una pipeline offline di pulizia dati, standardizzazione delle specifiche ed embedding semantici sul catalogo storico Amazon (aggiornato al 2023). Un algoritmo di affinità pesata calcola la compatibilità ideale rispetto alle esigenze d'uso e ai vincoli di budget."
      }
    ]
  },
  en: {
    title: "Frequently Asked Questions",
    subtitle: "Everything you need to know about finding your ideal laptop with AI",
    faqs: [
      {
        q: "How does AI-based laptop search work?",
        a: "Unlike traditional filter systems, our semantic search uses Artificial Intelligence to understand natural language. Describe your needs in your own words (e.g., 'a lightweight college notebook that can run design apps'), and the algorithm recommends matching models by analyzing concepts, not just raw keywords."
      },
      {
        q: "How much RAM is recommended for my tasks?",
        a: "For daily tasks (web browsing, document editing, streaming), 8 GB of RAM is optimal. If you do software development, video editing, heavy multitasking, or gaming, we strongly recommend 16 GB or more."
      },
      {
        q: "Do I need a dedicated graphics card (GPU)?",
        a: "For general office tasks and web browsing, an integrated GPU (Intel Iris or AMD Radeon) is perfect because it consumes less power and increases battery life. A dedicated GPU (NVIDIA RTX) is only necessary for 3D gaming, graphic design, and rendering."
      },
      {
        q: "How is recommendation quality evaluated?",
        a: "The system uses an offline processing pipeline that cleans, standardizes technical specifications, and generates semantic embeddings from the historical Amazon laptop catalog (updated to 2023). A weighted affinity scoring algorithm ranks suitability based on workload requirements and budget limits."
      }
    ]
  },
  es: {
    title: "Preguntas Frecuentes",
    subtitle: "Todo lo que necesitas saber para encontrar tu portátil ideal con IA",
    faqs: [
      {
        q: "¿Cómo funciona la búsqueda de portátiles con IA?",
        a: "A diferencia de los filtros manuales rígidos, la búsqueda semántica utiliza Inteligencia Artificial para entender el lenguaje natural. Puedes describir tus necesidades reales (por ejemplo, 'un portátil ligero para estudiar que soporte aplicaciones de diseño') y el algoritmo recomendará los modelos correctos analizando conceptos."
      },
      {
        q: "¿Cuánta memoria RAM se recomienda para mí?",
        a: "Para uso diario (navegar, oficina, ver películas), 8 GB di RAM es óptimo. Si trabajas en programación, edición de video o juegos, recomendamos 16 GB o más para evitar lentitud."
      },
      {
        q: "¿Necesito una tarjeta gráfica dedicada (GPU)?",
        a: "Para tareas generales de oficina, la GPU integrada (Intel Iris o AMD Radeon) es ideal porque consume menos energía y extiende la batería. La GPU dedicada (NVIDIA RTX) es indispensable solo para juegos 3D y edición de video pesada."
      },
      {
        q: "¿Cómo se evalúa la calidad de las recomendaciones?",
        a: "El sistema utiliza un pipeline offline que limpia especificaciones y genera embeddings semánticos a partir del catálogo histórico de Amazon (actualizado a 2023). Un algoritmo de afinidad ponderada calcula la compatibilidad según las necesidades de uso y presupuesto."
      }
    ]
  },
  fr: {
    title: "Foire Aux Questions",
    subtitle: "Tout savoir pour trouver l'ordinateur portable idéal grâce à l'IA",
    faqs: [
      {
        q: "Comment fonctionne la recherche d'ordinateur portable par IA?",
        a: "Contrairement aux filtres traditionnels, notre recherche sémantique s'appuie sur l'IA pour décoder le langage naturel. Expliquez simplement vos besoins (ex. 'un PC portable ultra-léger pour l'université capable de faire tourner des logiciels de design') et le système sélectionne les modèles adéquats."
      },
      {
        q: "Combien de RAM est recommandée pour mon usage?",
        a: "Pour le quotidien (web, bureautique, streaming), 8 Go de RAM suffisent. Pour le codage, le montage vidéo ou le jeu, nous recommandons 16 Go de RAM ou plus pour garantir la fluidité."
      },
      {
        q: "Ai-je besoin d'une carte graphique (GPU) dédiée?",
        a: "Pour la bureautique, un GPU intégré (Intel Iris ou AMD Radeon) convient parfaitement car il économise la batterie. Un GPU dédié (NVIDIA RTX) est requis pour le jeu 3D, le montage vidéo et la création 3D."
      },
      {
        q: "Comment la qualité des recommandations est-elle évaluée ?",
        a: "Le système s'appuie sur un pipeline hors ligne qui nettoie et standardise les spécifications du catalogue historique Amazon (mis à jour en 2023). Un algorithme de score d'affinité pondéré évalue l'adéquation selon les besoins et le budget."
      }
    ]
  },
  de: {
    title: "Häufig Gestellte Fragen",
    subtitle: "Alles, was Sie über die Suche nach Ihrem idealen Laptop mit KI wissen müssen",
    faqs: [
      {
        q: "Wie funktioniert die KI-gestützte Laptop-Suche?",
        a: "Im Gegensatz zu klassischen Filtern nutzt unsere semantische Suche künstliche Intelligenz, um natürliche Sprache zu verstehen. Beschreiben Sie Ihre Bedürfnisse (z. B. 'ein leichter Laptop für die Uni, auf dem Design-Apps laufen'), und die KI findet passende Modelle."
      },
      {
        q: "Wie viel RAM wird für meine Aufgaben empfohlen?",
        a: "Für Alltagsaufgaben (Websurfen, Office-Arbeiten, Streaming) sind 8 GB RAM optimal. Für Softwareentwicklung, Videoschnitt oder Gaming empfehlen wir dringend 16 GB oder mehr."
      },
      {
        q: "Benötige ich eine dedizierte Grafikkarte (GPU)?",
        a: "Für normale Office-Aufgaben ist eine integrierte GPU (z. B. Intel Iris Xe) teilt sich den Speicher mit der CPU und spart Strom. Eine dedizierte GPU (z. B. NVIDIA RTX) wird nur für 3D-Gaming und Videoschnitt benötigt."
      },
      {
        q: "Wie wird die Qualität der Empfehlungen bewertet?",
        a: "Das System nutzt eine Offline-Pipeline zur Standardisierung technischer Daten und Erstellung semantischer Embeddings aus dem historischen Amazon-Katalog (Stand: 2023). Ein gewichteter Affinitätsalgorithmus berechnet die Eignung basierend auf Workload und Budget."
      }
    ]
  }
};

const FaqItem: React.FC<{ q: string; a: string }> = ({ q, a }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [isRendered, setIsRendered] = React.useState(false);

  const handleToggle = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    if (isOpen) {
      setIsOpen(false);
    } else {
      setIsRendered(true);
      setTimeout(() => {
        setIsOpen(true);
      }, 10);
    }
  };

  const handleTransitionEnd = () => {
    if (!isOpen) {
      setIsRendered(false);
    }
  };

  return (
    <details 
      open={isRendered} 
      className="group py-3 sm:py-4 transition-all duration-300"
    >
      <summary 
        onClick={handleToggle}
        className="flex items-start justify-between text-xs sm:text-base font-semibold text-foreground hover:text-[#3b82f6] cursor-pointer list-none select-none [&::-webkit-details-marker]:hidden transition-colors duration-300 py-1.5 focus:outline-none focus:text-[#3b82f6]"
      >
        <span className="pr-4 leading-snug font-semibold">{q}</span>
        <span className={`shrink-0 text-muted-foreground transition-transform duration-300 pt-0.5 ${isOpen ? 'rotate-180' : ''}`}>
          <svg className="w-4 h-4 sm:w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </summary>
      <div 
        onTransitionEnd={handleTransitionEnd}
        className={`grid transition-all duration-300 ease-in-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <p className="mt-2 text-muted-foreground leading-relaxed text-[11px] sm:text-sm pl-1 pr-6 pb-2">
            {a}
          </p>
        </div>
      </div>
    </details>
  );
};

const SEOContent: React.FC = () => {
  const { language } = useLanguage();
  const data = seoData[language] || seoData.it;

  useEffect(() => {
    // Generate the JSON-LD structured data for the current language
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": data.faqs.map(faq => ({
        "@type": "Question",
        "name": faq.q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.a
        }
      }))
    };

    // Find or create the script element
    let script = document.getElementById("faq-jsonld") as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = "faq-jsonld";
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    
    script.textContent = JSON.stringify(faqSchema);

    // Cleanup script on unmount
    return () => {
      const existingScript = document.getElementById("faq-jsonld");
      if (existingScript) {
        existingScript.remove();
      }
    };
  }, [data]);

  return (
    <section className="mt-12 mb-6 sm:mb-8 px-4 sm:px-6 max-w-3xl mx-auto transition-all duration-300">
      <div className="text-center mb-6 sm:mb-8">
        <h2 className="text-lg sm:text-2xl font-extrabold text-primary tracking-wide uppercase mb-2">
          {data.title}
        </h2>
        <p className="text-muted-foreground text-[11px] sm:text-sm">
          {data.subtitle}
        </p>
      </div>

      <div className="border-t border-border/80 divide-y divide-border/80">
        {data.faqs.map((faq, index) => (
          <FaqItem key={index} q={faq.q} a={faq.a} />
        ))}
      </div>
    </section>
  );
};

export default SEOContent;
