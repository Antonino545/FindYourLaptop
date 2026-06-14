import type { SupportedLanguage } from './types';

export const PLACEHOLDERS: Record<SupportedLanguage, string[]> = {
    it: [
        'Lavoro in grafica 3D, ho bisogno di 16GB di RAM...',
        'Studio universitario, voglio qualcosa leggero e duraturo...',
        'Gaming occasionale, budget circa 800€'
    ],
    en: [
        '3D graphics work, I need 16GB of RAM...',
        'University study, I want something lightweight and durable...',
        'Occasional gaming, budget around 800€'
    ],
    es: [
        'Trabajo de gráficos 3D, necesito 16GB di RAM...',
        'Estudio universitario, quiero algo ligero y duradero...',
        'Juegos ocasionales, presupuesto alrededor de 800€'
    ],
    fr: [
        "Travail sur graphismes 3D, j'ai besoin de 16Go de RAM...",
        'Études universitaires, je veux quelque chose de léger et durable...',
        "Jeu occasionnel, budget d'environ 800€"
    ],
    de: [
        '3D-Grafikarbeit, ich brauche 16GB RAM...',
        'Universitätsstudium, ich möchte etwas Leichtes und Langlebiges...',
        'Gelegentliches Gaming, Budget ca. 800€'
    ]
};

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['it', 'en', 'es', 'fr', 'de'];

export const toSupportedLanguage = (language: string): SupportedLanguage => {
    return SUPPORTED_LANGUAGES.includes(language as SupportedLanguage)
        ? (language as SupportedLanguage)
        : 'en';
};
