import React from 'react';
import type { Laptop } from "../types/Laptop";
import { useLanguage } from "@/context/LanguageContext.tsx";
import {
    ShoppingCart,
    ExternalLink,
    X,
    ShieldCheck,
    CheckCircle2,
    Truck,
    Clock
} from 'lucide-react';

interface StoreInfo {
    name: string;
    price: number;
    oldPrice?: number;
    url: string;
    logoUrl: string;
    alt: string;
    shipping: string;
    availability: string;
    deliveryTime: string;
    trusted: boolean;
}

interface StoreModalProps {
    isOpen: boolean;
    onClose: () => void;
    laptop: Laptop;
}

export const StoreModal: React.FC<StoreModalProps> = ({ isOpen, onClose, laptop }) => {
    const { t, language } = useLanguage();

    const getStoreLogo = (storeName: string) => {
        const name = storeName?.toLowerCase() || "";
        const logoMap: Record<string, { url: string; alt: string }> = {
            amazon: {
                url: "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg",
                alt: "Amazon"
            },
            euronics: {
                url: "https://www.euronics.it/on/demandware.static/Sites-euronics-Site/-/default/dw9c358eab/images/logo.svg",
                alt: "Euronics"
            },
            "acer it": {
                url: "https://static2-ecemea.acer.com/media/logo/default/acer_logo.png",
                alt: "Acer IT"
            },
            acer: {
                url: "https://static2-ecemea.acer.com/media/logo/default/acer_logo.png",
                alt: "Acer IT"
            }
        };
        return logoMap[name] || { url: "", alt: storeName || "Store" };
    };

    const stores: StoreInfo[] = [
        {
            name: laptop.Store || "Unknown",
            price: laptop.Price || 0,
            oldPrice: laptop.OldPrice,
            url: laptop.Affiliate_link || "#",
            logoUrl: getStoreLogo(laptop.Store || "").url,
            alt: getStoreLogo(laptop.Store || "").alt,
            shipping: "Gratuita",
            availability: "Disponibile",
            deliveryTime: "1-3 giorni",
            trusted: true
        },
    ].filter(store => store.price > 0);

    if (!isOpen || stores.length === 0) return null;

    const isSingle = stores.length === 1;

    const getStoreDetailsTranslations = () => {
        switch (language) {
            case 'it':
                return {
                    shippingLabel: "Spedizione",
                    shippingVal: "Gratuita",
                    availabilityLabel: "Disponibilità",
                    availabilityVal: "Disponibile",
                    deliveryLabel: "Consegna",
                    deliveryVal: "1-3 giorni lavorativi",
                    proceedButton: `Procedi su ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Reindirizzamento sicuro al partner ufficiale",
                    affiliateNotice: "Cliccando sul link verrai reindirizzato al sito del venditore. Potremmo ricevere una commissione senza alcun costo aggiuntivo per te.",
                    specDisclaimer: "Nota: Prezzi, immagini e specifiche sono indicativi e aggiornati periodicamente; quelli visualizzati sul sito del venditore al momento del pagamento sono definitivi. I punteggi di affinità sono stime algoritmiche a scopo illustrativo e non costituiscono una garanzia o un consiglio professionale.",
                    legalNotes: "FindYourLaptop non vende direttamente alcun prodotto né gestisce le transazioni. I marchi, i loghi e i marchi registrati appartengono ai legittimi proprietari. Eventuali reclami, spedizioni, resi o problemi di garanzia devono essere gestiti direttamente con l'assistenza clienti del venditore finale."
                };
            case 'es':
                return {
                    shippingLabel: "Envío",
                    shippingVal: "Gratis",
                    availabilityLabel: "Disponibilidad",
                    availabilityVal: "Disponible",
                    deliveryLabel: "Entrega",
                    deliveryVal: "1-3 días laborables",
                    proceedButton: `Ir a ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Redirección segura al socio oficial",
                    affiliateNotice: "Al hacer clic en el enlace se le redirigirá al sitio del vendedor. Podemos recibir una comisión sin costo adicional para usted.",
                    specDisclaimer: "Nota: Los precios, imágenes y especificaciones son indicativos y se actualizan periódicamente; los que se muestran en el sitio web del vendedor al finalizar la compra son definitivos. Las puntuaciones de afinidad son estimaciones algorítmicas con fines ilustrativos y no constituyen una garantía de compatibilidad ni asesoramiento profesional.",
                    legalNotes: "FindYourLaptop no vende ningún producto directamente ni procesa transacciones. Todas las marcas comerciales, logotipos y marcas registradas pertenecen a sus respectivos propietarios. Cualquier reclamación, envío, devolución o problema de garantía debe gestionarse directamente con el servicio de atención al cliente del vendedor final."
                };
            case 'fr':
                return {
                    shippingLabel: "Livraison",
                    shippingVal: "Gratuite",
                    availabilityLabel: "Disponibilité",
                    availabilityVal: "En stock",
                    deliveryLabel: "Remise",
                    deliveryVal: "1-3 jours ouvrables",
                    proceedButton: `Aller sur ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Redirection sécurisée vers le partenaire officiel",
                    affiliateNotice: "En cliquant sur le lien, vous serez redirigé vers le site du vendeur. Nous pouvons recevoir une commission sans frais supplémentaires pour vous.",
                    specDisclaimer: "Note : Les prix, les images et les spécifications sont indicatifs et mis à jour périodiquement ; ceux affichés sur le site du vendeur au moment du paiement font foi. Les scores d'affinité sont des estimations algorithmiques à des fins illustratives et ne constituent pas une garantie de compatibilité ou un conseil professionnel.",
                    legalNotes: "FindYourLaptop ne vend aucun produit directement et ne traite pas les transactions. Toutes les marques commerciales, logos et marques déposées appartiennent à leurs propriétaires respectifs. Tout litige, problème d'expédition, retour ou réclamation de garantie doit être géré directement avec le service client du vendeur final."
                };
            case 'de':
                return {
                    shippingLabel: "Versand",
                    shippingVal: "Kostenlos",
                    availabilityLabel: "Verfügbarkeit",
                    availabilityVal: "Auf Lager",
                    deliveryLabel: "Lieferung",
                    deliveryVal: "1-3 Werktage",
                    proceedButton: `Weiter zu ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Sichere Weiterleitung zum offiziellen Partner",
                    affiliateNotice: "Durch Klicken auf den Link werden Sie zur Website des Verkäufers weitergeleitet. Wir erhalten möglicherweise eine Partnerprovision, ohne dass Ihnen zusätzliche Kosten entstehen.",
                    specDisclaimer: "Hinweis: Preise, Bilder und technische Daten sind Richtwerte und werden regelmäßig aktualisiert; maßgeblich sind die Angaben auf der Website des Händlers beim Kauf. Die Affinitätswerte sind algorithmische Schätzungen zu Illustrationszwecken und stellen keine Kompatibilitätsgarantie oder Beratung dar.",
                    legalNotes: "FindYourLaptop verkauft keine Produkte direkt und wickelt keine Transaktionen ab. Alle Marken, Logos und eingetragenen Marken sind Eigentum ihrer jeweiligen Inhaber. Reklamationen, Lieferungen, Rücksendungen oder Garantieansprüche müssen direkt mit dem Kundenservice des Händlers geklärt werden."
                };
            default:
                return {
                    shippingLabel: "Shipping",
                    shippingVal: "Free",
                    availabilityLabel: "Availability",
                    availabilityVal: "In stock",
                    deliveryLabel: "Delivery",
                    deliveryVal: "1-3 business days",
                    proceedButton: `Go to ${stores[0]?.name || 'Store'}`,
                    secureRedirect: "Secure redirection to official partner",
                    affiliateNotice: "Clicking the link redirects you to the seller's site. We may earn a commission at no extra cost to you.",
                    specDisclaimer: "Note: Prices, images, and specifications are indicative and updated periodically; those shown on the seller's website at checkout are final. Affinity scores are algorithmic estimates for illustrative purposes and do not constitute a compatibility guarantee or professional advice.",
                    legalNotes: "FindYourLaptop does not sell any products directly nor process transactions. All trademarks, logos, and registered trademarks belong to their respective owners. Any disputes, shipping issues, returns, or warranty claims must be resolved directly with the final retailer's customer support."
                };
        }
    };

    const trans = getStoreDetailsTranslations();

    const renderSingleStoreLayout = (store: typeof stores[0]) => {
        return (
            <>
                {/* Mobile Layout - Ultra compact to prevent any scrolling */}
                <div className="flex flex-col items-center md:hidden w-full">
                    {/* Store Logo and Price Side-by-Side */}
                    <div className="w-full flex items-center justify-between gap-4 mb-4 mt-1 bg-[#313244]/20 border border-[#313244]/40 p-3 rounded-2xl">
                        <div className="bg-white px-4 py-2.5 rounded-xl border border-[#313244]/20 flex items-center justify-center h-12 w-28 shrink-0">
                            {store.logoUrl ? (
                                <img
                                    src={store.logoUrl}
                                    alt={store.name}
                                    className="max-h-8 max-w-full object-contain"
                                />
                            ) : (
                                <span className="text-2xl">🛍️</span>
                            )}
                        </div>
                        <div className="text-right">
                            <span className="text-[9px] text-[#a6adc8] font-bold uppercase tracking-wider block mb-0.5">
                                {t('price')}
                            </span>
                            <span className="text-[#f9e2af] text-2xl font-extrabold">
                                €{store.price.toLocaleString()}
                            </span>
                        </div>
                    </div>

                    {/* Main Action Call to Action Button */}
                    <a
                        href={store.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full group"
                    >
                        <button
                            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] hover:from-[#b4befe] hover:to-[#cba6f7] text-[#1e1e2e] font-extrabold text-sm shadow-lg shadow-[#cba6f7]/20 transition-all duration-300 hover:scale-[1.01] hover:shadow-xl flex items-center justify-center gap-1.5 cursor-pointer border-0"
                        >
                            <span>{trans.proceedButton}</span>
                            <ExternalLink className="w-4 h-4 text-[#1e1e2e] transition-transform duration-300 group-hover:translate-x-0.5" />
                        </button>
                    </a>

                    {/* Footnote */}
                    <p className="text-[9px] text-[#585b70] text-center mt-3 leading-normal max-w-sm">
                        {trans.affiliateNotice}
                    </p>
                </div>

                {/* Desktop Layout - Re-designed 2-column view to prevent scrolling and "sidebar" appearance */}
                <div className="hidden md:flex md:flex-row md:gap-6 items-stretch w-full">
                    {/* Left Column: Branding and Price */}
                    <div className="w-[45%] flex flex-col items-center justify-center bg-[#313244]/20 border border-[#313244]/40 rounded-2xl p-5">
                        {/* Store Branding Logo Frame */}
                        <div className="bg-white px-6 py-4 rounded-xl border border-[#313244]/20 flex items-center justify-center min-h-[72px] w-full max-w-[180px] transition-transform duration-300 hover:scale-[1.03] mb-4 shadow-sm">
                            {store.logoUrl ? (
                                <img
                                    src={store.logoUrl}
                                    alt={store.name}
                                    className="max-h-10 max-w-full object-contain"
                                />
                            ) : (
                                <span className="text-3xl">🛍️</span>
                            )}
                        </div>

                        {/* Verified Trusted Badge */}
                        {store.trusted && (
                            <div className="flex items-center gap-1.5 bg-[#a6e3a1]/10 border border-[#a6e3a1]/30 text-[#a6e3a1] px-3 py-1 rounded-full text-[10px] font-bold mb-4 select-none animate-pulse">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>{t('verified')}</span>
                            </div>
                        )}

                        {/* Price Display */}
                        <div className="text-center bg-[#313244]/40 border border-[#313244]/80 rounded-xl p-3 w-full max-w-[180px]">
                            <span className="text-[9px] text-[#a6adc8] font-bold uppercase tracking-wider block mb-1">
                                {t('price')}
                            </span>
                            {store.oldPrice && store.oldPrice > store.price && (
                                <div className="flex items-center justify-center gap-2 mb-1">
                                    <span className="text-[#a6adc8] line-through text-xs">
                                        €{store.oldPrice.toLocaleString()}
                                    </span>
                                    <span className="bg-[#f38ba8]/20 text-[#f38ba8] text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-[#f38ba8]/40">
                                        -{Math.round(((store.oldPrice - store.price) / store.oldPrice) * 100)}%
                                    </span>
                                </div>
                            )}
                            <span className="text-[#f9e2af] text-2xl font-extrabold block">
                                €{store.price.toLocaleString()}
                            </span>
                        </div>
                    </div>

                    {/* Right Column: Details & Action */}
                    <div className="w-[55%] flex flex-col justify-between">
                        {/* Details Grid */}
                        <div className="grid grid-cols-2 gap-3 mb-4">
                            {/* Availability Cell */}
                            <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-xl p-3.5 flex flex-col justify-center">
                                <span className="text-[9px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 select-none">
                                    <CheckCircle2 className="w-3 h-3 text-[#a6e3a1]" />
                                    {trans.availabilityLabel}
                                </span>
                                <span className="text-[#a6e3a1] text-xs font-bold truncate">
                                    {trans.availabilityVal}
                                </span>
                            </div>

                            {/* Shipping Cell */}
                            <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-xl p-3.5 flex flex-col justify-center">
                                <span className="text-[9px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 select-none">
                                    <Truck className="w-3 h-3 text-[#cba6f7]" />
                                    {trans.shippingLabel}
                                </span>
                                <span className="text-[#cba6f7] text-xs font-bold truncate">
                                    {trans.shippingVal}
                                </span>
                            </div>

                            {/* Delivery Cell */}
                            <div className="bg-[#313244]/40 border border-[#313244]/80 rounded-xl p-3.5 flex flex-col justify-center col-span-2">
                                <span className="text-[9px] text-[#a6adc8] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 select-none">
                                    <Clock className="w-3.5 h-3.5 text-[#89b4fa]" />
                                    {trans.deliveryLabel}
                                </span>
                                <span className="text-[#89b4fa] text-xs font-bold">
                                    {trans.deliveryVal}
                                </span>
                            </div>
                        </div>

                        {/* Redirect Animation / Security Notice */}
                        <div className="w-full flex items-center justify-center gap-2 text-[10px] text-[#a6adc8] mb-4 bg-[#313244]/20 py-2 px-3 rounded-xl border border-[#313244]/40">
                            <span className="relative flex h-1.5 w-1.5 shrink-0">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#a6e3a1] opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#a6e3a1]"></span>
                            </span>
                            <span className="truncate">{trans.secureRedirect}</span>
                        </div>

                        {/* Main Action Call to Action Button */}
                        <a
                            href={store.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full group"
                        >
                            <button
                                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#cba6f7] via-[#89b4fa] to-[#b4befe] hover:from-[#b4befe] hover:to-[#cba6f7] text-[#1e1e2e] font-extrabold text-xs tracking-wider shadow-lg shadow-[#cba6f7]/20 transition-all duration-300 hover:scale-[1.01] hover:shadow-xl flex items-center justify-center gap-1.5 cursor-pointer border-0"
                            >
                                <span>{trans.proceedButton}</span>
                                <ExternalLink className="w-4 h-4 text-[#1e1e2e] transition-transform duration-300 group-hover:translate-x-0.5" />
                            </button>
                        </a>

                        {/* Footnote */}
                        <p className="text-[9px] text-[#585b70] text-center mt-3 leading-normal">
                            {trans.affiliateNotice}
                        </p>
                    </div>
                </div>
            </>
        );
    };

    const renderMultiStoreLayout = () => {
        return (
            <div className="space-y-3 mt-2">
                {stores.map((store, index) => (
                    <div
                        key={index}
                        className="bg-[#313244]/40 hover:bg-[#313244]/70 border border-[#313244] hover:border-[#45475a] rounded-2xl p-4 transition-all duration-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 group"
                    >
                        <div className="flex items-center space-x-3.5">
                            {/* Logo */}
                            <div className="bg-white p-2 rounded-xl border border-[#313244]/20 flex items-center justify-center h-11 w-24 shrink-0 shadow-xs">
                                {store.logoUrl ? (
                                    <img
                                        src={store.logoUrl}
                                        alt={store.name}
                                        className="max-h-7 max-w-full object-contain"
                                    />
                                ) : (
                                    <span className="text-xl">🛍️</span>
                                )}
                            </div>
                            
                            <div>
                                <div className="flex items-center space-x-2 mb-0.5">
                                    <h4 className="font-bold text-[#cdd6f4] text-sm">{store.name}</h4>
                                    {store.trusted && (
                                        <span className="bg-[#a6e3a1]/10 text-[#a6e3a1] px-2 py-0.5 rounded-full text-[9px] font-bold border border-[#a6e3a1]/20">
                                            {t('verified')}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 text-[10px] text-[#a6adc8]">
                                    <span className="flex items-center gap-1">
                                        <Truck className="w-3 h-3 text-[#cba6f7]" />
                                        {store.shipping === "Gratuita" ? "Free" : store.shipping}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-[#89b4fa]" />
                                        {store.deliveryTime || "1-3d"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3.5 shrink-0 pt-2.5 sm:pt-0 border-t border-[#313244]/20 sm:border-t-0">
                            <div className="text-left sm:text-right">
                                <div className="text-lg font-extrabold text-[#f9e2af]">
                                    €{store.price.toLocaleString()}
                                </div>
                            </div>
                            
                            <a
                                href={store.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0"
                            >
                                <button
                                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#cba6f7] to-[#89b4fa] hover:from-[#89b4fa] hover:to-[#cba6f7] text-[#1e1e2e] font-bold text-xs flex items-center gap-1.5 transition-all duration-300 hover:scale-[1.02] border-0 cursor-pointer"
                                >
                                    <span>{t('buy')}</span>
                                    <ExternalLink className="w-3.5 h-3.5 text-[#1e1e2e]" />
                                </button>
                            </a>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-[#11111b]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all duration-300">
            <div className={`bg-[#1e1e2e]/95 rounded-3xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-[#313244] flex flex-col transform transition-transform animate-[zoomIn_0.2s_ease-out] ${isSingle ? 'max-w-md md:max-w-2xl' : 'max-w-md'}`}>
                
                {/* Header */}
                <div className="sticky top-0 bg-[#1e1e2e]/90 backdrop-blur-sm p-5 border-b border-[#313244]/60 flex justify-between items-center rounded-t-3xl z-10">
                    <div className="flex items-center gap-2">
                        <ShoppingCart className="w-5 h-5 text-[#cba6f7]" />
                        <h3 className="text-lg font-extrabold text-[#cdd6f4] tracking-wide">
                            {isSingle ? t('buy') : t('whereToBuy')}
                        </h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl text-[#a6adc8] hover:text-[#f38ba8] hover:bg-[#313244]/50 transition-all duration-200 cursor-pointer border-0 bg-transparent"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 flex-1">
                    <p className="text-[#bac2de] mb-4 text-sm leading-relaxed">
                        {isSingle ? t('buy') : t('comparePricesFor')}{" "}
                        <strong className="text-[#cba6f7] block mt-1 text-base font-bold">
                            {laptop.Title}
                        </strong>
                    </p>

                    {/* Specs & Pricing Disclaimer */}
                    <div className="mb-6 p-3.5 bg-[#f9e2af]/10 border border-[#f9e2af]/20 rounded-2xl flex gap-2.5 items-start">
                        <span className="text-[#f9e2af] text-base leading-none select-none mt-0.5">⚠️</span>
                        <p className="text-[11px] text-[#f9e2af] leading-relaxed font-semibold">
                            {trans.specDisclaimer}
                        </p>
                    </div>

                    {isSingle ? (
                        renderSingleStoreLayout(stores[0])
                    ) : (
                        renderMultiStoreLayout()
                    )}

                    {/* General Legal Footnote */}
                    <p className="text-[9px] text-[#585b70] text-center mt-5 leading-normal">
                        {trans.legalNotes}
                    </p>
                </div>
            </div>
        </div>
    );
};
