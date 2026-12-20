import React, { useEffect, useRef, useState } from 'react';
import { Info, Lock } from 'lucide-react';
import {
  COURSE_CHIPS,
  ClinicalItem,
  CourseOption,
  DURATION_CHIPS,
  FREQUENCY_CHIPS,
  ItemDetail,
  MarkStatus,
  SEVERITY_CHIPS,
  SOURCE_OPTIONS,
  SourceOption,
} from '../data/clinicalData';

interface SymptomChipProps {
  item: ClinicalItem;
  status?: MarkStatus;
  detail?: ItemDetail;
  isExpanded: boolean;
  isEditMode: boolean;
  isHiddenInPrefs?: boolean;
  isLockedFromHiding?: boolean;
  isPermanentCustom?: boolean;
  isAiTagged?: boolean;
  isFlashed?: boolean;
  showQuestions?: boolean;
  tone?: 'default' | 'safety' | 'protective';
  onTogglePlus: (id: string) => void;
  onToggleMinus: (id: string) => void;
  onToggleUncertain: (id: string) => void;
  onOpenDrawer: (id: string) => void;
  onEditToggleItem: (id: string) => void;
}

function summarizeDetail(detail?: ItemDetail, status?: MarkStatus): string {
  if (!detail || !status) return '';
  if (status === 'U') {
    return detail.unableReason?.trim() || '';
  }
  if (status === '-') {
    const parts: string[] = [];
    if (detail.period?.trim()) parts.push(detail.period.trim());
    if (detail.note?.trim()) parts.push(detail.note.trim());
    if (detail.source && detail.source !== 'Hasta') parts.push(detail.source);
    return parts.join(' · ');
  }
  const parts: string[] = [];
  if (detail.durationChip) parts.push(detail.durationChip);
  if (detail.durationText?.trim()) parts.push(detail.durationText.trim());
  if (detail.frequency) parts.push(detail.frequency);
  if (detail.severity) parts.push(detail.severity);
  if (detail.course) parts.push(detail.course);
  if (detail.period?.trim()) parts.push(detail.period.trim());
  if (detail.source) parts.push(detail.source);
  return parts.join(' · ');
}

