import { User } from 'firebase/auth';
import { LogOut, Package, Ruler, X } from 'lucide-react';
import { FitProfile, formatCOP, OrderRecord } from '../types';

interface AccountDrawerProps {
  open: boolean;
  user: User | null;
  fitProfile: FitProfile | null;
  orders: OrderRecord[];
  myListingsCount: number;
  onClose: () => void;
  onGoToSizing: () => void;
  onGoToSell: () => void;
  onSignOut: () => void;
}

export function AccountDrawer({
  open,
  user,
  fitProfile,
  orders,
  myListingsCount,
  onClose,
  onGoToSizing,
  onGoToSell,
  onSignOut,
}: AccountDrawerProps) {
  if (!open || !user) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#161514]/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Mi cuenta"
    >
      <div className="w-full max-w-md bg-[#FAFAF8] h-full flex flex-col border-l border-[#E5E3DD] shadow-2xl">
        <div className="px-6 py-5 bg-white border-b border-[#E5E3DD] flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="font-editorial text-xl font-semibold text-[#161514] truncate">
              {user.displayName || 'Mi Cuenta'}
            </h2>
            <p className="text-xs text-[#57534E] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar cuenta"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#57534E] hover:text-[#161514] hover:bg-[#F3F2EF]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Resumen de perfil de talla */}
          <div className="bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#161514]">
                <Ruler className="w-4 h-4 text-[#6B2142]" />
                <span>Perfil de Talla</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToSizing();
                }}
                className="text-xs font-semibold text-[#6B2142] underline underline-offset-4"
              >
                {fitProfile ? 'Editar' : 'Configurar'}
              </button>
            </div>
            {fitProfile ? (
              <p className="text-xs text-[#57534E] tabular-nums">
                Talla habitual {fitProfile.usualSize} · Busto {fitProfile.bustCm} cm · Cintura {fitProfile.waistCm} cm · Cadera {fitProfile.hipsCm} cm
              </p>
            ) : (
              <p className="text-xs text-[#57534E]">
                Aún no has guardado tus medidas para recomendaciones personalizadas.
              </p>
            )}
          </div>

          {/* Resumen de ventas */}
          <div className="bg-white border border-[#E5E3DD] rounded-xl p-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#161514]">Mi Clóset en Venta</p>
              <p className="text-xs text-[#57534E] tabular-nums">
                {myListingsCount} prenda{myListingsCount === 1 ? '' : 's'} publicada{myListingsCount === 1 ? '' : 's'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToSell();
              }}
              className="text-xs font-semibold text-[#6B2142] underline underline-offset-4"
            >
              Gestionar
            </button>
          </div>

          {/* Historial de pedidos */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#161514]">
              <Package className="w-4 h-4 text-[#6B2142]" />
              <span>Mis Pedidos ({orders.length})</span>
            </div>

            {orders.length === 0 ? (
              <div className="bg-white border border-[#E5E3DD] rounded-xl p-5 text-xs text-[#57534E]">
                Todavía no tienes pedidos registrados en tu cuenta.
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-[#E5E3DD] rounded-xl p-4 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-medium text-[#161514]">
                        #{order.id.toUpperCase()}
                      </span>
                      <span className="text-[#166534] font-medium">
                        {order.status === 'confirmed'
                          ? 'Confirmado · En preparación'
                          : order.status === 'shipped'
                            ? 'En camino'
                            : 'Entregado'}
                      </span>
                    </div>
                    <p className="text-[#161514] line-clamp-2">
                      {order.itemTitles.join(', ')}
                    </p>
                    <div className="flex items-center justify-between text-[#57534E] pt-1 border-t border-[#E5E3DD] tabular-nums">
                      <span>{order.shippingCity}</span>
                      <span className="font-semibold text-[#161514]">
                        {formatCOP(order.total)} COP
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-6 bg-white border-t border-[#E5E3DD]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full py-2.5 px-4 text-xs font-semibold text-[#57534E] hover:text-[#161514] border border-[#E5E3DD] rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </div>
  );
}
