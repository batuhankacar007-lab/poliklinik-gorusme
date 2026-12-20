import {
  AxisId,
  CLINICAL_AXES,
  ClinicalItem,
  ClinicianPrefs,
  SYNONYM_MAP,
  SessionState,
  getGroupItems,
  isItemLockedFromHiding,
  normalizeTurkish,
} from '../data/clinicalData';

export interface SearchResultEntry {
  axisId: AxisId;
  axisOrder: number;
  axisTitle: string;
  containerTitle: string;
  moduleId?: string;
  isObservation: boolean;
  tone?: 'default' | 'safety' | 'protective';
  item: ClinicalItem;
  tier: 1 | 2 | 3 | 4 | 5;
  subRank: number;
}

const TR_DIACRITIC_RE = /[öüşığçÖÜİŞĞÇ]/;

const SAFETY_QUERY_ROOTS = [
  'intihar',
  'suisid',
  'özkıyım',
  'ozkiyim',
  'ölüm',
  'olum',
  'kendine zarar',
  'zarar verme',
  'şiddet',
  'siddet',
  'başkasına zarar',
  'baskasina zarar',
  'silah',
  'ilaç biriktirme',
  'ilac biriktirme',
];

function trLower(s: string): string {
  return s.toLocaleLowerCase('tr-TR');
}

function isSafetyIntentQuery(raw: string): boolean {
  const qTr = trLower(raw);
  const qFold = normalizeTurkish(raw);
  const hasDiacritic = TR_DIACRITIC_RE.test(raw);
  return SAFETY_QUERY_ROOTS.some((root) => {
    if (hasDiacritic) {
      const rTr = trLower(root);
      return qTr.includes(rTr) || (qTr.length >= 3 && rTr.includes(qTr));
    }
    const rFold = normalizeTurkish(root);
    return qFold.includes(rFold) || (qFold.length >= 3 && rFold.includes(qFold));
  });
}

/**
 * 5-Tier Turkish-Aware Clinical Search:
 * Tier 1: TR-diacritic-sensitive title match (`labelTr.includes(qTr)`)
 * Tier 2: Clinical synonym match (`SYNONYM_MAP` target matches item title)
 * Tier 3: Accent-folded title fallback ONLY when query has NO Turkish diacritics
 *         (so "ölüm" NEVER matches "olumlu"/"olumsuz", while ASCII "olum" still finds "ölüm")
 * Tier 4: Item prompt / cue text match (diacritic-safe)
 * Tier 5: Group / module / axis title match (diacritic-safe)
 *
 * Safety-intent queries ("intihar", "ölüm", "suisid"...) boost `guvenlik` items to the top.
 */
