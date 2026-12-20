import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Loader2,
  Printer,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import { AXIS_MAP, AxisId } from '../data/clinicalData';
import { BlindspotAlert } from '../utils/clinicalRules';
import { AiAuditItem } from '../utils/aiClient';
import { NoteFormat, NoteOptions, RdmMode } from '../utils/noteBuilder';

export interface LastChangeSummary {
  label: string;
  isSafety: boolean;
}

interface RightClinicalPanelProps {
  blindspots: BlindspotAlert[];
  hasAnyInput: boolean;
  isSyntheticDemo: boolean;
  aiAuditItems: AiAuditItem[];
  aiAuditLoading: boolean;
  aiAuditError: string | null;
  onRunAiAudit: () => void;
  onDismissAiAuditError: () => void;
  onJumpToTarget: (axisId: AxisId, moduleId?: string, itemId?: string) => void;

  noteText: string;
  rdmOnlyText: string;
  noteOptions: NoteOptions;
  isNoteCustom: boolean;
  isNoteAiPolished: boolean;
  hasMapDrift: boolean;
  lastChangeSummary: LastChangeSummary | null;
  aiPolishLoading: boolean;
  aiPolishError: string | null;
  onNoteFormatChange: (fmt: NoteFormat) => void;
  onNoteOptionChange: (patch: Partial<NoteOptions>) => void;
  onNoteManualEdit: (value: string) => void;
  onResyncDeterministicNote: () => void;
  onRunAiPolish: () => void;
  onDismissAiPolishError: () => void;
}

