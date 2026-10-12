import { describe, it, expect } from 'vitest';
import { translateExplanation } from '../utils/matchExplanationTranslations';

describe('matchExplanationTranslations', () => {
    it('translates static English reasons to Italian, Spanish, French, and German', () => {
        const enReason = 'Dedicated GPU for gaming workloads';
        expect(translateExplanation(enReason, 'it')).toBe('GPU dedicata per i carichi di lavoro gaming');
        expect(translateExplanation(enReason, 'es')).toBe('GPU dedicada para cargas de trabajo de juego');
        expect(translateExplanation(enReason, 'fr')).toBe('GPU dédié pour les charges de travail gaming');
        expect(translateExplanation(enReason, 'de')).toBe('Dedizierte GPU für Gaming-Workloads');
        expect(translateExplanation(enReason, 'en')).toBe('Dedicated GPU for gaming workloads');
    });

    it('translates static Italian reasons to English and other languages', () => {
        const itReason = 'RAM da 16 GB+ per giochi più fluidi e multitasking';
        expect(translateExplanation(itReason, 'en')).toBe('16 GB+ RAM for smoother games and multitasking');
        expect(translateExplanation(itReason, 'es')).toBe('16 GB+ de RAM para juegos más fluidos y multitarea');
        expect(translateExplanation(itReason, 'fr')).toBe('16 Go+ de RAM pour des jeux plus fluides et le multitâche');
        expect(translateExplanation(itReason, 'de')).toBe('16 GB+ RAM für flüssigeres Gaming und Multitasking');
        expect(translateExplanation(itReason, 'it')).toBe('RAM da 16 GB+ per giochi più fluidi e multitasking');
    });

    it('translates dynamic budget match reasons across languages while preserving numbers', () => {
        const enBudget = 'Within your stated budget (€850 / €1000)';
        expect(translateExplanation(enBudget, 'it')).toBe('Rientra nel tuo budget (€850 / €1000)');
        expect(translateExplanation(enBudget, 'es')).toBe('Dentro de tu presupuesto (€850 / €1000)');
        expect(translateExplanation(enBudget, 'fr')).toBe('Dans votre budget (€850 / €1000)');
        expect(translateExplanation(enBudget, 'de')).toBe('Im angegebenen Budget (€850 / €1000)');

        const itBudget = 'Rientra nel tuo budget (€599 / €800)';
        expect(translateExplanation(itBudget, 'en')).toBe('Within your stated budget (€599 / €800)');
    });

    it('translates dynamic brand match reasons across languages while preserving brand name', () => {
        const enBrand = 'Matches requested brand: Lenovo';
        expect(translateExplanation(enBrand, 'it')).toBe('Corrisponde al brand richiesto: Lenovo');
        expect(translateExplanation(enBrand, 'es')).toBe('Coincide con la marca solicitada: Lenovo');
        expect(translateExplanation(enBrand, 'fr')).toBe('Correspond à la marque demandée : Lenovo');
        expect(translateExplanation(enBrand, 'de')).toBe('Entspricht der gewünschten Marke: Lenovo');

        const itBrand = 'Corrisponde al brand richiesto: ASUS';
        expect(translateExplanation(itBrand, 'en')).toBe('Matches requested brand: ASUS');
    });

    it('translates tradeoffs correctly', () => {
        const enTradeoff = 'High-power CPU may reduce battery life';
        expect(translateExplanation(enTradeoff, 'it')).toBe("La CPU ad alte prestazioni può ridurre l'autonomia");
        expect(translateExplanation(enTradeoff, 'de')).toBe('Leistungsstarke CPU kann die Akkulaufzeit verringern');
    });

    it('returns unknown custom strings without crashing', () => {
        const custom = 'Custom benchmark score 12000';
        expect(translateExplanation(custom, 'it')).toBe('Custom benchmark score 12000');
        expect(translateExplanation(custom, 'fr')).toBe('Custom benchmark score 12000');
    });
});
