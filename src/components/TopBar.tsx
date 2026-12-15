import { Download } from 'lucide-react';

interface TopBarProps {
  onDownloadZip: () => void;
  isExporting: boolean;
  canExport: boolean;
}

export function TopBar({ onDownloadZip, isExporting, canExport }: TopBarProps) {
  return (
    <header className="border-b border-[#222634] bg-[#0D0F14]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 md:gap-8 px-4 sm:px-6 py-4">
        <a
          href="#configurador"
          className="text-base sm:text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5865F2]"
        >
          BO2 Launcher Studio
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
        >
          <a
            href="#configurador"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Configurador
          </a>
          <a
            href="#vista-previa"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Vista Previa
          </a>
          <a
            href="#codigo-android"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Código Android
          </a>
          <a
            href="#guia-sdk"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Guía SDK
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isExporting || !canExport}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-[#5865F2] px-3 py-2 sm:px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#4752C4] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
            {isExporting ? (
              <span>Empaquetando...</span>
            ) : (
              <>
                <span className="sm:hidden">Descargar .zip</span>
                <span className="hidden sm:inline">Descargar Proyecto .zip</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
