import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type {
  AppBackupData,
  WorkoutRoutine,
  WorkoutSession,
} from '../types/workout';
import {
  downloadBackupJson,
  formatBytes,
  getStorageUsageBytes,
  parseAndValidateBackup,
} from '../lib/storage';

interface BackupModalProps {
  isOpen: boolean;
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  lastBackupAt: string | null;
  onClose: () => void;
  onExportDone: (isoTimestamp: string) => void;
  onImportBackup: (data: AppBackupData) => void;
  onRestoreSeedRoutines: () => void;
  onClearAllData: () => void;
}

export function BackupModal({
  isOpen,
  routines,
  sessions,
  lastBackupAt,
  onClose,
  onExportDone,
  onImportBackup,
  onRestoreSeedRoutines,
  onClearAllData,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importPreview, setImportPreview] = useState<AppBackupData | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  if (!isOpen) return null;

  const storageBytes = getStorageUsageBytes();

  const handleExport = () => {
    const exportedAt = downloadBackupJson(routines, sessions);
    onExportDone(exportedAt);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportPreview(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseAndValidateBackup(text);
      if (!result.ok) {
        setImportError(result.error);
      } else {
        setImportPreview(result.data);
      }
    } catch {
      setImportError('Não foi possível ler o arquivo selecionado.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = () => {
    if (!importPreview) return;
    onImportBackup(importPreview);
    setImportPreview(null);
    onClose();
  };

  const formatBackupDate = (iso: string | null) => {
    if (!iso) return 'Nunca exportado';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Data desconhecida';
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Backup e dados"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-950 p-5 sm:rounded-3xl">
        <div className="flex items-center justify-between gap-2 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-emerald-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-50">Backup & Dados</h2>
              <p className="text-xs text-zinc-400">
                Armazenamento 100% local no dispositivo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 active:bg-zinc-800 touch-manipulation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-3.5 text-center">
            <div>
              <p className="text-lg font-bold tabular-nums text-zinc-50">
                {routines.length}
              </p>
              <p className="text-[11px] text-zinc-400">Fichas</p>
            </div>
            <div>
              <p className="text-lg font-bold tabular-nums text-zinc-50">
                {sessions.length}
              </p>
              <p className="text-[11px] text-zinc-400">Treinos</p>
            </div>
            <div>
              <p className="text-lg font-bold tabular-nums text-zinc-50">
                {formatBytes(storageBytes)}
              </p>
              <p className="text-[11px] text-zinc-400">Uso local</p>
            </div>
          </div>

          <p className="text-xs text-zinc-400">
            Último backup:{' '}
            <span className="font-medium text-zinc-200">
              {formatBackupDate(lastBackupAt)}
            </span>
          </p>

          {/* Export / Import buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 active:bg-emerald-400 touch-manipulation"
            >
              <Download className="h-5 w-5" />
              Exportar Dados (JSON)
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-100 active:bg-zinc-800 touch-manipulation"
            >
              <Upload className="h-5 w-5 text-emerald-400" />
              Importar Dados (JSON)
            </button>
          </div>

          {importError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{importError}</span>
            </div>
          )}

          {importPreview && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div className="text-sm text-zinc-100">
                  <p className="font-semibold">Backup válido encontrado</p>
                  <p className="mt-0.5 text-xs text-zinc-300">
                    {importPreview.routines.length} fichas e{' '}
                    {importPreview.sessions.length} treinos serão restaurados,
                    substituindo os dados atuais.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setImportPreview(null)}
                  className="min-h-11 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 text-sm font-medium text-zinc-300 touch-manipulation"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  className="min-h-11 flex-1 rounded-xl bg-emerald-500 text-sm font-bold text-zinc-950 active:bg-emerald-400 touch-manipulation"
                >
                  Restaurar Backup
                </button>
              </div>
            </div>
          )}

          {/* Utility / Danger actions */}
          <div className="space-y-2 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={() => {
                onRestoreSeedRoutines();
                onClose();
              }}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-300 active:bg-zinc-800 touch-manipulation"
            >
              <RotateCcw className="h-4 w-4" />
              Restaurar treino oficial (ABC)
            </button>

            {!confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-500/25 bg-red-500/5 px-3 text-xs font-medium text-red-300 active:bg-red-500/15 touch-manipulation"
              >
                <Trash2 className="h-4 w-4" />
                Apagar todos os dados
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3">
                <p className="text-center text-xs text-red-200">
                  Isso apaga todas as fichas, histórico e treino em andamento.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="min-h-10 flex-1 rounded-lg border border-zinc-700 bg-zinc-900 text-xs font-medium text-zinc-200 touch-manipulation"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClearAll(false);
                      onClose();
                    }}
                    className="min-h-10 flex-1 rounded-lg bg-red-500 text-xs font-bold text-zinc-950 touch-manipulation"
                  >
                    Apagar tudo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
