import {
  ALL_VALID_CHOICE_IDS,
  AxisId,
  CLINICAL_AXES,
  COMPLAINT_GATES,
  COURSE_CHIPS,
  ClinicianPrefs,
  CourseOption,
  DURATION_CHIPS,
  FREQUENCY_CHIPS,
  ITEM_INDEX,
  SEVERITY_CHIPS,
  SOURCE_OPTIONS,
  SessionState,
  SourceOption,
} from '../data/clinicalData';
import { RdmMode, buildClinicalPayloadForAI } from './noteBuilder';

export class PinRequiredError extends Error {
  constructor(message = 'AI özellikleri için erişim PIN kodu gerekiyor.') {
    super(message);
    this.name = 'PinRequiredError';
  }
}

export interface ExtractedMark {
  id: string;
  status: '+' | '-' | '?';
  evidence: string;
  durationChip?: string;
  durationText?: string;
  frequency?: string;
  severity?: string;
  course?: CourseOption;
  period?: string;
  source?: SourceOption;
}

export interface ExtractedChoice {
  id: string;
  value: string;
  evidence: string;
}

export interface ExtractedText {
  id: string;
  value: string;
  evidence: string;
}

export interface ExtractResult {
  marks: ExtractedMark[];
  choices: ExtractedChoice[];
  texts: ExtractedText[];
  restRdmNormal?: boolean;
  restRdmNormalEvidence?: string;
  droppedUnverifiedCount: number;
  redactionCount: number;
}

export interface AiAuditItem {
  id: string;
  category: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  targetAxisId: AxisId;
}

export interface AiRequestOptions {
  signal?: AbortSignal;
  pin?: string;
}

const VALID_AXIS_ID_SET = new Set<string>([
  'basvuru',
  'duygudurum',
  'anksiyete',
  'uyku',
  'dusunce',
  'bilis',
  'islev',
  'guvenlik',
  'tibbi',
]);

// NICE NG225 risk-tier stratification filter (client defense-in-depth)
const RISK_TIER_REGEX =
  /\b(d[uü][sş][uü]k|orta|y[uü]ksek|minimal|hafif|a[gğ][ıi]r)\s+(intihar\s+|kendine\s+zarar\s+|zarar\s+|klinik\s+|genel\s+)?risk(i|li|tedir|te|ine|i\s+ta[sş][ıi])?\b|\b(low|medium|moderate|high)\s+(suicide\s+|clinical\s+)?risk\b/i;

// Client-side PII masking before sending any text to AI
const TCKN_REGEX = /(?<!\d)[1-9]\d{10}(?!\d)/g;
const EMAIL_REGEX = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE_REGEX =
  /(?<!\d)(?:\+?90[\s.-]?)?(?:\(?0?[2-5]\d{2}\)?)(?:[\s.-]?\d{3})(?:[\s.-]?\d{2})(?:[\s.-]?\d{2})(?!\d)/g;

export function maskPiiText(text: string): { masked: string; redactionCount: number } {
  let redactionCount = 0;
  let masked = text.replace(EMAIL_REGEX, () => {
    redactionCount++;
    return '[MASKELENDİ]';
  });
  masked = masked.replace(TCKN_REGEX, () => {
    redactionCount++;
    return '[MASKELENDİ]';
  });
  masked = masked.replace(PHONE_REGEX, () => {
    redactionCount++;
    return '[MASKELENDİ]';
  });
  return { masked, redactionCount };
}

function maskPiiDeep<T>(val: T): T {
  if (typeof val === 'string') {
    return maskPiiText(val).masked as unknown as T;
  }
  if (Array.isArray(val)) {
    return val.map((v) => maskPiiDeep(v)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = maskPiiDeep(v);
    }
    return out as T;
  }
  return val;
}

