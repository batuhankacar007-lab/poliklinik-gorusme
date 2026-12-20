import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mic,
  MicOff,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CLINICAL_AXES,
  COMPLAINT_GATES,
  ITEM_INDEX,
  MarkStatus,
} from '../data/clinicalData';
import {
  ExtractResult,
  ExtractedChoice,
  ExtractedMark,
  ExtractedText,
} from '../utils/aiClient';

interface QuickExtractBarProps {
  encounterId: string;
  existingMarks: Record<string, MarkStatus>;
  existingChoices: Record<string, string>;
  existingTexts: Record<string, string>;
  existingRestRdmNormal: boolean;
  onRequestExtract: (freeText: string) => Promise<ExtractResult | null>;
  onConfirmSuggestions: (approved: {
    marks: ExtractedMark[];
    choices: ExtractedChoice[];
    texts: ExtractedText[];
    restRdmNormal?: boolean;
  }) => { appliedCount: number; skippedExisting: number };
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const CHOICE_LABEL_MAP: Record<string, string> = {};
const TEXT_LABEL_MAP: Record<string, string> = {};
for (const axis of CLINICAL_AXES) {
  for (const cf of axis.choiceFields ?? []) CHOICE_LABEL_MAP[cf.id] = cf.label;
  for (const tf of axis.textFields ?? []) TEXT_LABEL_MAP[tf.id] = tf.label;
  for (const g of axis.groups) {
    for (const cf of g.choiceFields ?? []) CHOICE_LABEL_MAP[cf.id] = cf.label;
    for (const tf of g.textFields ?? []) TEXT_LABEL_MAP[tf.id] = tf.label;
  }
  for (const m of axis.modules) {
    for (const cf of m.choiceFields ?? []) CHOICE_LABEL_MAP[cf.id] = `${m.title}: ${cf.label}`;
    for (const tf of m.textFields ?? []) TEXT_LABEL_MAP[tf.id] = `${m.title}: ${tf.label}`;
  }
}
for (const gate of COMPLAINT_GATES) {
  for (const cf of gate.choiceFields ?? []) CHOICE_LABEL_MAP[cf.id] = cf.label;
  for (const tf of gate.textFields ?? []) TEXT_LABEL_MAP[tf.id] = tf.label;
}

interface PendingPreview {
  marks: ExtractedMark[];
  choices: ExtractedChoice[];
  texts: ExtractedText[];
  restRdmNormal: boolean;
  restRdmNormalEvidence?: string;
  skippedExisting: number;
  droppedUnverifiedCount: number;
  redactionCount: number;
}

export const QuickExtractBar: React.FC<QuickExtractBarProps> = ({
  encounterId,
  existingMarks,
  existingChoices,
  existingTexts,
  existingRestRdmNormal,
  onRequestExtract,
  onConfirmSuggestions,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [dictationMode, setDictationMode] = useState<'local' | 'cloud' | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [preview, setPreview] = useState<PendingPreview | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  // Reset completely whenever encounterId changes (session isolation)
  useEffect(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setText('');
    setLoading(false);
    setIsListening(false);
    setDictationMode(null);
    setStatusMsg(null);
    setPreview(null);
  }, [encounterId]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  const toggleDictation = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setStatusMsg({ type: 'err', text: 'Bu tarayıcı sesli dikteyi (Web Speech API) desteklemiyor.' });
      return;
    }

    setExpanded(true);
    setStatusMsg(null);
    const rec = new Ctor();
    rec.lang = 'tr-TR';
    rec.continuous = true;
    rec.interimResults = false;

    // Prefer on-device/local speech recognition when supported; otherwise flag cloud fallback
    let usedLocal = false;
    try {
      if ('processLocally' in rec) {
        rec.processLocally = true;
        usedLocal = true;
      }
    } catch {
      usedLocal = false;
    }
    setDictationMode(usedLocal ? 'local' : 'cloud');

    rec.onresult = (event) => {
      let chunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          chunk += event.results[i][0].transcript + ' ';
        }
      }
      if (chunk.trim()) {
        setText((prev) => (prev.trim() ? `${prev.trim()} ${chunk.trim()}` : chunk.trim()));
      }
    };

    rec.onerror = (ev) => {
      // If local recognition failed due to missing language pack, gracefully note cloud fallback on retry
      if (usedLocal && (ev.error === 'language-not-supported' || ev.error === 'service-not-allowed')) {
        setDictationMode('cloud');
      }
      setIsListening(false);
      if (ev.error === 'not-allowed') {
        setStatusMsg({ type: 'err', text: 'Mikrofon izni verilmedi. Metni doğrudan yazabilirsiniz.' });
      } else {
        setStatusMsg({ type: 'err', text: 'Sesli dikte kesildi. Tekrar deneyebilir veya yazabilirsiniz.' });
      }
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setStatusMsg({ type: 'err', text: 'Mikrofon başlatılamadı.' });
    }
  };

  const handleExtract = async () => {
    if (!text.trim() || loading) return;
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }

    setLoading(true);
    setStatusMsg(null);
    setPreview(null);
    try {
      const result = await onRequestExtract(text.trim());
      if (!result) {
        // Stale or aborted request from previous encounter
        return;
      }

      // Filter out anything already marked/filled by clinician (never overwrite manual entries)
      let skippedExisting = 0;
      const freshMarks = result.marks.filter((m) => {
        if (existingMarks[m.id]) {
          skippedExisting++;
          return false;
        }
        return true;
      });
      const freshChoices = result.choices.filter((c) => {
        if (existingChoices[c.id]) {
          skippedExisting++;
          return false;
        }
        return true;
      });
      const freshTexts = result.texts.filter((t) => {
        if (existingTexts[t.id]?.trim()) {
          skippedExisting++;
          return false;
        }
        return true;
      });

      let suggestRestRdm = false;
      if (result.restRdmNormal && result.restRdmNormalEvidence) {
        if (existingRestRdmNormal) {
          skippedExisting++;
        } else {
          suggestRestRdm = true;
        }
      }

      const totalSuggested =
        freshMarks.length + freshChoices.length + freshTexts.length + (suggestRestRdm ? 1 : 0);
      if (totalSuggested === 0) {
        const parts: string[] = [];
        if (skippedExisting > 0) {
          parts.push(`Eşleşen ${skippedExisting} alan zaten elle işaretli olduğu için korundu.`);
        } else {
          parts.push('Metinde kanıtla doğrulanan yeni bir belirti önerisi bulunamadı.');
        }
        if (result.redactionCount > 0) {
          parts.push(`${result.redactionCount} kimlik/iletişim kalıbı gönderim öncesi maskelendi.`);
        }
        setStatusMsg({ type: 'ok', text: parts.join(' ') });
      } else {
        setPreview({
          marks: freshMarks,
          choices: freshChoices,
          texts: freshTexts,
          restRdmNormal: suggestRestRdm,
          restRdmNormalEvidence: suggestRestRdm ? result.restRdmNormalEvidence : undefined,
          skippedExisting,
          droppedUnverifiedCount: result.droppedUnverifiedCount,
          redactionCount: result.redactionCount,
        });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Aktarım sırasında hata oluştu. Harita çalışmaya devam ediyor.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAll = () => {
    if (!preview) return;
    const { appliedCount, skippedExisting } = onConfirmSuggestions({
      marks: preview.marks,
      choices: preview.choices,
      texts: preview.texts,
      restRdmNormal: preview.restRdmNormal,
    });
    const totalSkipped = skippedExisting + preview.skippedExisting;
    const extra = totalSkipped > 0 ? ` (${totalSkipped} elle işaretli alan korundu)` : '';
    setPreview(null);
    setStatusMsg({
      type: 'ok',
      text: `${appliedCount} onaylı öneri haritaya aktarıldı${extra}. Tek tıkla "Geri al" yapılabilir.`,
    });
  };

  const totalPreviewCount = preview
    ? preview.marks.length +
      preview.choices.length +
      preview.texts.length +
      (preview.restRdmNormal ? 1 : 0)
    : 0;

  return (
    <div className="no-print mb-4 rounded-xl border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex min-h-[38px] items-center gap-2 text-left text-[14.5px] font-semibold text-slate-800 hover:text-[#1e3a8a] dark:text-slate-100 dark:hover:text-blue-300"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[#1e3a8a] dark:text-blue-400" />
          <span>Hızlı Serbest Not / Dikte → Haritaya Aktar</span>
          <span className="hidden text-[12.5px] font-normal text-slate-500 sm:inline dark:text-slate-400">
            · Önce önizler, onayınızla boş alanlara yazar
          </span>
          {expanded ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
        </button>

        <div className="flex items-center gap-2">
          {speechSupported && (
            <button
              type="button"
              onClick={toggleDictation}
              aria-pressed={isListening}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
                isListening
                  ? 'border-[#b3142b] bg-[#b3142b] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
              title="Türkçe sesli dikte (Web Speech API)"
            >
              {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              <span className="whitespace-nowrap">{isListening ? 'Dikteyi durdur' : 'Dikte'}</span>
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-200 px-3.5 pb-3.5 pt-3 dark:border-slate-800">
          <div className="flex flex-col gap-2 sm:flex-row">
            <textarea
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Görüşme notunuzu serbest yazın veya dikte edin (ör. 'OKB takipli, Lustral 100 mg düzenli kullanıyor, kısmen fayda görmüş. Uyku iyi, RDM olağan. 150 mg çıkıldı, 1 ay sonra kontrol')..."
              className="min-h-[68px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <div className="flex shrink-0 flex-row gap-2 sm:flex-col">
              <button
                type="button"
                onClick={handleExtract}
                disabled={loading || text.trim().length < 3}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#2340c4] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span className="whitespace-nowrap">{loading ? 'Öneriler çıkarılıyor...' : 'Önerileri Çıkar'}</span>
              </button>
              {text.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setText('');
                    setPreview(null);
                    setStatusMsg(null);
                  }}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Temizle
                </button>
              )}
            </div>
          </div>

          {/* Privacy reminders below textarea */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500 dark:text-slate-400">
            <span>
              <strong>Kimlik bilgisi yazmayın</strong> (11 haneli TCKN, telefon ve e-posta AI gönderimi öncesi otomatik{' '}
              <code className="font-clinical-mono">[MASKELENDİ]</code> olur).
            </span>
            {dictationMode === 'cloud' && (
              <span className="font-medium text-amber-800 dark:text-amber-300">
                · Bulut ses tanıma aktif olabilir — Kimlik bilgisi söylemeyin.
              </span>
            )}
            {dictationMode === 'local' && (
              <span className="font-medium text-slate-600 dark:text-slate-300">
                · Cihaz içi (yerel) dikte tercih edildi.
              </span>
            )}
          </div>

          {/* Compact Preview & Confirmation Box ("N işaret önerildi") */}
          {preview && totalPreviewCount > 0 && (
            <div
              className="mt-3 rounded-lg border border-blue-200 bg-white p-3 dark:border-blue-800 dark:bg-slate-950"
              role="region"
              aria-label="AI çıkarım öneri önizlemesi"
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#1e3a8a] dark:text-blue-300">
                    <ShieldCheck className="h-4 w-4" />
                    <span className="tabular-nums">{totalPreviewCount} işaret önerildi</span>
                  </span>
                  <span className="text-[12px] text-slate-500 dark:text-slate-400">
                    Onaylamadığınız öneriler haritaya ve nota eklenmez.
                  </span>
                  {preview.redactionCount > 0 && (
                    <span className="text-[12px] font-medium text-amber-800 dark:text-amber-300">
                      · {preview.redactionCount} kimlik kalıbı maskelendi
                    </span>
                  )}
                  {preview.droppedUnverifiedCount > 0 && (
                    <span className="text-[12px] text-slate-500 dark:text-slate-400">
                      · {preview.droppedUnverifiedCount} kanıtsız/güvenlik dışı öneri elendi
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmAll}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[#1e3a8a] px-3 text-[13px] font-semibold text-white hover:bg-[#2340c4] whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Tümünü Onayla</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    className="min-h-[36px] rounded-md border border-slate-300 px-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Vazgeç
                  </button>
                </div>
              </div>

              <div className="max-h-[240px] space-y-1.5 overflow-y-auto pr-1">
                {preview.marks.map((m) => {
                  const meta = ITEM_INDEX[m.id];
                  const detailSummary = [
                    m.durationChip,
                    m.durationText,
                    m.frequency,
                    m.severity,
                    m.course,
                    m.period,
                    m.source,
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <div
                      key={`mark_${m.id}`}
                      className="flex items-start justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[13px] dark:border-slate-800 dark:bg-slate-900/70"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-1.5">
                          <span
                            className={`font-clinical-mono font-bold ${
                              m.status === '+'
                                ? 'text-[#1e3a8a] dark:text-blue-300'
                                : m.status === '?'
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {m.status === '-' ? '−' : m.status}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {meta?.item.label ?? m.id}
                          </span>
                          {detailSummary && (
                            <span className="text-[12px] text-slate-500 dark:text-slate-400">
                              ({detailSummary})
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[12px] italic text-slate-500 dark:text-slate-400">
                          Kanıt: “{m.evidence}”
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setPreview((prev) => {
                            if (!prev) return null;
                            const nextMarks = prev.marks.filter((x) => x.id !== m.id);
                            if (
                              nextMarks.length +
                                prev.choices.length +
                                prev.texts.length +
                                (prev.restRdmNormal ? 1 : 0) ===
                              0
                            ) {
                              return null;
                            }
                            return { ...prev, marks: nextMarks };
                          })
                        }
                        aria-label={`${meta?.item.label ?? m.id} önerisini reddet`}
                        title="Bu öneriyi reddet"
                        className="flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}

                {preview.restRdmNormal && (
                  <div
                    key="rest_rdm_normal"
                    className="flex items-start justify-between gap-2 rounded-md border border-teal-200 bg-teal-50/70 px-2.5 py-1.5 text-[13px] dark:border-teal-800 dark:bg-teal-950/40"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-1.5">
                        <span className="font-clinical-mono font-bold text-teal-800 dark:text-teal-300">
                          RDM
                        </span>
                        <span className="font-semibold text-teal-950 dark:text-teal-100">
                          Geri kalan RDM olağan
                        </span>
                        <span className="text-[12px] text-teal-800/80 dark:text-teal-300/80">
                          (Muayene Gözlemi düğmesi aktifleşecek)
                        </span>
                      </div>
                      {preview.restRdmNormalEvidence && (
                        <div className="mt-0.5 text-[12px] italic text-slate-600 dark:text-slate-400">
                          Kanıt: “{preview.restRdmNormalEvidence}”
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setPreview((prev) => {
                          if (!prev) return null;
                          if (prev.marks.length + prev.choices.length + prev.texts.length === 0) {
                            return null;
                          }
                          return {
                            ...prev,
                            restRdmNormal: false,
                            restRdmNormalEvidence: undefined,
                          };
                        })
                      }
                      aria-label="Geri kalan RDM olağan önerisini reddet"
                      title="Bu öneriyi reddet"
                      className="flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded text-teal-700 hover:bg-teal-100 dark:text-teal-300 dark:hover:bg-teal-900/50"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {preview.choices.map((c) => (
                  <div
                    key={`choice_${c.id}`}
                    className="flex items-start justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[13px] dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {CHOICE_LABEL_MAP[c.id] ?? c.id}:{' '}
                        <span className="font-normal text-[#1e3a8a] dark:text-blue-300">{c.value}</span>
                      </div>
                      <div className="mt-0.5 text-[12px] italic text-slate-500 dark:text-slate-400">
                        Kanıt: “{c.evidence}”
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPreview((prev) => {
                          if (!prev) return null;
                          const nextChoices = prev.choices.filter((x) => x.id !== c.id);
                          if (
                            prev.marks.length +
                              nextChoices.length +
                              prev.texts.length +
                              (prev.restRdmNormal ? 1 : 0) ===
                            0
                          ) {
                            return null;
                          }
                          return { ...prev, choices: nextChoices };
                        })
                      }
                      aria-label="Seçenek önerisini reddet"
                      title="Bu öneriyi reddet"
                      className="flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                {preview.texts.map((t) => (
                  <div
                    key={`text_${t.id}`}
                    className="flex items-start justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[13px] dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {TEXT_LABEL_MAP[t.id] ?? t.id}:{' '}
                        <span className="font-normal text-slate-700 dark:text-slate-300">{t.value}</span>
                      </div>
                      <div className="mt-0.5 text-[12px] italic text-slate-500 dark:text-slate-400">
                        Kanıt: “{t.evidence}”
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPreview((prev) => {
                          if (!prev) return null;
                          const nextTexts = prev.texts.filter((x) => x.id !== t.id);
                          if (
                            prev.marks.length +
                              prev.choices.length +
                              nextTexts.length +
                              (prev.restRdmNormal ? 1 : 0) ===
                            0
                          ) {
                            return null;
                          }
                          return { ...prev, texts: nextTexts };
                        })
                      }
                      aria-label="Metin önerisini reddet"
                      title="Bu öneriyi reddet"
                      className="flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {statusMsg && (
            <div
              className={`mt-2.5 flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13.5px] ${
                statusMsg.type === 'err'
                  ? 'border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border border-blue-200 bg-blue-50 text-[#1e3a8a] dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200'
              }`}
              role="status"
            >
              <span>{statusMsg.text}</span>
              <button
                type="button"
                onClick={() => setStatusMsg(null)}
                aria-label="Bildirimi kapat"
                className="shrink-0 p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
