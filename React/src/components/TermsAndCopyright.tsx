import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface TermsAndCopyrightModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const TermsAndCopyrightModal: React.FC<TermsAndCopyrightModalProps> = ({
                                                                           isOpen,
                                                                           onClose,
                                                                       }) => {
    useNavigate();
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: "rgba(0,0,0,0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000,
            }}
        >
            <div
                className="bg-[#313244] rounded-xl shadow-lg p-8 w-full max-w-2xl mx-auto relative"
                style={{ maxHeight: "80vh", overflowY: "auto" }}
            >
                <button
                    onClick={onClose}
                    style={{ position: "absolute", top: 16, right: 16 }}
                    className="text-[#cba6f7] text-lg font-bold"
                    aria-label="Chiudi"
                >
                    ×
                </button>

                <h1 className="text-3xl font-bold text-[#cba6f7] mb-6 text-center">
                    Termini di Servizio e Copyright
                </h1>

                <h2 className="text-xl font-semibold text-[#cdd6f4] mt-4 mb-2">
                    Origine dei Dati
                </h2>
                <p className="text-[#cdd6f4] mb-4">
                    I dati e le informazioni presenti su questo sito sono recuperati
                    tramite la piattaforma AWIN dai siti di Amazon, Euronics e Acer
                    Italia. Il sito non è affiliato direttamente con questi marchi, ma
                    partecipa ai loro programmi di affiliazione tramite AWIN.
                </p>

                <h2 className="text-xl font-semibold text-[#cdd6f4] mt-4 mb-2">
                    Copyright
                </h2>
                <p className="text-[#cdd6f4] mb-4">
                    Tutti i contenuti originali, la grafica e il codice sorgente di
                    questo sito sono di proprietà esclusiva di Antonino Incorvaia. È
                    vietata la riproduzione, distribuzione o modifica senza
                    autorizzazione scritta.
                </p>

                <h2 className="text-xl font-semibold text-[#cdd6f4] mt-4 mb-2">
                    Commissioni e Affiliazione
                </h2>
                <p className="text-[#cdd6f4] mb-4">
                    Questo sito potrebbe ottenere una percentuale sulle vendite
                    effettuate tramite i link di affiliazione presenti. L&apos;utente non
                    sostiene costi aggiuntivi e il prezzo rimane invariato.
                </p>

                <h2 className="text-xl font-semibold text-[#cdd6f4] mt-4 mb-2">
                    Responsabilità
                </h2>
                <p className="text-[#cdd6f4] mb-4">
                    Il sito non garantisce la completezza, accuratezza o aggiornamento
                    dei dati recuperati da fonti esterne. Eventuali errori, variazioni
                    di prezzo o disponibilità sono responsabilità dei siti di origine
                    (Amazon, Euronics, Acer Italia).
                </p>

                <h2 className="text-xl font-semibold text-[#cdd6f4] mt-4 mb-2">
                    Marchi Registrati
                </h2>
                <p className="text-[#cdd6f4] mb-4">
                    Tutti i marchi citati appartengono ai rispettivi proprietari.
                    L&apos;uso dei nomi &quot;Amazon&quot;, &quot;Euronics&quot; e
                    &quot;Acer&quot; è solo a scopo informativo e non implica alcuna
                    affiliazione diretta.
                </p>

                <h2 className="text-xl font-semibold text-[#cdd6f4] mt-4 mb-2">
                    Legge Applicabile
                </h2>
                <p className="text-[#cdd6f4] mb-4">
                    Il sito opera nel rispetto della normativa italiana ed europea in
                    materia di copyright, privacy e commercio elettronico.
                </p>

                <h2 className="text-xl font-semibold text-[#cdd6f4] mt-4 mb-2">
                    Privacy e Cookie Policy
                </h2>
                <p className="text-[#cdd6f4] mb-4">
                    Questo sito rispetta la normativa italiana ed europea sulla privacy
                    (GDPR). Non raccogliamo dati personali degli utenti, né salviamo
                    informazioni identificative. Non utilizziamo cookie di profilazione o
                    tracciamento. Eventuali cookie tecnici sono usati solo per il
                    corretto funzionamento del sito e non raccolgono dati personali.
                    <br />
                    <br />
                    Se in futuro verranno implementate funzionalità che prevedono la
                    raccolta di dati personali (ad esempio moduli di contatto,
                    newsletter, registrazione utenti), verrà aggiornata la presente
                    informativa e verrà richiesto il consenso esplicito dell&apos;utente.
                    <br />
                    <br />
                    Per domande sulla privacy o richieste relative ai dati personali,
                    puoi contattare il titolare del trattamento all&apos;indirizzo:
                    incorvaiaantonino54@gmail.com
                </p>

                <div className="flex justify-center mt-6">
                    <Button
                        variant="default"
                        size="lg"
                        onClick={ onClose}
                    >
                        Torna alla Home
                    </Button>
                </div>

                <p className="text-[#cdd6f4] text-sm mt-6 text-center">
                    Ultimo aggiornamento: 1 Ottobre 2024
                </p>
            </div>
        </div>
    );
};

export default TermsAndCopyrightModal;
