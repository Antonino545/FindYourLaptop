import React from "react";
import Navbar from "./Navbar";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";

const TermsAndCopyright: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-[#1e1e2e] flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center">
        <div className="bg-[#313244] rounded-xl shadow-lg p-8 w-full max-w-2xl mx-auto">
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
            effettuate tramite i link di affiliazione presenti. L'utente non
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
            L'uso dei nomi "Amazon", "Euronics" e "Acer" è solo a scopo
            informativo e non implica alcuna affiliazione diretta.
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
            informativa e verrà richiesto il consenso esplicito dell'utente.
            <br />
            <br />
            Per domande sulla privacy o richieste relative ai dati personali,
            puoi contattare il titolare del trattamento all'indirizzo:
            incorvaiaantonino54@gmail.com
          </p>
          <div className="flex justify-center">
            <Button
              variant="default"
              size="lg"
              onClick={() => navigate("/")}
            >
              Torna indietro
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsAndCopyright;
