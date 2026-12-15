import { Check, Copy, FileCode2 } from 'lucide-react';
import { useState } from 'react';
import type { GeneratedFile } from '../types/launcher';

interface CodeExplorerProps {
  files: GeneratedFile[];
  selectedPath: string;
  onSelectPath: (path: string) => void;
}

export function CodeExplorer({ files, selectedPath, onSelectPath }: CodeExplorerProps) {
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  async function handleCopy() {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      window.setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Ignorar si clipboard no está disponible en contexto no seguro
    }
  }

  return (
    <section
      id="codigo-android"
      aria-labelledby="code-heading"
      className="rounded-xl border border-[#222634] bg-[#141720] overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#222634] px-6 py-4">
        <div>
          <h2 id="code-heading" className="text-xl font-semibold text-white">
            Proyecto Android Studio Generado
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Código Kotlin, Manifest y Gradle listo para abrir en Android Studio con tu AAR del Discord Social SDK.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-2 rounded-lg border border-[#2B3144] bg-[#0E1016] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
        >
          {copiedPath === activeFile?.path ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>Copiado</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copiar archivo</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div
          role="tablist"
          aria-label="Archivos del proyecto Android"
          className="min-w-0 border-b lg:border-b-0 lg:border-r border-[#222634] bg-[#10131B] p-3 space-y-1"
        >
          {files.map((file) => {
            const isSelected = activeFile?.path === file.path;
            const fileName = file.path.split('/').pop() ?? file.path;
            const folder = file.path.split('/').slice(0, -1).join('/');

            return (
              <button
                key={file.path}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectPath(file.path)}
                className={`flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'bg-[#5865F2]/18 text-white'
                    : 'text-slate-400 hover:bg-[#191D29] hover:text-slate-200'
                }`}
              >
                <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono text-xs font-medium">{fileName}</div>
                  {folder && (
                    <div className="truncate text-[11px] text-slate-500">{folder}</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="min-w-0 w-full overflow-hidden bg-[#0B0D12]">
          {activeFile && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1D2230] px-5 py-2.5 text-xs text-slate-400">
                <span className="font-mono text-slate-300 truncate max-w-full">{activeFile.path}</span>
                <span className="truncate max-w-full">{activeFile.description}</span>
              </div>
              <pre className="max-h-[520px] w-full overflow-x-auto overflow-y-auto p-5 font-mono text-[12.5px] leading-relaxed text-slate-200">
                <code>{activeFile.content}</code>
              </pre>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
