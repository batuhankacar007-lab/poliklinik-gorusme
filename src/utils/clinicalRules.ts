import {
  AxisId,
  DISTINCTIVE_MOOD_OR_ANX_IDS,
  MODULE_MAP,
  SHARED_OVERLAP_IDS,
  SessionState,
  hasAnySessionInput,
  isModuleOpen,
} from '../data/clinicalData';

export type BlindspotSeverity = 'critical' | 'warning' | 'info';

export interface BlindspotAlert {
  id: string;
  message: string;
  severity: BlindspotSeverity;
  targetAxisId: AxisId;
  targetModuleId?: string;
  targetItemId?: string;
}

const isPlus = (s: SessionState, id: string) => s.marks[id] === '+';
const isAsked = (s: SessionState, id: string) => Boolean(s.marks[id]);
const isNoneAsked = (s: SessionState, ids: string[]) => ids.every((id) => !s.marks[id]);

const PSYCHOTIC_TRIGGER_IDS = [
  'sanri_referans',
  'sanri_persekusyon',
  'sanri_kontrol',
  'sanri_dusunce_yayilma',
  'sanri_buyukluk',
  'sanri_kiskanclik',
  'sanri_bedensel_nihilistik',
  'sanri_tuhaf',
  'varsani_isitsel',
  'varsani_yorum_ses',
  'varsani_emir_ses',
  'varsani_gorsel',
  'varsani_dokunma_koku',
];

const ZORLANTI_IDS = [
  'okb_istemsiz_dusunce',
  'okb_bulas',
  'okb_kusku',
  'okb_zarar_cinsel_dini',
  'okb_simetri',
  'okb_acik_rituel',
  'okb_zihinsel_rituel',
];

const SUBSTANCE_ACTIVE_IDS = [
  'madde_alkol',
  'madde_esrar',
  'madde_uyarici',
  'madde_opioid',
  'madde_bzd_pregabalin',
];

/**
 * 14 kurallı deterministik "Açık Kalanlar" motoru.
 * Öncelik sırasına göre en fazla 6 tıklanabilir uyarı döndürür.
 * Puanlama, tanı veya risk sınıfı üretmez (NICE NG225).
 */
