import React from 'react';
import { Label } from '../components/Label';

export function Info() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-6 md:px-10 md:py-10">
        <div className="mb-10" style={{ borderBottom: '1px solid #E6E2DD', paddingBottom: '1.5rem' }}>
          <Label className="block mb-2">OVER DEZE APP</Label>
          <h1 className="text-2xl font-bold uppercase tracking-wide font-montserrat" style={{ color: '#222222' }}>Info</h1>
        </div>

        <article className="space-y-10">
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wide font-montserrat mb-4" style={{ color: '#222222' }}>
              Eiwit in de zwangerschap
            </h2>
            <p className="text-sm font-montserrat leading-relaxed mb-3" style={{ color: '#222222' }}>
              Eiwit is een van de belangrijkste voedingsstoffen tijdens de zwangerschap en borstvoeding.
              Het is essentieel voor de groei van de baby, de aanmaak van moedermelk en jouw eigen herstel.
            </p>
            <p className="text-sm font-playfair italic leading-relaxed mb-3" style={{ color: '#8C8782' }}>
              "Eiwit vormt de bouwstenen van elk celweefsel in het lichaam van je kind — van spieren tot
              organen en het brein."
            </p>
            <h3 className="text-[10px] tracking-widest uppercase font-montserrat mb-2" style={{ color: '#8C8782' }}>RICHTLIJNEN</h3>
            <ul className="text-sm font-montserrat space-y-1" style={{ color: '#222222' }}>
              <li>• <strong>Trimester 1:</strong> ±1,2 g eiwit per kg lichaamsgewicht per dag</li>
              <li>• <strong>Trimester 2 & 3:</strong> ±1,5 g per kg per dag</li>
              <li>• <strong>Borstvoeding:</strong> ±1,9 g per kg per dag</li>
            </ul>
            <p className="text-xs font-montserrat mt-3" style={{ color: '#8C8782' }}>
              Raadpleeg altijd je verloskundige of diëtiste voor persoonlijk advies.
            </p>
          </section>

          <section style={{ borderTop: '1px solid #E6E2DD', paddingTop: '2rem' }}>
            <h2 className="text-sm font-bold uppercase tracking-wide font-montserrat mb-4" style={{ color: '#222222' }}>
              Hoe dit boek werkt
            </h2>
            <div className="space-y-3 text-sm font-montserrat" style={{ color: '#222222' }}>
              <p><strong>Recepten toevoegen:</strong> Klik op "Nieuw recept" in een receptenoverzicht. Koppel ingrediënten
              aan producten uit de database — de voedingswaarden worden dan automatisch berekend. Je kunt ook
              handmatig een eiwitwaarde invullen als je het product niet in de database hebt staan.</p>
              <p><strong>Foto's:</strong> Klik op het fotovlak in het formulier om een afbeelding te kiezen.
              De foto wordt verkleind en in de database opgeslagen, en zit dus ook in je back-up.</p>
              <p><strong>Dagplanner:</strong> Plan je maaltijden per dag en volg je eiwitinname in één oogopslag.
              Stel je gewicht en fase in bij Instellingen om een persoonlijk dagdoel te krijgen.</p>
              <p><strong>Back-up:</strong> Exporteer regelmatig een back-up via Instellingen. Zo zijn je recepten
              altijd veilig, ook bij een nieuwe installatie.</p>
            </div>
          </section>

          <section style={{ borderTop: '1px solid #E6E2DD', paddingTop: '2rem' }}>
            <h2 className="text-sm font-bold uppercase tracking-wide font-montserrat mb-4" style={{ color: '#222222' }}>
              Zwangerschapsveiligheid
            </h2>
            <p className="text-sm font-montserrat leading-relaxed" style={{ color: '#222222' }}>
              Bij ingrediënten die zwangerschapsopmerkingen hebben — zoals bepaalde vissoorten, rauw vlees
              of zachte kazen — verschijnt er een kleine waarschuwing in de ingrediëntenlijst.
              Deze informatie is terug te vinden in de productendatabase en kan door jou worden bijgehouden.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
