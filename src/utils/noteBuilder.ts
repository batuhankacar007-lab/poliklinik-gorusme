import {
  CLINICAL_AXES,
  ClinicalAxis,
  ClinicalItem,
  ClinicianPrefs,
  ItemDetail,
  MarkStatus,
  SessionState,
  countAxisMarks,
  getGroupItems,
  hasAnySessionInput,
} from '../data/clinicalData';

export type NoteFormat = 'routine' | 'prose' | 'observation';
export type RdmMode = 'short' | 'full';

export interface NoteOptions {
  format: NoteFormat;
  rdmMode: RdmMode;
  includeNegatives: boolean;
  includeUnaskedAxes: boolean;
  separateObservationBlock: boolean;
}

function lowerFirstTr(text: string): string {
  if (!text) return '';
  // Keep abbreviations like OKB, DEHB, GİS, OTC, ŞU AN, SCH, BAD intact
  if (/^[A-ZÇĞİÖŞÜ]{2,}/.test(text)) return text;
  return text[0].toLocaleLowerCase('tr') + text.slice(1);
}

function capFirstTr(text: string): string {
  if (!text) return '';
  return text[0].toLocaleUpperCase('tr') + text.slice(1);
}

function ensurePeriod(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function formatDetailParen(
  detail: ItemDetail | undefined,
  status: MarkStatus,
  hideGozlemSource = false
): string {
  if (!detail) return '';
  const parts: string[] = [];

  if (status === 'U') {
    if (detail.unableReason?.trim()) {
      parts.push(detail.unableReason.trim());
    }
    if (detail.source && !(hideGozlemSource && detail.source === 'Gözlem')) {
      parts.push(`kaynak: ${lowerFirstTr(detail.source)}`);
    }
    return parts.length > 0 ? ` (${parts.join(', ')})` : '';
  }

  if (status === '-') {
    // Durum geçişi güvenliği: Yok (-) maddesinde asla süre/sıklık/şiddet yazdırılmaz;
    // yalnızca anlamlıysa dönem, kaynak ve kısa not yazılır.
    if (detail.period?.trim()) parts.push(detail.period.trim());
    if (detail.note?.trim()) parts.push(detail.note.trim());
    if (detail.source && detail.source !== 'Hasta' && !(hideGozlemSource && detail.source === 'Gözlem')) {
      parts.push(`kaynak: ${lowerFirstTr(detail.source)}`);
    }
    return parts.length > 0 ? ` (${parts.join(', ')})` : '';
  }

  // '+' veya '?'
  const durationParts = [detail.durationChip, detail.durationText?.trim()].filter(Boolean);
  if (durationParts.length > 0) parts.push(durationParts.join(' — '));
  if (detail.frequency) parts.push(lowerFirstTr(detail.frequency));
  if (detail.severity) parts.push(lowerFirstTr(detail.severity));
  if (detail.course) parts.push(`gidiş: ${lowerFirstTr(detail.course)}`);
  if (detail.period?.trim()) parts.push(detail.period.trim());
  if (detail.note?.trim()) parts.push(detail.note.trim());
  if (detail.source && !(hideGozlemSource && detail.source === 'Gözlem')) {
    parts.push(`kaynak: ${lowerFirstTr(detail.source)}`);
  }
  return parts.length > 0 ? ` (${parts.join(', ')})` : '';
}

function formatItemList(
  items: ClinicalItem[],
  session: SessionState,
  includeNegatives: boolean,
  lowercaseLabels: boolean,
  hideGozlemSource = false,
  bulkNegativeIds?: Set<string>
): { pos: string[]; neg: string[]; unc: string[]; unable: string[]; hasBulkNegatives: boolean } {
  const pos: string[] = [];
  const neg: string[] = [];
  const unc: string[] = [];
  const unable: string[] = [];
  let hasBulkNegatives = false;

  for (const item of items) {
    const status = session.marks[item.id];
    if (!status) continue;
    const label = lowercaseLabels ? lowerFirstTr(item.label) : item.label;
    if (status === '+') {
      pos.push(`${label}${formatDetailParen(session.details[item.id], '+', hideGozlemSource)}`);
    } else if (status === '?') {
      unc.push(`${label}${formatDetailParen(session.details[item.id], '?', hideGozlemSource)}`);
    } else if (status === 'U') {
      unable.push(`${label}${formatDetailParen(session.details[item.id], 'U', hideGozlemSource)}`);
    } else if (status === '-' && includeNegatives) {
      if (bulkNegativeIds?.has(item.id)) {
        hasBulkNegatives = true;
      } else {
        neg.push(`${label}${formatDetailParen(session.details[item.id], '-', hideGozlemSource)}`);
      }
    }
  }
  return { pos, neg, unc, unable, hasBulkNegatives };
}

function formatGroupSegment(
  title: string,
  items: ClinicalItem[],
  session: SessionState,
  includeNegatives: boolean,
  hideGozlemSource = false,
  alwaysIncludeNegatives = false,
  groupId?: string
): string {
  const bulkIds =
    groupId && session.bulkNegativeGroups?.[groupId]?.length
      ? new Set(session.bulkNegativeGroups[groupId])
      : undefined;

  const { pos, neg, unc, unable, hasBulkNegatives } = formatItemList(
    items,
    session,
    includeNegatives || alwaysIncludeNegatives,
    true,
    hideGozlemSource,
    bulkIds
  );

  if (pos.length === 0 && neg.length === 0 && unc.length === 0 && unable.length === 0 && !hasBulkNegatives) {
    return '';
  }

  const sentences: string[] = [];
  if (pos.length > 0) {
    sentences.push(`${capFirstTr(pos.join(', '))} mevcut.`);
  }
  if (unc.length > 0) {
    sentences.push(`Belirsiz: ${unc.join(', ')}.`);
  }
  if (unable.length > 0) {
    sentences.push(`Değerlendirilemedi: ${unable.join(', ')}.`);
  }
  if (neg.length > 0 && hasBulkNegatives) {
    sentences.push(`Yok: ${neg.join(', ')}; diğerleri topluca sorgulandı, yok.`);
  } else if (neg.length > 0) {
    sentences.push(`Yok: ${neg.join(', ')}.`);
  } else if (hasBulkNegatives) {
    sentences.push('Diğerleri topluca sorgulandı, yok.');
  }
  return `${title}: ${sentences.join(' ')}`;
}

export const SUICIDE_CONCERN_IDS = [
  'guv_pasif_olum',
  'guv_donem_aktif_intihar',
  'guv_suan_aktif_intihar',
  'guv_intihar_plani',
  'guv_eylem_niyeti',
  'guv_hazirlik',
  'guv_yakin_girisim',
  'guv_intihar_disi_zarar',
] as const;

export const HOMICIDE_CONCERN_IDS = [
  'guv_baskasina_zarar',
  'guv_belirli_hedef',
  'guv_kontrolsuz_ofke',
  'guv_silah_erisimi',
] as const;

export const DEFAULT_SUICIDE_ABSENT_TEXT = 'Aktif ve pasif suisidal düşünce ve planı yok.';
export const DEFAULT_HOMICIDE_ABSENT_TEXT = 'Aktif ve pasif homisidal düşünce ve planı yok.';

function isFlaggedStatus(status?: MarkStatus): boolean {
  return status === '+' || status === '?' || status === 'U';
}

export function hasSuicideConcern(session: SessionState): boolean {
  return SUICIDE_CONCERN_IDS.some((id) => isFlaggedStatus(session.marks[id]));
}

export function hasHomicideConcern(session: SessionState): boolean {
  return HOMICIDE_CONCERN_IDS.some((id) => isFlaggedStatus(session.marks[id]));
}

function formatSingleRdmFinding(
  id: string,
  fallbackLabel: string,
  session: SessionState,
  hideGozlemSource = true
): string | null {
  const status = session.marks[id];
  if (!isFlaggedStatus(status)) return null;
  const det = formatDetailParen(session.details[id], status!, hideGozlemSource);
  if (status === '?') return `${fallbackLabel} açısından belirsiz${det}`;
  if (status === 'U') return `${fallbackLabel} değerlendirilemedi${det}`;
  return `${fallbackLabel}${det}`;
}

function collectRdmFindings(
  entries: Array<[string, string]>,
  session: SessionState,
  hideGozlemSource = true
): string[] {
  const out: string[] = [];
  for (const [id, label] of entries) {
    const f = formatSingleRdmFinding(id, label, session, hideGozlemSource);
    if (f) out.push(f);
  }
  return out;
}

function joinTrList(parts: string[]): string {
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} ve ${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')} ve ${parts[parts.length - 1]}`;
}

function collectSuicideRdmSentence(session: SessionState): string {
  if (!hasSuicideConcern(session)) {
    return DEFAULT_SUICIDE_ABSENT_TEXT;
  }
  const suicideFindings = collectRdmFindings(
    [
      ['guv_pasif_olum', 'pasif ölüm isteği'],
      ['guv_donem_aktif_intihar', 'değerlendirilen dönemde aktif intihar düşüncesi'],
      ['guv_suan_aktif_intihar', 'şu an aktif intihar düşüncesi'],
      ['guv_intihar_plani', 'intihar planı'],
      ['guv_eylem_niyeti', 'eyleme geçme niyeti'],
      ['guv_hazirlik', 'hazırlık davranışı'],
      ['guv_yakin_girisim', 'yakın zamanda girişim'],
      ['guv_intihar_disi_zarar', 'intihar dışı kendine zarar'],
    ],
    session,
    false
  );
  return `Suisidal değerlendirmede ${joinTrList(suicideFindings)} mevcut.`;
}

function collectHomicideRdmSentence(session: SessionState): string {
  if (!hasHomicideConcern(session)) {
    return DEFAULT_HOMICIDE_ABSENT_TEXT;
  }
  const homicideFindings = collectRdmFindings(
    [
      ['guv_baskasina_zarar', 'başkasına zarar düşüncesi/niyeti'],
      ['guv_belirli_hedef', 'belirli hedefe yönelik zarar düşüncesi'],
      ['guv_kontrolsuz_ofke', 'kontrolsüz öfke'],
      ['guv_silah_erisimi', 'silah erişimi'],
    ],
    session,
    false
  );
  return `Homisidal/saldırganlık değerlendirmesinde ${joinTrList(homicideFindings)} mevcut.`;
}

/**
 * Kısa Kesitsel RDM sentez motoru (0 ms) — poliklinik rutinine uygun 1–3 cümlelik yoğun özet.
 * İşaretlenen veya dikte edilen objektif/psikotik/duygulanım bulguları kesitsel olarak özetlenir;
 * belirtilmeyen alanlar olağan kabul edilir ve varsayılan suisidal/homisidal yok cümleleri korunur.
 */
export function buildShortCrossSectionalRdm(session: SessionState, prefs: ClinicianPrefs): string {
  const abnormalClauses: string[] = [];

  const ozbakim = formatSingleRdmFinding('obs_ozbakim_bozuk', 'özbakım/giyim bozuk', session);
  if (ozbakim) abnormalClauses.push(ozbakim);

  const iliskiParts = collectRdmFindings(
    [
      ['obs_iliski_guclugu', 'işbirliği ve göz teması kısıtlı'],
      ['obs_kat_negativizm', 'negativizm'],
    ],
    session
  );
  if (iliskiParts.length > 0) abnormalClauses.push(iliskiParts.join(', '));

  const pmParts = collectRdmFindings(
    [
      ['psikomotor_yavaslama', 'psikomotor yavaşlama'],
      ['obs_ajitasyon', 'psikomotor ajitasyon'],
      ['obs_istemsiz_eps', 'istemsiz hareket / EPS bulgusu'],
      ['aka_gozlem_bacak', 'otururken bacak hareketi'],
      ['obs_kat_stupor', 'katatonik stupor'],
      ['obs_kat_postur', 'postür alma'],
      ['obs_kat_eko', 'ekolali / ekopraksi'],
    ],
    session
  );
  if (pmParts.length > 0) abnormalClauses.push(pmParts.join(', '));

  const speechParts = collectRdmFindings(
    [
      ['obs_basincli_konusma', 'basınçlı konuşma'],
      ['obs_konusma_az', 'konuşma miktarı/ses tonu azalmış'],
      ['obs_yanit_latansi', 'yanıt latansı uzamış'],
      ['obs_kat_mutizm', 'mutizm'],
    ],
    session
  );
  if (speechParts.length > 0) abnormalClauses.push(speechParts.join(', '));

  const affectParts = collectRdmFindings(
    [
      ['obs_depresif_duygulanim', 'depresif'],
      ['obs_anksiyoz_duygulanim', 'anksiyöz'],
      ['obs_eleve_duygulanim', 'eleve/irritabl'],
      ['obs_kisitli_duygulanım', 'kısıtlı/künt'],
      ['obs_labil_duygulanım', 'labil/uygunsuz'],
    ],
    session
  );
  if (affectParts.length > 0) {
    abnormalClauses.push(`duygudurum/duygulanım ${affectParts.join(', ')}`);
  } else {
    const moodInferred: string[] = [];
    if (session.marks['cokkunluk'] === '+') moodInferred.push('çökkün');
    if (session.marks['yukselme'] === '+') moodInferred.push('eleve');
    if (session.marks['irritabilite'] === '+') moodInferred.push('irritabl');
    if (moodInferred.length === 0 && session.marks['surekli_endise'] === '+') {
      moodInferred.push('anksiyöz');
    }
    if (moodInferred.length > 0) {
      abnormalClauses.push(`duygudurum ${moodInferred.join('/')} ve duygulanım içerikle uyumlu`);
    }
  }

  const processParts = collectRdmFindings(
    [
      ['obs_cagrisim_daginik', 'çağrışım dağınıklığı/teğetsellik'],
      ['obs_dusunce_blogu', 'düşünce bloğu'],
      ['dusunce_hizlanmasi', 'düşünce hızlanması'],
    ],
    session
  );
  if (processParts.length > 0) abnormalClauses.push(processParts.join(', '));

  const perceptionParts = collectRdmFindings(
    [
      ['obs_sese_yanit', 'dış uyaransız sese yanıt verir davranış'],
      ['varsani_isitsel', 'işitsel varsanı'],
      ['varsani_yorum_ses', 'yorum yapan sesler'],
      ['varsani_emir_ses', 'emir veren sesler'],
      ['varsani_gorsel', 'görsel varsanı'],
      ['varsani_dokunma_koku', 'dokunma/koku varsanısı'],
      ['kopma_depersonalizasyon', 'depersonalizasyon'],
      ['kopma_derealizasyon', 'derealizasyon'],
    ],
    session,
    false
  );
  if (perceptionParts.length > 0) abnormalClauses.push(`algı: ${perceptionParts.join(', ')}`);

  const contentParts = collectRdmFindings(
    [
      ['sanri_referans', 'referans düşüncesi/hezeyanı'],
      ['sanri_persekusyon', 'perseküsyon hezeyanı'],
      ['sanri_kontrol', 'kontrol edilme hezeyanı'],
      ['sanri_dusunce_yayilma', 'düşünce yayılması'],
      ['sanri_buyukluk', 'büyüklük hezeyanı'],
      ['sanri_kiskanclik', 'kıskançlık hezeyanı'],
      ['sanri_bedensel_nihilistik', 'bedensel/nihilistik hezeyan'],
      ['sanri_tuhaf', 'tuhaf hezeyan'],
      ['dep_sanrisal_sucluluk', 'sanrısal suçluluk'],
      ['okb_istemsiz_dusunce', 'obsesif düşünceler'],
      ['okb_bulas', 'bulaş obsesyonu'],
      ['okb_kusku', 'kuşku obsesyonu'],
      ['okb_zarar_cinsel_dini', 'intrüzif düşünceler'],
      ['okb_simetri', 'simetri obsesyonu'],
    ],
    session,
    false
  );
  if (contentParts.length > 0) abnormalClauses.push(`düşünce içeriği: ${contentParts.join(', ')}`);

  const cogParts = collectRdmFindings(
    [
      ['bilis_uyaniklik', 'uyanıklıkta dalgalanma'],
      ['obs_yonelim_bozuk', 'yönelim bozuk'],
      ['obs_dikkat_hatirlama_bozuk', 'dikkat/bellek bozuk'],
      ['obs_soyutlama_kisitli', 'soyutlama kısıtlı'],
    ],
    session
  );
  if (cogParts.length > 0) abnormalClauses.push(cogParts.join(', '));

  const jiiParts = collectRdmFindings(
    [
      ['obs_yargilama_bozuk', 'yargılama bozulmuş'],
      ['obs_durtu_zayif', 'dürtü kontrolü zayıf'],
      ['obs_icgoru_kisitli', 'içgörü kısıtlı/yok'],
    ],
    session
  );
  if (jiiParts.length > 0) abnormalClauses.push(jiiParts.join(', '));

  // Özel eklenen gözlem maddeleri
  const tibbiAxis = CLINICAL_AXES.find((a) => a.id === 'tibbi');
  const obsGroup = tibbiAxis?.groups.find((g) => g.isObservation);
  if (obsGroup) {
    const builtInIds = new Set(obsGroup.items.map((i) => i.id));
    for (const item of getGroupItems(obsGroup, prefs, session, true)) {
      if (builtInIds.has(item.id)) continue;
      const f = formatSingleRdmFinding(item.id, lowerFirstTr(item.label), session);
      if (f) abnormalClauses.push(f);
    }
  }

  const freeObs = session.texts['obs_serbest_gozlem']?.trim();
  const sentences: string[] = [];

  if (abnormalClauses.length === 0 && !freeObs) {
    sentences.push('RDM: olağan; bilinç açık, yönelim tam, aktif psikotik bulgu yok, içgörü ve yargılama olağan.');
  } else if (abnormalClauses.length === 0 && freeObs) {
    sentences.push(`Kesitsel RDM: ${ensurePeriod(freeObs)} Diğer RDM alanları olağan.`);
  } else {
    const tailNormals: string[] = [];
    if (perceptionParts.length === 0 && contentParts.length === 0) {
      tailNormals.push('aktif psikotik bulgu yok');
    }
    if (cogParts.length === 0) {
      tailNormals.push('bilinç açık ve oryante');
    }
    if (jiiParts.length === 0) {
      tailNormals.push('içgörü ve yargılama olağan');
    } else {
      tailNormals.push('diğer RDM alanları olağan');
    }
    const core = `Kesitsel RDM: ${abnormalClauses.join(', ')}; ${tailNormals.join(', ')}.`;
    sentences.push(core);
    if (freeObs) {
      sentences.push(`Gözlem notu: ${ensurePeriod(freeObs)}`);
    }
  }

  sentences.push(collectSuicideRdmSentence(session));
  sentences.push(collectHomicideRdmSentence(session));

  return sentences.join(' ');
}

/**
 * 11 alanlı standart erişkin psikiyatri Ruhsal Durum Muayenesi (RDM) düz yazı sentez motoru (0 ms).
 * İşaretlenen veya dikte edilen bulgular ilgili alana yedirilir; işaretlenmeyen tüm alanlar
 * standart olağan RDM cümleleriyle aktarılır. Hekim aksini işaretlemedikçe aktif/pasif suisidal
 * ve homisidal düşünce/plan yok ifadesi eklenir.
 */
export function buildFullProseRdm(session: SessionState, prefs: ClinicianPrefs): string {
  const sentences: string[] = [];

  // 1. Görünüm, özbakım ve giyim
  const ozbakim = formatSingleRdmFinding('obs_ozbakim_bozuk', 'özbakım ve giyiminde bozulma', session);
  if (ozbakim) {
    sentences.push(`Hasta yaşında görünümde; ${ozbakim} gözlendi.`);
  } else {
    sentences.push(
      'Hasta yaşında görünümde, özbakımı ve hijyeni yeterli, giyimi mevsime ve sosyokültürel düzeyine uygun.'
    );
  }

  // 2. İşbirliği, göz teması ve tutum
  const iliskiParts = collectRdmFindings(
    [
      ['obs_iliski_guclugu', 'görüşmeciyle işbirliği ve göz teması kurmada güçlük'],
      ['obs_kat_negativizm', 'negativizm'],
    ],
    session
  );
  if (iliskiParts.length > 0) {
    sentences.push(`Görüşmede ${joinTrList(iliskiParts)} gözlendi.`);
  } else {
    sentences.push('Görüşmeciyle işbirliği kuruyor, göz teması doğal ve tutumu uygun.');
  }

  // 3. Psikomotor aktivite ve EPS
  const pmParts = collectRdmFindings(
    [
      ['psikomotor_yavaslama', 'psikomotor yavaşlama'],
      ['obs_ajitasyon', 'psikomotor ajitasyon'],
      ['obs_istemsiz_eps', 'istemsiz hareket / ekstrapiramidal bulgu'],
      ['aka_gozlem_bacak', 'otururken bacak hareketi / ağırlık aktarma'],
      ['obs_kat_stupor', 'katatonik stupor'],
      ['obs_kat_postur', 'postür alma'],
      ['obs_kat_eko', 'ekolali / ekopraksi'],
    ],
    session
  );
  if (pmParts.length > 0) {
    const hasEps = isFlaggedStatus(session.marks['obs_istemsiz_eps']);
    sentences.push(
      `Psikomotor aktivitede ${joinTrList(pmParts)} gözlendi${
        hasEps ? '.' : '; ekstrapiramidal istemsiz hareket gözlenmedi.'
      }`
    );
  } else {
    sentences.push(
      'Psikomotor aktivitesi olağan; retardasyon, ajitasyon veya istemsiz hareket/ekstrapiramidal bulgu gözlenmedi.'
    );
  }

  // 4. Konuşma
  const speechParts = collectRdmFindings(
    [
      ['obs_basincli_konusma', 'basınçlı / hızlanmış konuşma'],
      ['obs_konusma_az', 'konuşma miktarında ve ses tonunda azalma'],
      ['obs_yanit_latansi', 'yanıt latansında uzama'],
      ['obs_kat_mutizm', 'mutizm'],
    ],
    session
  );
  if (speechParts.length > 0) {
    sentences.push(`Konuşmada ${joinTrList(speechParts)} gözlendi.`);
  } else {
    sentences.push('Konuşma hızı, ritmi, ses tonu ve miktarı normal sınırlarda.');
  }

  // 5. Duygudurum ve duygulanım
  const affectObsParts = collectRdmFindings(
    [
      ['obs_depresif_duygulanim', 'depresif / çökkün'],
      ['obs_anksiyoz_duygulanim', 'anksiyöz / gergin'],
      ['obs_eleve_duygulanim', 'öforik / eleve / irritabl'],
      ['obs_kisitli_duygulanım', 'kısıtlı / künt'],
      ['obs_labil_duygulanım', 'labil / uygunsuz'],
    ],
    session
  );
  if (affectObsParts.length > 0) {
    sentences.push(`Duygudurum ve duygulanımı ${joinTrList(affectObsParts)} nitelikte gözlendi.`);
  } else {
    const moodInferred: string[] = [];
    if (session.marks['cokkunluk'] === '+') moodInferred.push('çökkün');
    if (session.marks['yukselme'] === '+') moodInferred.push('yükselmiş');
    if (session.marks['irritabilite'] === '+') moodInferred.push('irritabl');
    if (moodInferred.length === 0 && session.marks['surekli_endise'] === '+') {
      moodInferred.push('anksiyöz');
    }
    if (moodInferred.length > 0) {
      sentences.push(`Duygudurumu ${joinTrList(moodInferred)}, duygulanımı düşünce içeriğiyle uyumlu.`);
    } else {
      sentences.push('Duygudurumu ötimik, duygulanımı düşünce içeriğiyle uyumlu ve olağan genişlikte.');
    }
  }

  // 6. Algı
  const perceptionParts = collectRdmFindings(
    [
      ['obs_sese_yanit', 'görüşmede dış uyaransız sese yanıt verir tarzda davranış'],
      ['varsani_isitsel', 'işitsel varsanı'],
      ['varsani_yorum_ses', 'yorum yapan sesler'],
      ['varsani_emir_ses', 'emir veren sesler'],
      ['varsani_gorsel', 'görsel varsanı'],
      ['varsani_dokunma_koku', 'dokunma / koku varsanısı'],
      ['kopma_depersonalizasyon', 'depersonalizasyon'],
      ['kopma_derealizasyon', 'derealizasyon'],
    ],
    session,
    false
  );
  if (perceptionParts.length > 0) {
    sentences.push(`Algı değerlendirmesinde ${joinTrList(perceptionParts)} bildirildi/gözlendi.`);
  } else {
    sentences.push(
      'Aktif algı bozukluğu (halüsinasyon, illüzyon, depersonalizasyon/derealizasyon) tarif etmiyor ve gözlenmedi.'
    );
  }

  // 7. Düşünce süreci
  const processParts = collectRdmFindings(
    [
      ['obs_cagrisim_daginik', 'çağrışım dağınıklığı / teğetsellik'],
      ['obs_dusunce_blogu', 'düşünce bloğu'],
      ['dusunce_hizlanmasi', 'düşünce hızlanması'],
    ],
    session
  );
  if (processParts.length > 0) {
    sentences.push(`Düşünce sürecinde ${joinTrList(processParts)} saptandı.`);
  } else {
    sentences.push('Düşünce süreci düzenli, çağrışımları amaca yönelik ve anlaşılır.');
  }

  // 8. Düşünce içeriği + varsayılan suisidal / homisidal ifade
  const delusionObsessionParts = collectRdmFindings(
    [
      ['sanri_referans', 'referans düşünceleri/hezeyanı'],
      ['sanri_persekusyon', 'perseküsyon hezeyanı'],
      ['sanri_kontrol', 'kontrol edilme hezeyanı'],
      ['sanri_dusunce_yayilma', 'düşünce yayılması/okunması'],
      ['sanri_buyukluk', 'büyüklük hezeyanı'],
      ['sanri_kiskanclik', 'kıskançlık hezeyanı'],
      ['sanri_bedensel_nihilistik', 'bedensel/nihilistik hezeyan'],
      ['sanri_tuhaf', 'tuhaf hezeyan'],
      ['dep_sanrisal_sucluluk', 'sanrısal suçluluk/yoksulluk'],
      ['okb_istemsiz_dusunce', 'obsesif istemsiz düşünceler'],
      ['okb_bulas', 'bulaş obsesyonları'],
      ['okb_kusku', 'kuşku/kontrol obsesyonları'],
      ['okb_zarar_cinsel_dini', 'zarar/cinsel/dini intrüzif düşünceler'],
      ['okb_simetri', 'simetri/düzen obsesyonları'],
    ],
    session,
    false
  );
  const themeParts = collectRdmFindings(
    [
      ['ruminasyon', 'ruminatif düşünceler'],
      ['surekli_endise', 'yaygın endişe temaları'],
      ['felaketlestirme', 'felaketleştirme düşünceleri'],
      ['umutsuzluk', 'umutsuzluk temaları'],
      ['degersizlik', 'değersizlik düşünceleri'],
      ['asiri_sucluluk', 'aşırı suçluluk temaları'],
    ],
    session,
    false
  );

  if (delusionObsessionParts.length > 0) {
    sentences.push(`Düşünce içeriğinde ${joinTrList(delusionObsessionParts)} mevcut.`);
  } else if (themeParts.length > 0) {
    sentences.push(
      `Düşünce içeriğinde ${joinTrList(themeParts)} ön planda; hezeyan veya obsesyon saptanmadı.`
    );
  } else {
    sentences.push('Düşünce içeriğinde hezeyan, obsesyon, aşırı değerlenmiş düşünce saptanmadı.');
  }

  sentences.push(collectSuicideRdmSentence(session));
  sentences.push(collectHomicideRdmSentence(session));

  // 9. Bilinç ve yönelim
  const orientationParts = collectRdmFindings(
    [
      ['bilis_uyaniklik', 'uyanıklıkta azalma/dalgalanma'],
      ['obs_yonelim_bozuk', 'yönelimde bozulma'],
    ],
    session
  );
  if (orientationParts.length > 0) {
    sentences.push(`Bilinç ve yönelimde ${joinTrList(orientationParts)} gözlendi.`);
  } else {
    sentences.push('Bilinci açık, kişi, yer ve zamana tam oryante.');
  }

  // 10. Dikkat, bellek, genel bilgi ve soyutlama
  const attentionMem = formatSingleRdmFinding(
    'obs_dikkat_hatirlama_bozuk',
    'dikkat ve bellek işlevlerinde bozulma',
    session
  );
  const abstraction = formatSingleRdmFinding(
    'obs_soyutlama_kisitli',
    'soyutlama ve kavramsallaştırma yetisinde kısıtlılık',
    session
  );
  if (attentionMem) {
    sentences.push(`Muayenede ${attentionMem} gözlendi.`);
  } else {
    sentences.push('Dikkati ve konsantrasyonu yeterli; anlık, yakın ve uzak bellek işlevleri korunmuş.');
  }
  if (abstraction) {
    sentences.push(`${capFirstTr(abstraction)} gözlendi.`);
  } else {
    sentences.push('Genel bilgi düzeyi ve soyutlama yetisi eğitim düzeyiyle uyumlu.');
  }

  // 11. Yargılama (muhakeme), dürtü kontrolü ve içgörü
  const yargilama = formatSingleRdmFinding('obs_yargilama_bozuk', 'yargılaması (muhakeme) bozulmuş', session);
  const durtu = formatSingleRdmFinding('obs_durtu_zayif', 'dürtü kontrolü zayıflamış', session);
  const icgoru = formatSingleRdmFinding('obs_icgoru_kisitli', 'içgörüsü kısıtlı/yok', session);
  const flaggedJii = [yargilama, durtu, icgoru].filter(Boolean) as string[];
  if (flaggedJii.length === 0) {
    sentences.push('Yargılaması (muhakeme), dürtü kontrolü ve içgörüsü tam.');
  } else {
    const normalJii: string[] = [];
    if (!yargilama) normalJii.push('yargılaması');
    if (!durtu) normalJii.push('dürtü kontrolü');
    if (!icgoru) normalJii.push('içgörüsü');
    const tail = normalJii.length > 0 ? `; ${joinTrList(normalJii)} olağan.` : '.';
    sentences.push(`${capFirstTr(joinTrList(flaggedJii))}${tail}`);
  }

  // Özel eklenen (custom) gözlem maddeleri ve serbest gözlem metni
  const tibbiAxis = CLINICAL_AXES.find((a) => a.id === 'tibbi');
  const obsGroup = tibbiAxis?.groups.find((g) => g.isObservation);
  if (obsGroup) {
    const builtInIds = new Set(obsGroup.items.map((i) => i.id));
    const allObsItems = getGroupItems(obsGroup, prefs, session, true);
    const customObsFindings: string[] = [];
    for (const item of allObsItems) {
      if (builtInIds.has(item.id)) continue;
      const f = formatSingleRdmFinding(item.id, lowerFirstTr(item.label), session);
      if (f) customObsFindings.push(f);
    }
    if (customObsFindings.length > 0) {
      sentences.push(`Ek gözlem bulguları: ${joinTrList(customObsFindings)}.`);
    }
  }

  const freeObs = session.texts['obs_serbest_gozlem']?.trim();
  if (freeObs) {
    sentences.push(`Ek muayene gözlemi: ${ensurePeriod(freeObs)}`);
  }

  return sentences.join(' ');
}

export function buildRdmText(
  session: SessionState,
  prefs: ClinicianPrefs,
  rdmMode: RdmMode
): string {
  return rdmMode === 'short'
    ? buildShortCrossSectionalRdm(session, prefs)
    : buildFullProseRdm(session, prefs);
}

function collectCompactAxisSummary(
  axis: ClinicalAxis,
  session: SessionState,
  prefs: ClinicianPrefs,
  includeNegatives: boolean,
  excludeGroupIds: Set<string> = new Set()
): string[] {
  const lines: string[] = [];
  const axisPos: string[] = [];
  const axisUnc: string[] = [];
  const axisUnable: string[] = [];
  const axisNeg: string[] = [];
  let hasBulkNeg = false;

  for (const group of axis.groups) {
    if (group.isObservation || excludeGroupIds.has(group.id)) continue;
    const bulkIds = session.bulkNegativeGroups?.[group.id]?.length
      ? new Set(session.bulkNegativeGroups[group.id])
      : undefined;
    const items = getGroupItems(group, prefs, session, true);
    const { pos, neg, unc, unable, hasBulkNegatives } = formatItemList(
      items,
      session,
      includeNegatives,
      true,
      false,
      bulkIds
    );
    axisPos.push(...pos);
    axisUnc.push(...unc);
    axisUnable.push(...unable);
    axisNeg.push(...neg);
    if (hasBulkNegatives) hasBulkNeg = true;
  }

  const parts: string[] = [];
  if (axisPos.length > 0) parts.push(`${axisPos.join(', ')} mevcut`);
  if (axisUnc.length > 0) parts.push(`belirsiz: ${axisUnc.join(', ')}`);
  if (axisUnable.length > 0) parts.push(`değerlendirilemedi: ${axisUnable.join(', ')}`);
  if (axisNeg.length > 0 && hasBulkNeg) {
    parts.push(`${axisNeg.join(', ')} ve diğerleri yok`);
  } else if (axisNeg.length > 0) {
    parts.push(`${axisNeg.join(', ')} yok`);
  } else if (hasBulkNeg) {
    parts.push('diğer tarama maddeleri yok');
  }

  if (parts.length > 0) {
    lines.push(`${axis.shortTitle}: ${ensurePeriod(parts.join('; '))}`);
  }

  // Conditional modules
  for (const mod of axis.modules) {
    const modParts: string[] = [];
    for (const cf of mod.choiceFields ?? []) {
      const val = session.choices[cf.id];
      if (val) modParts.push(`${cf.label}: ${val}`);
    }
    const modItems = mod.items.filter((i) => i.id !== 'aka_gozlem_bacak');
    const { pos, neg, unc, unable } = formatItemList(modItems, session, includeNegatives, true, false);
    if (pos.length > 0) modParts.push(pos.join(', '));
    if (unc.length > 0) modParts.push(`belirsiz: ${unc.join(', ')}`);
    if (unable.length > 0) modParts.push(`değerlendirilemedi: ${unable.join(', ')}`);
    if (neg.length > 0) modParts.push(`yok: ${neg.join(', ')}`);
    for (const tf of mod.textFields ?? []) {
      const val = session.texts[tf.id]?.trim();
      if (val) modParts.push(val);
    }
    if (modParts.length > 0) {
      lines.push(`${mod.title}: ${ensurePeriod(modParts.join('; '))}`);
    }
  }

  return lines;
}

/**
 * Gerçek erişkin psikiyatri poliklinik rutini (satır içi yoğun HBYS) not üreticisi (0 ms).
 * Sıra:
 * 1. Takip / Başvuru bağlamı
 * 2. Güncel tedavi, uyum, yanıt ve yan etki
 * 3. Güncel belirti, işlevsellik, tıbbi/ek hastalık, madde ve aile öyküsü
 * 4. Güvenlik / Koruyucu (yalnız işaretli bulgu varsa; varsayılan suisidal/homisidal yok ifadesi RDM içinde)
 * 5. RDM (Kısa RDM veya Tam RDM seçimine göre)
 * 6. Plan (yalnız hekim plan / reçete / tetkik / kontrol girdiyse)
 */
function buildRoutineClinicalNote(
  session: SessionState,
  prefs: ClinicianPrefs,
  options: NoteOptions
): string {
  const lines: string[] = [];

  // 1. Takip / Başvuru bağlamı
  const openingPieces: string[] = [];
  const takip = session.texts['bas_takip_baglam']?.trim();
  const yas = session.texts['bas_yas']?.trim();
  const kaynak = session.texts['bas_kaynak']?.trim();
  if (yas) openingPieces.push(`${yas} yaş`);
  if (takip) openingPieces.push(takip);
  if (kaynak) openingPieces.push(`bilgi kaynağı: ${kaynak}`);

  const yakinma = session.texts['bas_yakinma']?.trim();
  const sure = session.texts['bas_sure']?.trim();
  const baslangic = session.choices['bas_baslangic'];
  const seyir = session.choices['bas_seyir'];
  const beklenti = session.texts['bas_beklenti']?.trim();

  if (openingPieces.length > 0) {
    lines.push(ensurePeriod(openingPieces.join(', ')));
  }

  const complaintPieces: string[] = [];
  if (yakinma) complaintPieces.push(`Yakınma: ${yakinma}`);
  if (sure) complaintPieces.push(`süre: ${sure}`);
  if (baslangic) complaintPieces.push(`başlangıç: ${baslangic}`);
  if (seyir) complaintPieces.push(`seyir: ${seyir}`);
  if (beklenti) complaintPieces.push(`beklenti: ${beklenti}`);
  if (complaintPieces.length > 0) {
    lines.push(ensurePeriod(complaintPieces.join(' · ')));
  }

  const basAxis = CLINICAL_AXES.find((a) => a.id === 'basvuru');
  if (basAxis) {
    const basGroup = basAxis.groups[0];
    if (basGroup) {
      const { pos, neg } = formatItemList(
        getGroupItems(basGroup, prefs, session, true),
        session,
        options.includeNegatives,
        true
      );
      const basFlags: string[] = [];
      if (pos.length > 0) basFlags.push(pos.join(', '));
      if (neg.length > 0) basFlags.push(`yok: ${neg.join(', ')}`);
      if (basFlags.length > 0) {
        lines.push(`Öykü: ${ensurePeriod(basFlags.join('; '))}`);
      }
    }
  }

  // 2. Güncel Tedavi, Uyum, Yanıt & Yan Etki
  const tedaviParts: string[] = [];
  const guncelRejim = session.texts['ilac_guncel_rejim']?.trim();
  const uyum = session.choices['tedavi_uyum'];
  const yanit = session.choices['tedavi_yanit'];
  const genelGidis = session.choices['kontrol_genel_gidis'];

  if (guncelRejim) {
    tedaviParts.push(guncelRejim);
  }
  if (uyum) tedaviParts.push(lowerFirstTr(uyum));
  if (yanit) tedaviParts.push(`tedaviden ${lowerFirstTr(yanit)}`);
  if (genelGidis) tedaviParts.push(`genel gidiş: ${lowerFirstTr(genelGidis)}`);

  const tibbiAxis = CLINICAL_AXES.find((a) => a.id === 'tibbi');
  const ilacGroup = tibbiAxis?.groups.find((g) => g.id === 'tibbi_ilac');
  if (ilacGroup) {
    const ilacItems = getGroupItems(ilacGroup, prefs, session, true).filter(
      (i) => !(guncelRejim && i.id === 'ilac_guncel_psikotrop' && !session.details[i.id]?.durationText && !session.details[i.id]?.note)
    );
    const { pos, neg, unc } = formatItemList(ilacItems, session, options.includeNegatives, true);
    if (pos.length > 0) tedaviParts.push(pos.join(', '));
    if (unc.length > 0) tedaviParts.push(`belirsiz: ${unc.join(', ')}`);
    if (neg.length > 0) tedaviParts.push(`yok: ${neg.join(', ')}`);
  }

  if (tedaviParts.length > 0) {
    lines.push(`Güncel tedavi: ${ensurePeriod(tedaviParts.join('; '))}`);
  }

  // 3. Güncel Belirti ve İşlevsellik (Eksen 2–7)
  const symptomAxisIds = new Set(['duygudurum', 'anksiyete', 'uyku', 'dusunce', 'bilis', 'islev']);
  for (const axis of CLINICAL_AXES) {
    if (!symptomAxisIds.has(axis.id)) continue;
    lines.push(...collectCompactAxisSummary(axis, session, prefs, options.includeNegatives));
  }

  // Tıbbi / Ek Hastalık, Madde ve Aile (Eksen 9 — compact .md style)
  if (tibbiAxis) {
    const tibbiGenel = tibbiAxis.groups.find((g) => g.id === 'tibbi_genel');
    if (tibbiGenel) {
      const { pos, neg, unc } = formatItemList(
        getGroupItems(tibbiGenel, prefs, session, true),
        session,
        options.includeNegatives,
        true
      );
      const medParts: string[] = [];
      if (pos.length > 0) medParts.push(pos.join(', '));
      if (unc.length > 0) medParts.push(`belirsiz: ${unc.join(', ')}`);
      if (neg.length > 0) medParts.push(`yok: ${neg.join(', ')}`);
      if (medParts.length > 0) {
        lines.push(`Ek hastalık / tıbbi: ${ensurePeriod(medParts.join('; '))}`);
      }
    }

    const maddeGroup = tibbiAxis.groups.find((g) => g.id === 'tibbi_madde');
    if (maddeGroup) {
      const tokens: string[] = [];
      const bulkSet = new Set(session.bulkNegativeGroups?.['tibbi_madde'] ?? []);
      let hasBulkMaddeNeg = false;
      for (const item of getGroupItems(maddeGroup, prefs, session, true)) {
        const st = session.marks[item.id];
        if (!st) continue;
        if (st === '+') {
          tokens.push(`${item.label}+${formatDetailParen(session.details[item.id], '+')}`);
        } else if (st === '?') {
          tokens.push(`${item.label}?${formatDetailParen(session.details[item.id], '?')}`);
        } else if (st === 'U') {
          tokens.push(`${item.label} (değerlendirilemedi)`);
        } else if (st === '-' && options.includeNegatives) {
          if (bulkSet.has(item.id)) {
            hasBulkMaddeNeg = true;
          } else {
            tokens.push(`${item.label}-${formatDetailParen(session.details[item.id], '-')}`);
          }
        }
      }
      if (hasBulkMaddeNeg) tokens.push('diğer maddeler-');
      const maddeDetay = session.texts['madde_son_kullanim_detay']?.trim();
      const mod9A = tibbiAxis.modules.find((m) => m.id === 'mod_madde_oruntu');
      const mod9ATokens: string[] = [];
      if (mod9A) {
        const { pos, neg } = formatItemList(mod9A.items, session, options.includeNegatives, true);
        if (pos.length > 0) mod9ATokens.push(pos.join(', '));
        if (neg.length > 0) mod9ATokens.push(`yok: ${neg.join(', ')}`);
      }
      if (maddeDetay) mod9ATokens.unshift(`son kullanım: ${maddeDetay}`);

      if (tokens.length > 0 || mod9ATokens.length > 0) {
        const fullMadde = [tokens.join(', '), mod9ATokens.join('; ')].filter(Boolean).join(' — ');
        lines.push(`Madde: ${ensurePeriod(fullMadde)}`);
      }
    }

    const aileGroup = tibbiAxis.groups.find((g) => g.id === 'tibbi_aile');
    if (aileGroup) {
      const { pos, neg } = formatItemList(
        getGroupItems(aileGroup, prefs, session, true),
        session,
        options.includeNegatives,
        true
      );
      const aileParts: string[] = [];
      if (pos.length > 0) aileParts.push(pos.join(', '));
      if (neg.length > 0) aileParts.push(`yok: ${neg.join(', ')}`);
      if (aileParts.length > 0) {
        lines.push(`Aile öyküsü: ${ensurePeriod(aileParts.join('; '))}`);
      }
    }
  }

  // 4. Güvenlik ve Koruyucu Bağlar (yalnız ek işaretli güvenlik/koruyucu bulguları varsa;
  // varsayılan suisidal/homisidal yok cümleleri RDM bloğunda tek seferde yer alır)
  const guvAxis = CLINICAL_AXES.find((a) => a.id === 'guvenlik');
  if (guvAxis) {
    const extraSafetyLines: string[] = [];
    for (const group of guvAxis.groups) {
      const { pos, neg, unc, unable } = formatItemList(
        getGroupItems(group, prefs, session, true),
        session,
        true,
        true
      );
      const parts: string[] = [];
      if (pos.length > 0) parts.push(`${pos.join(', ')} mevcut`);
      if (unc.length > 0) parts.push(`belirsiz: ${unc.join(', ')}`);
      if (unable.length > 0) parts.push(`değerlendirilemedi: ${unable.join(', ')}`);
      if (neg.length > 0) parts.push(`yok: ${neg.join(', ')}`);
      if (parts.length > 0) {
        extraSafetyLines.push(`${group.title}: ${ensurePeriod(parts.join('; '))}`);
      }
    }
    const mod8A = guvAxis.modules.find((m) => m.id === 'mod_guvenlik_aksiyon');
    if (mod8A) {
      const riskContextIds = new Set([
        'guv_son_gun_yogunlasma',
        'guv_yalniz_yasiyor',
        'guv_alkol_madde_artis',
        'guv_yakin_taburculuk',
      ]);
      const contextItems = mod8A.items.filter((i) => riskContextIds.has(i.id));
      const { pos } = formatItemList(contextItems, session, false, true);
      if (pos.length > 0) {
        extraSafetyLines.push(`Güvenlik bağlamı: ${ensurePeriod(pos.join(', '))}`);
      }
    }
    lines.push(...extraSafetyLines);
  }

  // 5. Ruhsal Durum Muayenesi (Kısa RDM veya Tam RDM)
  const rdmText = buildRdmText(session, prefs, options.rdmMode);
  if (options.rdmMode === 'short') {
    lines.push(rdmText);
  } else {
    lines.push(`RDM: ${rdmText}`);
  }

  // 6. Plan (Yalnızca hekimin girdiği verilerden — ASLA uydurma yok)
  const planParts: string[] = [];
  const ilacDegisiklik = session.texts['ilac_degisiklik_plan']?.trim();
  const tetkikDuzey = session.texts['kontrol_tetkik_duzey']?.trim();
  const kontrolPlan = session.texts['kontrol_sure_plan']?.trim();
  const formulasyonKarar = session.texts['guv_formulasyon_karar']?.trim();

  if (ilacDegisiklik) planParts.push(ensurePeriod(ilacDegisiklik));
  if (tetkikDuzey) planParts.push(`Tetkik / düzey: ${ensurePeriod(tetkikDuzey)}`);

  if (guvAxis) {
    const mod8A = guvAxis.modules.find((m) => m.id === 'mod_guvenlik_aksiyon');
    if (mod8A) {
      const actionIds = new Set([
        'guv_arac_azaltma',
        'guv_guvenlik_plani',
        'guv_yakin_bilgi',
        'guv_acil_yatis',
      ]);
      const actionItems = mod8A.items.filter((i) => actionIds.has(i.id));
      const { pos } = formatItemList(actionItems, session, false, true);
      if (pos.length > 0) {
        planParts.push(ensurePeriod(capFirstTr(pos.join(', '))));
      }
    }
  }

  if (formulasyonKarar) planParts.push(ensurePeriod(formulasyonKarar));
  if (kontrolPlan) planParts.push(ensurePeriod(kontrolPlan));

  if (planParts.length > 0) {
    lines.push(`Plan: ${planParts.join(' ')}`);
  }

  if (options.includeUnaskedAxes) {
    const unasked: string[] = [];
    for (const axis of CLINICAL_AXES) {
      if (!axis.isSafety && countAxisMarks(axis, session, prefs) === 0) {
        unasked.push(lowerFirstTr(axis.title.replace(/^\d+\.\s*/, '')));
      }
    }
    if (unasked.length > 0) {
      lines.push(`Sorgulanmayan eksenler: ${unasked.join('; ')}.`);
    }
  }

  return lines.join('\n');
}

export function buildClinicalNote(
  session: SessionState,
  prefs: ClinicianPrefs,
  options: NoteOptions
): string {
  if (!hasAnySessionInput(session)) {
    return '';
  }

  const demoPrefix = session.isSyntheticDemo ? '[SENTETİK ÖRNEK]\n\n' : '';

  if (options.format === 'observation') {
    return `${demoPrefix}${buildRdmText(session, prefs, options.rdmMode)}`;
  }

  if (options.format === 'routine') {
    return `${demoPrefix}${buildRoutineClinicalNote(session, prefs, options)}`;
  }

  // 'prose' — Akıcı HBYS (eksen bazlı bölümlü yapı)
  const sections: string[] = [];
  const unaskedAxes: string[] = [];

  const followUpLines: string[] = [];
  if (session.choices['kontrol_genel_gidis']) {
    followUpLines.push(`Önceki görüşmeye göre genel gidiş: ${session.choices['kontrol_genel_gidis']}`);
  }

  for (const axis of CLINICAL_AXES) {
    const axisLines: string[] = [];
    const axisHeading = axis.title.replace(/^\d+\.\s*/, '');

    // Axis-level text fields
    const textEntries: string[] = [];
    for (const tf of axis.textFields ?? []) {
      const val = session.texts[tf.id]?.trim();
      if (val) textEntries.push(`${tf.label}: ${val}`);
    }
    if (textEntries.length > 0) {
      axisLines.push(textEntries.join(' · '));
    }

    // Axis-level choice fields
    const choiceEntries: string[] = [];
    for (const cf of axis.choiceFields ?? []) {
      const val = session.choices[cf.id];
      if (val) choiceEntries.push(`${cf.label}: ${val}`);
    }
    if (choiceEntries.length > 0) {
      axisLines.push(choiceEntries.join(' · '));
    }

    // Güvenlik: hekim aksini işaretlemedikçe aktif/pasif suisidal ve homisidal düşünce/plan yok yazılır
    if (axis.id === 'guvenlik') {
      const defaultSafetyParts: string[] = [];
      if (!hasSuicideConcern(session)) {
        defaultSafetyParts.push(DEFAULT_SUICIDE_ABSENT_TEXT);
      }
      if (!hasHomicideConcern(session)) {
        defaultSafetyParts.push(DEFAULT_HOMICIDE_ABSENT_TEXT);
      }
      if (defaultSafetyParts.length > 0) {
        axisLines.push(defaultSafetyParts.join(' '));
      }
    }

    // Groups inside axis
    for (const group of axis.groups) {
      if (group.isObservation && options.separateObservationBlock) {
        continue;
      }
      if (group.isObservation) {
        axisLines.push(`Ruhsal Durum Muayenesi: ${buildRdmText(session, prefs, options.rdmMode)}`);
        continue;
      }

      const groupChoiceEntries: string[] = [];
      for (const cf of group.choiceFields ?? []) {
        const val = session.choices[cf.id];
        if (val) groupChoiceEntries.push(`${cf.label}: ${val}`);
      }
      if (groupChoiceEntries.length > 0) {
        axisLines.push(groupChoiceEntries.join(' · '));
      }

      const items = getGroupItems(group, prefs, session, true);
      const seg = formatGroupSegment(
        group.title,
        items,
        session,
        options.includeNegatives,
        false,
        axis.id === 'guvenlik',
        group.id
      );
      if (seg) axisLines.push(seg);

      for (const tf of group.textFields ?? []) {
        const val = session.texts[tf.id]?.trim();
        if (val) axisLines.push(`${tf.label}: ${val}`);
      }
    }

    // Conditional modules inside axis
    for (const mod of axis.modules) {
      const modParts: string[] = [];

      for (const cf of mod.choiceFields ?? []) {
        const val = session.choices[cf.id];
        if (val) modParts.push(`${cf.label}: ${val}`);
      }

      const modItems = mod.items.filter((i) => !(options.separateObservationBlock && i.id === 'aka_gozlem_bacak'));
      const itemSeg = formatGroupSegment(
        mod.title,
        modItems,
        session,
        options.includeNegatives,
        false,
        axis.id === 'guvenlik'
      );
      if (itemSeg) {
        modParts.push(itemSeg);
      }

      for (const tf of mod.textFields ?? []) {
        const val = session.texts[tf.id]?.trim();
        if (val) modParts.push(`${tf.label}: ${val}`);
      }

      if (modParts.length > 0) {
        if (!itemSeg) {
          axisLines.push(`${mod.title}: ${modParts.join(' · ')}`);
        } else {
          axisLines.push(modParts.join(' | '));
        }
      }
    }

    if (axisLines.length > 0) {
      if (axis.id === 'basvuru') {
        sections.push(`[BAŞVURU VE SEYİR]\n${axisLines.join('\n')}`);
      } else {
        sections.push(`[${axisHeading.toLocaleUpperCase('tr')}]\n${axisLines.join('\n')}`);
      }
    } else if (!axis.isSafety && countAxisMarks(axis, session, prefs) === 0) {
      unaskedAxes.push(lowerFirstTr(axisHeading));
    }

    if (axis.id === 'basvuru' && followUpLines.length > 0) {
      sections.push(`[TEDAVİ KONTROLÜ]\n${followUpLines.join('\n')}`);
    }
  }

  // Separate objective observation / RDM block
  if (options.separateObservationBlock) {
    const rdmText = buildRdmText(session, prefs, options.rdmMode);
    if (rdmText) {
      sections.push(`[RUHSAL DURUM MUAYENESİ]\n${rdmText}`);
    }
  }

  if (options.includeUnaskedAxes && unaskedAxes.length > 0) {
    sections.push(`Sorgulanmayan eksenler: ${unaskedAxes.join('; ')}.`);
  }

  return `${demoPrefix}${sections.join('\n\n')}`;
}

/**
 * Compact JSON summary of marked/filled clinical data + Kısa/Tam RDM drafts + treatment/plan fields
 * for server-side Gemini audit & polish endpoints.
 */
export function buildClinicalPayloadForAI(
  session: SessionState,
  prefs: ClinicianPrefs,
  rdmMode: RdmMode = 'short'
) {
  const selfReportByAxis: Record<
    string,
    {
      axisId: string;
      axisTitle: string;
      texts: Record<string, string>;
      choices: Record<string, string>;
      marked: Array<{
        id: string;
        label: string;
        status: MarkStatus;
        detail?: ItemDetail;
        bulkNegative?: boolean;
      }>;
    }
  > = {};

  const shortRdmDraft = buildShortCrossSectionalRdm(session, prefs);
  const fullProseRdmDraft = buildFullProseRdm(session, prefs);

  const objectiveObservation: {
    marked: Array<{ id: string; label: string; status: MarkStatus; detail?: ItemDetail }>;
    freeText?: string;
    restRdmNormal: boolean;
    rdmMode: RdmMode;
    shortRdmDraft: string;
    fullProseRdmDraft: string;
    activeRdmDraft: string;
  } = {
    marked: [],
    restRdmNormal: true,
    rdmMode,
    shortRdmDraft,
    fullProseRdmDraft,
    activeRdmDraft: rdmMode === 'short' ? shortRdmDraft : fullProseRdmDraft,
  };

  const addAxisEntry = (axis: ClinicalAxis) => {
    if (!selfReportByAxis[axis.id]) {
      selfReportByAxis[axis.id] = {
        axisId: axis.id,
        axisTitle: axis.title,
        texts: {},
        choices: {},
        marked: [],
      };
    }
    return selfReportByAxis[axis.id];
  };

  for (const axis of CLINICAL_AXES) {
    for (const tf of axis.textFields ?? []) {
      const val = session.texts[tf.id]?.trim();
      if (val) addAxisEntry(axis).texts[tf.label] = val;
    }
    for (const cf of axis.choiceFields ?? []) {
      const val = session.choices[cf.id];
      if (val) addAxisEntry(axis).choices[cf.label] = val;
    }

    for (const group of axis.groups) {
      const bulkSet = new Set(session.bulkNegativeGroups?.[group.id] ?? []);
      for (const cf of group.choiceFields ?? []) {
        const val = session.choices[cf.id];
        if (val) addAxisEntry(axis).choices[cf.label] = val;
      }
      const items = getGroupItems(group, prefs, session, true);
      for (const item of items) {
        const st = session.marks[item.id];
        if (!st) continue;
        const entry = {
          id: item.id,
          label: item.label,
          status: st,
          detail: session.details[item.id],
          ...(st === '-' && bulkSet.has(item.id) ? { bulkNegative: true } : {}),
        };
        if (group.isObservation || item.defaultSource === 'Gözlem') {
          objectiveObservation.marked.push(entry);
        } else {
          addAxisEntry(axis).marked.push(entry);
        }
      }
      for (const tf of group.textFields ?? []) {
        const val = session.texts[tf.id]?.trim();
        if (!val) continue;
        if (group.isObservation) {
          objectiveObservation.freeText = val;
        } else {
          addAxisEntry(axis).texts[tf.label] = val;
        }
      }
    }

    for (const mod of axis.modules) {
      for (const cf of mod.choiceFields ?? []) {
        const val = session.choices[cf.id];
        if (val) addAxisEntry(axis).choices[`${mod.title} - ${cf.label}`] = val;
      }
      for (const tf of mod.textFields ?? []) {
        const val = session.texts[tf.id]?.trim();
        if (val) addAxisEntry(axis).texts[`${mod.title} - ${tf.label}`] = val;
      }
      for (const item of mod.items) {
        const st = session.marks[item.id];
        if (!st) continue;
        const entry = {
          id: item.id,
          label: `${mod.title}: ${item.label}`,
          status: st,
          detail: session.details[item.id],
        };
        if (item.defaultSource === 'Gözlem') {
          objectiveObservation.marked.push(entry);
        } else {
          addAxisEntry(axis).marked.push(entry);
        }
      }
    }
  }

  const treatmentAndPlan = {
    followUpContext: session.texts['bas_takip_baglam']?.trim() || '',
    currentRegimen: session.texts['ilac_guncel_rejim']?.trim() || '',
    treatmentResponse: session.choices['tedavi_yanit'] || '',
    treatmentAdherence: session.choices['tedavi_uyum'] || '',
    generalCourse: session.choices['kontrol_genel_gidis'] || '',
    medicationChanges: session.texts['ilac_degisiklik_plan']?.trim() || '',
    labsAndLevels: session.texts['kontrol_tetkik_duzey']?.trim() || '',
    followUpPlan: session.texts['kontrol_sure_plan']?.trim() || '',
    clinicianPlanNote: session.texts['guv_formulasyon_karar']?.trim() || '',
  };

  const hasSafetyActions = Boolean(
    session.marks['guv_arac_azaltma'] === '+' ||
      session.marks['guv_guvenlik_plani'] === '+' ||
      session.marks['guv_yakin_bilgi'] === '+' ||
      session.marks['guv_acil_yatis'] === '+'
  );

  const hasClinicianPlan = Boolean(
    treatmentAndPlan.medicationChanges ||
      treatmentAndPlan.labsAndLevels ||
      treatmentAndPlan.followUpPlan ||
      treatmentAndPlan.clinicianPlanNote ||
      hasSafetyActions
  );

  const followUp: Record<string, string> = {};
  if (treatmentAndPlan.generalCourse) {
    followUp['Önceki görüşmeye göre genel gidiş'] = treatmentAndPlan.generalCourse;
  }
  if (treatmentAndPlan.labsAndLevels) {
    followUp['Tetkik / ilaç düzeyi'] = treatmentAndPlan.labsAndLevels;
  }

  const suicideAsked = Boolean(
    session.marks['guv_pasif_olum'] ||
      session.marks['guv_donem_aktif_intihar'] ||
      session.marks['guv_suan_aktif_intihar']
  );

  return {
    suicideAsked,
    hasSuicideConcern: hasSuicideConcern(session),
    hasHomicideConcern: hasHomicideConcern(session),
    defaultSafetyAbsence: {
      suicide: !hasSuicideConcern(session),
      homicide: !hasHomicideConcern(session),
    },
    clinicianPlanNote: treatmentAndPlan.clinicianPlanNote,
    hasClinicianPlan,
    treatmentAndPlan,
    followUp: Object.keys(followUp).length > 0 ? followUp : undefined,
    selfReportByAxis: Object.values(selfReportByAxis),
    objectiveObservation,
  };
}
