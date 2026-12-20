import { ITEM_PROMPTS } from './itemPrompts';

export type AxisId =
  | 'basvuru'
  | 'duygudurum'
  | 'anksiyete'
  | 'uyku'
  | 'dusunce'
  | 'bilis'
  | 'islev'
  | 'guvenlik'
  | 'tibbi';

export type MarkStatus = '+' | '-' | '?' | 'U';

export type SourceOption = 'Hasta' | 'Yakın' | 'Gözlem';

export type CourseOption = 'Düzeldi' | 'Aynı' | 'Kötüleşti' | 'Yeni';

export interface ItemDetail {
  durationChip?: string;
  durationText?: string;
  frequency?: string;
  severity?: string;
  course?: CourseOption;
  period?: string;
  source?: SourceOption;
  note?: string;
  unableReason?: string;
}

export interface ClinicalItem {
  id: string;
  label: string;
  prompt?: string;
  shared?: boolean;
  quick?: boolean;
  defaultSource?: SourceOption;
  aliases?: string[];
}

export interface ChoiceField {
  id: string;
  label: string;
  options: string[];
}

export interface TextFieldDef {
  id: string;
  label: string;
  placeholder: string;
  multiline?: boolean;
  quickSnippets?: string[];
}

export interface SymptomGroup {
  id: string;
  title: string;
  items: ClinicalItem[];
  allowMarkRestNo?: boolean;
  isObservation?: boolean;
  tone?: 'default' | 'safety' | 'protective';
  warningNote?: string;
  collapsibleDefault?: boolean;
  choiceFields?: ChoiceField[];
  textFields?: TextFieldDef[];
}

export interface ConditionalModule {
  id: string;
  axisId: AxisId;
  code: string;
  title: string;
  description: string;
  /** Item IDs or 'choiceId=value' strings that auto-open this module when '+' or matching */
  triggers: string[];
  /** Item IDs from other areas to summarize under "Zaten işaretli: ..." */
  relatedSummaryIds?: string[];
  items: ClinicalItem[];
  choiceFields?: ChoiceField[];
  textFields?: TextFieldDef[];
}

export interface ClinicalAxis {
  id: AxisId;
  order: number;
  shortTitle: string;
  title: string;
  question: string;
  tip: string;
  isSafety?: boolean;
  textFields?: TextFieldDef[];
  choiceFields?: ChoiceField[];
  groups: SymptomGroup[];
  modules: ConditionalModule[];
  relatedAxes: AxisId[];
}

export interface ComplaintGate {
  id: string;
  title: string;
  subtitle: string;
  kind?: 'complaint' | 'shortcut';
  choiceFields?: ChoiceField[];
  textFields?: TextFieldDef[];
  sections: {
    axisId: AxisId;
    title: string;
    itemIds: string[];
  }[];
}

export interface SessionState {
  encounterId: string;
  isSyntheticDemo: boolean;
  marks: Record<string, MarkStatus>;
  details: Record<string, ItemDetail>;
  choices: Record<string, string>;
  texts: Record<string, string>;
  moduleOverrides: Record<string, boolean>;
  sessionCustomItems: Record<string, ClinicalItem[]>;
  bulkNegativeGroups: Record<string, string[]>;
  restRdmNormal: boolean;
}

export interface ClinicianPrefs {
  hiddenIds: string[];
  customItems: Record<string, ClinicalItem[]>;
}

export const DURATION_CHIPS = ['<2 hf', '2-4 hf', '1-6 ay', '>6 ay', 'Kronik'] as const;
export const FREQUENCY_CHIPS = ['Ara sıra', 'Haftada birkaç', 'Çoğu gün', 'Her gün', 'Sürekli'] as const;
export const SEVERITY_CHIPS = ['Hafif', 'Orta', 'Şiddetli'] as const;
export const COURSE_CHIPS: CourseOption[] = ['Düzeldi', 'Aynı', 'Kötüleşti', 'Yeni'];
export const SOURCE_OPTIONS: SourceOption[] = ['Hasta', 'Yakın', 'Gözlem'];

