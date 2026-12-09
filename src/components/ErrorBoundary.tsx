import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Ocurrió un error inesperado.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAF8] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5E3DD] rounded-xl p-8 space-y-4">
            <h2 className="font-editorial text-2xl font-semibold text-[#161514]">
              Algo no salió como esperábamos
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Tuvimos un inconveniente al cargar esta vista en El Closet de Juli. Puedes intentar recargar la página o volver al catálogo.
            </p>
            <div className="text-xs font-mono text-[#57534E] bg-[#F3F2EF] p-3 rounded-lg break-words">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#6B2142] text-white rounded-lg hover:bg-[#541833] transition-colors whitespace-nowrap"
            >
              Recargar tienda
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