function normalizeEvidence(str: string): string {
  return str
    .toLocaleLowerCase('tr')
    .replace(/[“”"'`’‘]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function verifyEvidenceInText(sourceText: string, evidence: unknown): evidence is string {
  if (typeof evidence !== 'string') return false;
  const normEv = normalizeEvidence(evidence);
  if (normEv.length < 2) return false;
  return normalizeEvidence(sourceText).includes(normEv);
}

const RDM_MENTION_RE = /(^|[^\p{L}])(rdm|ruhsal\s+durum(\s+muayenesi)?)(?=[^\p{L}]|$)/iu;
const RDM_NORMAL_WORD_RE = /(^|[^\p{L}])(ola[gğ]an|normal|do[gğ]al|tabii)(?=[^\p{L}]|$)/iu;

export function verifyExplicitRdmNormal(sourceText: string, evidence: unknown): evidence is string {
  if (!verifyEvidenceInText(sourceText, evidence)) return false;
  const normSrc = normalizeEvidence(sourceText);
  const normEv = normalizeEvidence(evidence);
  return (
    RDM_MENTION_RE.test(normSrc) &&
    RDM_NORMAL_WORD_RE.test(normSrc) &&
    (RDM_MENTION_RE.test(normEv) || RDM_NORMAL_WORD_RE.test(normEv))
  );
}

function buildHeaders(pin?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (pin?.trim()) {
    headers['X-App-Pin'] = pin.trim();
  }
  return headers;
}

function buildCompactCatalog() {
  const itemCatalog = Object.values(ITEM_INDEX).map((meta) => ({
    id: meta.item.id,
    label: meta.item.label,
    axisId: meta.axisId,
    group: meta.containerTitle,
  }));

  const textFieldMap = new Map<string, string>();
  for (const axis of CLINICAL_AXES) {
    for (const tf of axis.textFields ?? []) {
      textFieldMap.set(tf.id, tf.label);
    }
    for (const g of axis.groups) {
      for (const tf of g.textFields ?? []) {
        textFieldMap.set(tf.id, tf.label);
      }
    }
    for (const m of axis.modules) {
      for (const tf of m.textFields ?? []) {
        textFieldMap.set(tf.id, tf.label);
      }
    }
  }
  for (const gate of COMPLAINT_GATES) {
    for (const tf of gate.textFields ?? []) {
      textFieldMap.set(tf.id, tf.label);
    }
  }

  const textFields = Array.from(textFieldMap.entries()).map(([id, label]) => ({ id, label }));

  return {
    itemCatalog,
    choiceCatalog: ALL_VALID_CHOICE_IDS,
    textFields,
  };
}

const VALID_DURATIONS = new Set<string>(DURATION_CHIPS);
const VALID_FREQS = new Set<string>(FREQUENCY_CHIPS);
const VALID_SEVS = new Set<string>(SEVERITY_CHIPS);
const VALID_COURSES = new Set<string>(COURSE_CHIPS);
const VALID_SOURCES = new Set<string>(SOURCE_OPTIONS);

export async function requestFreeTextExtraction(
  freeText: string,
  options: AiRequestOptions = {}
): Promise<ExtractResult> {
  const { masked, redactionCount } = maskPiiText(freeText);
  const catalog = buildCompactCatalog();

  const res = await fetch('/api/ai/extract', {
    method: 'POST',
    headers: buildHeaders(options.pin),
    signal: options.signal,
    body: JSON.stringify({ freeText: masked, ...catalog }),
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && data?.code === 'PIN_REQUIRED') {
    throw new PinRequiredError(data.error);
  }
  if (!res.ok) {
    throw new Error(data.error || 'Metin aktarımı sırasında sunucu hatası oluştu.');
  }

  let droppedUnverifiedCount = 0;

  const rawMarks = Array.isArray(data.marks) ? data.marks : [];
  const marks: ExtractedMark[] = [];
  for (const m of rawMarks as Record<string, unknown>[]) {
    if (typeof m?.id !== 'string' || !ITEM_INDEX[m.id]) continue;
    if (m.status !== '+' && m.status !== '-' && m.status !== '?') continue;

    // Hard epistemic safety guardrail: AI may NEVER suggest '-' on Safety axis
    if (ITEM_INDEX[m.id].axisId === 'guvenlik' && m.status === '-') {
      droppedUnverifiedCount++;
      continue;
    }

    // Hard verbatim evidence verification against sent text
    if (!verifyEvidenceInText(masked, m.evidence)) {
      droppedUnverifiedCount++;
      continue;
    }

    const isNegative = m.status === '-';
    marks.push({
      id: m.id,
      status: m.status,
      evidence: m.evidence.trim(),
      durationChip:
        !isNegative && typeof m.durationChip === 'string' && VALID_DURATIONS.has(m.durationChip)
          ? m.durationChip
          : undefined,
      durationText:
        !isNegative && typeof m.durationText === 'string' && m.durationText.trim()
          ? m.durationText.trim()
          : undefined,
      frequency:
        !isNegative && typeof m.frequency === 'string' && VALID_FREQS.has(m.frequency)
          ? m.frequency
          : undefined,
      severity:
        !isNegative && typeof m.severity === 'string' && VALID_SEVS.has(m.severity)
          ? m.severity
          : undefined,
      course:
        !isNegative && typeof m.course === 'string' && VALID_COURSES.has(m.course)
          ? (m.course as CourseOption)
          : undefined,
      period: typeof m.period === 'string' && m.period.trim() ? m.period.trim() : undefined,
      source:
        typeof m.source === 'string' && VALID_SOURCES.has(m.source)
          ? (m.source as SourceOption)
          : undefined,
    });
  }

  const rawChoices = Array.isArray(data.choices) ? data.choices : [];
  const choices: ExtractedChoice[] = [];
  for (const c of rawChoices as Record<string, unknown>[]) {
    if (
      typeof c?.id !== 'string' ||
      typeof c?.value !== 'string' ||
      !Array.isArray(ALL_VALID_CHOICE_IDS[c.id]) ||
      !ALL_VALID_CHOICE_IDS[c.id].includes(c.value)
    ) {
      continue;
    }
    if (!verifyEvidenceInText(masked, c.evidence)) {
      droppedUnverifiedCount++;
      continue;
    }
    choices.push({ id: c.id, value: c.value, evidence: c.evidence.trim() });
  }

  const validTextIds = new Set(catalog.textFields.map((t) => t.id));
  const rawTexts = Array.isArray(data.texts) ? data.texts : [];
  const texts: ExtractedText[] = [];
  for (const t of rawTexts as Record<string, unknown>[]) {
    if (typeof t?.id !== 'string' || !validTextIds.has(t.id) || typeof t?.value !== 'string' || !t.value.trim()) {
      continue;
    }
    if (!verifyEvidenceInText(masked, t.evidence)) {
      droppedUnverifiedCount++;
      continue;
    }
    texts.push({ id: t.id, value: t.value.trim(), evidence: t.evidence.trim() });
  }

  let restRdmNormal = false;
  let restRdmNormalEvidence: string | undefined;
  if (data.restRdmNormal === true) {
    if (verifyExplicitRdmNormal(masked, data.restRdmNormalEvidence)) {
      restRdmNormal = true;
      restRdmNormalEvidence = data.restRdmNormalEvidence.trim();
    } else {
      droppedUnverifiedCount++;
    }
  }

  return {
    marks,
    choices,
    texts,
    restRdmNormal,
    restRdmNormalEvidence,
    droppedUnverifiedCount,
    redactionCount,
  };
}

export async function requestClinicalAudit(
  session: SessionState,
  prefs: ClinicianPrefs,
  options: AiRequestOptions = {}
): Promise<AiAuditItem[]> {
  const clinicalSummary = maskPiiDeep(buildClinicalPayloadForAI(session, prefs));
  const res = await fetch('/api/ai/audit', {
    method: 'POST',
    headers: buildHeaders(options.pin),
    signal: options.signal,
    body: JSON.stringify({ clinicalSummary }),
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && data?.code === 'PIN_REQUIRED') {
    throw new PinRequiredError(data.error);
  }
  if (!res.ok) {
    throw new Error(data.error || 'Klinik denetim çağrısı başarısız oldu.');
  }

  const rawItems = Array.isArray(data.items) ? (data.items as AiAuditItem[]) : [];
  return rawItems.filter(
    (it) =>
      typeof it?.title === 'string' &&
      typeof it?.detail === 'string' &&
      VALID_AXIS_ID_SET.has(it.targetAxisId) &&
      !RISK_TIER_REGEX.test(`${it.title} ${it.detail}`)
  );
}

export async function requestNotePolish(
  session: SessionState,
  prefs: ClinicianPrefs,
  deterministicNote: string,
  includeNegatives: boolean,
  noteFormat: 'routine' | 'prose' = 'routine',
  rdmMode: RdmMode = 'short',
  customSystemInstruction?: string,
  options: AiRequestOptions = {}
): Promise<string> {
  const clinicalSummary = maskPiiDeep(buildClinicalPayloadForAI(session, prefs, rdmMode));
  const maskedNote = maskPiiText(deterministicNote).masked;

  const res = await fetch('/api/ai/polish', {
    method: 'POST',
    headers: buildHeaders(options.pin),
    signal: options.signal,
    body: JSON.stringify({
      clinicalSummary,
      deterministicNote: maskedNote,
      includeNegatives,
      noteFormat,
      rdmMode,
      ...(customSystemInstruction?.trim()
        ? { customSystemInstruction: customSystemInstruction.trim() }
        : {}),
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && data?.code === 'PIN_REQUIRED') {
    throw new PinRequiredError(data.error);
  }
  if (!res.ok) {
    throw new Error(data.error || 'Akıcı HBYS metni oluşturulamadı.');
  }

  if (typeof data.note !== 'string' || !data.note.trim()) {
    throw new Error('AI not çıktısı boş döndü.');
  }

  let polished = data.note.trim();
  if (session.isSyntheticDemo && !polished.startsWith('[SENTETİK ÖRNEK]')) {
    polished = `[SENTETİK ÖRNEK]\n\n${polished}`;
  }
  return polished;
}