export function generateEncounterId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `enc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export const SYNONYM_MAP: Record<string, string[]> = {
  anhedoni: ['haz kaybı', 'ilgi', 'anhedoni'],
  akatizi: ['huzursuzluk', 'akatizi', 'hareket zorunluluğu', 'bacak hareketi'],
  suisid: ['intihar', 'ölüm isteği', 'güvenlik', 'girişim'],
  ozkiyim: ['intihar', 'ölüm isteği', 'güvenlik', 'girişim'],
  intihar: ['intihar', 'ölüm isteği', 'güvenlik', 'plan', 'niyet'],
  deliryum: ['dalgalanma', 'uyanıklık', 'yönelim', 'organik', 'akut'],
  katatoni: ['stupor', 'mutizm', 'negativizm', 'postür', 'ekolali', 'muayene gözlemi'],
  rdm: [
    'muayene gözlemi',
    'psikomotor',
    'duygulanım',
    'çağrışım',
    'yönelim',
    'içgörü',
    'yargılama',
    'dürtü',
    'soyutlama',
    'konuşma',
    'eps',
  ],
  yas: ['kayıp', 'yas', 'özlem', 'vedalaşma', 'kavuşma', 'kabullenme'],
  kayip: ['kayıp', 'yas', 'özlem', 'vedalaşma', 'kavuşma'],
  matem: ['kayıp', 'yas', 'özlem', 'vedalaşma'],
  kavusma: ['kavuşma', 'yanına gitme', 'pasif ölüm', 'intihar'],
  icgoru: ['içgörü', 'farkındalık'],
  yargilama: ['yargılama', 'muhakeme'],
  muhakeme: ['yargılama', 'muhakeme'],
  durtu: ['dürtü', 'dürtüsellik', 'kontrol'],
  eps: ['istemsiz hareket', 'eps', 'akatizi', 'parkinsonizm'],
  ekstrapiramidal: ['istemsiz hareket', 'eps', 'akatizi', 'parkinsonizm'],
  okb: ['zorlantı', 'ritüel', 'bulaş', 'kuşku', 'istemsiz'],
  obsesyon: ['zorlantı', 'istemsiz', 'bulaş', 'kuşku', 'intriz'],
  kompulsiyon: ['ritüel', 'yıkama', 'kontrol', 'sayma', 'nötralizasyon'],
  insomni: ['dalma güçlüğü', 'sık bölünme', 'erken son uyanma', 'uyku'],
  uykusuzluk: ['dalma güçlüğü', 'sık bölünme', 'erken son uyanma', 'uyku'],
  tssb: ['travma', 'yeniden yaşantılama', 'hatırlatıcı', 'kopma', 'kâbus'],
  dehb: ['dikkat', 'planlama', '12 yaş', 'dürtüsellik', 'başlatma'],
  depresyon: ['çökkünlük', 'haz kaybı', 'umutsuzluk', 'suçluluk', 'değersizlik'],
  bipolar: ['yükselme', 'az uykuyla dinçlik', 'bipolarite', 'antidepresan', 'taşkınlık'],
  mani: ['yükselme', 'taşkınlık', 'az uykuyla dinçlik', 'konuşma artışı', 'düşünce hızlanması'],
  hipomani: ['yükselme', 'az uykuyla dinçlik', 'enerji', '4 gün'],
  panik: ['beklenmedik atak', 'çarpıntı', 'nefes darlığı', 'dakikalar içinde zirve', 'ölüm korkusu'],
  psikoz: ['sanrı', 'varsanı', 'referans', 'perseküsyon', 'emir veren ses', 'içgörü'],
  halusinasyon: ['varsanı', 'işitsel', 'görsel', 'sesler'],
  sanri: ['referans', 'perseküsyon', 'büyüklük', 'kıskançlık', 'kontrol edilme'],
  disosiyasyon: ['depersonalizasyon', 'derealizasyon', 'bellek boşluğu', 'kopma'],
  dissosiyasyon: ['depersonalizasyon', 'derealizasyon', 'bellek boşluğu', 'kopma'],
  alkol: ['alkol', 'yoksunluk', 'madde'],
  madde: ['alkol', 'esrar', 'uyarıcı', 'opioid', 'benzodiazepin', 'yoksunluk'],
};

export const CLINICAL_AXES: ClinicalAxis[] = [
  {
    id: 'basvuru',
    order: 1,
    shortTitle: 'Başvuru',
    title: '1. Başvuru ve Seyir',
    question: '“Sizi bugün buraya getiren değişiklik nedir, en son ne zaman olağan halinizdeydiniz?”',
    tip: 'Önce hastanın kendi ifadesini, başlangıç hızını ve zaman çizgisini sabitle. Akut veya 40 yaş üstü ilk başlangıçta tıbbi zemini erkenden düşün.',
    textFields: [
      {
        id: 'bas_takip_baglam',
        label: 'Tanı / takip ve refakat bağlamı',
        placeholder: 'ör. SCH / OKB tanısı ile takipli, abisiyle geldi / İlk psikiyatri başvurusu',
      },
      { id: 'bas_yakinma', label: 'Kendi sözüyle yakınma', placeholder: 'Hastanın başvuru ifadesi...' },
      { id: 'bas_sure', label: 'Ne zamandır', placeholder: 'ör. 3 aydır, son 2 haftada arttı' },
      { id: 'bas_kaynak', label: 'Bilgi kaynağı', placeholder: 'ör. Hasta + eşi (uyumlu)' },
      { id: 'bas_beklenti', label: 'Beklenti / hedef', placeholder: 'ör. Uykunun düzelmesi, işe dönebilmek' },
      { id: 'bas_yas', label: 'Yaş', placeholder: 'ör. 34' },
    ],
    choiceFields: [
      {
        id: 'bas_baslangic',
        label: 'Başlangıç',
        options: ['ani (saatler-günler)', 'haftalar', 'sinsi', 'çok eski'],
      },
      {
        id: 'bas_seyir',
        label: 'Seyir',
        options: ['sürekli', 'dönemsel', 'dalgalı', 'giderek artan'],
      },
    ],
    groups: [
      {
        id: 'bas_ozellikler',
        title: 'Başlangıç ve Öykü İşaretleri',
        allowMarkRestNo: true,
        items: [
          { id: 'yeni40', label: '40 yaş üstünde ilk kez', quick: true },
          { id: 'tetikleyici', label: 'Belirgin tetikleyici', quick: true },
          { id: 'onceki_donem', label: 'Daha önce benzer dönem', quick: true },
          { id: 'onceki_yatis', label: 'Önceki psikiyatrik yatış' },
          { id: 'onceki_tedavi', label: 'Önceki tedavi' },
        ],
      },
    ],
    modules: [],
    relatedAxes: ['duygudurum', 'uyku', 'islev', 'tibbi'],
  },
  {
    id: 'duygudurum',
    order: 2,
    shortTitle: 'Duygudurum',
    title: '2. Duygudurum ve Aktivasyon',
    question: '“Moraliniz, isteğiniz ve yaptıklarınızdan aldığınız tat nasıldı? Bunun tersi, olağandan hızlı ve enerjik olduğunuz günler oldu mu?”',
    tip: 'İstek kaybı, başlatma güçlüğü ve etkinlik sırasındaki haz kaybını ayır. Çökkünlükle eşzamanlı hızlanmayı veya geçmiş yükselme dönemlerini mutlaka tara.',
    groups: [
      {
        id: 'duygu_coken',
        title: 'Çöken Uç',
        allowMarkRestNo: true,
        items: [
          { id: 'cokkunluk', label: 'Çökkünlük', quick: true },
          { id: 'ilgi_kaybi', label: 'İlgi / heves kaybı', quick: true },
          { id: 'anhedoni', label: 'Etkinlikte haz kaybı (anhedoni)', quick: true },
          { id: 'duygusal_kuntlesme', label: 'Duygusal küntleşme' },
          { id: 'aglama', label: 'Ağlama' },
          { id: 'umutsuzluk', label: 'Umutsuzluk', quick: true },
          { id: 'degersizlik', label: 'Değersizlik' },
          { id: 'asiri_sucluluk', label: 'Aşırı suçluluk' },
          { id: 'ice_cekilme', label: 'İçe çekilme' },
          { id: 'sabah_agirligi', label: 'Sabah ağırlığı' },
          { id: 'olumlu_acilma_yok', label: 'Olumlu olaya açılmama' },
          { id: 'ruminasyon', label: 'Ruminasyon' },
          { id: 'kursun_agirligi', label: 'Ekstremitelerde kurşun ağırlığı' },
        ],
      },
      {
        id: 'duygu_yukselen',
        title: 'Yükselen Uç',
        allowMarkRestNo: true,
        items: [
          { id: 'yukselme', label: 'Yükselme / taşkınlık', quick: true },
          { id: 'irritabilite', label: 'İrritabilite', quick: true, shared: true },
          { id: 'enerji_artisi', label: 'Enerji / amaçlı etkinlik artışı', quick: true },
          { id: 'az_uyku_dinclik', label: 'Az uykuyla dinçlik', quick: true },
          { id: 'konusma_artisi', label: 'Konuşma artışı' },
          { id: 'dusunce_hizlanmasi', label: 'Düşünce hızlanması' },
          { id: 'ozguven_abartisi', label: 'Özgüven abartısı' },
          { id: 'celinebilirlik', label: 'Çelinebilirlik' },
          { id: 'durtusellik', label: 'Dürtüsellik (harcama/cinsellik/trafik)' },
          { id: 'ani_duygu_degisimi', label: 'Gün içi ani duygu değişimi' },
          { id: 'es_zamanli_hizlanma', label: 'Çökkünlükle eşzamanlı hızlanma' },
        ],
      },
    ],
    modules: [
      {
        id: 'mod_bipolar',
        axisId: 'duygudurum',
        code: '2A',
        title: 'Bipolarite & Yaşam Boyu Dönemler',
        description:
          'Kesitsel tablo tek başına yetmez; yaşam boyu dönemleri ve antidepresan yanıtını sor. Tek bulgu patognomonik değildir, birikim olasılığı artırır.',
        triggers: [
          'cokkunluk',
          'ilgi_kaybi',
          'anhedoni',
          'duygusal_kuntlesme',
          'aglama',
          'umutsuzluk',
          'degersizlik',
          'asiri_sucluluk',
          'ice_cekilme',
          'sabah_agirligi',
          'olumlu_acilma_yok',
          'ruminasyon',
          'kursun_agirligi',
          'yukselme',
          'irritabilite',
          'enerji_artisi',
          'az_uyku_dinclik',
          'konusma_artisi',
          'dusunce_hizlanmasi',
          'ozguven_abartisi',
          'celinebilirlik',
          'durtusellik',
          'ani_duygu_degisimi',
          'es_zamanli_hizlanma',
        ],
        relatedSummaryIds: [
          'az_uyku_dinclik',
          'enerji_artisi',
          'hipersomni',
          'istah_artisi',
          'kursun_agirligi',
          'psikomotor_yavaslama',
          'ani_duygu_degisimi',
          'aile_bipolar',
        ],
        items: [
          { id: 'yb_az_uyku_enerji', label: 'Yaşam boyu az uykuyla enerji artışı dönemi', quick: true },
          { id: 'yb_4gun', label: '≥4 gün sürmüş' },
          { id: 'yb_cevre_fark', label: 'Çevre fark etmiş' },
          { id: 'yb_yatis_yikim', label: 'Yatış / psikoz / belirgin yıkım' },
          { id: 'yb_ilk_25', label: 'İlk dönem <25 yaş' },
          { id: 'yb_5_depresif', label: '≥5 depresif dönem' },
          { id: 'yb_kisa_donem', label: 'Kısa dönemler' },
          { id: 'yb_postpartum', label: 'Postpartum başlangıç' },
          { id: 'yb_psikotik_dep', label: 'Psikotik depresyon' },
          { id: 'yb_ad_kayma', label: 'Antidepresanla ajitasyon / uykusuzluk / kayma' },
          { id: 'yb_aile_bipolar', label: 'Ailede bipolar' },
        ],
      },
      {
        id: 'mod_dep_baglam',
        axisId: 'duygudurum',
        code: '2B',
        title: 'Depresyon Bağlamı',
        description: 'Dönemin mevsimsel, hormonal, madde/ilaç veya psikotik bağlamını yerleştir.',
        triggers: ['cokkunluk', 'ilgi_kaybi', 'anhedoni', 'umutsuzluk', 'degersizlik', 'asiri_sucluluk'],
        relatedSummaryIds: ['onceki_donem', 'tetikleyici', 'kayip_yas', 'gebelik', 'emzirme'],
        items: [
          { id: 'dep_mevsim', label: 'Mevsimsellik' },
          { id: 'dep_premenstruel', label: 'Premenstrüel kötüleşme' },
          { id: 'dep_gebelik_dogum', label: 'Gebelik / doğum sonrası' },
          { id: 'dep_madde_ilac', label: 'Madde / ilaçla zaman ilişkisi' },
          { id: 'dep_sanrisal_sucluluk', label: 'Sanrısal suçluluk / nihilistik içerik' },
        ],
      },
    ],
    relatedAxes: ['uyku', 'guvenlik', 'anksiyete', 'tibbi'],
  },
  {
    id: 'anksiyete',
    order: 3,
    shortTitle: 'Anksiyete',
    title: '3. Anksiyete, Korku ve Kaçınma',
    question: '“Aklınız sürekli kötü ihtimallere gidiyor mu? Bedeniniz nasıl tepki veriyor ve bu yüzden neleri yapmaz oldunuz?”',
    tip: 'Sürekli endişeyi, dakikalar içinde zirve yapan ani ataktan ve güvenlik davranışlarından ayır. İçsel huzursuzlukta akatiziyi dışlamadan doz artırma.',
    groups: [
      {
        id: 'ank_psisik',
        title: 'Psişik',
        allowMarkRestNo: true,
        items: [
          { id: 'surekli_endise', label: 'Sürekli endişe', quick: true },
          { id: 'endise_durduramama', label: 'Endişeyi durduramama' },
          { id: 'felaketlestirme', label: 'Felaketleştirme' },
          { id: 'ic_gerginlik', label: 'İç gerginlik' },
          { id: 'icsel_huzursuzluk', label: 'İçsel huzursuzluk', quick: true, shared: true },
          { id: 'kolay_irkilme', label: 'Kolay irkilme' },
          { id: 'kontrol_kaybi_korkusu', label: 'Kontrol kaybı / çıldırma korkusu' },
          { id: 'olum_korkusu', label: 'Ölüm korkusu' },
          { id: 'saglik_kaygisi', label: 'Sağlık kaygısı' },
        ],
      },
      {
        id: 'ank_bedensel',
        title: 'Bedensel & Otonomik',
        allowMarkRestNo: true,
        items: [
          { id: 'carpinti', label: 'Çarpıntı' },
          { id: 'nefes_darligi', label: 'Nefes darlığı' },
          { id: 'goguste_sikisma', label: 'Göğüste sıkışma' },
          { id: 'terleme', label: 'Terleme' },
          { id: 'titreme', label: 'Titreme' },
          { id: 'uyusma_karincalanma', label: 'Uyuşma / karıncalanma' },
          { id: 'bas_donmesi', label: 'Baş dönmesi' },
          { id: 'bulanti_karin', label: 'Bulantı / karın sıkıntısı' },
          { id: 'bogazda_yumru', label: 'Boğazda yumru' },
          { id: 'sicak_soguk_basmasi', label: 'Sıcak / soğuk basması' },
          { id: 'kas_gerginligi', label: 'Kas gerginliği' },
        ],
      },
      {
        id: 'ank_atak',
        title: 'Ani Atak',
        allowMarkRestNo: true,
        items: [
          { id: 'beklenmedik_atak', label: 'Beklenmedik atak', quick: true },
          { id: 'durumsal_atak', label: 'Durumsal atak' },
          { id: 'dakikalar_zirve', label: 'Dakikalar içinde zirve' },
          { id: 'beklenti_kaygisi', label: 'Yeniden olacak beklenti kaygısı' },
          { id: 'uykudan_uyandiran_atak', label: 'Uykudan uyandıran atak' },
          { id: 'acile_basvuru', label: 'Acile başvuru' },
        ],
      },
      {
        id: 'ank_kacinma',
        title: 'Kaçınma',
        allowMarkRestNo: true,
        items: [
          { id: 'kacinma_kalabalik', label: 'Kalabalık / toplu taşıma', quick: true },
          { id: 'kacinma_yalniz', label: 'Yalnız kalma' },
          { id: 'kacinma_acik_kapali', label: 'Açık / kapalı alan' },
          { id: 'kacinma_sosyal', label: 'Sosyal / değerlendirilme korkusu' },
          { id: 'kacinma_performans', label: 'Performans' },
          { id: 'kacinma_ozgul', label: 'Özgül nesne / durum' },
          { id: 'guvenlik_davranisi', label: 'Güvenlik davranışı (su/ilaç/refakat)' },
          { id: 'guvence_arama', label: 'Tekrarlayıcı güvence arama' },
        ],
      },
    ],
    modules: [
      {
        id: 'mod_akatizi',
        axisId: 'anksiyete',
        code: '3A',
        title: 'Akatizi mi?',
        description:
          'Öznel kıpırtı varsa görünür hareket olmaması dışlatmaz. İlaç başlama veya doz artışıyla zaman ilişkisini netleştir.',
        triggers: ['icsel_huzursuzluk', 'ic_gerginlik', 'obs_ajitasyon'],
        relatedSummaryIds: ['ilac_guncel_psikotrop', 'ilac_yakin_degisiklik', 'obs_ajitasyon'],
        items: [
          { id: 'aka_ilac_kullanim', label: 'Antipsikotik / SSRI / antiemetik kullanımı' },
          { id: 'aka_doz_iliski', label: 'Başlama / doz artışıyla ilişki' },
          { id: 'aka_hareket_zorunlulugu', label: 'Karşı konulması güç hareket zorunluluğu' },
          { id: 'aka_hareketsiz_artma', label: 'Hareketsiz kalınca artma' },
          { id: 'aka_dolasinca_rahatlama', label: 'Dolaşınca rahatlama' },
          { id: 'aka_gozlem_bacak', label: 'Gözlemde bacak hareketi / ağırlık aktarma', defaultSource: 'Gözlem' },
          { id: 'aka_aksam_hbs', label: 'Yalnız akşam yatınca (HBS lehine)' },
        ],
      },
    ],
    relatedAxes: ['duygudurum', 'uyku', 'dusunce', 'tibbi'],
  },
  {
    id: 'uyku',
    order: 4,
    shortTitle: 'Uyku & Beden',
    title: '4. Uyku, İştah ve Beden',
    question: '“Kaçta yatıp kaçta kalkıyorsunuz, ertesi gün yorgun mu yoksa dinç mi uyanıyorsunuz? İştah, enerji ve bedensel yakınmalarınız nasıl?”',
    tip: 'Uyku fırsatı, uyku gereksinimi ve ertesi gün etkisini ayır. Az uyuyup dinç kalkma ile uykusuzluktan bitkin düşme farklı klinik yönler taşır.',
    groups: [
      {
        id: 'uyku_ritim',
        title: 'Uyku',
        allowMarkRestNo: true,
        items: [
          { id: 'uyku_dalma', label: 'Dalma güçlüğü', quick: true, shared: true },
          { id: 'uyku_bolunme', label: 'Sık bölünme', quick: true, shared: true },
          { id: 'uyku_erken_uyanma', label: 'Erken son uyanma', quick: true },
          { id: 'uyku_dinlendirmeyen', label: 'Dinlendirmeyen uyku', shared: true },
          { id: 'hipersomni', label: 'Hipersomni', quick: true },
          { id: 'gunduz_uyuklama', label: 'Gündüz uyuklama' },
          { id: 'gece_gunduz_kaymasi', label: 'Gece-gündüz kayması' },
          { id: 'kabus', label: 'Kâbus' },
        ],
      },
      {
        id: 'uyku_vejetatif',
        title: 'İştah / Enerji / Cinsellik',
        allowMarkRestNo: true,
        items: [
          { id: 'istah_azalmasi', label: 'İştah azalması' },
          { id: 'istah_artisi', label: 'İştah artışı' },
          { id: 'kilo_kaybi', label: 'Kilo kaybı' },
          { id: 'kilo_alimi', label: 'Kilo alımı' },
          { id: 'tikinma', label: 'Tıkınma' },
          { id: 'kisitlama_telafi', label: 'Kısıtlama / telafi' },
          { id: 'yorgunluk', label: 'Enerji azlığı / yorgunluk', quick: true, shared: true },
          { id: 'libido_azalmasi', label: 'Libido azalması' },
          { id: 'libido_artisi', label: 'Libido artışı' },
          { id: 'cinsel_islev_guclugu', label: 'Cinsel işlev güçlüğü' },
          { id: 'adet_degisikligi', label: 'Adet değişikliği' },
        ],
      },
      {
        id: 'uyku_somatik',
        title: 'Somatik',
        allowMarkRestNo: true,
        items: [
          { id: 'aciklanamayan_agri', label: 'Açıklanamayan ağrı' },
          { id: 'bas_agrisi', label: 'Baş ağrısı' },
          { id: 'gis_yakinma', label: 'GİS yakınması' },
          { id: 'gucsuzluk_bayilma', label: 'Güçsüzlük / his kaybı / bayılma' },
          { id: 'yineleyen_hekim_tetkik', label: 'Yineleyen hekim / tetkik' },
        ],
      },
    ],
    modules: [
      {
        id: 'mod_uyku_ayrinti',
        axisId: 'uyku',
        code: '4A',
        title: 'Uyku Ayrıntısı',
        description: 'Önce ayır: uyuyamıyor ve ertesi gün yorgun mu, yoksa az uyuyup dinç mi? Birincil uyku bozukluğu ve alışkanlıkları tara.',
        triggers: [
          'uyku_dalma',
          'uyku_bolunme',
          'uyku_erken_uyanma',
          'uyku_dinlendirmeyen',
          'hipersomni',
          'gunduz_uyuklama',
          'gece_gunduz_kaymasi',
          'kabus',
        ],
        relatedSummaryIds: ['az_uyku_dinclik', 'yorgunluk', 'kabus', 'madde_kafein', 'madde_alkol'],
        textFields: [
          {
            id: 'uyku_saat_ozet',
            label: 'Yatış / dalma dk / kalkış / toplam saat',
            placeholder: 'ör. 23:30 yatış / 90 dk dalma / 06:30 kalkış / 5 saat',
          },
        ],
        items: [
          { id: 'uyk_3gece', label: 'Haftada ≥3 gece' },
          { id: 'uyk_3ay', label: '≥3 ay' },
          { id: 'uyk_firsat_azligi', label: 'Uyku fırsatı azlığı' },
          { id: 'uyk_yatakta_uyanik', label: 'Yatakta uyanık kalma' },
          { id: 'uyk_gunduz_kestirme', label: 'Gündüz kestirmesi' },
          { id: 'uyk_kafein_ekran_alkol', label: 'Geç kafein / ekran / alkol' },
          { id: 'uyk_horlama_apne', label: 'Horlama / tanıklı apne' },
          { id: 'uyk_bacak_durtusu', label: 'Akşam bacak dürtüsü' },
          { id: 'uyk_rbd', label: 'Rüyayı davranışa dökme (RBD)' },
          { id: 'uyk_vardiya', label: 'Vardiya' },
          { id: 'uyk_ilac_iliski', label: 'İlaçla ilişki' },
        ],
      },
    ],
    relatedAxes: ['duygudurum', 'anksiyete', 'bilis', 'tibbi'],
  },
  {
    id: 'dusunce',
    order: 5,
    shortTitle: 'Düşünce & Algı',
    title: '5. Düşünce, Algı, Zorlantı ve Travma/Kopma',
    question: '“Başkalarının fark etmediği ya da size olağandışı gelen yaşantılar oldu mu? Aklınızdan atamadığınız düşünceler veya etkisi süren sarsıcı anılar var mı?”',
    tip: 'Yaşantının kendisi ile hastanın yorumunu ayır. İntrüzyon ile sanrısal inancı, yeniden yaşantılama ile psikotik algıyı karıştırma.',
    groups: [
      {
        id: 'dus_icerik',
        title: 'Düşünce İçeriği',
        allowMarkRestNo: true,
        items: [
          { id: 'sanri_referans', label: 'Referans', quick: true },
          { id: 'sanri_persekusyon', label: 'Perseküsyon', quick: true },
          { id: 'sanri_kontrol', label: 'Kontrol edilme / etkilenme' },
          { id: 'sanri_dusunce_yayilma', label: 'Düşünce sokulması / çekilmesi / yayılması' },
          { id: 'sanri_buyukluk', label: 'Büyüklük sanrısı' },
          { id: 'sanri_kiskanclik', label: 'Kıskançlık sanrısı' },
          { id: 'sanri_bedensel_nihilistik', label: 'Bedensel / nihilistik sanrı' },
          { id: 'sanri_tuhaf', label: 'Tuhaf içerik' },
        ],
      },
      {
        id: 'dus_algi',
        title: 'Algı',
        allowMarkRestNo: true,
        items: [
          { id: 'varsani_isitsel', label: 'İşitsel varsanı', quick: true },
          { id: 'varsani_yorum_ses', label: 'Yorum yapan sesler' },
          { id: 'varsani_emir_ses', label: 'Emir veren ses', quick: true },
          { id: 'varsani_gorsel', label: 'Görsel varsanı' },
          { id: 'varsani_dokunma_koku', label: 'Dokunma / koku / tat varsanısı' },
        ],
      },
      {
        id: 'dus_zorlanti',
        title: 'Zorlantı (OKB)',
        allowMarkRestNo: true,
        items: [
          { id: 'okb_istemsiz_dusunce', label: 'İstemsiz yineleyici düşünce / imge / dürtü', quick: true },
          { id: 'okb_bulas', label: 'Bulaş' },
          { id: 'okb_kusku', label: 'Kuşku / sorumluluk' },
          { id: 'okb_zarar_cinsel_dini', label: 'Zarar / cinsel / dini intrüzyon' },
          { id: 'okb_simetri', label: 'Simetri / tamlık' },
          { id: 'okb_acik_rituel', label: 'Açık ritüel (yıkama/kontrol/sayma)', quick: true },
          { id: 'okb_zihinsel_rituel', label: 'Zihinsel ritüel / nötralizasyon' },
        ],
      },
      {
        id: 'dus_travma',
        title: 'Travma ve Kopma',
        allowMarkRestNo: true,
        items: [
          { id: 'travma_yasantisi', label: 'Travmatik yaşantı' },
          { id: 'travma_yeniden_yasama', label: 'İstemsiz anı / yeniden yaşantılama', quick: true },
          { id: 'travma_bedensel_tepki', label: 'Hatırlatıcıyla bedensel tepki' },
          { id: 'kopma_depersonalizasyon', label: 'Depersonalizasyon' },
          { id: 'kopma_derealizasyon', label: 'Derealizasyon' },
          { id: 'kopma_bellek_boslugu', label: 'Bellek boşluğu / zaman kaybı' },
          { id: 'travma_suren_tehdit', label: 'Süren tehdit / şiddet' },
        ],
      },
    ],
    modules: [
      {
        id: 'mod_icgoru',
        axisId: 'dusunce',
        code: '5A',
        title: 'İçgörü (3 Basamaklı)',
        description: 'İçgörüyü tek bir "var/yok" yerine üç ayrı basamakta değerlendir.',
        triggers: [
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
          'okb_istemsiz_dusunce',
          'dep_sanrisal_sucluluk',
        ],
        choiceFields: [
          { id: 'icgoru_olagandisi', label: 'Yaşantıyı olağandışı görüyor', options: ['Evet', 'Kısmen', 'Hayır'] },
          { id: 'icgoru_hastalik', label: 'Hastalıkla ilişkilendiriyor', options: ['Evet', 'Kısmen', 'Hayır'] },
          { id: 'icgoru_tedavi', label: 'Tedavi / desteği kabul ediyor', options: ['Evet', 'Kısmen', 'Hayır'] },
        ],
        items: [],
      },
      {
        id: 'mod_psikoz_baglam',
        axisId: 'dusunce',
        code: '5B',
        title: 'Psikoz Bağlamı',
        description: 'Duygudurum dönemi, madde/ilaç zaman ilişkisi ve davranışsal güvenlik boyutunu netleştir.',
        triggers: [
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
          'obs_cagrisim_daginik',
        ],
        relatedSummaryIds: ['varsani_gorsel', 'varsani_emir_ses', 'obs_sese_yanit', 'madde_esrar'],
        items: [
          { id: 'psk_yalniz_duygudurum', label: 'Yalnız duygudurum dönemi içinde' },
          { id: 'psk_madde_ilac', label: 'Madde / ilaçla zaman ilişkisi' },
          { id: 'psk_son_1yil_islev', label: 'Son 1 yılda işlev düşüşü' },
          { id: 'psk_emre_uyma', label: 'Emre uyma dürtüsü / geçmiş uyum' },
          { id: 'psk_silahlanma', label: 'Kendini koruma / silahlanma' },
          { id: 'psk_belirli_kisi', label: 'Sanrıda belirli kişi' },
        ],
      },
      {
        id: 'mod_zorlanti_ayrinti',
        axisId: 'dusunce',
        code: '5C',
        title: 'Zorlantı Ayrıntısı',
        description: 'Günlük süre ve kaçınma işlev maliyetini içerikten daha net gösterir. Zarar içerikli intrüzyondan doğrudan niyet çıkarma.',
        triggers: [
          'okb_istemsiz_dusunce',
          'okb_bulas',
          'okb_kusku',
          'okb_zarar_cinsel_dini',
          'okb_simetri',
          'okb_acik_rituel',
          'okb_zihinsel_rituel',
        ],
        choiceFields: [
          { id: 'okb_gunluk_sure', label: 'Günlük toplam süre', options: ['<1 saat', '1–3 saat', '3–8 saat', '>8 saat'] },
        ],
        items: [
          { id: 'okb_egodistonik', label: 'Ego-distonik bulma' },
          { id: 'okb_direnc', label: 'Direnç' },
          { id: 'okb_kacinma', label: 'Kaçınma' },
          { id: 'okb_aile_katma', label: 'Aileyi ritüele katma' },
          { id: 'okb_tik', label: 'Tik' },
        ],
      },
      {
        id: 'mod_travma_ayrinti',
        axisId: 'dusunce',
        code: '5D',
        title: 'Travma Ayrıntısı',
        description: 'Olayın ayrıntısına zorlamadan dört kümeyi ve güncel güvenlik tehdidini netleştir.',
        triggers: [
          'travma_yasantisi',
          'travma_yeniden_yasama',
          'travma_bedensel_tepki',
          'kopma_depersonalizasyon',
          'kopma_derealizasyon',
          'kopma_bellek_boslugu',
          'travma_suren_tehdit',
        ],
        relatedSummaryIds: ['kabus', 'kolay_irkilme', 'guv_magduriyet'],
        items: [
          { id: 'trv_kacinma', label: 'Hatırlatıcıdan kaçınma' },
          { id: 'trv_asiri_uyarilma', label: 'Aşırı uyarılma / tetikte olma' },
          { id: 'trv_olumsuz_inanc', label: 'Kalıcı olumsuz inanç / suçlama' },
          { id: 'trv_tetiklenince_kopma', label: 'Tetiklenince kopma' },
          { id: 'trv_1aydan_uzun', label: '>1 ay' },
          { id: 'trv_guncel_tehdit', label: 'Güncel güvenlik tehdidi sürüyor' },
        ],
      },
    ],
    relatedAxes: ['guvenlik', 'bilis', 'anksiyete', 'tibbi'],
  },
  {
    id: 'bilis',
    order: 6,
    shortTitle: 'Biliş',
    title: '6. Bilişsel İşlevler',
    question: '“Okurken, izlerken ya da iş yaparken dikkatiniz dağılıyor mu? Yakınlarınız unutkanlık veya dalgalanma fark etti mi?”',
    tip: 'Önce temel (duruma bağlı uyanıklık, dikkat, başlatma) katmanı, sonra ikincil (bellek, yürütücü, dil) katmanı değerlendir. Öznel yakınmayı muayene gözleminden ayır.',
    groups: [
      {
        id: 'bilis_temel',
        title: 'Temel (Duruma Bağlı)',
        allowMarkRestNo: true,
        items: [
          { id: 'bilis_uyaniklik', label: 'Uyanıklık azalması / dalgalanması', quick: true },
          { id: 'bilis_dikkat_toplayamama', label: 'Dikkati toplayamama', quick: true, shared: true },
          { id: 'bilis_dikkat_surdurememe', label: 'Dikkati sürdürememe', quick: true, shared: true },
          { id: 'bilis_motivasyon_baslatma', label: 'Motivasyon / başlatma güçlüğü', quick: true },
          { id: 'bilis_zihinsel_yavaslama', label: 'Zihinsel yavaşlama' },
        ],
      },
      {
        id: 'bilis_ikincil',
        title: 'İkincil',
        allowMarkRestNo: true,
        items: [
          { id: 'bilis_yakin_bellek', label: 'Yakın bellek kaybı' },
          { id: 'bilis_esya_randevu', label: 'Eşya / randevu unutma' },
          { id: 'bilis_planlama', label: 'Planlama güçlüğü' },
          { id: 'bilis_karar_verme', label: 'Karar verme güçlüğü' },
          { id: 'bilis_sozcuk_bulma', label: 'Konuşma / sözcük bulma güçlüğü' },
          { id: 'bilis_yol_yer', label: 'Yol / yer bulma güçlüğü' },
        ],
      },
    ],
    modules: [
      {
        id: 'mod_organik',
        axisId: 'bilis',
        code: '6A',
        title: 'Organik Kırmızı Bayraklar',
        description:
          'Saatler-günler içinde dalgalanma varsa önce deliryum, Lewy cisimcikli demans, katatoni, metabolik, nöbet veya ilaç/yoksunluk nedenlerini dışla.',
        triggers: [
          'bas_baslangic=ani (saatler-günler)',
          'yeni40',
          'bilis_uyaniklik',
          'bilis_yakin_bellek',
          'obs_yonelim_bozuk',
          'varsani_gorsel',
          'uyk_rbd',
        ],
        relatedSummaryIds: ['yeni40', 'bilis_uyaniklik', 'varsani_gorsel', 'uyk_rbd', 'obs_yonelim_bozuk'],
        items: [
          { id: 'org_dalgalanma', label: 'Saatler-günler içinde dalgalanma (deliryum/Lewy/katatoni/metabolik)' },
          { id: 'org_afazi_apraksi', label: 'Afazi / apraksi' },
          { id: 'org_fokal_basagrisi', label: 'Yeni fokal bulgu / şiddetli baş ağrısı' },
          { id: 'org_nobet_dalma', label: 'Nöbet / dalma' },
          { id: 'org_kafa_travmasi', label: 'Kafa travması' },
          { id: 'org_ates_enfeksiyon', label: 'Ateş / enfeksiyon' },
          { id: 'org_rijidite_otonom', label: 'Rijidite / otonom instabilite' },
          { id: 'org_yurume_parkinsonizm', label: 'Yürüme bozukluğu / parkinsonizm' },
          { id: 'org_ilac_yuku_kesilme', label: 'Antikolinerjik / steroid / GABAerjik yük veya kesilme' },
          { id: 'org_temel_tetkik', label: 'Temel tetkik / acil yönlendirme' },
        ],
      },
      {
        id: 'mod_dehb',
        axisId: 'bilis',
        code: '6B',
        title: 'DEHB mi, Dönemsel mi?',
        description: 'Belirleyici soru güncel dikkat güçlüğünün şiddeti değil, çocukluktan beri ve dönemler dışında da sürüp sürmediğidir.',
        triggers: ['bilis_dikkat_toplayamama', 'bilis_dikkat_surdurememe', 'bilis_esya_randevu', 'bilis_planlama'],
        items: [
          { id: 'dehb_12yas_oncesi', label: '12 yaş öncesi başlangıç' },
          { id: 'dehb_donem_disi', label: 'Dönemler dışında süreklilik' },
          { id: 'dehb_coklu_ortam', label: 'Birden çok ortamda bozulma' },
          { id: 'dehb_suregen_durtusellik', label: 'Süreğen dürtüsellik' },
          { id: 'dehb_aile_okul_dogrulama', label: 'Aile / okul doğrulaması' },
        ],
      },
    ],
    relatedAxes: ['uyku', 'duygudurum', 'islev', 'tibbi'],
  },
  {
    id: 'islev',
    order: 7,
    shortTitle: 'İşlevsellik',
    title: '7. İşlevsellik, Bağlam ve Seçici Ek Sorgu',
    question: '“Bu yakınmalar yüzünden artık yapamadığınız ya da ancak aşırı zorlanarak sürdürdüğünüz ne var? Güncel yaşam yükünüz nedir?”',
    tip: 'Yapabilme ile ek çabayla sürdürmeyi ayır. Güncel yaşam stresörlerini ve gerektiğinde süreğen örüntüleri daraltılabilir alandan tara.',
    groups: [
      {
        id: 'islev_bozulma',
        title: 'Bozulma',
        allowMarkRestNo: true,
        items: [
          { id: 'isl_ozbakim', label: 'Özbakım' },
          { id: 'isl_ev_ici', label: 'Ev içi sorumluluk' },
          { id: 'isl_devam', label: 'İş / okul devamı', quick: true },
          { id: 'isl_performans', label: 'İş / okul performansı', quick: true },
          { id: 'isl_yakin_iliski', label: 'Yakın ilişkiler' },
          { id: 'isl_sosyal_katilim', label: 'Sosyal katılım' },
          { id: 'isl_cocuk_bakim', label: 'Çocuk / yakın bakımı' },
          { id: 'isl_para_ilac', label: 'Para / ilaç yönetimi' },
          { id: 'isl_ek_caba', label: 'Ek çabayla sürdürme' },
        ],
      },
      {
        id: 'islev_yuk',
        title: 'Güncel Yük',
        allowMarkRestNo: true,
        items: [
          { id: 'kayip_yas', label: 'Kayıp / yas' },
          { id: 'aile_catisma', label: 'Aile / eş çatışması' },
          { id: 'ekonomik_barinma', label: 'Ekonomik / barınma güçlüğü' },
          { id: 'is_yuku_kaybi', label: 'İş yükü / kaybı' },
          { id: 'hukuki_surec', label: 'Hukuki süreç' },
          { id: 'ev_ici_siddet', label: 'Ev içi şiddet / mağduriyet' },
          { id: 'desteksizlik', label: 'Desteksizlik' },
        ],
      },
      {
        id: 'islev_ek_sorgu',
        title: 'Süreğen Örüntü & Seçici Ek Sorgu',
        allowMarkRestNo: true,
        collapsibleDefault: true,
        items: [
          { id: 'ek_kimlik_belirsizlik', label: 'Kimlik / amaç belirsizliği' },
          { id: 'ek_kronik_bosluk', label: 'Kronik boşluk' },
          { id: 'ek_terk_edilme', label: 'Terk edilme duyarlılığı' },
          { id: 'ek_iliski_kirilma', label: 'Yineleyen ilişki kırılmaları' },
          { id: 'ek_genclikten_beri', label: 'Gençlikten beri süreklilik' },
          { id: 'ek_yeme_kisitlama_tikinma', label: 'Yeme kısıtlama / tıkınma' },
          { id: 'ek_biriktirme', label: 'Eşya biriktirme' },
          { id: 'ek_sac_deri_yolma', label: 'Saç / deri yolma' },
          { id: 'ek_kumar_dijital', label: 'Kumar / dijital kontrol kaybı' },
          { id: 'ek_gelisimsel_iletisim', label: 'Gelişimsel sosyal iletişim güçlüğü' },
        ],
      },
    ],
    modules: [
      {
        id: 'mod_yas_kayip',
        axisId: 'islev',
        code: '7A',
        title: 'Yas ve Kayıp Ayrıntısı',
        description:
          'Yasın olağan dalgasal özlem seyri ile süreğenleşmiş yas, eşlik eden depresyon ve güvenlik ihtiyacını ayır. Kişinin kayba verdiği anlamı ve günlük işlev etkisini birlikte değerlendir.',
        triggers: ['kayip_yas'],
        relatedSummaryIds: [
          'cokkunluk',
          'anhedoni',
          'umutsuzluk',
          'degersizlik',
          'guv_pasif_olum',
          'isl_ozbakim',
          'isl_devam',
          'isl_performans',
        ],
        choiceFields: [
          {
            id: 'yas_gecen_sure',
            label: 'Kayıptan geçen süre',
            options: ['<1 ay', '1-6 ay', '6-12 ay', '>12 ay'],
          },
        ],
        items: [
          { id: 'yas_ani_travmatik', label: 'Ani / travmatik kayıp' },
          { id: 'yas_vedalasma_eksik', label: 'Vedalaşma / ritüel eksikliği' },
          { id: 'yas_dalgasal_aci', label: 'Kayıp hatırlatıcılarıyla gelen dalgasal acı / özlem' },
          { id: 'yas_benlik_korunmus', label: 'Özlemin yanında benlik saygısının korunması' },
          { id: 'yas_kabullenme_guclugu', label: 'Kaybı kabullenmede güçlük / inanamama' },
          { id: 'yas_anlamsizlik_kimlik', label: 'Hayatın anlamsızlaşması / kimlik kopukluğu' },
          { id: 'yas_hatirlaticidan_kacinma', label: 'Kaybı hatırlatanlardan kaçınma' },
          { id: 'yas_kavusma_istegi', label: '“Yanına gitme / kavuşma” isteği' },
        ],
      },
    ],
    relatedAxes: ['duygudurum', 'bilis', 'guvenlik', 'tibbi'],
  },
  {
    id: 'guvenlik',
    order: 8,
    shortTitle: 'Güvenlik',
    title: '8. Güvenlik ve Koruyucu Bağlar',
    question: '“Bu kadar zorlanırken yaşamaktan vazgeçmeyi dilediğiniz oldu mu? Kendinize ya da bir başkasına zarar vermeyi düşündüğünüz oldu mu?”',
    tip: 'Puanlama veya düşük/orta/yüksek risk etiketi üretilmez (NICE NG225). Güncel aktif intihar düşüncesinde hastayı yalnız bırakma, plan/niyet/araç erişimini ve bugünkü güvenlik adımını netleştir.',
    isSafety: true,
    groups: [
      {
        id: 'guv_kendine',
        title: 'Kendine Yönelik',
        allowMarkRestNo: false,
        tone: 'safety',
        items: [
          { id: 'guv_pasif_olum', label: 'Pasif ölüm isteği', quick: true },
          { id: 'guv_donem_aktif_intihar', label: 'Değerlendirilen dönemde aktif intihar düşüncesi', quick: true },
          { id: 'guv_suan_aktif_intihar', label: 'ŞU AN aktif intihar düşüncesi', quick: true },
          { id: 'guv_intihar_plani', label: 'İntihar planı' },
          { id: 'guv_eylem_niyeti', label: 'Eyleme geçme niyeti' },
          { id: 'guv_hazirlik', label: 'Hazırlık davranışı' },
          { id: 'guv_arac_erisimi', label: 'Araç erişimi' },
          { id: 'guv_gecmis_girisim', label: 'Geçmiş girişim', quick: true },
          { id: 'guv_yakin_girisim', label: 'Yakın zamanda girişim' },
          { id: 'guv_intihar_disi_zarar', label: 'İntihar dışı kendine zarar' },
          { id: 'guv_aile_intihar', label: 'Ailede intihar' },
        ],
      },
      {
        id: 'guv_baskasina',
        title: 'Başkasına Yönelik & Özihmal',
        allowMarkRestNo: false,
        tone: 'safety',
        items: [
          { id: 'guv_kontrolsuz_ofke', label: 'Kontrolsüz öfke' },
          { id: 'guv_baskasina_zarar', label: 'Başkasına zarar düşüncesi / niyeti', quick: true },
          { id: 'guv_belirli_hedef', label: 'Belirli hedef' },
          { id: 'guv_gecmis_siddet', label: 'Geçmiş şiddet' },
          { id: 'guv_silah_erisimi', label: 'Silah erişimi' },
          { id: 'guv_agir_ozihmal', label: 'Ağır özihmal' },
          { id: 'guv_bakimdaki_tehlike', label: 'Bakımındaki kişi için tehlike' },
          { id: 'guv_magduriyet', label: 'Mağduriyet tehlikesi' },
        ],
      },
      {
        id: 'guv_koruyucu',
        title: 'Koruyucu Bağlar',
        allowMarkRestNo: false,
        tone: 'protective',
        warningNote: 'Koruyucu etkenler riski sıfırlamaz.',
        items: [
          { id: 'kor_yakin_bag', label: 'Yakın bağ / ulaşılabilir destek' },
          { id: 'kor_cocuk_sorumluluk', label: 'Çocuk / sorumluluk' },
          { id: 'kor_yasam_nedenleri', label: 'Yaşamı sürdürme nedenleri / değerler' },
          { id: 'kor_yardim_isteme', label: 'Yardım isteyebilme' },
        ],
      },
    ],
    modules: [
      {
        id: 'mod_guvenlik_aksiyon',
        axisId: 'guvenlik',
        code: '8A',
        title: 'Bugün Ne Değişti, Ne Yapıldı?',
        description: 'Puanlama yerine dinamik klinik formülasyon: son günlerdeki değişim, araç erişimi, güvenlik planı ve bugünkü karar.',
        triggers: [
          'guv_pasif_olum',
          'guv_donem_aktif_intihar',
          'guv_suan_aktif_intihar',
          'guv_intihar_plani',
          'guv_eylem_niyeti',
          'guv_hazirlik',
          'guv_yakin_girisim',
          'guv_intihar_disi_zarar',
          'guv_baskasina_zarar',
          'guv_belirli_hedef',
          'varsani_emir_ses',
        ],
        relatedSummaryIds: ['varsani_emir_ses', 'icsel_huzursuzluk', 'obs_ajitasyon', 'umutsuzluk', 'madde_alkol'],
        textFields: [
          {
            id: 'guv_formulasyon_karar',
            label: 'Klinik formülasyon ve bugünkü karar',
            placeholder: 'Tetikleyici, belirsizlikler, güvenlik planı, yakın iletişimi ve bugünkü izlem/yatış kararı...',
            multiline: true,
            quickSnippets: [
              'Kontrol randevusu planlandı.',
              'Temel tetkikler (hemogram, biyokimya, TSH, B12, folat, EKG) istendi.',
              'İlaç yan etkileri ve acil başvuru durumları hakkında bilgi verildi.',
              'Psikoterapi önerildi.',
              'Güvenlik planı oluşturuldu, yakını bilgilendirildi.',
              'Mevcut tedavi gözden geçirildi ve düzenlendi.',
            ],
          },
        ],
        items: [
          { id: 'guv_son_gun_yogunlasma', label: 'Son günlerde yoğunlaşma' },
          { id: 'guv_yalniz_yasiyor', label: 'Yalnız yaşıyor' },
          { id: 'guv_alkol_madde_artis', label: 'Alkol / maddeyle artış' },
          { id: 'guv_yakin_taburculuk', label: 'Yakın taburculuk / kayıp / utanç' },
          { id: 'guv_arac_azaltma', label: 'Araç erişimini azaltma konuşuldu' },
          { id: 'guv_guvenlik_plani', label: 'Güvenlik planı yapıldı' },
          { id: 'guv_yakin_bilgi', label: 'Yakını bilgilendirildi' },
          { id: 'guv_acil_yatis', label: 'Acil / yatış değerlendirildi' },
        ],
      },
    ],
    relatedAxes: ['duygudurum', 'dusunce', 'islev', 'tibbi'],
  },
  {
    id: 'tibbi',
    order: 9,
    shortTitle: 'Tıbbi & Gözlem',
    title: '9. Tıbbi, İlaç, Madde, Aile + Muayene Gözlemi',
    question: '“Başka tıbbi hastalığınız, düzenli ilacınız, yakın zamanda doz değişikliğiniz veya alkol/madde kullanımınız var mı?”',
    tip: 'Reçete ile fiili kullanımı ayır. En alttaki Muayene Gözlemi bloğu yalnızca görüşmede doğrudan gözlenen objektif bulguları tutar (otomatik Kaynak: Gözlem).',
    groups: [
      {
        id: 'tibbi_genel',
        title: 'Tıbbi',
        allowMarkRestNo: false,
        items: [
          { id: 'tib_tiroid', label: 'Tiroid' },
          { id: 'tib_epilepsi', label: 'Epilepsi' },
          { id: 'tib_kalp_qtc', label: 'Kalp / uzun QT' },
          { id: 'tib_diyabet', label: 'Diyabet' },
          { id: 'tib_bobrek_kc', label: 'Böbrek / karaciğer' },
          { id: 'tib_norolojik', label: 'Nörolojik hastalık' },
          { id: 'gebelik', label: 'Gebelik olasılığı' },
          { id: 'emzirme', label: 'Emzirme' },
          { id: 'tib_ilac_alerjisi', label: 'İlaç alerjisi' },
        ],
      },
      {
        id: 'tibbi_ilac',
        title: 'İlaç',
        allowMarkRestNo: true,
        items: [
          { id: 'ilac_guncel_psikotrop', label: 'Güncel psikotrop', quick: true },
          { id: 'ilac_doz_atlama', label: 'Doz atlama / ani kesme' },
          { id: 'ilac_yakin_degisiklik', label: 'Yakın zamanda doz / ilaç değişikliği', quick: true },
          { id: 'ilac_yan_etki', label: 'Yan etki (sedasyon/cinsel/metabolik)' },
          { id: 'ilac_psikiyatri_disi', label: 'Psikiyatri dışı düzenli ilaç' },
          { id: 'ilac_otc_bitkisel', label: 'OTC / bitkisel' },
        ],
      },
      {
        id: 'tibbi_tedavi_plan',
        title: 'Tedavi Seyri, Reçete ve Kontrol Planı',
        allowMarkRestNo: false,
        items: [],
        choiceFields: [
          {
            id: 'tedavi_yanit',
            label: 'Tedavi yanıtı',
            options: ['Tam fayda / memnun', 'Kısmen fayda', 'Fayda görmemiş'],
          },
          {
            id: 'tedavi_uyum',
            label: 'İlaç uyumu',
            options: ['Düzenli kullanıyor', 'Düzensiz kullanıyor', 'Tedaviyi bırakmış / kesmiş'],
          },
        ],
        textFields: [
          {
            id: 'ilac_guncel_rejim',
            label: 'Güncel ilaçlar ve dozlar',
            placeholder: 'ör. Olfrex 10 mg 2x1, Depakin 500 mg 1x1, Akineton 2x1',
          },
          {
            id: 'kontrol_tetkik_duzey',
            label: 'Tetkik / ilaç düzeyi',
            placeholder: 'ör. VPA: 58; hemogram, biyokimya, TSH, EKG istendi',
          },
          {
            id: 'ilac_degisiklik_plan',
            label: 'Bugünkü ilaç değişikliği / reçete',
            placeholder: 'ör. Olanzapin 15 mg’a düşürüldü, Akineton 3x1’e çıkarıldı, Dideral 2x1/2 eklendi',
            multiline: true,
          },
          {
            id: 'kontrol_sure_plan',
            label: 'Kontrol ve yönlendirme planı',
            placeholder: 'ör. 1 ay sonra kontrol, psikoeğitim verildi, rapor yenilendi',
            quickSnippets: [
              'Tedavi devam.',
              '1 ay sonra kontrol.',
              '2 hafta sonra kontrol.',
              'Poliklinik kontrolü önerildi.',
              'Rapor düzenlendi / yenilendi.',
              'Psikoeğitim verildi.',
              'Psikoterapi önerildi.',
            ],
          },
        ],
      },
      {
        id: 'tibbi_madde',
        title: 'Madde',
        allowMarkRestNo: true,
        items: [
          { id: 'madde_nikotin', label: 'Nikotin' },
          { id: 'madde_kafein', label: 'Yüksek kafein' },
          { id: 'madde_alkol', label: 'Alkol', quick: true },
          { id: 'madde_esrar', label: 'Esrar / sentetik', quick: true },
          { id: 'madde_uyarici', label: 'Uyarıcı' },
          { id: 'madde_opioid', label: 'Opioid' },
          { id: 'madde_bzd_pregabalin', label: 'Benzodiazepin / pregabalin' },
        ],
      },
      {
        id: 'tibbi_aile',
        title: 'Aile Öyküsü',
        allowMarkRestNo: true,
        items: [
          { id: 'aile_bipolar', label: 'Bipolar' },
          { id: 'aile_depresyon', label: 'Depresyon' },
          { id: 'aile_psikoz', label: 'Psikoz' },
          { id: 'aile_bagimlilik', label: 'Bağımlılık' },
          { id: 'aile_demans', label: 'Demans' },
        ],
      },
      {
        id: 'tibbi_muayene_gozlem',
        title: 'Muayene Gözlemi (Objektif — Özbildirimden Ayrı)',
        allowMarkRestNo: false,
        isObservation: true,
        textFields: [
          {
            id: 'obs_serbest_gozlem',
            label: 'Serbest muayene gözlemi',
            placeholder: 'Görünüm, göz teması, konuşma tonu, duygulanım reaktivitesi, bilişsel sınama gözlemi...',
          },
        ],
        items: [
          { id: 'obs_ozbakim_bozuk', label: 'Özbakım / giyim bozuk', defaultSource: 'Gözlem' },
          { id: 'obs_iliski_guclugu', label: 'İlişki kurma / işbirliği / göz teması güçlüğü', defaultSource: 'Gözlem' },
          { id: 'psikomotor_yavaslama', label: 'Psikomotor yavaşlama', defaultSource: 'Gözlem' },
          { id: 'obs_ajitasyon', label: 'Ajitasyon', defaultSource: 'Gözlem' },
          { id: 'obs_istemsiz_eps', label: 'İstemsiz hareket / EPS bulgusu', defaultSource: 'Gözlem' },
          { id: 'obs_basincli_konusma', label: 'Basınçlı konuşma', defaultSource: 'Gözlem' },
          { id: 'obs_konusma_az', label: 'Konuşma miktarı / ses tonu azalmış', defaultSource: 'Gözlem' },
          { id: 'obs_yanit_latansi', label: 'Yanıt latansı uzamış', defaultSource: 'Gözlem' },
          { id: 'obs_depresif_duygulanim', label: 'Depresif / çökkün duygulanım', defaultSource: 'Gözlem' },
          { id: 'obs_anksiyoz_duygulanim', label: 'Anksiyöz / gergin duygulanım', defaultSource: 'Gözlem' },
          { id: 'obs_eleve_duygulanim', label: 'Öforik / eleve / irritabl duygulanım', defaultSource: 'Gözlem' },
          { id: 'obs_kisitli_duygulanım', label: 'Kısıtlı / künt duygulanım', defaultSource: 'Gözlem' },
          { id: 'obs_labil_duygulanım', label: 'Labil / uygunsuz duygulanım', defaultSource: 'Gözlem' },
          { id: 'obs_cagrisim_daginik', label: 'Çağrışım dağınıklığı / teğetsellik', defaultSource: 'Gözlem' },
          { id: 'obs_dusunce_blogu', label: 'Düşünce bloğu', defaultSource: 'Gözlem' },
          { id: 'obs_sese_yanit', label: 'Sese yanıt verir gibi', defaultSource: 'Gözlem' },
          { id: 'obs_yonelim_bozuk', label: 'Yönelim bozuk', defaultSource: 'Gözlem' },
          { id: 'obs_dikkat_hatirlama_bozuk', label: 'Dikkat / bellek bozuk', defaultSource: 'Gözlem' },
          { id: 'obs_soyutlama_kisitli', label: 'Soyutlama / kavramsallaştırma kısıtlı', defaultSource: 'Gözlem' },
          { id: 'obs_yargilama_bozuk', label: 'Yargılama (muhakeme) bozulmuş', defaultSource: 'Gözlem' },
          { id: 'obs_durtu_zayif', label: 'Dürtü kontrolü zayıflamış', defaultSource: 'Gözlem' },
          { id: 'obs_icgoru_kisitli', label: 'İçgörü kısıtlı / yok', defaultSource: 'Gözlem' },
          { id: 'obs_kat_stupor', label: 'Katatonik: Stupor', defaultSource: 'Gözlem' },
          { id: 'obs_kat_mutizm', label: 'Katatonik: Mutizm', defaultSource: 'Gözlem' },
          { id: 'obs_kat_negativizm', label: 'Katatonik: Negativizm', defaultSource: 'Gözlem' },
          { id: 'obs_kat_postur', label: 'Katatonik: Postür alma', defaultSource: 'Gözlem' },
          { id: 'obs_kat_eko', label: 'Katatonik: Ekolali / ekopraksi', defaultSource: 'Gözlem' },
        ],
      },
    ],
    modules: [
      {
        id: 'mod_madde_oruntu',
        axisId: 'tibbi',
        code: '9A',
        title: 'Madde Kullanım Örüntüsü',
        description: 'Önce zaman çizgisi: belirti mi önce başladı, kullanım mı? Son kullanım saatini ve ağır yoksunluk öyküsünü mutlaka sor.',
        triggers: ['madde_alkol', 'madde_esrar', 'madde_uyarici', 'madde_opioid', 'madde_bzd_pregabalin'],
        textFields: [
          {
            id: 'madde_son_kullanim_detay',
            label: 'Son kullanım zamanı ve miktarı',
            placeholder: 'ör. Dün akşam 22:00, 4 standart içki',
          },
        ],
        items: [
          { id: 'mad_son_kullanim', label: 'Son kullanım zamanı ve miktarı sorgulandı' },
          { id: 'mad_miktar_artisi', label: 'Miktar / süre artışı' },
          { id: 'mad_birakamama', label: 'Bırakamama' },
          { id: 'mad_yoksunluk', label: 'Yoksunluk belirtisi' },
          { id: 'mad_yoksunluk_nobet', label: 'Yoksunluk nöbeti / deliryumu öyküsü' },
          { id: 'mad_once_de_vardi', label: 'Belirtiler kullanımdan önce de vardı' },
          { id: 'mad_coklu_sedatif', label: 'Çoklu sedatif' },
        ],
      },
    ],
    relatedAxes: ['duygudurum', 'anksiyete', 'bilis', 'guvenlik'],
  },
];

export const COMPLAINT_GATES: ComplaintGate[] = [
  {
    id: 'sinirliyim_mutsuzum_isteksizim_uykusuzum',
    title: 'Sinirliyim, mutsuzum, isteksizim, uykusuzum',
    subtitle: 'Tahammülsüzlük / çökkünlük · İş yapamama / enerji · Uyku / ritim · Bipolarite & akatizi ayrımı · Güvenlik',
    sections: [
      {
        axisId: 'duygudurum',
        title: 'Tahammülsüzlük, Mutsuzluk ve İsteksizlik',
        itemIds: [
          'irritabilite',
          'cokkunluk',
          'ilgi_kaybi',
          'anhedoni',
          'umutsuzluk',
          'ani_duygu_degisimi',
          'ruminasyon',
          'icsel_huzursuzluk',
        ],
      },
      {
        axisId: 'uyku',
        title: 'Uykusuzluk, Enerji ve İş Yapamama',
        itemIds: [
          'uyku_dalma',
          'uyku_bolunme',
          'uyku_erken_uyanma',
          'uyku_dinlendirmeyen',
          'gece_gunduz_kaymasi',
          'yorgunluk',
          'bilis_motivasyon_baslatma',
          'isl_ev_ici',
          'isl_performans',
          'isl_devam',
        ],
      },
      {
        axisId: 'duygudurum',
        title: 'Bipolarite, Karma Özellikler ve Akatizi Ayrımı',
        itemIds: [
          'yukselme',
          'enerji_artisi',
          'az_uyku_dinclik',
          'es_zamanli_hizlanma',
          'durtusellik',
          'yb_az_uyku_enerji',
          'yb_ad_kayma',
          'yb_aile_bipolar',
          'aka_doz_iliski',
          'aka_hareket_zorunlulugu',
        ],
      },
      {
        axisId: 'guvenlik',
        title: 'Güvenlik ve Dürtüsel Öfke',
        itemIds: [
          'guv_pasif_olum',
          'guv_donem_aktif_intihar',
          'guv_suan_aktif_intihar',
          'guv_kontrolsuz_ofke',
          'guv_baskasina_zarar',
          'kor_yakin_bag',
        ],
      },
    ],
  },
  {
    id: 'icim_daraliyor',
    title: 'İçim daralıyor',
    subtitle: 'Anksiyete / kaçınma · Panik / otonom · Akatizi / huzursuzluk · Akut tıbbi zemin',
    sections: [
      {
        axisId: 'anksiyete',
        title: 'Anksiyete, Panik ve Kaçınma',
        itemIds: [
          'surekli_endise',
          'ic_gerginlik',
          'icsel_huzursuzluk',
          'beklenmedik_atak',
          'dakikalar_zirve',
          'carpinti',
          'nefes_darligi',
          'goguste_sikisma',
          'kacinma_kalabalik',
        ],
      },
      {
        axisId: 'anksiyete',
        title: 'Akatizi Ayrımı',
        itemIds: ['aka_ilac_kullanim', 'aka_doz_iliski', 'aka_hareket_zorunlulugu', 'aka_dolasinca_rahatlama'],
      },
      {
        axisId: 'tibbi',
        title: 'Tıbbi Zemin ve İlaç',
        itemIds: ['tib_tiroid', 'tib_kalp_qtc', 'ilac_yakin_degisiklik', 'madde_kafein', 'madde_alkol'],
      },
    ],
  },
  {
    id: 'hicbir_sey_yapamiyorum',
    title: 'Hiçbir şey yapamıyorum',
    subtitle: 'Çöken uç / anhedoni · Vejetatif / enerji · Biliş (başlatma) · İşlevsellik',
    sections: [
      {
        axisId: 'duygudurum',
        title: 'Çöken Uç ve Haz',
        itemIds: ['cokkunluk', 'ilgi_kaybi', 'anhedoni', 'umutsuzluk', 'sabah_agirligi', 'kursun_agirligi'],
      },
      {
        axisId: 'uyku',
        title: 'Vejetatif ve Enerji',
        itemIds: ['yorgunluk', 'hipersomni', 'uyku_dinlendirmeyen', 'istah_azalmasi', 'kilo_kaybi'],
      },
      {
        axisId: 'bilis',
        title: 'Temel Biliş ve Başlatma',
        itemIds: ['bilis_motivasyon_baslatma', 'bilis_dikkat_toplayamama', 'bilis_zihinsel_yavaslama', 'bilis_karar_verme'],
      },
      {
        axisId: 'islev',
        title: 'İşlevsellik',
        itemIds: ['isl_ozbakim', 'isl_ev_ici', 'isl_devam', 'isl_performans', 'isl_ek_caba'],
      },
    ],
  },
  {
    id: 'kafama_takiliyor',
    title: 'Kafama takılıyor',
    subtitle: 'Zorlantı / ritüel · Endişe / ruminasyon · Düşünce / algı · Travma / kopma',
    sections: [
      {
        axisId: 'dusunce',
        title: 'Zorlantı ve Ritüel',
        itemIds: [
          'okb_istemsiz_dusunce',
          'okb_bulas',
          'okb_kusku',
          'okb_zarar_cinsel_dini',
          'okb_acik_rituel',
          'okb_zihinsel_rituel',
        ],
      },
      {
        axisId: 'anksiyete',
        title: 'Endişe ve Ruminasyon',
        itemIds: ['surekli_endise', 'endise_durduramama', 'felaketlestirme', 'guvence_arama'],
      },
      {
        axisId: 'duygudurum',
        title: 'Duygudurum Ruminasyonu',
        itemIds: ['ruminasyon', 'asiri_sucluluk'],
      },
      {
        axisId: 'dusunce',
        title: 'Düşünce / Algı ve Travma',
        itemIds: ['sanri_referans', 'sanri_persekusyon', 'travma_yeniden_yasama', 'kopma_depersonalizasyon'],
      },
    ],
  },
  {
    id: 'unutuyorum',
    title: 'Unutuyorum / Dağınığım',
    subtitle: 'Akut değişim / organik bayrak · Bilişsel işlevler · Muayene gözlemi · İlaç / madde',
    sections: [
      {
        axisId: 'bilis',
        title: 'Bilişsel İşlevler',
        itemIds: [
          'bilis_uyaniklik',
          'bilis_dikkat_toplayamama',
          'bilis_dikkat_surdurememe',
          'bilis_yakin_bellek',
          'bilis_esya_randevu',
          'bilis_planlama',
          'bilis_sozcuk_bulma',
        ],
      },
      {
        axisId: 'bilis',
        title: 'Organik Bayraklar ve DEHB Ayrımı',
        itemIds: ['org_dalgalanma', 'org_fokal_basagrisi', 'org_ilac_yuku_kesilme', 'dehb_12yas_oncesi', 'dehb_donem_disi'],
      },
      {
        axisId: 'tibbi',
        title: 'Muayene Gözlemi ve İlaç / Madde',
        itemIds: [
          'obs_yonelim_bozuk',
          'obs_dikkat_hatirlama_bozuk',
          'ilac_guncel_psikotrop',
          'ilac_psikiyatri_disi',
          'madde_alkol',
          'madde_bzd_pregabalin',
        ],
      },
    ],
  },
  {
    id: 'keyifsizim_agliyorum',
    title: 'Keyifsizim / Ağlıyorum',
    subtitle: 'Duygudurum (çöken uç + bipolarite filtresi) · Vejetatif / uyku-iştah · İşlevsellik · Güvenlik',
    sections: [
      {
        axisId: 'duygudurum',
        title: 'Çöken Uç ve Bipolarite Filtresi',
        itemIds: [
          'cokkunluk',
          'aglama',
          'ilgi_kaybi',
          'anhedoni',
          'umutsuzluk',
          'degersizlik',
          'asiri_sucluluk',
          'sabah_agirligi',
          'yb_az_uyku_enerji',
          'yb_ad_kayma',
          'yb_aile_bipolar',
        ],
      },
      {
        axisId: 'uyku',
        title: 'Vejetatif, Uyku ve İştah',
        itemIds: [
          'uyku_dalma',
          'uyku_bolunme',
          'uyku_erken_uyanma',
          'hipersomni',
          'yorgunluk',
          'istah_azalmasi',
          'kilo_kaybi',
          'libido_azalmasi',
        ],
      },
      {
        axisId: 'islev',
        title: 'İşlevsellik ve Yaşam Yükü',
        itemIds: [
          'isl_ozbakim',
          'isl_ev_ici',
          'isl_devam',
          'isl_performans',
          'isl_sosyal_katilim',
          'kayip_yas',
          'desteksizlik',
        ],
      },
      {
        axisId: 'guvenlik',
        title: 'Güvenlik ve Koruyucu Bağlar',
        itemIds: [
          'guv_pasif_olum',
          'guv_donem_aktif_intihar',
          'guv_suan_aktif_intihar',
          'guv_intihar_plani',
          'guv_gecmis_girisim',
          'kor_yakin_bag',
        ],
      },
    ],
  },
  {
    id: 'carpintim_var_boguluyorum',
    title: 'Çarpıntım var / Boğuluyorum',
    subtitle: 'Anksiyete (bedensel/otonomik + ani panik atağı + kaçınma) · Akatizi dışlama · Tıbbi zemin',
    sections: [
      {
        axisId: 'anksiyete',
        title: 'Bedensel / Otonomik, Ani Panik Atağı ve Kaçınma',
        itemIds: [
          'carpinti',
          'nefes_darligi',
          'goguste_sikisma',
          'terleme',
          'titreme',
          'bas_donmesi',
          'uyusma_karincalanma',
          'olum_korkusu',
          'kontrol_kaybi_korkusu',
          'beklenmedik_atak',
          'dakikalar_zirve',
          'beklenti_kaygisi',
          'acile_basvuru',
          'kacinma_kalabalik',
          'kacinma_yalniz',
          'guvenlik_davranisi',
        ],
      },
      {
        axisId: 'anksiyete',
        title: 'Akatizi Dışlama',
        itemIds: [
          'icsel_huzursuzluk',
          'aka_ilac_kullanim',
          'aka_doz_iliski',
          'aka_hareket_zorunlulugu',
          'aka_hareketsiz_artma',
          'aka_dolasinca_rahatlama',
        ],
      },
      {
        axisId: 'tibbi',
        title: 'Tıbbi Zemin (Tiroid, Kardiyak, Kafein / Madde)',
        itemIds: [
          'tib_tiroid',
          'tib_kalp_qtc',
          'ilac_yakin_degisiklik',
          'ilac_doz_atlama',
          'madde_kafein',
          'madde_alkol',
          'madde_uyarici',
          'madde_bzd_pregabalin',
        ],
      },
    ],
  },
  {
    id: 'tedavi_kontrolu',
    title: 'Tedavi Kontrolü',
    kind: 'shortcut',
    subtitle: 'Önceki görüşmeye göre gidiş · Belirti değişimi · Gerçek ilaç uyumu · Yan etki · Tetkik / ilaç düzeyi · Güvenlik',
    choiceFields: [
      {
        id: 'kontrol_genel_gidis',
        label: 'Önceki görüşmeye göre genel gidiş',
        options: ['Belirgin düzelme', 'Kısmi düzelme', 'Aynı', 'Kötüleşme'],
      },
      {
        id: 'tedavi_yanit',
        label: 'Tedavi yanıtı',
        options: ['Tam fayda / memnun', 'Kısmen fayda', 'Fayda görmemiş'],
      },
      {
        id: 'tedavi_uyum',
        label: 'İlaç uyumu',
        options: ['Düzenli kullanıyor', 'Düzensiz kullanıyor', 'Tedaviyi bırakmış / kesmiş'],
      },
    ],
    textFields: [
      {
        id: 'ilac_guncel_rejim',
        label: 'Güncel ilaçlar ve dozlar',
        placeholder: 'ör. Olfrex 10 mg 2x1, Depakin 500 mg 1x1, Akineton 2x1',
      },
      {
        id: 'kontrol_tetkik_duzey',
        label: 'Tetkik / ilaç düzeyi',
        placeholder: 'ör. Lityum 0.72 mEq/L, VPA 64, TSH normal, EKG QTc 420 ms...',
      },
      {
        id: 'ilac_degisiklik_plan',
        label: 'Bugünkü ilaç değişikliği / reçete',
        placeholder: 'ör. Mevcut tedavi devam / Sertralin 100 mg’a çıkıldı, Dideral 2x1/2 eklendi...',
        multiline: true,
      },
      {
        id: 'kontrol_sure_plan',
        label: 'Kontrol ve yönlendirme planı',
        placeholder: 'ör. 1 ay sonra kontrol, rapor yenilendi, psikoeğitim verildi',
        quickSnippets: [
          'Tedavi devam.',
          '1 ay sonra kontrol.',
          '2 hafta sonra kontrol.',
          'Poliklinik kontrolü önerildi.',
          'Rapor düzenlendi / yenilendi.',
          'Psikoeğitim verildi.',
          'Psikoterapi önerildi.',
        ],
      },
    ],
    sections: [
      {
        axisId: 'duygudurum',
        title: 'Belirti Değişimi (Detaydan Gidiş: Düzeldi / Aynı / Kötüleşti / Yeni seçilebilir)',
        itemIds: [
          'cokkunluk',
          'anhedoni',
          'irritabilite',
          'yukselme',
          'surekli_endise',
          'icsel_huzursuzluk',
          'uyku_dalma',
          'uyku_bolunme',
          'yorgunluk',
        ],
      },
      {
        axisId: 'tibbi',
        title: 'Gerçek İlaç Uyumu ve Yan Etki',
        itemIds: [
          'ilac_guncel_psikotrop',
          'ilac_doz_atlama',
          'ilac_yakin_degisiklik',
          'ilac_yan_etki',
          'aka_hareket_zorunlulugu',
          'ilac_psikiyatri_disi',
          'ilac_otc_bitkisel',
        ],
      },
      {
        axisId: 'islev',
        title: 'İşlevsellik ve Günlük Yaşam',
        itemIds: ['isl_ozbakim', 'isl_devam', 'isl_performans', 'isl_yakin_iliski', 'isl_para_ilac'],
      },
      {
        axisId: 'guvenlik',
        title: 'Güvenlik Kontrolü',
        itemIds: [
          'guv_pasif_olum',
          'guv_donem_aktif_intihar',
          'guv_suan_aktif_intihar',
          'guv_kontrolsuz_ofke',
          'kor_yakin_bag',
        ],
      },
    ],
  },
  {
    id: 'alkol_madde',
    title: 'Alkol / Madde',
    kind: 'shortcut',
    subtitle: 'Alkol ve madde taraması · Son kullanım ve yoksunluk (9A) · Çoklu sedatif · Organik risk ve güvenlik',
    textFields: [
      {
        id: 'madde_son_kullanim_detay',
        label: 'Son kullanım zamanı ve miktarı',
        placeholder: 'ör. Dün akşam 22:00, 4 standart içki / 18 saat önce...',
      },
    ],
    sections: [
      {
        axisId: 'tibbi',
        title: 'Alkol ve Madde Taraması',
        itemIds: [
          'madde_alkol',
          'madde_esrar',
          'madde_uyarici',
          'madde_opioid',
          'madde_bzd_pregabalin',
          'madde_nikotin',
          'madde_kafein',
        ],
      },
      {
        axisId: 'tibbi',
        title: 'Kullanım Örüntüsü ve Yoksunluk (9A)',
        itemIds: [
          'mad_son_kullanim',
          'mad_miktar_artisi',
          'mad_birakamama',
          'mad_yoksunluk',
          'mad_yoksunluk_nobet',
          'mad_once_de_vardi',
          'mad_coklu_sedatif',
        ],
      },
      {
        axisId: 'bilis',
        title: 'Akut Organik ve Tıbbi Zemin',
        itemIds: [
          'bilis_uyaniklik',
          'org_dalgalanma',
          'org_nobet_dalma',
          'org_ilac_yuku_kesilme',
          'tib_bobrek_kc',
          'tib_epilepsi',
        ],
      },
      {
        axisId: 'guvenlik',
        title: 'Güvenlik ve Dürtüsellik',
        itemIds: [
          'guv_pasif_olum',
          'guv_donem_aktif_intihar',
          'guv_alkol_madde_artis',
          'guv_kontrolsuz_ofke',
          'guv_agir_ozihmal',
        ],
      },
    ],
  },
];

export const SHARED_OVERLAP_IDS = [
  'irritabilite',
  'icsel_huzursuzluk',
  'uyku_dalma',
  'uyku_bolunme',
  'uyku_dinlendirmeyen',
  'yorgunluk',
  'bilis_dikkat_toplayamama',
  'bilis_dikkat_surdurememe',
] as const;

export const DISTINCTIVE_MOOD_OR_ANX_IDS = [
  'cokkunluk',
  'ilgi_kaybi',
  'anhedoni',
  'umutsuzluk',
  'degersizlik',
  'asiri_sucluluk',
  'sabah_agirligi',
  'olumlu_acilma_yok',
  'yukselme',
  'az_uyku_dinclik',
  'surekli_endise',
  'endise_durduramama',
  'felaketlestirme',
  'beklenmedik_atak',
  'dakikalar_zirve',
  'kacinma_kalabalik',
  'kacinma_sosyal',
  'guvenlik_davranisi',
] as const;

export interface ItemMetadata {
  item: ClinicalItem;
  axisId: AxisId;
  axisTitle: string;
  containerId: string;
  containerTitle: string;
  isModule: boolean;
  isObservation: boolean;
  tone?: 'default' | 'safety' | 'protective';
}

export const ITEM_INDEX: Record<string, ItemMetadata> = {};
export const AXIS_MAP: Record<AxisId, ClinicalAxis> = {} as Record<AxisId, ClinicalAxis>;
export const MODULE_MAP: Record<string, ConditionalModule> = {};
export const ALL_VALID_ITEM_IDS: string[] = [];
export const ALL_VALID_CHOICE_IDS: Record<string, string[]> = {};
export const ALL_VALID_TEXT_IDS: string[] = [];
export const LOCKED_FROM_HIDING_IDS = new Set<string>();

for (const axis of CLINICAL_AXES) {
  AXIS_MAP[axis.id] = axis;
  for (const tf of axis.textFields ?? []) {
    ALL_VALID_TEXT_IDS.push(tf.id);
  }
  for (const cf of axis.choiceFields ?? []) {
    ALL_VALID_CHOICE_IDS[cf.id] = cf.options;
  }
  for (const group of axis.groups) {
    for (const tf of group.textFields ?? []) {
      if (!ALL_VALID_TEXT_IDS.includes(tf.id)) {
        ALL_VALID_TEXT_IDS.push(tf.id);
      }
    }
    for (const cf of group.choiceFields ?? []) {
      if (!ALL_VALID_CHOICE_IDS[cf.id]) {
        ALL_VALID_CHOICE_IDS[cf.id] = cf.options;
      }
    }
    for (const item of group.items) {
      if (!item.prompt && ITEM_PROMPTS[item.id]) {
        item.prompt = ITEM_PROMPTS[item.id];
      }
      if (axis.id === 'guvenlik') {
        LOCKED_FROM_HIDING_IDS.add(item.id);
      }
      ITEM_INDEX[item.id] = {
        item,
        axisId: axis.id,
        axisTitle: axis.title,
        containerId: group.id,
        containerTitle: group.title,
        isModule: false,
        isObservation: Boolean(group.isObservation || item.defaultSource === 'Gözlem'),
        tone: group.tone,
      };
      ALL_VALID_ITEM_IDS.push(item.id);
    }
  }
  for (const mod of axis.modules) {
    MODULE_MAP[mod.id] = mod;
    for (const tf of mod.textFields ?? []) {
      ALL_VALID_TEXT_IDS.push(tf.id);
    }
    for (const cf of mod.choiceFields ?? []) {
      ALL_VALID_CHOICE_IDS[cf.id] = cf.options;
    }
    for (const item of mod.items) {
      if (!item.prompt && ITEM_PROMPTS[item.id]) {
        item.prompt = ITEM_PROMPTS[item.id];
      }
      if (axis.id === 'guvenlik' || mod.id === 'mod_organik') {
        LOCKED_FROM_HIDING_IDS.add(item.id);
      }
      ITEM_INDEX[item.id] = {
        item,
        axisId: axis.id,
        axisTitle: axis.title,
        containerId: mod.id,
        containerTitle: `${mod.code} · ${mod.title}`,
        isModule: true,
        isObservation: Boolean(item.defaultSource === 'Gözlem'),
      };
      ALL_VALID_ITEM_IDS.push(item.id);
    }
  }
}

for (const gate of COMPLAINT_GATES) {
  for (const cf of gate.choiceFields ?? []) {
    if (!ALL_VALID_CHOICE_IDS[cf.id]) {
      ALL_VALID_CHOICE_IDS[cf.id] = cf.options;
    }
  }
  for (const tf of gate.textFields ?? []) {
    if (!ALL_VALID_TEXT_IDS.includes(tf.id)) {
      ALL_VALID_TEXT_IDS.push(tf.id);
    }
  }
}

export function isItemLockedFromHiding(id: string): boolean {
  return LOCKED_FROM_HIDING_IDS.has(id);
}

export function normalizeTurkish(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function createEmptySession(): SessionState {
  return {
    encounterId: generateEncounterId(),
    isSyntheticDemo: false,
    marks: {},
    details: {},
    choices: {},
    texts: {},
    moduleOverrides: {},
    sessionCustomItems: {},
    bulkNegativeGroups: {},
    restRdmNormal: false,
  };
}

export function createDemoSession(): SessionState {
  return {
    encounterId: generateEncounterId(),
    isSyntheticDemo: true,
    marks: {
      tetikleyici: '+',
      onceki_donem: '+',
      cokkunluk: '+',
      ilgi_kaybi: '+',
      anhedoni: '+',
      umutsuzluk: '+',
      sabah_agirligi: '+',
      ruminasyon: '+',
      yukselme: '-',
      az_uyku_dinclik: '-',
      icsel_huzursuzluk: '+',
      uyku_dalma: '+',
      uyku_erken_uyanma: '+',
      yorgunluk: '+',
      istah_azalmasi: '+',
      bilis_dikkat_toplayamama: '+',
      bilis_motivasyon_baslatma: '+',
      isl_performans: '+',
      isl_sosyal_katilim: '+',
      is_yuku_kaybi: '+',
      guv_pasif_olum: '+',
      guv_gecmis_girisim: '-',
      kor_yakin_bag: '+',
      kor_cocuk_sorumluluk: '+',
      ilac_guncel_psikotrop: '+',
      ilac_yakin_degisiklik: '+',
      madde_nikotin: '+',
      madde_alkol: '-',
      psikomotor_yavaslama: '+',
      obs_kisitli_duygulanım: '+',
    },
    details: {
      cokkunluk: {
        durationChip: '1-6 ay',
        durationText: '3 ay, sabahları belirgin',
        frequency: 'Her gün',
        severity: 'Orta',
        source: 'Hasta',
      },
      anhedoni: {
        durationChip: '1-6 ay',
        frequency: 'Her gün',
        severity: 'Orta',
        source: 'Hasta',
      },
      uyku_dalma: {
        durationChip: '1-6 ay',
        durationText: '1–2 saat sürüyor',
        frequency: 'Çoğu gün',
        severity: 'Orta',
        source: 'Hasta',
      },
      icsel_huzursuzluk: {
        durationChip: '<2 hf',
        durationText: 'SSRI doz artışı sonrası belirgin',
        frequency: 'Çoğu gün',
        source: 'Hasta',
      },
      guv_pasif_olum: {
        period: 'son hafta ara sıra, şu an yoğun değil',
        frequency: 'Ara sıra',
        source: 'Hasta',
      },
      ilac_guncel_psikotrop: {
        durationText: 'Sertralin 100 mg/gün (10 gün önce 50 mg’dan artırıldı)',
        source: 'Hasta',
      },
      psikomotor_yavaslama: {
        severity: 'Hafif',
        source: 'Gözlem',
      },
      obs_kisitli_duygulanım: {
        source: 'Gözlem',
      },
    },
    choices: {
      bas_baslangic: 'haftalar',
      bas_seyir: 'giderek artan',
      tedavi_uyum: 'Düzenli kullanıyor',
      tedavi_yanit: 'Kısmen fayda',
    },
    texts: {
      bas_takip_baglam: 'Depresif yakınmalarla poliklinik kontrolü (kurgusal örnek)',
      bas_yakinma: '“Hiçbir şeye gücüm kalmadı, geceleri gözümü kırpamıyorum” (kurgusal örnek)',
      bas_sure: 'Yaklaşık 3 ay',
      bas_kaynak: 'Hasta (anlatım tutarlı)',
      bas_beklenti: 'Uykunun düzelmesi ve işte toparlanmak',
      bas_yas: '32',
      uyku_saat_ozet: '23:30 yatış / 90 dk dalma / 05:30 uyanma / ~4.5 saat',
      ilac_guncel_rejim: 'Sertralin 100 mg 1x1 (10 gün önce 50 mg’dan artırıldı)',
      obs_serbest_gozlem: 'Özbakımı olağan, göz teması kısa, konuşma hızı hafif yavaş, yönelim tam.',
    },
    moduleOverrides: {},
    sessionCustomItems: {},
    bulkNegativeGroups: {},
    restRdmNormal: false,
  };
}

export function isTriggerActive(trigger: string, session: SessionState): boolean {
  if (trigger.includes('=')) {
    const [choiceId, expected] = trigger.split('=');
    return session.choices[choiceId] === expected;
  }
  return session.marks[trigger] === '+';
}

export function isModuleOpen(mod: ConditionalModule, session: SessionState): boolean {
  if (session.moduleOverrides[mod.id] !== undefined) {
    return session.moduleOverrides[mod.id];
  }
  return mod.triggers.some((t) => isTriggerActive(t, session));
}

export function isModuleAutoTriggered(mod: ConditionalModule, session: SessionState): boolean {
  return mod.triggers.some((t) => isTriggerActive(t, session));
}

export function getGroupItems(
  group: SymptomGroup,
  prefs: ClinicianPrefs,
  session: SessionState,
  includeHidden = false
): ClinicalItem[] {
  const hiddenSet = new Set(prefs.hiddenIds);
  const base = includeHidden
    ? group.items
    : group.items.filter((i) => isItemLockedFromHiding(i.id) || !hiddenSet.has(i.id));
  const customPermanent = (prefs.customItems[group.id] ?? []).map((item) => ({
    ...item,
    defaultSource: group.isObservation ? ('Gözlem' as SourceOption) : item.defaultSource,
  }));
  const customSession = (session.sessionCustomItems[group.id] ?? []).map((item) => ({
    ...item,
    defaultSource: group.isObservation ? ('Gözlem' as SourceOption) : item.defaultSource,
  }));
  return [...base, ...customPermanent, ...customSession];
}

export function countAxisMarks(axis: ClinicalAxis, session: SessionState, prefs: ClinicianPrefs): number {
  let count = 0;
  for (const tf of axis.textFields ?? []) {
    if (session.texts[tf.id]?.trim()) count++;
  }
  for (const cf of axis.choiceFields ?? []) {
    if (session.choices[cf.id]) count++;
  }
  for (const group of axis.groups) {
    for (const tf of group.textFields ?? []) {
      if (session.texts[tf.id]?.trim()) count++;
    }
    for (const cf of group.choiceFields ?? []) {
      if (session.choices[cf.id]) count++;
    }
    for (const item of getGroupItems(group, prefs, session, true)) {
      if (session.marks[item.id]) count++;
    }
  }
  for (const mod of axis.modules) {
    for (const tf of mod.textFields ?? []) {
      if (session.texts[tf.id]?.trim()) count++;
    }
    for (const cf of mod.choiceFields ?? []) {
      if (session.choices[cf.id]) count++;
    }
    for (const item of mod.items) {
      if (session.marks[item.id]) count++;
    }
  }
  if (axis.id === 'tibbi' && session.restRdmNormal) {
    count++;
  }
  return count;
}

export function hasAnySessionInput(session: SessionState): boolean {
  if (session.restRdmNormal) return true;
  if (Object.keys(session.marks).length > 0) return true;
  if (Object.keys(session.choices).length > 0) return true;
  if (Object.values(session.texts).some((v) => v.trim().length > 0)) return true;
  return false;
}
