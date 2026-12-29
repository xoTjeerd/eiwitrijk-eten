import React from 'react';
import { BookOpen, Star, UtensilsCrossed, Sun, Coffee, Moon, ShoppingBag, Calendar, Settings, Database, Info } from 'lucide-react';

export type Pagina =
  | 'alle-recepten'
  | 'favorieten'
  | 'Ontbijt'
  | 'Lunch'
  | 'Avondeten'
  | 'Weekend prep'
  | 'Tussendoor'
  | 'dagplanner'
  | 'producten'
  | 'instellingen'
  | 'info';

interface SidebarProps {
  actievePagina: Pagina;
  onNavigeer: (pagina: Pagina) => void;
}

const navItems: { label: string; pagina: Pagina; icoon: React.ReactNode; sectie?: string }[] = [
  { label: 'Alle recepten', pagina: 'alle-recepten', icoon: <BookOpen size={16} />, sectie: 'RECEPTEN' },
  { label: 'Favorieten', pagina: 'favorieten', icoon: <Star size={16} /> },
  { label: 'Ontbijt', pagina: 'Ontbijt', icoon: <Sun size={16} />, sectie: 'CATEGORIEËN' },
  { label: 'Lunch', pagina: 'Lunch', icoon: <Coffee size={16} /> },
  { label: 'Avondeten', pagina: 'Avondeten', icoon: <Moon size={16} /> },
  { label: 'Weekend prep', pagina: 'Weekend prep', icoon: <ShoppingBag size={16} /> },
  { label: 'Tussendoor', pagina: 'Tussendoor', icoon: <UtensilsCrossed size={16} /> },
  { label: 'Dagplanner', pagina: 'dagplanner', icoon: <Calendar size={16} />, sectie: 'MEER' },
  { label: 'Producten', pagina: 'producten', icoon: <Database size={16} /> },
  { label: 'Instellingen', pagina: 'instellingen', icoon: <Settings size={16} /> },
  { label: 'Info', pagina: 'info', icoon: <Info size={16} /> },
];

export function Sidebar({ actievePagina, onNavigeer }: SidebarProps) {
  return (
    <aside
      className="hidden md:block w-52 flex-shrink-0 h-full overflow-y-auto py-8 px-5"
      style={{ borderRight: '1px solid #E6E2DD' }}
    >
      <div className="mb-8">
        <h1 className="text-xs font-bold uppercase tracking-widest font-montserrat" style={{ color: '#222222' }}>
          Eiwitrijk<br />Eten
        </h1>
      </div>

      <nav className="space-y-0.5">
        {navItems.map((item) => (
          <React.Fragment key={item.pagina}>
            {item.sectie && (
              <p className="text-[9px] tracking-widest uppercase font-montserrat pt-5 pb-1.5" style={{ color: '#8C8782' }}>
                {item.sectie}
              </p>
            )}
            <button
              onClick={() => onNavigeer(item.pagina)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded text-xs font-montserrat transition-all ${
                actievePagina === item.pagina
                  ? 'font-semibold'
                  : 'font-normal hover:opacity-70'
              }`}
              style={{
                color: actievePagina === item.pagina ? '#222222' : '#8C8782',
                backgroundColor: actievePagina === item.pagina ? '#F2EFEB' : 'transparent',
              }}
            >
              {item.icoon}
              {item.label}
            </button>
          </React.Fragment>
        ))}
      </nav>
    </aside>
  );
}

const onderItems: { label: string; pagina: Pagina; icoon: React.ReactNode }[] = [
  { label: 'Recepten', pagina: 'alle-recepten', icoon: <BookOpen size={20} /> },
  { label: 'Favorieten', pagina: 'favorieten', icoon: <Star size={20} /> },
  { label: 'Planner', pagina: 'dagplanner', icoon: <Calendar size={20} /> },
  { label: 'Producten', pagina: 'producten', icoon: <Database size={20} /> },
  { label: 'Instellingen', pagina: 'instellingen', icoon: <Settings size={20} /> },
];

// Navigatie op de telefoon
export function Onderbalk({ actievePagina, onNavigeer }: SidebarProps) {
  const hoofd = ['favorieten', 'dagplanner', 'producten', 'instellingen', 'info'].includes(actievePagina)
    ? (actievePagina === 'info' ? 'instellingen' : actievePagina) : 'alle-recepten';
  return (
    <nav aria-label="Menu" className="md:hidden flex flex-shrink-0 bg-white" style={{ borderTop: '1px solid #E6E2DD', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {onderItems.map(i => (
        <button key={i.pagina} onClick={() => onNavigeer(i.pagina)} aria-current={hoofd === i.pagina ? 'page' : undefined}
          className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] font-montserrat ${hoofd === i.pagina ? 'font-semibold' : ''}`}
          style={{ color: hoofd === i.pagina ? '#222222' : '#8C8782' }}>
          {i.icoon}{i.label}
        </button>
      ))}
    </nav>
  );
}