export const SymptomChip: React.FC<SymptomChipProps> = ({
  item,
  status,
  detail,
  isExpanded,
  isEditMode,
  isHiddenInPrefs = false,
  isLockedFromHiding = false,
  isPermanentCustom = false,
  isAiTagged = false,
  isFlashed = false,
  showQuestions = false,
  tone = 'default',
  onTogglePlus,
  onToggleMinus,
  onToggleUncertain,
  onOpenDrawer,
  onEditToggleItem,
}) => {
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const hoverTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const showDelayedTooltip = () => {
    if (showQuestions || isEditMode || !item.prompt) return;
    if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      setTooltipVisible(true);
    }, 250);
  };

  const hideTooltip = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setTooltipVisible(false);
  };

  const summary = summarizeDetail(detail, status);

  const isPlus = status === '+';
  const isMinus = status === '-';
  const isUncertain = status === '?';
  const isUnable = status === 'U';

  let containerToneClass =
    'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

  if (isPlus) {
    if (tone === 'safety') {
      containerToneClass =
        'border-[#b3142b] bg-[#b3142b] text-white dark:border-rose-500 dark:bg-rose-700 dark:text-white';
    } else {
      containerToneClass =
        'border-[#1e3a8a] bg-[#1e3a8a] text-white dark:border-blue-500 dark:bg-blue-700 dark:text-white';
    }
  } else if (isMinus) {
    containerToneClass =
      'border-dashed border-slate-300 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400';
  } else if (isUncertain) {
    containerToneClass =
      'border-amber-500 bg-amber-50 text-amber-950 dark:border-amber-500/80 dark:bg-amber-950/60 dark:text-amber-100';
  } else if (isUnable) {
    containerToneClass =
      'border-slate-400 bg-slate-100 text-slate-800 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100';
  }

  const dividerClass = isPlus
    ? 'border-white/25'
    : isUncertain
      ? 'border-amber-400/60 dark:border-amber-600/50'
      : isUnable
        ? 'border-slate-300 dark:border-slate-600'
        : 'border-slate-200 dark:border-slate-700';

  const showInlinePrompt = Boolean(showQuestions && item.prompt && !isEditMode);

  const promptToneClass = isPlus
    ? 'text-white/85'
    : isUncertain
      ? 'text-amber-900/85 dark:text-amber-200/85'
      : isMinus
        ? 'text-slate-400 dark:text-slate-500'
        : 'text-slate-500 dark:text-slate-400';

  const canEditToggle = !isLockedFromHiding || isPermanentCustom;

  return (
    <div
      id={`item-${item.id}`}
      className={`relative inline-flex max-w-full ${showInlinePrompt ? 'sm:max-w-[450px]' : ''}`}
      onMouseEnter={showDelayedTooltip}
      onMouseLeave={hideTooltip}
    >
      {/* 250ms delayed tooltip when Sorular is OFF */}
      {tooltipVisible && !showQuestions && !isEditMode && item.prompt && (
        <div
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-0 z-40 mb-1.5 w-max max-w-[320px] rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-[12.5px] italic leading-snug text-slate-100 shadow-lg dark:border-slate-600 dark:bg-slate-800"
        >
          {item.prompt}
        </div>
      )}

      <div
        className={`inline-flex max-w-full items-stretch overflow-hidden rounded-lg border transition-colors ${containerToneClass} ${
          isHiddenInPrefs && !isLockedFromHiding ? 'opacity-45' : ''
        } ${isExpanded ? 'ring-2 ring-[#2340c4]/50 dark:ring-blue-400/60' : ''} ${
          isFlashed ? 'animate-clinical-flash' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => {
            hideTooltip();
            if (isEditMode) {
              if (canEditToggle) onEditToggleItem(item.id);
            } else {
              onTogglePlus(item.id);
            }
          }}
          disabled={isEditMode && !canEditToggle}
          aria-pressed={isEditMode ? !isHiddenInPrefs : isPlus}
          className={`flex min-h-[40px] flex-col justify-center px-3 py-1.5 text-left text-[15px] leading-snug focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2340c4] disabled:cursor-not-allowed ${
            isPlus ? 'font-bold' : 'font-normal'
          }`}
        >
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className={isMinus ? 'line-through decoration-slate-400' : ''}>{item.label}</span>
            {item.shared && (
              <span
                className={`text-[11.5px] font-normal tracking-tight ${
                  isPlus ? 'text-white/75' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                ortak
              </span>
            )}
            {isUnable && !isEditMode && (
              <span className="text-[11.5px] font-semibold tracking-tight text-slate-600 dark:text-slate-300">
                · Değ.
              </span>
            )}
            {isAiTagged && !isEditMode && (
              <span
                className={`rounded px-1 py-0.5 text-[10.5px] font-semibold leading-none ${
                  isPlus
                    ? 'bg-white/20 text-white'
                    : 'bg-blue-100 text-[#1e3a8a] dark:bg-blue-900/70 dark:text-blue-200'
                }`}
              >
                AI
              </span>
            )}
            {isEditMode && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                {!canEditToggle ? (
                  <>
                    <Lock className="h-3 w-3" />
                    <span>kilitli</span>
                  </>
                ) : isPermanentCustom ? (
                  '· sil'
                ) : isHiddenInPrefs ? (
                  '· gizli'
                ) : (
                  '· gizle'
                )}
              </span>
            )}
          </span>
          {showInlinePrompt && (
            <span className={`mt-0.5 block text-[12.5px] font-normal italic leading-snug ${promptToneClass}`}>
              {item.prompt}
            </span>
          )}
          {summary && !isEditMode && (
            <span
              className={`mt-0.5 block text-[12px] font-normal leading-tight ${
                isPlus
                  ? 'text-blue-100'
                  : isUncertain
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {summary}
            </span>
          )}
        </button>

        {!isEditMode && (
          <div className={`flex shrink-0 items-stretch border-l ${dividerClass}`}>
            {/* Non-mutating Info / Drawer button for touch devices & Değerlendirilemedi */}
            <button
              type="button"
              onClick={() => {
                hideTooltip();
                onOpenDrawer(item.id);
              }}
              aria-expanded={isExpanded}
              aria-label={`${item.label}: Soru ipucu ve ayrıntı çekmecesi`}
              className={`flex min-h-[40px] w-[36px] shrink-0 items-center justify-center transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2340c4] ${
                isExpanded
                  ? isPlus
                    ? 'bg-black/20 text-white'
                    : 'bg-blue-100 text-[#1e3a8a] dark:bg-blue-900/60 dark:text-blue-200'
                  : isPlus
                    ? 'text-white/80 hover:bg-black/15'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Info className="h-3.5 w-3.5" />
            </button>

            {/* Separated 40px touch targets for − and ? */}
            <button
              type="button"
              onClick={() => {
                hideTooltip();
                onToggleMinus(item.id);
              }}
              aria-pressed={isMinus}
              aria-label={`${item.label}: Yok`}
              className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center border-l text-[17px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2340c4] ${dividerClass} ${
                isMinus
                  ? 'bg-slate-600 text-white dark:bg-slate-600 dark:text-white'
                  : isPlus
                    ? 'text-white/85 hover:bg-black/15'
                    : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              −
            </button>
            <button
              type="button"
              onClick={() => {
                hideTooltip();
                onToggleUncertain(item.id);
              }}
              aria-pressed={isUncertain}
              aria-label={`${item.label}: Belirsiz`}
              className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center border-l text-[14.5px] font-bold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2340c4] ${dividerClass} ${
                isUncertain
                  ? 'bg-amber-500 text-white dark:bg-amber-600 dark:text-white'
                  : isPlus
                    ? 'text-white/85 hover:bg-black/15'
                    : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              ?
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface DetailDrawerProps {
  item: ClinicalItem;
  status?: MarkStatus;
  detail: ItemDetail;
  defaultSource?: SourceOption;
  onSetStatus: (id: string, status: MarkStatus) => void;
  onUpdateDetail: (id: string, patch: Partial<ItemDetail>) => void;
  onClearMark: (id: string) => void;
  onClose: () => void;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  item,
  status,
  detail,
  defaultSource,
  onSetStatus,
  onUpdateDetail,
  onClearMark,
  onClose,
}) => {
  const effectiveSource = detail.source ?? defaultSource ?? 'Hasta';

  const toggleChip = (key: 'durationChip' | 'frequency' | 'severity', value: string) => {
    onUpdateDetail(item.id, { [key]: detail[key] === value ? undefined : value });
  };

  const toggleCourse = (value: CourseOption) => {
    onUpdateDetail(item.id, { course: detail.course === value ? undefined : value });
  };

  const statusLabel =
    status === '+'
      ? 'Var (+)'
      : status === '-'
        ? 'Yok (−)'
        : status === '?'
          ? 'Belirsiz (?)'
          : status === 'U'
            ? 'Değerlendirilemedi'
            : 'Sorulmadı (boş)';

  const showSymptomQualifiers = status === '+' || status === '?' || status === undefined;

  return (
    <div
      className="mt-3 rounded-xl border border-[#2340c4]/40 bg-slate-50 p-4 dark:border-blue-500/40 dark:bg-slate-900/90"
      role="region"
      aria-label={`${item.label} ayrıntı çekmecesi`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
        <div className="flex flex-wrap items-baseline gap-2">
          <strong className="text-[15.5px] font-bold text-slate-900 dark:text-slate-100">
            {item.label}
          </strong>
          <span className="text-[13px] text-slate-500 dark:text-slate-400">
            {statusLabel}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {status && (
            <button
              type="button"
              onClick={() => onClearMark(item.id)}
              className="min-h-[36px] text-[13.5px] font-medium text-[#b3142b] underline underline-offset-2 hover:opacity-80 dark:text-rose-400"
            >
              İşareti kaldır
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded-md border border-slate-300 bg-white px-3 text-[13.5px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Kapat
          </button>
        </div>
      </div>

      {/* Inquiry question or clinical observation cue */}
      {item.prompt && (
        <div className="mb-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13.5px] leading-snug text-slate-700 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-300">
          <span className="mr-1.5 text-[12px] font-semibold not-italic text-slate-500 dark:text-slate-400">
            {item.prompt.startsWith('Gözlem:') || item.prompt.startsWith('Eylem:')
              ? 'Muayene ipucu:'
              : 'Örnek soru:'}
          </span>
          <span className="italic">{item.prompt}</span>
        </div>
      )}

      {/* Status Selector including 5th State: Değerlendirilemedi */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <span className="w-16 shrink-0 text-[13px] font-semibold text-slate-600 dark:text-slate-400">
          Durum
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['+', 'Var (+)'],
              ['-', 'Yok (−)'],
              ['?', 'Belirsiz (?)'],
              ['U', 'Değerlendirilemedi'],
            ] as const
          ).map(([st, lbl]) => {
            const active = status === st;
            return (
              <button
                key={st}
                type="button"
                aria-pressed={active}
                onClick={() => onSetStatus(item.id, st)}
                className={`min-h-[38px] rounded-md border px-3 text-[13.5px] transition-colors whitespace-nowrap ${
                  active
                    ? st === 'U'
                      ? 'border-slate-700 bg-slate-700 font-semibold text-white dark:border-slate-400 dark:bg-slate-600'
                      : st === '?'
                        ? 'border-amber-500 bg-amber-500 font-semibold text-white dark:bg-amber-600'
                        : st === '-'
                          ? 'border-slate-600 bg-slate-600 font-semibold text-white'
                          : 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {lbl}
              </button>
            );
          })}
        </div>
      </div>

      {/* Değerlendirilemedi Gerekçesi */}
      {status === 'U' && (
        <div className="mb-3">
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-400">
            Değerlendirilememe gerekçesi (kısa)
            <input
              type="text"
              value={detail.unableReason ?? ''}
              onChange={(e) => onUpdateDetail(item.id, { unableReason: e.target.value })}
              placeholder="ör. hasta yanıtlamadı, iletişim kısıtlı, dil bariyeri, zaman yetersiz..."
              className="min-h-[38px] rounded-md border border-slate-300 bg-white px-3 text-[14.5px] font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </label>
        </div>
      )}

      <div className="space-y-3">
        {showSymptomQualifiers && (
          <>
            {/* Süre */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 shrink-0 text-[13px] font-semibold text-slate-600 dark:text-slate-400">
                Süre
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DURATION_CHIPS.map((opt) => {
                  const active = detail.durationChip === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleChip('durationChip', opt)}
                      className={`min-h-[38px] rounded-md border px-2.5 text-[13.5px] transition-colors ${
                        active
                          ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={detail.durationText ?? ''}
                onChange={(e) => onUpdateDetail(item.id, { durationText: e.target.value })}
                placeholder="ör. 3 ay, sabahları"
                aria-label="Süre serbest metin"
                className="min-h-[38px] min-w-[180px] flex-1 rounded-md border border-slate-300 bg-white px-3 text-[14.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            {/* Sıklık */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 shrink-0 text-[13px] font-semibold text-slate-600 dark:text-slate-400">
                Sıklık
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FREQUENCY_CHIPS.map((opt) => {
                  const active = detail.frequency === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleChip('frequency', opt)}
                      className={`min-h-[38px] rounded-md border px-2.5 text-[13.5px] transition-colors ${
                        active
                          ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Şiddet */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 shrink-0 text-[13px] font-semibold text-slate-600 dark:text-slate-400">
                Şiddet
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SEVERITY_CHIPS.map((opt) => {
                  const active = detail.severity === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleChip('severity', opt)}
                      className={`min-h-[38px] rounded-md border px-3 text-[13.5px] transition-colors ${
                        active
                          ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Gidiş (Tedavi Kontrolü / İzlem) */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 shrink-0 text-[13px] font-semibold text-slate-600 dark:text-slate-400">
                Gidiş
              </span>
              <div className="flex flex-wrap gap-1.5">
                {COURSE_CHIPS.map((opt) => {
                  const active = detail.course === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCourse(opt)}
                      className={`min-h-[38px] rounded-md border px-3 text-[13.5px] transition-colors ${
                        active
                          ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Dönem, Kaynak & Kısa Not */}
        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
          {status !== 'U' && (
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-400">
              Dönem / son görülme
              <input
                type="text"
                value={detail.period ?? ''}
                onChange={(e) => onUpdateDetail(item.id, { period: e.target.value })}
                placeholder="ör. şu an yok, son hafta var"
                className="min-h-[38px] rounded-md border border-slate-300 bg-white px-3 text-[14.5px] font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </label>
          )}

          <div className="flex flex-col gap-1">
            <span className="text-[13px] font-semibold text-slate-600 dark:text-slate-400">
              Kaynak
            </span>
            <div className="flex gap-1.5">
              {SOURCE_OPTIONS.map((src) => {
                const active = effectiveSource === src;
                return (
                  <button
                    key={src}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateDetail(item.id, { source: src })}
                    className={`min-h-[38px] flex-1 rounded-md border px-2.5 text-[13.5px] transition-colors ${
                      active
                        ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {src}
                  </button>
                );
              })}
            </div>
          </div>

          {status !== 'U' && (
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-slate-600 sm:col-span-2 dark:text-slate-400">
              Kısa not (isteğe bağlı)
              <input
                type="text"
                value={detail.note ?? ''}
                onChange={(e) => onUpdateDetail(item.id, { note: e.target.value })}
                placeholder="ör. bağlam, tetikleyici veya kısa açıklama..."
                className="min-h-[38px] rounded-md border border-slate-300 bg-white px-3 text-[14.5px] font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </label>
          )}
        </div>
      </div>
    </div>
  );
};