export const RightClinicalPanel: React.FC<RightClinicalPanelProps> = ({
  blindspots,
  hasAnyInput,
  isSyntheticDemo,
  aiAuditItems,
  aiAuditLoading,
  aiAuditError,
  onRunAiAudit,
  onDismissAiAuditError,
  onJumpToTarget,
  noteText,
  rdmOnlyText,
  noteOptions,
  isNoteCustom,
  isNoteAiPolished,
  hasMapDrift,
  lastChangeSummary,
  aiPolishLoading,
  aiPolishError,
  onNoteFormatChange,
  onNoteOptionChange,
  onNoteManualEdit,
  onResyncDeterministicNote,
  onRunAiPolish,
  onDismissAiPolishError,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedRdm, setCopiedRdm] = useState(false);
  const [staleCopyConfirm, setStaleCopyConfirm] = useState(false);

  useEffect(() => {
    if (!hasMapDrift) {
      setStaleCopyConfirm(false);
    }
  }, [hasMapDrift]);

  const criticalCount = blindspots.filter((b) => b.severity === 'critical').length;
  const routineCount = blindspots.length - criticalCount;

  const executeCopy = async (textToCopy: string) => {
    if (!textToCopy.trim()) return;
    const finalPayload =
      isSyntheticDemo && !textToCopy.startsWith('[SENTETİK ÖRNEK]')
        ? `[SENTETİK ÖRNEK]\n\n${textToCopy}`
        : textToCopy;

    try {
      await navigator.clipboard.writeText(finalPayload);
      setCopied(true);
      setStaleCopyConfirm(false);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.getElementById('hbys-note-textarea') as HTMLTextAreaElement | null;
      if (ta) {
        ta.focus();
        ta.select();
        try {
          document.execCommand('copy');
          setCopied(true);
          setStaleCopyConfirm(false);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          // user can Ctrl+C manually
        }
      }
    }
  };

  const handleCopyClick = () => {
    if (!noteText.trim()) return;
    if (hasMapDrift && !staleCopyConfirm) {
      setStaleCopyConfirm(true);
      return;
    }
    void executeCopy(noteText);
  };

  const handleCopyRdmOnly = async () => {
    const rawRdm = rdmOnlyText.trim();
    if (!rawRdm) return;
    const finalPayload =
      isSyntheticDemo && !rawRdm.startsWith('[SENTETİK ÖRNEK]')
        ? `[SENTETİK ÖRNEK]\n\n${rawRdm}`
        : rawRdm;
    try {
      await navigator.clipboard.writeText(finalPayload);
      setCopiedRdm(true);
      setTimeout(() => setCopiedRdm(false), 1800);
    } catch {
      const tempTa = document.createElement('textarea');
      tempTa.value = finalPayload;
      tempTa.style.position = 'fixed';
      tempTa.style.opacity = '0';
      document.body.appendChild(tempTa);
      tempTa.focus();
      tempTa.select();
      try {
        document.execCommand('copy');
        setCopiedRdm(true);
        setTimeout(() => setCopiedRdm(false), 1800);
      } catch {
        // user can select manually
      } finally {
        document.body.removeChild(tempTa);
      }
    }
  };

  const isSafetyDrift = Boolean(lastChangeSummary?.isSafety);

  return (
    <aside className="no-print lg:sticky lg:top-[108px] lg:max-h-[calc(100vh-116px)] lg:overflow-y-auto lg:border-l lg:border-slate-200 lg:pl-5 dark:lg:border-slate-800">
      {/* 1. Açık Kalanlar (Kritikler sınırsız üstte + Olağan en fazla 6) */}
      <div className="mb-6">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-[17px] font-bold text-slate-900 dark:text-slate-100">
            Açık Kalanlar
          </h2>
          <span className="font-clinical-mono text-[12.5px] tabular-nums text-slate-500 dark:text-slate-400">
            {criticalCount > 0 ? `${criticalCount} kritik · ${routineCount}/6` : `${routineCount}/6`}
          </span>
        </div>

        {blindspots.length > 0 ? (
          <div className="space-y-2" aria-live="polite">
            {blindspots.map((alert) => {
              const cls =
                alert.severity === 'critical'
                  ? 'border-rose-300 bg-rose-50 text-[#b3142b] hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-950'
                  : alert.severity === 'warning'
                    ? 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:border-amber-700/80 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950'
                    : 'border-blue-200 bg-blue-50/75 text-[#1e3a8a] hover:bg-blue-100/80 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-950/70';

              return (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() =>
                    onJumpToTarget(alert.targetAxisId, alert.targetModuleId, alert.targetItemId)
                  }
                  className={`flex min-h-[40px] w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-[14px] leading-snug transition-colors ${cls}`}
                >
                  {alert.severity === 'critical' && (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  {alert.severity === 'warning' && (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span className={alert.severity === 'critical' ? 'font-bold' : 'font-medium'}>
                    {alert.message}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-[14px] text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            {hasAnyInput
              ? 'Mevcut işaretlerden doğan açık kural uyarısı yok.'
              : 'Belirti işaretledikçe unutulan kritik sorular burada belirir.'}
          </p>
        )}

        {/* AI Klinik Çelişki & İlaç Denetimi */}
        <div className="mt-3">
          <button
            type="button"
            onClick={onRunAiAudit}
            disabled={!hasAnyInput || aiAuditLoading}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-[13.5px] font-semibold text-slate-800 transition-colors hover:border-[#1e3a8a] hover:text-[#1e3a8a] disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300"
          >
            {aiAuditLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Stethoscope className="h-4 w-4" />
            )}
            <span>
              {aiAuditLoading ? 'Denetleniyor...' : 'Klinik Çelişki & İlaç Denetimi (AI)'}
            </span>
          </button>

          {aiAuditError && (
            <div className="mt-2 flex items-start justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
              <span>{aiAuditError}</span>
              <button
                type="button"
                onClick={onDismissAiAuditError}
                aria-label="Hata bildirimini kapat"
                className="shrink-0 opacity-75 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {aiAuditItems.length > 0 && (
            <div className="mt-2.5 space-y-2">
              <div className="text-[12px] font-semibold text-slate-600 dark:text-slate-400">
                AI Hatırlatma — Klinik doğrulama gerektirir
              </div>
              {aiAuditItems.map((item) => {
                const axisInfo = AXIS_MAP[item.targetAxisId];
                const toneCls =
                  item.severity === 'critical'
                    ? 'border-rose-300 bg-rose-50/80 dark:border-rose-800 dark:bg-rose-950/40'
                    : item.severity === 'warning'
                      ? 'border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/40'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onJumpToTarget(item.targetAxisId)}
                    className={`block w-full rounded-lg border p-2.5 text-left transition-colors hover:border-[#1e3a8a] dark:hover:border-blue-400 ${toneCls}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                      <span>{item.category}</span>
                      <span>{axisInfo ? `${axisInfo.order}. ${axisInfo.shortTitle} →` : ''}</span>
                    </div>
                    <div className="mt-0.5 text-[14px] font-bold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[13px] leading-snug text-slate-700 dark:text-slate-300">
                      {item.detail}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 2. Canlı HBYS Notu */}
      <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[17px] font-bold text-slate-900 dark:text-slate-100">
            Canlı HBYS Notu
          </h2>
          {(isNoteCustom || isNoteAiPolished) && !hasMapDrift && (
            <button
              type="button"
              onClick={onResyncDeterministicNote}
              className="inline-flex min-h-[32px] items-center gap-1 text-[12.5px] font-medium text-[#1e3a8a] underline underline-offset-2 hover:opacity-80 dark:text-blue-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Deterministik nota dön</span>
            </button>
          )}
        </div>

        {/* Format Tabs */}
        <div
          className="mb-2 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900"
          role="group"
          aria-label="Not biçimi"
        >
          {(
            [
              ['routine', 'Poliklinik Rutini'],
              ['prose', 'Akıcı HBYS'],
              ['observation', 'Sadece RDM'],
            ] as const
          ).map(([fmt, label]) => {
            const active = noteOptions.format === fmt && !isNoteAiPolished;
            return (
              <button
                key={fmt}
                type="button"
                aria-pressed={active}
                onClick={() => onNoteFormatChange(fmt)}
                className={`min-h-[36px] rounded-md px-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* RDM Density Toggle (Kısa RDM | Tam RDM) */}
        <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-900/60">
          <span className="text-[12px] font-semibold text-slate-600 dark:text-slate-300">
            RDM yoğunluğu
          </span>
          <div
            className="inline-flex rounded-md bg-slate-200/75 p-0.5 dark:bg-slate-800"
            role="group"
            aria-label="RDM yoğunluğu"
          >
            {(
              [
                ['short', 'Kısa RDM'],
                ['full', 'Tam RDM'],
              ] as const
            ).map(([mode, label]) => {
              const active = noteOptions.rdmMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onNoteOptionChange({ rdmMode: mode as RdmMode })}
                  className={`min-h-[28px] rounded px-2.5 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#1e3a8a] shadow-xs dark:bg-slate-950 dark:text-blue-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Enhanced Drift Guard Warning Banner */}
        {hasMapDrift && (
          <div
            className={`mb-2.5 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] font-semibold ${
              isSafetyDrift
                ? 'border-rose-400 bg-rose-50 text-[#b3142b] dark:border-rose-700 dark:bg-rose-950/75 dark:text-rose-100'
                : 'border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-600 dark:bg-amber-950/70 dark:text-amber-100'
            }`}
            role="alert"
          >
            <span className="min-w-0 truncate">
              {lastChangeSummary ? lastChangeSummary.label : 'Haritada yeni değişiklik var'}
            </span>
            <button
              type="button"
              onClick={onResyncDeterministicNote}
              className={`min-h-[32px] shrink-0 rounded-md px-2.5 text-[12.5px] font-bold text-white whitespace-nowrap ${
                isSafetyDrift
                  ? 'bg-[#b3142b] hover:bg-rose-800 dark:bg-rose-600'
                  : 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:text-slate-950'
              }`}
            >
              Notu güncelle
            </button>
          </div>
        )}

        {(isNoteCustom || isNoteAiPolished) && (
          <div className="mb-1.5 flex items-center justify-between text-[12px] text-slate-500 dark:text-slate-400">
            <span>
              {isNoteAiPolished
                ? 'AI ile akıcı HBYS metnine dönüştürüldü (doğrudan düzenlenebilir)'
                : 'Elle düzenlendi (harita değişiklikleri otomatik ezmez)'}
            </span>
          </div>
        )}

        <textarea
          id="hbys-note-textarea"
          value={noteText}
          onChange={(e) => onNoteManualEdit(e.target.value)}
          rows={13}
          placeholder="Belirti işaretledikçe HBYS'ye yapıştırılabilir klinik not burada anlık oluşur. Kopyalamadan önce doğrudan düzenleyebilirsiniz."
          aria-label="Canlı HBYS muayene notu"
          className="w-full resize-y rounded-lg border border-slate-300 bg-white p-3 text-[14px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />

        {/* AI Polish Button */}
        <div className="mt-2.5">
          <button
            type="button"
            onClick={onRunAiPolish}
            disabled={!hasAnyInput || aiPolishLoading}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50/80 px-3 text-[13.5px] font-semibold text-[#1e3a8a] transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200 dark:hover:bg-blue-950"
          >
            {aiPolishLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {aiPolishLoading
                ? 'HBYS metni oluşturuluyor...'
                : noteOptions.format === 'prose'
                  ? 'Akıcı HBYS Metnine Dönüştür (AI)'
                  : 'Poliklinik Rutini Notu Oluştur (AI)'}
            </span>
          </button>

          {aiPolishError && (
            <div className="mt-2 flex items-start justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
              <span>{aiPolishError}</span>
              <button
                type="button"
                onClick={onDismissAiPolishError}
                aria-label="Hata bildirimini kapat"
                className="shrink-0 opacity-75 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* 3 Compact Settings */}
        <div className="mt-3 space-y-1.5 text-[13.5px] text-slate-700 dark:text-slate-300">
          <label className="flex min-h-[32px] cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={noteOptions.includeNegatives}
              onChange={(e) => onNoteOptionChange({ includeNegatives: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-[#1e3a8a] focus:ring-[#2340c4]"
            />
            <span>Yok denenleri yaz</span>
          </label>
          <label className="flex min-h-[32px] cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={noteOptions.includeUnaskedAxes}
              onChange={(e) => onNoteOptionChange({ includeUnaskedAxes: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-[#1e3a8a] focus:ring-[#2340c4]"
            />
            <span>Sorulmayan eksenleri alta ekle</span>
          </label>
          <label className="flex min-h-[32px] cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={noteOptions.separateObservationBlock}
              onChange={(e) => onNoteOptionChange({ separateObservationBlock: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-[#1e3a8a] focus:ring-[#2340c4]"
            />
            <span>Muayene gözlemini ayrı blokta tut</span>
          </label>
        </div>

        {/* Stale-Note Single-Line Copy Confirmation */}
        {staleCopyConfirm && hasMapDrift && (
          <div
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-950 dark:border-amber-600 dark:bg-amber-950/75 dark:text-amber-100"
            role="alert"
          >
            <span className="font-semibold">Not güncel değil.</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResyncDeterministicNote();
                  setStaleCopyConfirm(false);
                }}
                className="min-h-[32px] rounded bg-[#1e3a8a] px-2.5 text-[12px] font-bold text-white hover:bg-[#2340c4] dark:bg-blue-600"
              >
                Önce güncelle
              </button>
              <button
                type="button"
                onClick={() => void executeCopy(noteText)}
                className="min-h-[32px] rounded border border-amber-600 px-2.5 text-[12px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-500 dark:text-amber-100 dark:hover:bg-amber-900"
              >
                Yine de kopyala
              </button>
              <button
                type="button"
                onClick={() => setStaleCopyConfirm(false)}
                aria-label="Kopyalama uyarısını kapat"
                className="p-1 opacity-75 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Copy & Print Buttons */}
        <div className="mt-3.5 space-y-2">
          <button
            type="button"
            onClick={handleCopyClick}
            disabled={!noteText.trim()}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-3 text-[14px] font-bold text-white transition-colors hover:bg-[#2340c4] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span className="whitespace-nowrap">{copied ? 'Kopyalandı' : 'HBYS Notunu Kopyala'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleCopyRdmOnly()}
              disabled={!rdmOnlyText.trim()}
              title={
                noteOptions.rdmMode === 'short'
                  ? 'Yalnızca Kısa Kesitsel RDM metnini panoya kopyalar'
                  : 'Yalnızca tam 11 alanlı Ruhsal Durum Muayenesi paragrafını panoya kopyalar'
              }
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50/75 px-3 text-[13.5px] font-semibold text-teal-900 transition-colors hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200 dark:hover:bg-teal-950"
            >
              {copiedRdm ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
              <span className="whitespace-nowrap">
                {copiedRdm ? 'RDM Kopyalandı' : 'Yalnız RDM Kopyala'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              disabled={!noteText.trim()}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-[13.5px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Printer className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Yazdır / PDF</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
