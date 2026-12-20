import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  ClipboardList,
  Copy,
  Edit3,
  FileCode2,
  FilePlus2,
  FlaskConical,
  KeyRound,
  MessageSquareQuote,
  Moon,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import {
  AXIS_MAP,
  AxisId,
  CLINICAL_AXES,
  COMPLAINT_GATES,
  ClinicalItem,
  ClinicianPrefs,
  ITEM_INDEX,
  ItemDetail,
  MODULE_MAP,
  MarkStatus,
  SessionState,
  countAxisMarks,
  createDemoSession,
  createEmptySession,
  getGroupItems,
  hasAnySessionInput,
  isItemLockedFromHiding,
} from './data/clinicalData';
import { evaluateBlindspots } from './utils/clinicalRules';
import { NoteFormat, NoteOptions, buildClinicalNote, buildRdmText } from './utils/noteBuilder';
import {
  CANONICAL_CLINICAL_SYSTEM_INSTRUCTION,
  SYSTEM_INSTRUCTION_STORAGE_KEY,
} from './data/systemInstruction';
import {
  AiAuditItem,
  ExtractResult,
  ExtractedChoice,
  ExtractedMark,
  ExtractedText,
  PinRequiredError,
  requestClinicalAudit,
  requestFreeTextExtraction,
  requestNotePolish,
} from './utils/aiClient';
import { searchClinicalItems } from './utils/searchEngine';
import { AxisSection } from './components/AxisSection';
import { DetailDrawer, SymptomChip } from './components/SymptomChip';
import { QuickExtractBar } from './components/QuickExtractBar';
import { LastChangeSummary, RightClinicalPanel } from './components/RightClinicalPanel';

const PREFS_STORAGE_KEY = 'gh-hekim-tercih';
const THEME_STORAGE_KEY = 'gh-tema';
const QUESTIONS_STORAGE_KEY = 'gh-sorular';
const MAX_UNDO_STEPS = 60;

type ViewMode = 'all' | 'quick' | 'gate';

function loadClinicianPrefs(): ClinicianPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { hiddenIds: [], customItems: {} };
    const parsed = JSON.parse(raw);
    const rawHidden: string[] = Array.isArray(parsed.hiddenIds) ? parsed.hiddenIds : [];
    // Never allow locked Safety / 6A Organic items to remain hidden
    const safeHidden = rawHidden.filter((id) => !isItemLockedFromHiding(id));
    return {
      hiddenIds: safeHidden,
      customItems: parsed.customItems && typeof parsed.customItems === 'object' ? parsed.customItems : {},
    };
  } catch {
    return { hiddenIds: [], customItems: {} };
  }
}

function saveClinicianPrefs(prefs: ClinicianPrefs): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