export function evaluateBlindspots(session: SessionState): BlindspotAlert[] {
  const alerts: BlindspotAlert[] = [];
  const anyInput = hasAnySessionInput(session);

  // 2. Şu an aktif intihar + (en yüksek aciliyet)
  if (isPlus(session, 'guv_suan_aktif_intihar')) {
    alerts.push({
      id: 'rule_2_suan_aktif',
      message: 'Şu an aktif düşünce var: yalnız bırakma, plan/niyet/araç erişimi ve acil güvenlik adımını netleştir',
      severity: 'critical',
      targetAxisId: 'guvenlik',
      targetModuleId: 'mod_guvenlik_aksiyon',
      targetItemId: 'guv_intihar_plani',
    });
  }

  // 1. Herhangi bir işaret var ama pasif/aktif intihar sorulmadı
  if (
    anyInput &&
    isNoneAsked(session, ['guv_pasif_olum', 'guv_donem_aktif_intihar', 'guv_suan_aktif_intihar'])
  ) {
    alerts.push({
      id: 'rule_1_intihar_sorulmadi',
      message: 'İntihar düşüncesi sorulmadı',
      severity: 'critical',
      targetAxisId: 'guvenlik',
      targetItemId: 'guv_pasif_olum',
    });
  }

  // 3. Pasif ölüm +, aktif sorulmadı
  if (
    isPlus(session, 'guv_pasif_olum') &&
    isNoneAsked(session, ['guv_donem_aktif_intihar', 'guv_suan_aktif_intihar'])
  ) {
    alerts.push({
      id: 'rule_3_pasif_var_aktif_acik',
      message: 'Pasif ölüm isteği var, aktif düşünceyi sor',
      severity: 'critical',
      targetAxisId: 'guvenlik',
      targetItemId: 'guv_donem_aktif_intihar',
    });
  }

  // 4. Emir veren ses +, uyma dürtüsü sorulmadı
  if (isPlus(session, 'varsani_emir_ses') && !isAsked(session, 'psk_emre_uyma')) {
    alerts.push({
      id: 'rule_4_emir_ses_uyma',
      message: 'Emir veren ses var, uyma eğilimini sor',
      severity: 'critical',
      targetAxisId: 'dusunce',
      targetModuleId: 'mod_psikoz_baglam',
      targetItemId: 'psk_emre_uyma',
    });
  }

  // 5. Öfke/zarar +, hedef veya silah erişimi sorulmadı
  if (
    (isPlus(session, 'guv_kontrolsuz_ofke') || isPlus(session, 'guv_baskasina_zarar')) &&
    (!isAsked(session, 'guv_belirli_hedef') || !isAsked(session, 'guv_silah_erisimi'))
  ) {
    alerts.push({
      id: 'rule_5_ofke_hedef_silah',
      message: 'Zarar/öfke var, hedef ve silah erişimini sor',
      severity: 'critical',
      targetAxisId: 'guvenlik',
      targetItemId: !isAsked(session, 'guv_belirli_hedef') ? 'guv_belirli_hedef' : 'guv_silah_erisimi',
    });
  }

  // 6. Gebelik/emzirme + güncel psikotrop birlikte +
  if ((isPlus(session, 'gebelik') || isPlus(session, 'emzirme')) && isPlus(session, 'ilac_guncel_psikotrop')) {
    alerts.push({
      id: 'rule_6_gebelik_psikotrop',
      message: 'Gebelik/emzirme ile psikotrop birlikte işaretli',
      severity: 'warning',
      targetAxisId: 'tibbi',
      targetItemId: 'ilac_guncel_psikotrop',
    });
  }

  // 7. Çökkünlük/anhedoni +, yaşam boyu yükselme veya AD kayması sorulmadı
  if (
    (isPlus(session, 'cokkunluk') || isPlus(session, 'anhedoni')) &&
    isNoneAsked(session, ['yb_az_uyku_enerji', 'yb_ad_kayma'])
  ) {
    alerts.push({
      id: 'rule_7_coken_bipolar_acik',
      message: 'Çöken uç var, bipolarite ve antidepresan yanıtı açık',
      severity: 'info',
      targetAxisId: 'duygudurum',
      targetModuleId: 'mod_bipolar',
      targetItemId: 'yb_az_uyku_enerji',
    });
  }

  // 8. Huzursuzluk/ajitasyon +, akatizi sorulmadı
  if (
    (isPlus(session, 'icsel_huzursuzluk') || isPlus(session, 'obs_ajitasyon')) &&
    isNoneAsked(session, ['aka_ilac_kullanim', 'aka_hareket_zorunlulugu', 'aka_doz_iliski'])
  ) {
    alerts.push({
      id: 'rule_8_huzursuzluk_akatizi',
      message: 'Huzursuzluk var, akatiziyi dışla',
      severity: 'warning',
      targetAxisId: 'anksiyete',
      targetModuleId: 'mod_akatizi',
      targetItemId: 'aka_hareket_zorunlulugu',
    });
  }

  // 9. Uykusuzluk +, ertesi gün yorgunluk/dinçlik sorulmadı
  if (
    (isPlus(session, 'uyku_dalma') || isPlus(session, 'uyku_bolunme') || isPlus(session, 'uyku_erken_uyanma')) &&
    isNoneAsked(session, ['yorgunluk', 'az_uyku_dinclik'])
  ) {
    alerts.push({
      id: 'rule_9_uykusuzluk_ertesi_gun',
      message: 'Uykusuzluk var: ertesi gün yorgun mu, dinç mi?',
      severity: 'info',
      targetAxisId: 'uyku',
      targetItemId: 'yorgunluk',
    });
  }

  // 10. Psikotik belirti +, içgörü basamakları boş
  if (
    PSYCHOTIC_TRIGGER_IDS.some((id) => isPlus(session, id)) &&
    !session.choices['icgoru_olagandisi'] &&
    !session.choices['icgoru_hastalik'] &&
    !session.choices['icgoru_tedavi']
  ) {
    alerts.push({
      id: 'rule_10_psikoz_icgoru',
      message: 'İçgörü 3 basamağı açık',
      severity: 'info',
      targetAxisId: 'dusunce',
      targetModuleId: 'mod_icgoru',
    });
  }

  // 11. Zorlantı +, günlük süre boş
  if (ZORLANTI_IDS.some((id) => isPlus(session, id)) && !session.choices['okb_gunluk_sure']) {
    alerts.push({
      id: 'rule_11_zorlanti_sure',
      message: 'Zorlantı için günlük süre açık',
      severity: 'info',
      targetAxisId: 'dusunce',
      targetModuleId: 'mod_zorlanti_ayrinti',
    });
  }

  // 12. Organik modül açık, dalgalanma sorulmadı
  const organikMod = MODULE_MAP['mod_organik'];
  if (organikMod && isModuleOpen(organikMod, session) && !isAsked(session, 'org_dalgalanma')) {
    alerts.push({
      id: 'rule_12_organik_dalgalanma',
      message: 'Organik bayrak var, saatlik/günlük dalgalanmayı yakınına sor',
      severity: 'warning',
      targetAxisId: 'bilis',
      targetModuleId: 'mod_organik',
      targetItemId: 'org_dalgalanma',
    });
  }

  // 13. Madde +, son kullanım boş
  const hasLastUse =
    isAsked(session, 'mad_son_kullanim') || Boolean(session.texts['madde_son_kullanim_detay']?.trim());
  if (SUBSTANCE_ACTIVE_IDS.some((id) => isPlus(session, id)) && !hasLastUse) {
    alerts.push({
      id: 'rule_13_madde_son_kullanim',
      message: 'Madde kullanımı var, son kullanım saatini sor',
      severity: 'warning',
      targetAxisId: 'tibbi',
      targetModuleId: 'mod_madde_oruntu',
      targetItemId: 'mad_son_kullanim',
    });
  }

  // 14. Yalnızca ortak (depresyon-anksiyete örtüşen) belirtilerden ≥2 tanesi + ve hiç ayırt edici belirti işaretlenmemişse
  const sharedPlusCount = SHARED_OVERLAP_IDS.filter((id) => isPlus(session, id)).length;
  const anyDistinctiveMarked = DISTINCTIVE_MOOD_OR_ANX_IDS.some((id) => isPlus(session, id));
  if (sharedPlusCount >= 2 && !anyDistinctiveMarked) {
    alerts.push({
      id: 'rule_14_yalniz_ortak_belirtiler',
      message: 'Yalnız ortak belirtiler işaretli; depresyon ve anksiyeteyi ayırmaz',
      severity: 'info',
      targetAxisId: 'duygudurum',
      targetItemId: 'cokkunluk',
    });
  }

  // 15. Yas (7A): "Yanına gitme / kavuşma" isteği + -> Güvenlik ve Depresyon bağlamı hatırlatması
  if (isPlus(session, 'yas_kavusma_istegi')) {
    if (isNoneAsked(session, ['guv_donem_aktif_intihar', 'guv_suan_aktif_intihar'])) {
      alerts.push({
        id: 'rule_15a_yas_kavusma_guvenlik',
        message: 'Yasta “yanına gitme / kavuşma” isteği var: pasif özlem ile aktif intihar düşüncesini Güvenlik ekseninde ayır',
        severity: 'critical',
        targetAxisId: 'guvenlik',
        targetItemId: 'guv_donem_aktif_intihar',
      });
    }
    if (isNoneAsked(session, ['cokkunluk', 'anhedoni', 'degersizlik', 'asiri_sucluluk'])) {
      alerts.push({
        id: 'rule_15b_yas_kavusma_depresyon',
        message: 'Yasta kavuşma isteği var: eşlik eden depresyon bağlamını (anhedoni, değersizlik, suçluluk) değerlendir',
        severity: 'warning',
        targetAxisId: 'duygudurum',
        targetModuleId: 'mod_dep_baglam',
        targetItemId: 'degersizlik',
      });
    }
  }

  // 16. Kayıp / yas + belirgin işlev kaybı -> Depresyon bağlamı ve Güvenlik hatırlatması
  const SIGNIFICANT_IMPAIRMENT_IDS = [
    'isl_ozbakim',
    'isl_ev_ici',
    'isl_devam',
    'isl_performans',
    'isl_cocuk_bakim',
    'isl_para_ilac',
  ];
  const hasSignificantImpairment = SIGNIFICANT_IMPAIRMENT_IDS.some((id) => isPlus(session, id));
  if (isPlus(session, 'kayip_yas') && hasSignificantImpairment) {
    if (isNoneAsked(session, ['degersizlik', 'asiri_sucluluk', 'anhedoni'])) {
      alerts.push({
        id: 'rule_16a_yas_islev_depresyon',
        message: 'Yas ile birlikte belirgin işlev kaybı var: depresyon bağlamını (anhedoni, değersizlik, suçluluk) gözden geçir',
        severity: 'warning',
        targetAxisId: 'duygudurum',
        targetModuleId: 'mod_dep_baglam',
        targetItemId: 'cokkunluk',
      });
    }
    if (
      !isPlus(session, 'yas_kavusma_istegi') &&
      isAsked(session, 'guv_pasif_olum') &&
      !isPlus(session, 'guv_pasif_olum') &&
      isNoneAsked(session, ['guv_donem_aktif_intihar', 'guv_suan_aktif_intihar'])
    ) {
      alerts.push({
        id: 'rule_16b_yas_islev_guvenlik',
        message: 'Yas ve belirgin işlev kaybı birlikteliğinde güncel güvenlik bağlamını gözden geçir',
        severity: 'warning',
        targetAxisId: 'guvenlik',
        targetItemId: 'guv_donem_aktif_intihar',
      });
    }
  }

  // Kritik güvenlik/acil hatırlatıcıları 6 satır sınırına takılmadan daima en üstte görünür;
  // olağan (warning/info) uyarılar en fazla 6 satır ile sınırlanır.
  const criticalAlerts = alerts.filter((a) => a.severity === 'critical');
  const routineAlerts = alerts.filter((a) => a.severity !== 'critical').slice(0, 6);
  return [...criticalAlerts, ...routineAlerts];
}