export function searchClinicalItems(
  query: string,
  prefs: ClinicianPrefs,
  session: SessionState
): SearchResultEntry[] {
  const raw = query.trim();
  if (!raw) return [];

  const qTr = trLower(raw);
  const qFold = normalizeTurkish(raw);
  const hasDiacritic = TR_DIACRITIC_RE.test(raw);
  const safetyIntent = isSafetyIntentQuery(raw);

  // Collect synonym target phrases
  const synTargetsTr = new Set<string>();
  const synTargetsFold = new Set<string>();

  for (const [synKey, targets] of Object.entries(SYNONYM_MAP)) {
    const keyTr = trLower(synKey);
    const keyFold = normalizeTurkish(synKey);
    const matched = hasDiacritic
      ? keyTr.includes(qTr) || (qTr.length >= 3 && qTr.includes(keyTr))
      : keyFold.includes(qFold) || (qFold.length >= 3 && qFold.includes(keyFold));

    if (matched) {
      for (const target of targets) {
        synTargetsTr.add(trLower(target));
        if (!hasDiacritic) {
          synTargetsFold.add(normalizeTurkish(target));
        }
      }
    }
  }

  const synTrList = Array.from(synTargetsTr);
  const synFoldList = Array.from(synTargetsFold);
  const hiddenSet = new Set(prefs.hiddenIds);

  const results: SearchResultEntry[] = [];

  const evaluateItem = (
    item: ClinicalItem,
    axisId: AxisId,
    axisOrder: number,
    axisTitle: string,
    axisShortTitle: string,
    containerTitle: string,
    containerExtra: string,
    isObservation: boolean,
    tone: 'default' | 'safety' | 'protective' | undefined,
    moduleId?: string
  ) => {
    const labelTr = trLower(item.label);
    const labelFold = normalizeTurkish(item.label);
    const promptTr = trLower(item.prompt ?? '');
    const promptFold = normalizeTurkish(item.prompt ?? '');
    const containerTr = trLower(`${containerTitle} ${containerExtra}`);
    const containerFold = normalizeTurkish(`${containerTitle} ${containerExtra}`);
    const axisTr = trLower(`${axisTitle} ${axisShortTitle}`);
    const axisFold = normalizeTurkish(`${axisTitle} ${axisShortTitle}`);

    let tier: 1 | 2 | 3 | 4 | 5 | null = null;
    let subRank = 10;

    // Tier 1: Direct TR-diacritic-sensitive title match
    if (labelTr.includes(qTr)) {
      tier = 1;
      subRank = labelTr === qTr ? 0 : labelTr.startsWith(qTr) ? 1 : 2;
    }

    // Tier 2: Clinical synonym match against item title
    if (tier === null && synTrList.length > 0) {
      if (synTrList.some((t) => labelTr.includes(t))) {
        tier = 2;
        subRank = 0;
      } else if (!hasDiacritic && synFoldList.some((t) => labelFold.includes(t))) {
        tier = 2;
        subRank = 1;
      }
    }

    // Tier 3: Accent-folded title fallback ONLY when query has NO Turkish diacritics
    if (tier === null && !hasDiacritic && labelFold.includes(qFold)) {
      tier = 3;
      subRank = labelFold.startsWith(qFold) ? 0 : 1;
    }

    // Tier 4: Prompt text match (diacritic-safe)
    if (tier === null) {
      if (promptTr.includes(qTr)) {
        tier = 4;
        subRank = 0;
      } else if (synTrList.some((t) => promptTr.includes(t))) {
        tier = 4;
        subRank = 1;
      } else if (!hasDiacritic && promptFold.includes(qFold)) {
        tier = 4;
        subRank = 2;
      }
    }

    // Tier 5: Group / module / axis title match (diacritic-safe)
    if (tier === null) {
      if (containerTr.includes(qTr) || axisTr.includes(qTr)) {
        tier = 5;
        subRank = 0;
      } else if (synTrList.some((t) => containerTr.includes(t) || axisTr.includes(t))) {
        tier = 5;
        subRank = 1;
      } else if (!hasDiacritic && (containerFold.includes(qFold) || axisFold.includes(qFold))) {
        tier = 5;
        subRank = 2;
      }
    }

    if (tier !== null) {
      results.push({
        axisId,
        axisOrder,
        axisTitle,
        containerTitle,
        moduleId,
        isObservation,
        tone,
        item,
        tier,
        subRank,
      });
    }
  };

  for (const axis of CLINICAL_AXES) {
    for (const group of axis.groups) {
      for (const item of getGroupItems(group, prefs, session, false)) {
        evaluateItem(
          item,
          axis.id,
          axis.order,
          axis.title,
          axis.shortTitle,
          group.title,
          '',
          Boolean(group.isObservation || item.defaultSource === 'Gözlem'),
          group.tone
        );
      }
    }
    for (const mod of axis.modules) {
      for (const item of mod.items) {
        if (hiddenSet.has(item.id) && !isItemLockedFromHiding(item.id)) continue;
        evaluateItem(
          item,
          axis.id,
          axis.order,
          axis.title,
          axis.shortTitle,
          `${mod.code} · ${mod.title}`,
          mod.description,
          Boolean(item.defaultSource === 'Gözlem'),
          axis.isSafety ? 'safety' : 'default',
          mod.id
        );
      }
    }
  }

  // Sort by effective tier (with safety-axis priority boost on safety queries), then subRank, then axisOrder
  results.sort((a, b) => {
    const aScore = a.tier - (safetyIntent && a.axisId === 'guvenlik' && a.tier <= 2 ? 0.6 : 0);
    const bScore = b.tier - (safetyIntent && b.axisId === 'guvenlik' && b.tier <= 2 ? 0.6 : 0);
    if (aScore !== bScore) return aScore - bScore;
    if (a.subRank !== b.subRank) return a.subRank - b.subRank;
    if (safetyIntent && (a.axisId === 'guvenlik') !== (b.axisId === 'guvenlik')) {
      return a.axisId === 'guvenlik' ? -1 : 1;
    }
    return a.axisOrder - b.axisOrder;
  });

  return results;
}