function loadInitialShowQuestions(): boolean {
  try {
    return localStorage.getItem(QUESTIONS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function loadCustomSystemInstruction(): string {
  try {
    return localStorage.getItem(SYSTEM_INSTRUCTION_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function cloneSession(s: SessionState): SessionState {
  return JSON.parse(JSON.stringify(s)) as SessionState;
}

/**
 * When transitioning an item to '-' (Yok), clear presence-only attributes
 * (duration, frequency, severity, course, unableReason) while preserving
 * period, source, and short clinical note.
 */
function sanitizeDetailForMinus(prev?: ItemDetail): ItemDetail | undefined {
  if (!prev) return undefined;
  const cleaned: ItemDetail = {};
  if (prev.period?.trim()) cleaned.period = prev.period.trim();
  if (prev.source) cleaned.source = prev.source;
  if (prev.note?.trim()) cleaned.note = prev.note.trim();
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

/**
 * When transitioning an item to 'U' (Değerlendirilemedi), keep only
 * unableReason, source, and short clinical note.
 */
function sanitizeDetailForUnable(prev?: ItemDetail): ItemDetail | undefined {
  if (!prev) return undefined;
  const cleaned: ItemDetail = {};
  if (prev.unableReason?.trim()) cleaned.unableReason = prev.unableReason.trim();
  if (prev.source) cleaned.source = prev.source;
  if (prev.note?.trim()) cleaned.note = prev.note.trim();
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

function removeFromBulkNegatives(
  bulk: Record<string, string[]>,
  itemId: string
): Record<string, string[]> {
  let changed = false;
  const next: Record<string, string[]> = {};
  for (const [gId, ids] of Object.entries(bulk)) {
    if (ids.includes(itemId)) {
      changed = true;
      const filtered = ids.filter((x) => x !== itemId);
      if (filtered.length > 0) next[gId] = filtered;
    } else {
      next[gId] = ids;
    }
  }
  return changed ? next : bulk;
}

function statusSymbol(status?: MarkStatus): string {
  if (status === '+') return '+';
  if (status === '-') return '−';
  if (status === '?') return '?';
  if (status === 'U') return 'Değ.';
  return 'Temizlendi';
}

export default function App() {
  const [session, setSession] = useState<SessionState>(createEmptySession);
  const [history, setHistory] = useState<SessionState[]>([]);
  const [prefs, setPrefs] = useState<ClinicianPrefs>(loadClinicianPrefs);
  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [showQuestions, setShowQuestions] = useState<boolean>(loadInitialShowQuestions);

  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [activeGateId, setActiveGateId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [flashedId, setFlashedId] = useState<string | null>(null);

  // Top-right Tools (⋯) menu, System Instruction modal & memory-only AI Access PIN
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [customSystemInstruction, setCustomSystemInstruction] = useState<string>(loadCustomSystemInstruction);
  const [sysPromptModalOpen, setSysPromptModalOpen] = useState(false);
  const [sysPromptDraft, setSysPromptDraft] = useState('');
  const [sysPromptCopied, setSysPromptCopied] = useState(false);
  const [appPin, setAppPin] = useState('');
  const [pinDraft, setPinDraft] = useState('');
  const [serverPinRequired, setServerPinRequired] = useState(false);
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [pinPromptError, setPinPromptError] = useState<string | null>(null);

  // Temporary AI badges (cleared when clinician touches item)
  const [aiTaggedIds, setAiTaggedIds] = useState<Set<string>>(() => new Set());

  // AI Audit state
  const [aiAuditItems, setAiAuditItems] = useState<AiAuditItem[]>([]);
  const [aiAuditLoading, setAiAuditLoading] = useState(false);
  const [aiAuditError, setAiAuditError] = useState<string | null>(null);

  // Note state & Drift Guard (Poliklinik Rutini default + Kısa/Tam RDM)
  const [noteOptions, setNoteOptions] = useState<NoteOptions>({
    format: 'routine',
    rdmMode: 'short',
    includeNegatives: true,
    includeUnaskedAxes: false,
    separateObservationBlock: true,
  });
  const [sessionRevision, setSessionRevision] = useState(0);
  const [syncedRevision, setSyncedRevision] = useState(0);
  const [lastChangeSummary, setLastChangeSummary] = useState<LastChangeSummary | null>(null);
  const [customNoteText, setCustomNoteText] = useState('');
  const [isNoteCustom, setIsNoteCustom] = useState(false);
  const [isNoteAiPolished, setIsNoteAiPolished] = useState(false);
  const [aiPolishLoading, setAiPolishLoading] = useState(false);
  const [aiPolishError, setAiPolishError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const lastTextUndoTsRef = useRef<number>(0);

  // Strict encounter isolation & in-flight AI request cancellation
  const activeEncounterIdRef = useRef<string>(session.encounterId);
  activeEncounterIdRef.current = session.encounterId;
  const abortControllersRef = useRef<Set<AbortController>>(new Set());

  const abortAllAiRequests = useCallback(() => {
    for (const ctrl of abortControllersRef.current) {
      ctrl.abort();
    }
    abortControllersRef.current.clear();
    setAiAuditLoading(false);
    setAiPolishLoading(false);
  }, []);

  // Abort any in-flight AI requests on unmount
  useEffect(() => {
    return () => {
      for (const ctrl of abortControllersRef.current) {
        ctrl.abort();
      }
      abortControllersRef.current.clear();
    };
  }, []);

  // Lightweight health probe to check if APP_ACCESS_PIN is active (non-blocking for offline mode)
  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.pinRequired === 'boolean') {
          setServerPinRequired(data.pinRequired);
        }
      })
      .catch(() => {
        // Offline core continues uninterrupted
      });
    return () => {
      active = false;
    };
  }, []);

  // Close Tools (⋯) menu on outside click or Escape
  useEffect(() => {
    if (!toolsMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toolsMenuOpen]);

  // Close System Instruction modal on Escape
  useEffect(() => {
    if (!sysPromptModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSysPromptModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sysPromptModalOpen]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist clinician "Sorular" UI preference (no patient data)
  useEffect(() => {
    try {
      localStorage.setItem(QUESTIONS_STORAGE_KEY, showQuestions ? '1' : '0');
    } catch {
      // ignore
    }
  }, [showQuestions]);

  const resolveItemInfo = useCallback(
    (id: string): { label: string; isSafety: boolean } => {
      const meta = ITEM_INDEX[id];
      if (meta) {
        return { label: meta.item.label, isSafety: meta.axisId === 'guvenlik' };
      }
      for (const list of Object.values(prefs.customItems)) {
        const found = list.find((x) => x.id === id);
        if (found) return { label: found.label, isSafety: false };
      }
      for (const list of Object.values(session.sessionCustomItems)) {
        const found = list.find((x) => x.id === id);
        if (found) return { label: found.label, isSafety: false };
      }
      return { label: id, isSafety: false };
    },
    [prefs.customItems, session.sessionCustomItems]
  );

  const mutateSession = useCallback(
    (
      updater: (prev: SessionState) => SessionState,
      pushHistory = true,
      changeSummary?: LastChangeSummary
    ) => {
      setSession((prev) => {
        if (pushHistory) {
          setHistory((h) => {
            const next = [...h, cloneSession(prev)];
            return next.length > MAX_UNDO_STEPS ? next.slice(next.length - MAX_UNDO_STEPS) : next;
          });
        }
        return updater(prev);
      });
      setSessionRevision((r) => r + 1);
      if (changeSummary) setLastChangeSummary(changeSummary);
      setConfirmReset(false);
    },
    []
  );

  const clearAiTag = useCallback((id: string) => {
    setAiTaggedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previousSession = prev[prev.length - 1];
      setSession(previousSession);
      setExpandedItemId(null);
      setSessionRevision((r) => r + 1);
      setLastChangeSummary({ label: 'Son işlem geri alındı', isSafety: false });
      return prev.slice(0, -1);
    });
  }, []);

  // Keyboard shortcuts: Ctrl+K search, Escape clear search, Ctrl+Z undo (outside inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setSearchQuery('');
        searchInputRef.current?.blur();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'z' &&
        !e.shiftKey &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo]);

  const flashElement = useCallback((id: string) => {
    setFlashedId(id);
    window.setTimeout(() => {
      setFlashedId((cur) => (cur === id ? null : cur));
    }, 1200);
  }, []);

  const scrollToDomId = useCallback(
    (domId: string, flashTargetId: string) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const el = document.getElementById(domId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            flashElement(flashTargetId);
          }
        });
      });
    },
    [flashElement]
  );

  const handleJumpToTarget = useCallback(
    (axisId: AxisId, moduleId?: string, itemId?: string) => {
      setSearchQuery('');
      setViewMode('all');
      setActiveGateId(null);

      if (moduleId && MODULE_MAP[moduleId]) {
        setSession((prev) => ({
          ...prev,
          moduleOverrides: { ...prev.moduleOverrides, [moduleId]: true },
        }));
      }

      if (itemId) {
        scrollToDomId(`item-${itemId}`, itemId);
      } else if (moduleId) {
        scrollToDomId(`mod-${moduleId}`, moduleId);
      } else {
        scrollToDomId(`axis-${axisId}`, axisId);
      }
    },
    [scrollToDomId]
  );

  // Non-mutating drawer toggle (accessible via `i` button even on empty items)
  const handleOpenDrawer = useCallback((id: string) => {
    setExpandedItemId((cur) => (cur === id ? null : id));
  }, []);

  // Explicit 4-status setter (used by DetailDrawer including 1-click 'U' Değerlendirilemedi)
  const handleSetStatus = useCallback(
    (id: string, status: MarkStatus) => {
      clearAiTag(id);
      const meta = ITEM_INDEX[id];
      const info = resolveItemInfo(id);

      mutateSession(
        (prev) => {
          const nextMarks = { ...prev.marks, [id]: status };
          const nextDetails = { ...prev.details };
          const prevDetail = nextDetails[id];

          if (status === '-') {
            const cleaned = sanitizeDetailForMinus(prevDetail);
            if (cleaned) nextDetails[id] = cleaned;
            else delete nextDetails[id];
          } else if (status === 'U') {
            const cleaned = sanitizeDetailForUnable(prevDetail);
            if (cleaned) nextDetails[id] = cleaned;
            else delete nextDetails[id];
          } else {
            // '+' or '?'
            const updated: ItemDetail = { ...(prevDetail ?? {}) };
            delete updated.unableReason;
            if (meta?.isObservation && !updated.source) {
              updated.source = 'Gözlem';
            }
            if (Object.keys(updated).length > 0) {
              nextDetails[id] = updated;
            } else {
              delete nextDetails[id];
            }
          }

          return {
            ...prev,
            marks: nextMarks,
            details: nextDetails,
            bulkNegativeGroups: removeFromBulkNegatives(prev.bulkNegativeGroups, id),
          };
        },
        true,
        { label: `${statusSymbol(status)} ${info.label}`, isSafety: info.isSafety }
      );
    },
    [clearAiTag, mutateSession, resolveItemInfo]
  );

  // Split-chip handlers
  const handleTogglePlus = useCallback(
    (id: string) => {
      clearAiTag(id);
      const currentStatus = session.marks[id];
      if (currentStatus === '+') {
        setExpandedItemId((cur) => (cur === id ? null : id));
        return;
      }
      handleSetStatus(id, '+');
      setExpandedItemId(id);
    },
    [clearAiTag, handleSetStatus, session.marks]
  );

  const handleToggleMinus = useCallback(
    (id: string) => {
      clearAiTag(id);
      const info = resolveItemInfo(id);
      const isAlreadyMinus = session.marks[id] === '-';

      mutateSession(
        (prev) => {
          const nextMarks = { ...prev.marks };
          const nextDetails = { ...prev.details };

          if (nextMarks[id] === '-') {
            delete nextMarks[id];
            delete nextDetails[id];
          } else {
            nextMarks[id] = '-';
            const cleaned = sanitizeDetailForMinus(nextDetails[id]);
            if (cleaned) nextDetails[id] = cleaned;
            else delete nextDetails[id];
          }

          return {
            ...prev,
            marks: nextMarks,
            details: nextDetails,
            bulkNegativeGroups: removeFromBulkNegatives(prev.bulkNegativeGroups, id),
          };
        },
        true,
        {
          label: `${isAlreadyMinus ? 'Temizlendi' : '−'} ${info.label}`,
          isSafety: info.isSafety,
        }
      );
      setExpandedItemId((cur) => (cur === id ? null : cur));
    },
    [clearAiTag, mutateSession, resolveItemInfo, session.marks]
  );

  const handleToggleUncertain = useCallback(
    (id: string) => {
      clearAiTag(id);
      const currentStatus = session.marks[id];
      if (currentStatus === '?') {
        const info = resolveItemInfo(id);
        mutateSession(
          (prev) => {
            const nextMarks = { ...prev.marks };
            const nextDetails = { ...prev.details };
            delete nextMarks[id];
            delete nextDetails[id];
            return {
              ...prev,
              marks: nextMarks,
              details: nextDetails,
              bulkNegativeGroups: removeFromBulkNegatives(prev.bulkNegativeGroups, id),
            };
          },
          true,
          { label: `Temizlendi ${info.label}`, isSafety: info.isSafety }
        );
        setExpandedItemId((cur) => (cur === id ? null : cur));
      } else {
        handleSetStatus(id, '?');
        setExpandedItemId(id);
      }
    },
    [clearAiTag, handleSetStatus, mutateSession, resolveItemInfo, session.marks]
  );

  const handleUpdateDetail = useCallback(
    (id: string, patch: Partial<ItemDetail>) => {
      clearAiTag(id);
      const now = Date.now();
      const shouldPush = now - lastTextUndoTsRef.current > 1200;
      if (shouldPush) lastTextUndoTsRef.current = now;
      const info = resolveItemInfo(id);

      mutateSession(
        (prev) => ({
          ...prev,
          details: {
            ...prev.details,
            [id]: { ...(prev.details[id] ?? {}), ...patch },
          },
        }),
        shouldPush,
        { label: `Ayrıntı: ${info.label}`, isSafety: info.isSafety }
      );
    },
    [clearAiTag, mutateSession, resolveItemInfo]
  );

  const handleClearMark = useCallback(
    (id: string) => {
      clearAiTag(id);
      const info = resolveItemInfo(id);
      mutateSession(
        (prev) => {
          const nextMarks = { ...prev.marks };
          const nextDetails = { ...prev.details };
          delete nextMarks[id];
          delete nextDetails[id];
          return {
            ...prev,
            marks: nextMarks,
            details: nextDetails,
            bulkNegativeGroups: removeFromBulkNegatives(prev.bulkNegativeGroups, id),
          };
        },
        true,
        { label: `Temizlendi ${info.label}`, isSafety: info.isSafety }
      );
      setExpandedItemId((cur) => (cur === id ? null : cur));
    },
    [clearAiTag, mutateSession, resolveItemInfo]
  );

  const handleSetChoice = useCallback(
    (choiceId: string, value: string) => {
      mutateSession(
        (prev) => {
          const nextChoices = { ...prev.choices };
          if (nextChoices[choiceId] === value) {
            delete nextChoices[choiceId];
          } else {
            nextChoices[choiceId] = value;
          }
          return { ...prev, choices: nextChoices };
        },
        true,
        { label: `Seçim: ${value}`, isSafety: false }
      );
    },
    [mutateSession]
  );

  const handleSetText = useCallback(
    (textId: string, value: string) => {
      const now = Date.now();
      const shouldPush = now - lastTextUndoTsRef.current > 1500;
      if (shouldPush) lastTextUndoTsRef.current = now;

      mutateSession(
        (prev) => ({
          ...prev,
          texts: { ...prev.texts, [textId]: value },
        }),
        shouldPush,
        {
          label: textId === 'guv_plan_not' ? 'Güvenlik / izlem planı notu' : 'Serbest alan güncellendi',
          isSafety: textId === 'guv_plan_not',
        }
      );
    },
    [mutateSession]
  );

  const handleMarkRestNo = useCallback(
    (groupId: string) => {
      let targetItems: ClinicalItem[] = [];
      let targetGroupTitle = '';
      let isPermitted = false;

      for (const axis of CLINICAL_AXES) {
        const group = axis.groups.find((g) => g.id === groupId);
        if (group) {
          // Strict clinical guardrail: NEVER bulk-negate Safety, Observation, or restricted Medical groups
          isPermitted =
            !axis.isSafety &&
            !group.isObservation &&
            group.allowMarkRestNo !== false;
          targetGroupTitle = group.title;
          if (isPermitted) {
            targetItems = getGroupItems(group, prefs, session, false);
          }
          break;
        }
      }
      if (!isPermitted) return;

      const toMark = targetItems.filter((item) => !session.marks[item.id]);
      if (toMark.length === 0) return;

      mutateSession(
        (prev) => {
          const nextMarks = { ...prev.marks };
          const newlyBulkIds: string[] = [];
          for (const item of toMark) {
            if (!nextMarks[item.id]) {
              nextMarks[item.id] = '-';
              newlyBulkIds.push(item.id);
            }
          }
          const existingBulk = prev.bulkNegativeGroups[groupId] ?? [];
          const mergedBulk = Array.from(new Set([...existingBulk, ...newlyBulkIds]));
          return {
            ...prev,
            marks: nextMarks,
            bulkNegativeGroups: {
              ...prev.bulkNegativeGroups,
              [groupId]: mergedBulk,
            },
          };
        },
        true,
        { label: `Toplu yok: ${targetGroupTitle} (${toMark.length})`, isSafety: false }
      );
    },
    [mutateSession, prefs, session]
  );

  const handleAddCustomItem = useCallback(
    (groupId: string, label: string, permanent: boolean) => {
      const newId = `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const newItem: ClinicalItem = { id: newId, label };

      if (permanent) {
        setPrefs((prev) => {
          const updated: ClinicianPrefs = {
            ...prev,
            customItems: {
              ...prev.customItems,
              [groupId]: [...(prev.customItems[groupId] ?? []), newItem],
            },
          };
          saveClinicianPrefs(updated);
          return updated;
        });
      } else {
        mutateSession(
          (prev) => ({
            ...prev,
            sessionCustomItems: {
              ...prev.sessionCustomItems,
              [groupId]: [...(prev.sessionCustomItems[groupId] ?? []), newItem],
            },
            marks: { ...prev.marks, [newId]: '+' },
          }),
          true,
          { label: `+ ${label}`, isSafety: false }
        );
      }
    },
    [mutateSession]
  );

  const handleEditToggleItem = useCallback((id: string) => {
    // Hard lock: Safety axis and 6A Organic items cannot be hidden
    if (isItemLockedFromHiding(id)) return;

    setPrefs((prev) => {
      // If it's a permanent custom item, remove it
      let foundCustomGroup: string | null = null;
      for (const [gId, list] of Object.entries(prev.customItems)) {
        if (list.some((x) => x.id === id)) {
          foundCustomGroup = gId;
          break;
        }
      }
      if (foundCustomGroup) {
        const updated: ClinicianPrefs = {
          ...prev,
          customItems: {
            ...prev.customItems,
            [foundCustomGroup]: prev.customItems[foundCustomGroup].filter((x) => x.id !== id),
          },
        };
        saveClinicianPrefs(updated);
        return updated;
      }

      // Otherwise toggle hide/unhide for standard unlocked item
      const exists = prev.hiddenIds.includes(id);
      const updated: ClinicianPrefs = {
        ...prev,
        hiddenIds: exists ? prev.hiddenIds.filter((x) => x !== id) : [...prev.hiddenIds, id],
      };
      saveClinicianPrefs(updated);
      return updated;
    });
  }, []);

  const handleToggleModule = useCallback((moduleId: string, open: boolean) => {
    setSession((prev) => ({
      ...prev,
      moduleOverrides: { ...prev.moduleOverrides, [moduleId]: open },
    }));
  }, []);

  const handleToggleRestRdmNormal = useCallback(() => {
    const nextVal = !session.restRdmNormal;
    mutateSession(
      (prev) => ({
        ...prev,
        restRdmNormal: !prev.restRdmNormal,
      }),
      true,
      {
        label: nextVal ? 'Geri kalan RDM olağan' : 'Geri kalan RDM olağan kaldırıldı',
        isSafety: false,
      }
    );
  }, [mutateSession, session.restRdmNormal]);

  // Encounter-isolated AI Extraction request (returns preview suggestions; does NOT write directly to map)
  const handleRequestExtract = useCallback(
    async (freeText: string): Promise<ExtractResult | null> => {
      const reqEncounterId = activeEncounterIdRef.current;
      const controller = new AbortController();
      abortControllersRef.current.add(controller);

      try {
        const result = await requestFreeTextExtraction(freeText, {
          signal: controller.signal,
          pin: appPin || undefined,
        });
        // Discard stale response if user switched patient while in flight
        if (controller.signal.aborted || activeEncounterIdRef.current !== reqEncounterId) {
          return null;
        }
        return result;
      } catch (err) {
        if (controller.signal.aborted || activeEncounterIdRef.current !== reqEncounterId) {
          return null;
        }
        if (err instanceof PinRequiredError) {
          setServerPinRequired(true);
          setPinPromptOpen(true);
          setPinPromptError(err.message);
        }
        throw err;
      } finally {
        abortControllersRef.current.delete(controller);
      }
    },
    [appPin]
  );

  // Clinician-confirmed AI suggestions → single Undo step, NEVER overwrites clinician's existing marks, NEVER '-' on Safety
  const handleConfirmSuggestions = useCallback(
    (approved: {
      marks: ExtractedMark[];
      choices: ExtractedChoice[];
      texts: ExtractedText[];
      restRdmNormal?: boolean;
    }): { appliedCount: number; skippedExisting: number } => {
      let appliedCount = 0;
      let skippedExisting = 0;
      let touchedSafety = false;
      const newlyTagged: string[] = [];

      const nextSession = cloneSession(session);

      for (const m of approved.marks) {
        if (nextSession.marks[m.id]) {
          skippedExisting++;
          continue;
        }
        const meta = ITEM_INDEX[m.id];
        if (!meta) continue;
        // Defense-in-depth: never apply '-' on Safety from AI
        if (meta.axisId === 'guvenlik' && m.status === '-') {
          continue;
        }
        if (meta.axisId === 'guvenlik') touchedSafety = true;

        nextSession.marks[m.id] = m.status;
        nextSession.bulkNegativeGroups = removeFromBulkNegatives(nextSession.bulkNegativeGroups, m.id);

        const detail: ItemDetail = {};
        if (m.status !== '-') {
          if (m.durationChip) detail.durationChip = m.durationChip;
          if (m.durationText) detail.durationText = m.durationText;
          if (m.frequency) detail.frequency = m.frequency;
          if (m.severity) detail.severity = m.severity;
          if (m.course) detail.course = m.course;
        }
        if (m.period) detail.period = m.period;
        if (m.source) {
          detail.source = m.source;
        } else if (meta.isObservation) {
          detail.source = 'Gözlem';
        }
        if (Object.keys(detail).length > 0) {
          nextSession.details[m.id] = detail;
        }
        newlyTagged.push(m.id);
        appliedCount++;
      }

      for (const c of approved.choices) {
        if (nextSession.choices[c.id]) {
          skippedExisting++;
          continue;
        }
        nextSession.choices[c.id] = c.value;
        appliedCount++;
      }

      for (const t of approved.texts) {
        if (nextSession.texts[t.id]?.trim()) {
          skippedExisting++;
          continue;
        }
        nextSession.texts[t.id] = t.value;
        appliedCount++;
      }

      if (approved.restRdmNormal) {
        if (nextSession.restRdmNormal) {
          skippedExisting++;
        } else {
          nextSession.restRdmNormal = true;
          appliedCount++;
        }
      }

      if (appliedCount > 0) {
        mutateSession(() => nextSession, true, {
          label: `AI önerisinden ${appliedCount} alan onaylandı`,
          isSafety: touchedSafety,
        });
        if (newlyTagged.length > 0) {
          setAiTaggedIds((prev) => {
            const next = new Set(prev);
            for (const id of newlyTagged) next.add(id);
            return next;
          });
        }
      }

      return { appliedCount, skippedExisting };
    },
    [mutateSession, session]
  );

  // Demo & Reset handlers (strictly isolate encounterId + abort in-flight AI requests)
  const handleLoadDemo = () => {
    abortAllAiRequests();
    const demoSession = createDemoSession();
    activeEncounterIdRef.current = demoSession.encounterId;
    setSession(demoSession);
    setHistory([]);
    setAiTaggedIds(new Set());
    setAiAuditItems([]);
    setAiAuditError(null);
    setIsNoteCustom(false);
    setIsNoteAiPolished(false);
    setCustomNoteText('');
    setAiPolishError(null);
    setSessionRevision(0);
    setSyncedRevision(0);
    setLastChangeSummary(null);
    setExpandedItemId(null);
    setSearchQuery('');
    setViewMode('all');
    setActiveGateId(null);
    setToolsMenuOpen(false);
  };

  const handleConfirmReset = () => {
    abortAllAiRequests();
    const emptySession = createEmptySession();
    activeEncounterIdRef.current = emptySession.encounterId;
    setSession(emptySession);
    setHistory([]);
    setAiTaggedIds(new Set());
    setAiAuditItems([]);
    setAiAuditError(null);
    setAiPolishError(null);
    setExpandedItemId(null);
    setSearchQuery('');
    setViewMode('all');
    setActiveGateId(null);
    setIsNoteCustom(false);
    setIsNoteAiPolished(false);
    setCustomNoteText('');
    setSessionRevision(0);
    setSyncedRevision(0);
    setLastChangeSummary(null);
    setConfirmReset(false);
    setToolsMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Derived clinical data (0 ms deterministic)
  const anyInput = useMemo(() => hasAnySessionInput(session), [session]);
  const blindspots = useMemo(() => evaluateBlindspots(session), [session]);
  const deterministicNote = useMemo(
    () => buildClinicalNote(session, prefs, noteOptions),
    [session, prefs, noteOptions]
  );
  const deterministicRdmOnly = useMemo(
    () => buildRdmText(session, prefs, noteOptions.rdmMode),
    [session, prefs, noteOptions.rdmMode]
  );

  const displayedNote = isNoteCustom || isNoteAiPolished ? customNoteText : deterministicNote;
  const rdmOnlyText = useMemo(() => {
    if (isNoteAiPolished && customNoteText.trim()) {
      const proseMatch = customNoteText.match(
        /RUHSAL DURUM MUAYENESİ[^\n]*\n+([\s\S]*?)(?:\n{2,}(?:GÜVENLİK|FORMÜLASYON|Sorgulanmayan)|$)/i
      );
      if (proseMatch && proseMatch[1]?.trim()) {
        return proseMatch[1].trim();
      }
      const routineMatch = customNoteText.match(
        /(?:^|\n)((?:Kesitsel\s+)?RDM\s*:[\s\S]*?)(?:\n(?:Plan\s*:|Sorgulanmayan)|$)/i
      );
      if (routineMatch && routineMatch[1]?.trim()) {
        return routineMatch[1].trim();
      }
    }
    return deterministicRdmOnly;
  }, [isNoteAiPolished, customNoteText, deterministicRdmOnly]);
  const hasMapDrift = (isNoteCustom || isNoteAiPolished) && sessionRevision > syncedRevision;

  // Encounter-isolated AI Audit handler
  const handleRunAiAudit = async () => {
    if (!anyInput || aiAuditLoading) return;
    const reqEncounterId = activeEncounterIdRef.current;
    const controller = new AbortController();
    abortControllersRef.current.add(controller);

    setAiAuditLoading(true);
    setAiAuditError(null);
    try {
      const items = await requestClinicalAudit(session, prefs, {
        signal: controller.signal,
        pin: appPin || undefined,
      });
      if (controller.signal.aborted || activeEncounterIdRef.current !== reqEncounterId) {
        return;
      }
      setAiAuditItems(items);
      if (items.length === 0) {
        setAiAuditError('Mevcut işaretlerde çapraz çelişki veya ek ilaç güvenlik uyarısı saptanmadı.');
      }
    } catch (err) {
      if (controller.signal.aborted || activeEncounterIdRef.current !== reqEncounterId) {
        return;
      }
      if (err instanceof PinRequiredError) {
        setServerPinRequired(true);
        setPinPromptOpen(true);
        setPinPromptError(err.message);
      }
      setAiAuditError(
        err instanceof Error
          ? err.message
          : 'Denetim servisine ulaşılamadı. 14 kurallı deterministik denetim aktiftir.'
      );
    } finally {
      abortControllersRef.current.delete(controller);
      if (activeEncounterIdRef.current === reqEncounterId) {
        setAiAuditLoading(false);
      }
    }
  };

  // Encounter-isolated AI Polish Note handler
  const handleRunAiPolish = async () => {
    if (!anyInput || aiPolishLoading) return;
    const reqEncounterId = activeEncounterIdRef.current;
    const reqRevision = sessionRevision;
    const controller = new AbortController();
    abortControllersRef.current.add(controller);

    setAiPolishLoading(true);
    setAiPolishError(null);
    try {
      const polished = await requestNotePolish(
        session,
        prefs,
        deterministicNote,
        noteOptions.includeNegatives,
        noteOptions.format === 'prose' ? 'prose' : 'routine',
        noteOptions.rdmMode,
        customSystemInstruction || undefined,
        {
          signal: controller.signal,
          pin: appPin || undefined,
        }
      );
      if (controller.signal.aborted || activeEncounterIdRef.current !== reqEncounterId) {
        return;
      }
      setCustomNoteText(polished);
      setIsNoteAiPolished(true);
      setIsNoteCustom(false);
      setSyncedRevision(reqRevision);
    } catch (err) {
      if (controller.signal.aborted || activeEncounterIdRef.current !== reqEncounterId) {
        return;
      }
      if (err instanceof PinRequiredError) {
        setServerPinRequired(true);
        setPinPromptOpen(true);
        setPinPromptError(err.message);
      }
      setAiPolishError(
        err instanceof Error
          ? err.message
          : 'Akıcı HBYS metni oluşturulamadı. Deterministik not korunuyor.'
      );
    } finally {
      abortControllersRef.current.delete(controller);
      if (activeEncounterIdRef.current === reqEncounterId) {
        setAiPolishLoading(false);
      }
    }
  };

  const handleNoteFormatChange = (format: NoteFormat) => {
    setNoteOptions((prev) => ({ ...prev, format }));
    setIsNoteCustom(false);
    setIsNoteAiPolished(false);
    setSyncedRevision(sessionRevision);
  };

  const handleNoteManualEdit = (val: string) => {
    setCustomNoteText(val);
    setIsNoteCustom(true);
    if (!isNoteCustom && !isNoteAiPolished) {
      setSyncedRevision(sessionRevision);
    }
  };

  const handleResyncDeterministicNote = () => {
    setIsNoteCustom(false);
    setIsNoteAiPolished(false);
    setCustomNoteText('');
    setSyncedRevision(sessionRevision);
    setAiPolishError(null);
  };

  const handleOpenSystemInstructionModal = () => {
    setSysPromptDraft(customSystemInstruction || CANONICAL_CLINICAL_SYSTEM_INSTRUCTION);
    setSysPromptCopied(false);
    setSysPromptModalOpen(true);
    setToolsMenuOpen(false);
  };

  const handleSaveSystemInstruction = () => {
    const trimmed = sysPromptDraft.trim();
    const isDefault = !trimmed || trimmed === CANONICAL_CLINICAL_SYSTEM_INSTRUCTION.trim();
    const nextValue = isDefault ? '' : trimmed;
    setCustomSystemInstruction(nextValue);
    try {
      if (nextValue) {
        localStorage.setItem(SYSTEM_INSTRUCTION_STORAGE_KEY, nextValue);
      } else {
        localStorage.removeItem(SYSTEM_INSTRUCTION_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
    setSysPromptModalOpen(false);
  };

  const handleCopySystemInstruction = async () => {
    const payload = sysPromptDraft.trim() || CANONICAL_CLINICAL_SYSTEM_INSTRUCTION;
    try {
      await navigator.clipboard.writeText(payload);
      setSysPromptCopied(true);
      setTimeout(() => setSysPromptCopied(false), 1800);
    } catch {
      const ta = document.getElementById('system-instruction-textarea') as HTMLTextAreaElement | null;
      if (ta) {
        ta.focus();
        ta.select();
        try {
          document.execCommand('copy');
          setSysPromptCopied(true);
          setTimeout(() => setSysPromptCopied(false), 1800);
        } catch {
          // manual copy fallback
        }
      }
    }
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinDraft.trim();
    setAppPin(cleaned);
    setPinPromptError(null);
    setPinPromptOpen(false);
    setAiAuditError(null);
    setAiPolishError(null);
  };

  // 5-Tier Turkish-Aware Instant Search
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    return searchClinicalItems(searchQuery, prefs, session);
  }, [searchQuery, prefs, session]);

  const activeGate = useMemo(
    () => (activeGateId ? COMPLAINT_GATES.find((g) => g.id === activeGateId) ?? null : null),
    [activeGateId]
  );

  const complaintQuoteGates = useMemo(
    () => COMPLAINT_GATES.filter((g) => g.kind !== 'shortcut'),
    []
  );
  const shortcutGates = useMemo(
    () => COMPLAINT_GATES.filter((g) => g.kind === 'shortcut'),
    []
  );

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Print-only clean HBYS output */}
      <div className="hidden print-only">
        <h1 className="mb-3 text-lg font-bold">
          {session.isSyntheticDemo ? '[SENTETİK ÖRNEK] ' : ''}Poliklinik Görüşme Notu
        </h1>
        <div>
          {session.isSyntheticDemo && displayedNote && !displayedNote.startsWith('[SENTETİK ÖRNEK]')
            ? `[SENTETİK ÖRNEK]\n\n${displayedNote}`
            : displayedNote || 'Kayıtlı bulgu bulunmamaktadır.'}
        </div>
      </div>

      {/* Sticky Compact Clinical Control Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-950/95">
        {/* Row 1: Brand + Core Mode + Safety + Search + Undo + Sorular + Yeni hasta + ⋯ Tools */}
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setViewMode('all');
                setActiveGateId(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-left text-[17px] font-bold tracking-tight text-[#1e3a8a] whitespace-nowrap shrink-0 dark:text-blue-300"
            >
              Poliklinik Görüşme Haritası
            </button>

            <div
              className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900"
              role="group"
              aria-label="Görünüm modu"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'all' && !searchQuery}
                onClick={() => {
                  setSearchQuery('');
                  setViewMode('all');
                  setActiveGateId(null);
                }}
                className={`min-h-[34px] rounded-md px-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  viewMode === 'all' && !searchQuery
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Tüm Eksenler
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'quick' && !searchQuery}
                onClick={() => {
                  setSearchQuery('');
                  setViewMode('quick');
                  setActiveGateId(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`min-h-[34px] rounded-md px-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  viewMode === 'quick' && !searchQuery
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Kısa Görünüm
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleJumpToTarget('guvenlik')}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 text-[13.5px] font-bold text-[#b3142b] transition-colors hover:bg-[#b3142b] hover:text-white whitespace-nowrap shrink-0 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-700 dark:hover:text-white"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Güvenlik</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative min-w-[200px] flex-1 max-w-[380px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ara (anhedoni, akatizi, okb, deliryum, intihar...)"
              aria-label="Eşanlamlı belirti veya eksen ara"
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-slate-50 pl-8 pr-8 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:bg-slate-950"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Aramayı temizle"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Simplified Top Utilities */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              title="Son işlemi geri al (Ctrl+Z)"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-[13px] font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Geri al</span>
              {history.length > 0 && (
                <span className="font-clinical-mono text-[11.5px] tabular-nums text-slate-400">
                  ({history.length})
                </span>
              )}
            </button>

            <button
              type="button"
              aria-pressed={showQuestions}
              onClick={() => setShowQuestions((prev) => !prev)}
              title="Her belirtinin altında örnek sorgulama sorularını / muayene ipuçlarını göster veya gizle"
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                showQuestions
                  ? 'border-[#1e3a8a] bg-[#1e3a8a] text-white dark:border-blue-500 dark:bg-blue-600'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <MessageSquareQuote className="h-3.5 w-3.5" />
              <span>Sorular</span>
            </button>

            {confirmReset ? (
              <div className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-0.5 whitespace-nowrap shrink-0 dark:border-rose-800 dark:bg-rose-950/70">
                <span className="text-[12.5px] font-semibold text-[#b3142b] dark:text-rose-200">
                  Silinsin mi?
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[30px] rounded bg-[#b3142b] px-2 text-[12px] font-bold text-white hover:bg-rose-800"
                >
                  Evet, temizle
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[30px] rounded px-1.5 text-[12px] text-slate-600 hover:bg-white/60 dark:text-slate-300"
                >
                  İptal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => (anyInput ? setConfirmReset(true) : handleConfirmReset())}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-[13px] font-medium text-slate-700 hover:border-rose-300 hover:text-[#b3142b] whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-rose-700 dark:hover:text-rose-300"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>Yeni hasta</span>
              </button>
            )}

            {/* Consolidated Tools (⋯) Dropdown Menu */}
            <div ref={toolsMenuRef} className="relative shrink-0">
              <button
                type="button"
                aria-expanded={toolsMenuOpen}
                aria-haspopup="menu"
                aria-label="Araçlar menüsü"
                onClick={() => {
                  setToolsMenuOpen((o) => !o);
                  setPinDraft(appPin);
                }}
                className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                  toolsMenuOpen || isEditMode
                    ? 'border-[#1e3a8a] bg-blue-50 text-[#1e3a8a] dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-200'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <MoreHorizontal className="h-4 w-4" />
                <span className="hidden sm:inline">Araçlar</span>
              </button>

              {toolsMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+6px)] z-50 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsEditMode((prev) => !prev);
                      setExpandedItemId(null);
                      setToolsMenuOpen(false);
                    }}
                    className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13.5px] font-medium transition-colors ${
                      isEditMode
                        ? 'bg-[#1e3a8a] text-white dark:bg-blue-600'
                        : 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Edit3 className="h-4 w-4 shrink-0" />
                    <span>{isEditMode ? 'Liste düzenlemeyi bitir' : 'Listeyi düzenle'}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLoadDemo}
                    className="mt-0.5 flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13.5px] font-medium text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <FlaskConical className="h-4 w-4 shrink-0" />
                    <span>Sentetik örnek vaka yükle</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleOpenSystemInstructionModal}
                    className="mt-0.5 flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-[13.5px] font-medium text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <FileCode2 className="h-4 w-4 shrink-0 text-[#1e3a8a] dark:text-blue-400" />
                      <span>Sistem Talimatı (Not Motoru)</span>
                    </span>
                    {customSystemInstruction && (
                      <span className="text-[11px] font-semibold text-[#1e3a8a] dark:text-blue-300">
                        özel
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
                      setToolsMenuOpen(false);
                    }}
                    className="mt-0.5 flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13.5px] font-medium text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4 shrink-0" />
                    ) : (
                      <Moon className="h-4 w-4 shrink-0" />
                    )}
                    <span>{theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}</span>
                  </button>

                  {/* Optional Memory-Only AI Access PIN */}
                  <div className="mt-2 border-t border-slate-200 pt-2.5 px-2 pb-1 dark:border-slate-800">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                        <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                        <span>AI Erişim PIN’i</span>
                      </span>
                      {serverPinRequired && (
                        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          {appPin ? 'Girildi' : 'Gerekli'}
                        </span>
                      )}
                    </div>
                    <form onSubmit={handleSavePin} className="flex items-center gap-1.5">
                      <input
                        type="password"
                        value={pinDraft}
                        onChange={(e) => setPinDraft(e.target.value)}
                        placeholder="Sunucu PIN kodu (varsa)"
                        autoComplete="off"
                        className="min-h-[34px] min-w-0 flex-1 rounded-md border border-slate-300 bg-slate-50 px-2.5 text-[12.5px] text-slate-900 focus:border-[#2340c4] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <button
                        type="submit"
                        className="min-h-[34px] rounded-md bg-slate-800 px-2.5 text-[12px] font-semibold text-white hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600"
                      >
                        Kaydet
                      </button>
                    </form>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Yalnızca bellekte tutulur.</span>
                      {appPin && (
                        <button
                          type="button"
                          onClick={() => {
                            setAppPin('');
                            setPinDraft('');
                          }}
                          className="text-rose-600 hover:underline dark:text-rose-400"
                        >
                          Temizle
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: 9 Main Axes Quick-Jump Strip */}
        <nav
          aria-label="9 Ana Eksen"
          className="hidden border-t border-slate-100 bg-slate-50/70 sm:block dark:border-slate-800/80 dark:bg-slate-900/50"
        >
          <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 py-1 sm:px-6">
            {CLINICAL_AXES.map((axis) => {
              const markCount = countAxisMarks(axis, session, prefs);
              return (
                <button
                  key={axis.id}
                  type="button"
                  onClick={() => handleJumpToTarget(axis.id)}
                  className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[13.5px] transition-colors whitespace-nowrap ${
                    axis.isSafety
                      ? 'font-bold text-[#b3142b] hover:bg-rose-100/70 dark:text-rose-400 dark:hover:bg-rose-950/60'
                      : 'font-medium text-slate-700 hover:bg-slate-200/70 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  <span>
                    {axis.order}. {axis.shortTitle}
                  </span>
                  {markCount > 0 && (
                    <span
                      className={`font-clinical-mono text-[11.5px] font-semibold tabular-nums ${
                        axis.isSafety
                          ? 'text-[#b3142b] dark:text-rose-300'
                          : 'text-[#1e3a8a] dark:text-blue-300'
                      }`}
                    >
                      {markCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Inline AI Access PIN Prompt (shown on 401 PIN_REQUIRED) */}
      {pinPromptOpen && (
        <div className="no-print border-b border-amber-300 bg-amber-50 px-4 py-2.5 dark:border-amber-800 dark:bg-amber-950/50">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 sm:px-2">
            <div className="flex items-center gap-2 text-[13.5px] text-amber-950 dark:text-amber-100">
              <KeyRound className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
              <span>
                <strong>AI Erişim PIN’i Gerekli:</strong>{' '}
                {pinPromptError || 'Bu sunucuda AI yardımcıları PIN ile korunmaktadır.'}
              </span>
            </div>
            <form onSubmit={handleSavePin} className="flex items-center gap-1.5">
              <input
                type="password"
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value)}
                placeholder="PIN kodu"
                autoComplete="off"
                autoFocus
                className="min-h-[34px] w-36 rounded-md border border-amber-400 bg-white px-2.5 text-[13px] text-slate-900 focus:border-[#2340c4] focus:outline-none dark:border-amber-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                className="min-h-[34px] rounded-md bg-amber-800 px-3 text-[12.5px] font-semibold text-white hover:bg-amber-900 dark:bg-amber-600"
              >
                Uygula
              </button>
              <button
                type="button"
                onClick={() => setPinPromptOpen(false)}
                className="min-h-[34px] rounded-md px-2 text-[12.5px] text-amber-900 hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/40"
              >
                Kapat
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Prominent Synthetic Demo Banner */}
      {session.isSyntheticDemo && (
        <div
          role="status"
          className="no-print border-b border-amber-300 bg-amber-50 px-4 py-2 text-[13.5px] text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
        >
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 sm:px-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
              <span>
                <strong className="tracking-wide">SENTETİK ÖRNEK</strong> — Gerçek hasta verisi
                değildir. Kopyalanan ve yazdırılan notun başına otomatik olarak{' '}
                <code className="font-clinical-mono font-semibold">[SENTETİK ÖRNEK]</code> eklenir.
              </span>
            </div>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="min-h-[32px] rounded-md border border-amber-400 bg-white px-3 text-[12.5px] font-semibold text-amber-950 hover:bg-amber-100 whitespace-nowrap dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-900/40"
            >
              Örneği temizle (Yeni hasta)
            </button>
          </div>
        </div>
      )}

      {/* Edit Mode Banner */}
      {isEditMode && (
        <div className="no-print border-b border-blue-200 bg-blue-50 px-4 py-2 text-[14px] text-[#1e3a8a] dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 sm:px-2">
            <span>
              <strong>Liste Düzenleme Modu:</strong> Standart maddelere dokunarak gizleyebilir/gösterebilir,
              alt gruplardan kalıcı madde ekleyebilirsiniz. Güvenlik ve 6A Organik maddeleri kilitlidir.
            </span>
            <button
              type="button"
              onClick={() => setIsEditMode(false)}
              className="min-h-[32px] rounded-md bg-[#1e3a8a] px-3 text-[13px] font-semibold text-white dark:bg-blue-600"
            >
              Düzenlemeyi bitir
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Clinical Workspace */}
      <div className="no-print mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 pb-16 pt-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start">
        {/* Left Clinical Workspace */}
        <main className="min-w-0">
          {/* Collapsible 1-line Quick Free-Text / Dictation Extractor (AI with Preview & Confirm) */}
          <QuickExtractBar
            encounterId={session.encounterId}
            existingMarks={session.marks}
            existingChoices={session.choices}
            existingTexts={session.texts}
            existingRestRdmNormal={session.restRdmNormal}
            onRequestExtract={handleRequestExtract}
            onConfirmSuggestions={handleConfirmSuggestions}
          />

          {/* 6 Şikayet Giriş Kapıları + 2 Hızlı Poliklinik Şablonu */}
          {!searchQuery && (
            <div className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[13.5px] font-bold text-slate-800 dark:text-slate-200">
                  Şikayet Giriş Kapıları ve Hızlı Şablonlar
                </span>
                <span className="text-[12.5px] text-slate-500 dark:text-slate-400">
                  Ad: Var (+) · i: Ayrıntı / Değerlendirilemedi · −: Yok · ?: Belirsiz · Boş: Sorulmadı
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {complaintQuoteGates.map((gate) => {
                  const isActive = viewMode === 'gate' && activeGateId === gate.id;
                  return (
                    <button
                      key={gate.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        if (isActive) {
                          setViewMode('all');
                          setActiveGateId(null);
                        } else {
                          setViewMode('gate');
                          setActiveGateId(gate.id);
                        }
                      }}
                      className={`min-h-[38px] rounded-lg border px-3 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                          : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-[#1e3a8a] hover:bg-blue-50/50 hover:text-[#1e3a8a] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300'
                      }`}
                    >
                      “{gate.title}”
                    </button>
                  );
                })}

                <span
                  aria-hidden="true"
                  className="mx-0.5 hidden h-6 w-px bg-slate-200 sm:inline-block dark:bg-slate-700"
                />

                {shortcutGates.map((gate) => {
                  const isActive = viewMode === 'gate' && activeGateId === gate.id;
                  return (
                    <button
                      key={gate.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        if (isActive) {
                          setViewMode('all');
                          setActiveGateId(null);
                        } else {
                          setViewMode('gate');
                          setActiveGateId(gate.id);
                        }
                      }}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                          : 'border-teal-300 bg-teal-50/70 text-teal-900 hover:border-teal-500 hover:bg-teal-100/70 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200 dark:hover:border-teal-600'
                      }`}
                    >
                      <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                      <span>{gate.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 1: 5-Tier Search Results */}
          {searchResults !== null ? (
            <section className="py-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                <div>
                  <h2 className="text-[19px] font-bold text-slate-900 dark:text-slate-100">
                    Arama sonuçları: “{searchQuery}”
                  </h2>
                  <p className="text-[13.5px] text-slate-500 dark:text-slate-400">
                    {searchResults.length} eşleşen belirti · Öncelik sırasına göre listelenmiştir.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-[13.5px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Haritaya dön</span>
                </button>
              </div>

              {searchResults.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-[15px] text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  Eşleşen belirti bulunamadı. Daha kısa bir kök deneyin (ör. “uyku”, “ses”, “akatizi”, “intihar”).
                </div>
              ) : (
                <div className="space-y-4">
                  {Array.from(
                    searchResults.reduce((map, entry) => {
                      const key = `${entry.axisId}::${entry.containerTitle}`;
                      const list = map.get(key) ?? [];
                      list.push(entry);
                      map.set(key, list);
                      return map;
                    }, new Map<string, typeof searchResults>())
                  ).map(([groupKey, entries]) => {
                    const first = entries[0];
                    const activeSearchItem = entries.find((e) => e.item.id === expandedItemId);

                    return (
                      <div
                        key={groupKey}
                        className={`rounded-xl border p-4 ${
                          first.axisId === 'guvenlik'
                            ? 'border-rose-200 bg-rose-50/45 dark:border-rose-900 dark:bg-rose-950/20'
                            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50'
                        }`}
                      >
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div
                            className={`text-[14px] font-bold ${
                              first.axisId === 'guvenlik'
                                ? 'text-[#b3142b] dark:text-rose-300'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {first.axisTitle}{' '}
                            <span className="font-normal text-slate-500 dark:text-slate-400">
                              / {first.containerTitle}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleJumpToTarget(first.axisId, first.moduleId, first.item.id)
                            }
                            className="text-[13px] font-medium text-[#1e3a8a] underline underline-offset-2 dark:text-blue-300"
                          >
                            Eksende aç →
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {entries.map((entry) => (
                            <SymptomChip
                              key={entry.item.id}
                              item={entry.item}
                              status={session.marks[entry.item.id]}
                              detail={session.details[entry.item.id]}
                              isExpanded={expandedItemId === entry.item.id}
                              isEditMode={false}
                              showQuestions={showQuestions}
                              isAiTagged={aiTaggedIds.has(entry.item.id)}
                              tone={entry.tone}
                              onTogglePlus={handleTogglePlus}
                              onToggleMinus={handleToggleMinus}
                              onToggleUncertain={handleToggleUncertain}
                              onOpenDrawer={handleOpenDrawer}
                              onEditToggleItem={handleEditToggleItem}
                            />
                          ))}
                        </div>

                        {activeSearchItem && (
                          <DetailDrawer
                            item={activeSearchItem.item}
                            status={session.marks[activeSearchItem.item.id]}
                            detail={session.details[activeSearchItem.item.id] ?? {}}
                            defaultSource={
                              activeSearchItem.isObservation
                                ? 'Gözlem'
                                : activeSearchItem.item.defaultSource
                            }
                            onSetStatus={handleSetStatus}
                            onUpdateDetail={handleUpdateDetail}
                            onClearMark={handleClearMark}
                            onClose={() => setExpandedItemId(null)}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : viewMode === 'gate' && activeGate ? (
            /* VIEW 2: Active Şikayet Giriş Kapısı or Hızlı Şablon Stream */
            <section className="py-1">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <div className="text-[12.5px] font-semibold text-[#1e3a8a] dark:text-blue-300">
                    {activeGate.kind === 'shortcut'
                      ? 'Hızlı Poliklinik Şablonu'
                      : 'Şikayet Giriş Kapısı'}
                  </div>
                  <h2 className="mt-0.5 text-[22px] font-bold text-slate-900 dark:text-slate-100">
                    {activeGate.kind === 'shortcut' ? activeGate.title : `“${activeGate.title}”`}
                  </h2>
                  <p className="mt-1 text-[14px] text-slate-500 dark:text-slate-400">
                    {activeGate.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('all');
                    setActiveGateId(null);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Tüm 9 eksene dön</span>
                </button>
              </div>

              {/* Optional Gate-Specific Choice & Text Fields (Tedavi Kontrolü / Alkol-Madde) */}
              {((activeGate.choiceFields && activeGate.choiceFields.length > 0) ||
                (activeGate.textFields && activeGate.textFields.length > 0)) && (
                <div className="mb-5 space-y-3 rounded-xl border border-teal-200/80 bg-teal-50/40 p-4 dark:border-teal-900/60 dark:bg-teal-950/20">
                  {activeGate.choiceFields?.map((cf) => (
                    <div key={cf.id} className="flex flex-wrap items-center gap-2">
                      <span className="text-[13.5px] font-semibold text-slate-800 dark:text-slate-200">
                        {cf.label}:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {cf.options.map((opt) => {
                          const selected = session.choices[cf.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => handleSetChoice(cf.id, opt)}
                              className={`min-h-[34px] rounded-md border px-2.5 text-[13px] font-medium transition-colors ${
                                selected
                                  ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {activeGate.textFields && activeGate.textFields.length > 0 && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {activeGate.textFields.map((tf) => {
                        const currentVal = session.texts[tf.id] ?? '';
                        return (
                          <div
                            key={tf.id}
                            className={`space-y-1.5 ${tf.multiline || tf.quickSnippets ? 'sm:col-span-2' : ''}`}
                          >
                            <label className="flex flex-col gap-1 text-[13.5px] font-semibold text-slate-700 dark:text-slate-300">
                              {tf.label}
                              {tf.multiline ? (
                                <textarea
                                  rows={2}
                                  value={currentVal}
                                  onChange={(e) => handleSetText(tf.id, e.target.value)}
                                  placeholder={tf.placeholder}
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px] font-normal text-slate-900 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                              ) : (
                                <input
                                  type="text"
                                  value={currentVal}
                                  onChange={(e) => handleSetText(tf.id, e.target.value)}
                                  placeholder={tf.placeholder}
                                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-[14px] font-normal text-slate-900 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                              )}
                            </label>
                            {tf.quickSnippets && tf.quickSnippets.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
                                  Hızlı ekle:
                                </span>
                                {tf.quickSnippets.map((snippet) => {
                                  const alreadyIncluded = currentVal.includes(snippet);
                                  return (
                                    <button
                                      key={snippet}
                                      type="button"
                                      onClick={() => {
                                        if (alreadyIncluded) return;
                                        const trimmed = currentVal.trim();
                                        const next = trimmed ? `${trimmed} ${snippet}` : snippet;
                                        handleSetText(tf.id, next);
                                      }}
                                      disabled={alreadyIncluded}
                                      className={`inline-flex min-h-[32px] items-center gap-1 rounded-md border px-2 text-[12px] font-medium transition-colors ${
                                        alreadyIncluded
                                          ? 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300'
                                          : 'border-slate-300 bg-white text-slate-700 hover:border-[#1e3a8a] hover:text-[#1e3a8a] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300'
                                      }`}
                                    >
                                      {alreadyIncluded ? (
                                        <Check className="h-3 w-3 shrink-0" />
                                      ) : (
                                        <Plus className="h-3 w-3 shrink-0" />
                                      )}
                                      <span>{snippet.replace(/\.$/, '')}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-6">
                {activeGate.sections.map((sec, idx) => {
                  const axis = AXIS_MAP[sec.axisId];
                  const resolvedItems = sec.itemIds
                    .map((id) => ITEM_INDEX[id])
                    .filter(Boolean);
                  const activeItemMeta = resolvedItems.find((m) => m.item.id === expandedItemId);

                  return (
                    <div
                      key={`${sec.axisId}_${idx}`}
                      className={`rounded-xl border p-4 ${
                        axis?.isSafety
                          ? 'border-rose-200 bg-rose-50/55 dark:border-rose-900 dark:bg-rose-950/20'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40'
                      }`}
                    >
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <h3
                          className={`text-[16px] font-bold ${
                            axis?.isSafety
                              ? 'text-[#b3142b] dark:text-rose-300'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {sec.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleJumpToTarget(sec.axisId)}
                          className="text-[13.5px] font-medium text-[#1e3a8a] underline underline-offset-2 dark:text-blue-300"
                        >
                          Tüm eksene git ({axis?.shortTitle}) →
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {resolvedItems.map((meta) => (
                          <SymptomChip
                            key={meta.item.id}
                            item={meta.item}
                            status={session.marks[meta.item.id]}
                            detail={session.details[meta.item.id]}
                            isExpanded={expandedItemId === meta.item.id}
                            isEditMode={false}
                            showQuestions={showQuestions}
                            isAiTagged={aiTaggedIds.has(meta.item.id)}
                            tone={meta.tone}
                            onTogglePlus={handleTogglePlus}
                            onToggleMinus={handleToggleMinus}
                            onToggleUncertain={handleToggleUncertain}
                            onOpenDrawer={handleOpenDrawer}
                            onEditToggleItem={handleEditToggleItem}
                          />
                        ))}
                      </div>

                      {activeItemMeta && (
                        <DetailDrawer
                          item={activeItemMeta.item}
                          status={session.marks[activeItemMeta.item.id]}
                          detail={session.details[activeItemMeta.item.id] ?? {}}
                          defaultSource={
                            activeItemMeta.isObservation
                              ? 'Gözlem'
                              : activeItemMeta.item.defaultSource
                          }
                          onSetStatus={handleSetStatus}
                          onUpdateDetail={handleUpdateDetail}
                          onClearMark={handleClearMark}
                          onClose={() => setExpandedItemId(null)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : viewMode === 'quick' ? (
            /* VIEW 3: Kısa Görünüm (Temel Tarama Maddeleri) */
            <section className="py-1">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="text-[21px] font-bold text-slate-900 dark:text-slate-100">
                    Kısa Görünüm — Temel Tarama
                  </h2>
                  <p className="mt-1 text-[14px] text-slate-500 dark:text-slate-400">
                    Her eksenin çekirdek tarama maddeleri. Ayrıntı ve koşullu modüller için ilgili eksen başlığına dokunun.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewMode('all')}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Tüm 9 ekseni göster
                </button>
              </div>

              {/* Başvuru quick text row */}
              <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/50">
                <label className="flex flex-col gap-1 text-[13.5px] font-semibold text-slate-700 dark:text-slate-300">
                  Kendi sözüyle yakınma
                  <input
                    type="text"
                    value={session.texts['bas_yakinma'] ?? ''}
                    onChange={(e) => handleSetText('bas_yakinma', e.target.value)}
                    placeholder="Hastanın başvuru ifadesi..."
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-[14.5px] font-normal text-slate-900 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[13.5px] font-semibold text-slate-700 dark:text-slate-300">
                  Ne zamandır / Bilgi kaynağı
                  <input
                    type="text"
                    value={session.texts['bas_sure'] ?? ''}
                    onChange={(e) => handleSetText('bas_sure', e.target.value)}
                    placeholder="ör. 3 aydır, hasta uyumlu"
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-[14.5px] font-normal text-slate-900 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="space-y-5">
                {CLINICAL_AXES.map((axis) => {
                  const quickItems: Array<{
                    item: ClinicalItem;
                    tone?: 'default' | 'safety' | 'protective';
                    isObs: boolean;
                  }> = [];
                  for (const g of axis.groups) {
                    for (const item of getGroupItems(g, prefs, session, false)) {
                      if (item.quick) {
                        quickItems.push({ item, tone: g.tone, isObs: Boolean(g.isObservation) });
                      }
                    }
                  }
                  for (const m of axis.modules) {
                    for (const item of m.items) {
                      if (
                        item.quick &&
                        (!prefs.hiddenIds.includes(item.id) || isItemLockedFromHiding(item.id))
                      ) {
                        quickItems.push({
                          item,
                          tone: axis.isSafety ? 'safety' : 'default',
                          isObs: false,
                        });
                      }
                    }
                  }
                  if (quickItems.length === 0) return null;

                  const activeQuick = quickItems.find((q) => q.item.id === expandedItemId);

                  return (
                    <div
                      key={axis.id}
                      className={`rounded-xl border p-4 ${
                        axis.isSafety
                          ? 'border-rose-200 bg-rose-50/55 dark:border-rose-900 dark:bg-rose-950/20'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40'
                      }`}
                    >
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <h3
                          className={`text-[16px] font-bold ${
                            axis.isSafety
                              ? 'text-[#b3142b] dark:text-rose-300'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {axis.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleJumpToTarget(axis.id)}
                          className="text-[13.5px] font-medium text-[#1e3a8a] underline underline-offset-2 dark:text-blue-300"
                        >
                          Ayrıntı ve modüller →
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {quickItems.map(({ item, tone }) => (
                          <SymptomChip
                            key={item.id}
                            item={item}
                            status={session.marks[item.id]}
                            detail={session.details[item.id]}
                            isExpanded={expandedItemId === item.id}
                            isEditMode={false}
                            showQuestions={showQuestions}
                            isAiTagged={aiTaggedIds.has(item.id)}
                            tone={tone}
                            onTogglePlus={handleTogglePlus}
                            onToggleMinus={handleToggleMinus}
                            onToggleUncertain={handleToggleUncertain}
                            onOpenDrawer={handleOpenDrawer}
                            onEditToggleItem={handleEditToggleItem}
                          />
                        ))}
                      </div>

                      {activeQuick && (
                        <DetailDrawer
                          item={activeQuick.item}
                          status={session.marks[activeQuick.item.id]}
                          detail={session.details[activeQuick.item.id] ?? {}}
                          defaultSource={
                            activeQuick.isObs ? 'Gözlem' : activeQuick.item.defaultSource
                          }
                          onSetStatus={handleSetStatus}
                          onUpdateDetail={handleUpdateDetail}
                          onClearMark={handleClearMark}
                          onClose={() => setExpandedItemId(null)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            /* VIEW 4 (Default): All 9 Main Axes on a Single Scrollable Page */
            <div>
              {CLINICAL_AXES.map((axis) => (
                <AxisSection
                  key={axis.id}
                  axis={axis}
                  session={session}
                  prefs={prefs}
                  expandedItemId={expandedItemId}
                  isEditMode={isEditMode}
                  showQuestions={showQuestions}
                  aiTaggedIds={aiTaggedIds}
                  flashedId={flashedId}
                  onTogglePlus={handleTogglePlus}
                  onToggleMinus={handleToggleMinus}
                  onToggleUncertain={handleToggleUncertain}
                  onSetStatus={handleSetStatus}
                  onOpenDrawer={handleOpenDrawer}
                  onUpdateDetail={handleUpdateDetail}
                  onClearMark={handleClearMark}
                  onCloseDrawer={() => setExpandedItemId(null)}
                  onSetChoice={handleSetChoice}
                  onSetText={handleSetText}
                  onMarkRestNo={handleMarkRestNo}
                  onAddCustomItem={handleAddCustomItem}
                  onEditToggleItem={handleEditToggleItem}
                  onToggleModule={handleToggleModule}
                  onToggleRestRdmNormal={handleToggleRestRdmNormal}
                  onJumpToAxis={(targetAxisId) => handleJumpToTarget(targetAxisId)}
                />
              ))}

              {/* Clinical Privacy & Epistemic Footer */}
              <footer className="mt-8 flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <p>
                  Hasta kimlik bilgisi girmeyin. Çekirdek harita tarayıcı belleğinde çalışır; hasta verisi
                  veritabanına veya yerel depolamaya kaydedilmez, sayfa yenilenince veya “Yeni hasta”
                  seçildiğinde silinir. Boş bırakılan maddeler “sorulmadı” kabul edilir; tanı puanı veya
                  risk sınıflandırması üretilmez (NICE NG225).
                </p>
              </footer>
            </div>
          )}
        </main>

        {/* Right Sticky Panel: Açık Kalanlar + Canlı HBYS Notu */}
        <RightClinicalPanel
          blindspots={blindspots}
          hasAnyInput={anyInput}
          isSyntheticDemo={session.isSyntheticDemo}
          aiAuditItems={aiAuditItems}
          aiAuditLoading={aiAuditLoading}
          aiAuditError={aiAuditError}
          onRunAiAudit={handleRunAiAudit}
          onDismissAiAuditError={() => setAiAuditError(null)}
          onJumpToTarget={handleJumpToTarget}
          noteText={displayedNote}
          rdmOnlyText={rdmOnlyText}
          noteOptions={noteOptions}
          isNoteCustom={isNoteCustom}
          isNoteAiPolished={isNoteAiPolished}
          hasMapDrift={hasMapDrift}
          lastChangeSummary={lastChangeSummary}
          aiPolishLoading={aiPolishLoading}
          aiPolishError={aiPolishError}
          onNoteFormatChange={handleNoteFormatChange}
          onNoteOptionChange={(patch) => {
            setNoteOptions((prev) => ({ ...prev, ...patch }));
            if (patch.rdmMode && !isNoteCustom && isNoteAiPolished) {
              setIsNoteAiPolished(false);
              setCustomNoteText('');
              setSyncedRevision(sessionRevision);
            }
          }}
          onNoteManualEdit={handleNoteManualEdit}
          onResyncDeterministicNote={handleResyncDeterministicNote}
          onRunAiPolish={handleRunAiPolish}
          onDismissAiPolishError={() => setAiPolishError(null)}
        />
      </div>

      {/* System Instruction Modal (View / Copy / Edit / Reset) */}
      {sysPromptModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sys-prompt-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSysPromptModalOpen(false);
          }}
        >
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h2
                  id="sys-prompt-modal-title"
                  className="text-[18px] font-bold text-slate-900 dark:text-slate-100"
                >
                  Not Alma Motoru — Sistem Talimatı
                </h2>
                <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
                  AI poliklinik notu dönüştürme motoru bu sistem talimatını uygular. Metni
                  inceleyebilir, kopyalayabilir veya kendi poliklinik rutininize göre düzenleyip
                  tarayıcınızda saklayabilirsiniz (hasta verisi içermez).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSysPromptModalOpen(false)}
                aria-label="Pencereyi kapat"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <textarea
                id="system-instruction-textarea"
                value={sysPromptDraft}
                onChange={(e) => setSysPromptDraft(e.target.value)}
                rows={18}
                className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50/70 p-3.5 font-clinical-mono text-[13px] leading-relaxed text-slate-900 focus:border-[#2340c4] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <p className="mt-2 text-[12px] text-slate-500 dark:text-slate-400">
                Not: Sunucu tarafındaki değiştirilemez güvenlik sınırları (NICE NG225 risk etiketi
                yasağı, uydurma ilaç/plan yasağı ve PII maskeleme) özelleştirme yapılsa bile her
                zaman aktif kalır.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopySystemInstruction()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-[13px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {sysPromptCopied ? (
                    <Check className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>{sysPromptCopied ? 'Kopyalandı' : 'Talimatı Kopyala'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSysPromptDraft(CANONICAL_CLINICAL_SYSTEM_INSTRUCTION)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Varsayılana sıfırla</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSysPromptModalOpen(false)}
                  className="min-h-[38px] rounded-lg border border-slate-300 px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={handleSaveSystemInstruction}
                  className="min-h-[38px] rounded-lg bg-[#1e3a8a] px-4 text-[13.5px] font-semibold text-white hover:bg-[#2340c4] dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Kaydet ve Uygula
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
