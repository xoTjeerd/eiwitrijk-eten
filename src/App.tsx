import React, { useEffect, useState } from 'react';
import { Onderbalk, Sidebar, Pagina } from './components/Sidebar';
import { ReceptenLijst } from './pages/ReceptenLijst';
import { ReceptPagina } from './pages/ReceptPagina';
import { ReceptFormulier } from './pages/ReceptFormulier';
import { ProductenDatabase } from './pages/ProductenDatabase';
import { Dagplanner } from './pages/Dagplanner';
import { Instellingen } from './pages/Instellingen';
import { Login } from './pages/Login';
import { useSync } from './data/sync';
import { Info } from './pages/Info';

type Scherm =
  | { type: 'lijst'; categorie: string }
  | { type: 'recept'; id: number }
  | { type: 'formulier'; id?: number }
  | { type: 'producten' }
  | { type: 'dagplanner' }
  | { type: 'instellingen' }
  | { type: 'info' };

const CATEGORIE_PAGINAS: Pagina[] = ['Ontbijt', 'Lunch', 'Avondeten', 'Weekend prep', 'Tussendoor'];

function paginaVoorScherm(scherm: Scherm, laatsteCategorie: string): Pagina {
  if (scherm.type === 'lijst') return scherm.categorie as Pagina || 'alle-recepten';
  if (scherm.type === 'recept' || scherm.type === 'formulier') return laatsteCategorie as Pagina;
  return scherm.type as Pagina;
}

export default function App() {
  return useSync().ingelogd ? <Kookboek /> : <Login />;
}

function Kookboek() {
  const [scherm, toonScherm] = useState<Scherm>(() => history.state?.scherm ?? { type: 'lijst', categorie: 'alle-recepten' });
  // elk scherm komt in de geschiedenis, zodat terugvegen op de telefoon werkt
  const setScherm = (s: Scherm, vervang = false) => {
    history[vervang ? 'replaceState' : 'pushState']({ scherm: s }, '');
    toonScherm(s);
  };
  useEffect(() => {
    if (!history.state?.scherm) history.replaceState({ scherm }, '');
    const terug = (e: PopStateEvent) => { if (e.state?.scherm) toonScherm(e.state.scherm); };
    addEventListener('popstate', terug);
    return () => removeEventListener('popstate', terug);
  }, []);
  const [laatsteCategorie, setLaatsteCategorie] = useState('alle-recepten');

  const navigeer = (pagina: Pagina) => {
    if (pagina === 'dagplanner') setScherm({ type: 'dagplanner' });
    else if (pagina === 'producten') setScherm({ type: 'producten' });
    else if (pagina === 'instellingen') setScherm({ type: 'instellingen' });
    else if (pagina === 'info') setScherm({ type: 'info' });
    else {
      setLaatsteCategorie(pagina);
      setScherm({ type: 'lijst', categorie: pagina });
    }
  };

  const terugNaarLijst = () => setScherm({ type: 'lijst', categorie: laatsteCategorie });

  const actievePagina = paginaVoorScherm(scherm, laatsteCategorie);

  return (
    <div className="flex flex-col md:flex-row h-dvh overflow-hidden" style={{ backgroundColor: '#FFFFFF' }}>
      <Sidebar actievePagina={actievePagina} onNavigeer={navigeer} />

      <main className="flex-1 min-h-0 flex overflow-hidden">
        {scherm.type === 'lijst' && (
          <ReceptenLijst
            key={scherm.categorie}
            categorie={scherm.categorie}
            onReceptKlik={id => setScherm({ type: 'recept', id })}
            onNieuwRecept={() => setScherm({ type: 'formulier' })}
            onCategorie={c => navigeer(c as Pagina)}
          />
        )}
        {scherm.type === 'recept' && (
          <ReceptPagina
            key={scherm.id}
            receptId={scherm.id}
            onTerug={terugNaarLijst}
            onBewerk={id => setScherm({ type: 'formulier', id })}
          />
        )}
        {scherm.type === 'formulier' && (
          <ReceptFormulier
            receptId={scherm.id}
            onOpgeslagen={id => setScherm({ type: 'recept', id }, true)}
            onAnnuleer={() =>
              scherm.id
                ? setScherm({ type: 'recept', id: scherm.id })
                : terugNaarLijst()
            }
          />
        )}
        {scherm.type === 'producten' && <ProductenDatabase />}
        {scherm.type === 'dagplanner' && <Dagplanner />}
        {scherm.type === 'instellingen' && <Instellingen onInfo={() => setScherm({ type: 'info' })} />}
        {scherm.type === 'info' && <Info />}
      </main>
      <Onderbalk actievePagina={actievePagina} onNavigeer={navigeer} />
    </div>
  );
}
