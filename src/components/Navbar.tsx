import { User } from 'firebase/auth';
import { ActiveTab } from '../types';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  bagCount: number;
  onOpenBag: () => void;
  user: User | null;
  onSignIn: () => void;
  onOpenAccount: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  bagCount,
  onOpenBag,
  user,
  onSignIn,
  onOpenAccount,
}: NavbarProps) {
  const firstName = user?.displayName?.split(' ')[0] || 'Mi Cuenta';

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'shop', label: 'Tienda' },
    { id: 'community', label: 'Comunidad' },
    { id: 'sizing', label: 'Mi Talla' },
    { id: 'sell', label: 'Vender' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAF8]/95 backdrop-blur-sm border-b border-[#E5E3DD]">
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zona 1: Marca editorial en una sola línea */}
        <button
          type="button"
          onClick={() => onSelectTab('shop')}
          className="font-editorial italic text-xl md:text-2xl font-semibold tracking-tight text-[#161514] hover:text-[#6B2142] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2142] rounded"
        >
          El Closet de Juli
        </button>

        {/* Zona 2: 5 enlaces limpios de una sola línea */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2142] ${
                  isActive
                    ? 'text-[#161514] border-[#6B2142]'
                    : 'text-[#57534E] border-transparent hover:text-[#161514] hover:border-[#161514]/25'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenBag}
            className="py-1 text-[#57534E] hover:text-[#161514] border-b-2 border-transparent hover:border-[#161514]/25 transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2142]"
          >
            {bagCount > 0 ? `Bolsa (${bagCount})` : 'Bolsa'}
          </button>
        </nav>

        {/* Zona 3: 1 acción principal */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#161514] hover:bg-[#6B2142] rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[140px] truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#6B2142]"
            >
              {firstName}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#6B2142] hover:bg-[#541833] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#6B2142]"
            >
              Ingresar
            </button>
          )}
        </div>
      </div>

      {/* Navegación móvil compacta (mantiene la altura total sticky bajo el 15%) */}
      <nav
        aria-label="Navegación móvil"
        className="flex md:hidden items-center justify-between px-4 py-2 border-t border-[#E5E3DD]/70 text-xs font-medium overflow-x-auto gap-4"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`py-1 whitespace-nowrap shrink-0 ${
                isActive ? 'text-[#6B2142] font-semibold' : 'text-[#57534E]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenBag}
          className="py-1 text-[#161514] font-semibold whitespace-nowrap shrink-0 tabular-nums"
        >
          {bagCount > 0 ? `Bolsa (${bagCount})` : 'Bolsa'}
        </button>
      </nav>
    </header>
  );
}
