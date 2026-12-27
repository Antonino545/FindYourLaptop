import type { SupportedLanguage } from './types';

export const PLACEHOLDERS: Record<SupportedLanguage, string> = {
    it: 'Lavoro in grafica 3D, ho bisogno di 16GB di RAM...',
    en: '3D graphics work, I need 16GB of RAM...',
    es: 'Trabajo de gráficos 3D, necesito 16GB de RAM...',
    fr: "Travail sur graphismes 3D, j'ai besoin de 16Go de RAM...",
    de: '3D-Grafikarbeit, ich brauche 16GB RAM...'
};

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['it', 'en', 'es', 'fr', 'de'];

export const toSupportedLanguage = (language: string): SupportedLanguage => {
    return SUPPORTED_LANGUAGES.includes(language as SupportedLanguage)
        ? (language as SupportedLanguage)
        : 'en';
};
