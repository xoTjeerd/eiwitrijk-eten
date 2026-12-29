# Uitleg voor Claude

Eiwitrijk Eten: een receptenapp voor één persoon. React, TypeScript, Vite en Tailwind. Antwoord in het Nederlands, in gewone taal; de gebruiker is geen programmeur.

## Regels
- **Deze code is openbaar.** Zet er nooit recepten, foto's, back-ups, e-mailadressen, gewicht of wachtwoorden in. Een recept toevoegen doet de gebruiker in de app zelf.
- Zet nooit een `service_role`- of `secret`-sleutel van Supabase in de code. De sleutel in `src/config.ts` is de openbare en mag blijven.
- Verander niets aan `server/kookboek.sql` of de databaseregels zonder dat Tjeerd (xoTjeerd) dat uitvoert. De database wordt gedeeld met een andere app.
- Laat `storageKey` in `src/data/sync.ts` staan: een andere app op hetzelfde webadres gebruikt dezelfde Supabase.
- De indeling van de back-up (`maakBackup`, `zetBackupTerug`) moet oude back-ups blijven lezen.

## Opbouw
- `src/data/opslag.ts`: alle gegevens, op het toestel (IndexedDB) en in de wachtrij om te versturen
- `src/data/sync.ts`: inloggen en gelijk houden met Supabase
- `src/hooks/`: lezen en opslaan van recepten, producten en instellingen
- `src/pages/` en `src/components/`: de schermen
- `src/utils/schaalIngredient.ts`: hoeveelheden omrekenen naar een ander aantal porties

Stijl: Montserrat, Playfair Display voor tips, kleuren #222222, #8C8782, #E6E2DD en #F2EFEB. De app wordt vooral op een iPhone gebruikt: test op 375 px breed.

## Werken
- `npm install`, `npm run dev` om te bekijken, `npm run build` als controle. Er moet een foutloze build zijn voordat je iets naar `main` stuurt.
- Een push naar `main` zet de app online via GitHub Actions. Vertel de gebruiker dat dit een paar minuten duurt en dat de app dicht en weer open moet.
- Maak kleine commits met een duidelijke Nederlandse omschrijving, zodat terugzetten makkelijk is.
