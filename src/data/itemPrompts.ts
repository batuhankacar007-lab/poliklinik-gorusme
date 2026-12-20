/**
 * 9 ana eksen ve 12 koşullu modüldeki her alt madde için kısa klinik sorgulama soruları.
 * - Özbildirim maddeleri: Hastaya doğrudan yöneltilebilecek doğal, empatik Türkçe soru.
 * - Muayene gözlemi maddeleri: Hekime yönelik kısa objektif muayene ipucu ("Gözlem: ...").
 */
export const ITEM_PROMPTS: Record<string, string> = {
  // 1. BAŞVURU VE SEYİR
  yeni40: '“Bu tür ruhsal yakınmaları hayatınızda ilk kez 40 yaşından sonra mı yaşıyorsunuz?”',
  tetikleyici: '“Başlamadan hemen önce bir kayıp, çatışma, hastalık ya da hayatınızda büyük bir değişiklik oldu mu?”',
  onceki_donem: '“Geçmişte buna benzer, haftalarca süren başka bir dönem geçirmiş miydiniz?”',
  onceki_yatis: '“Daha önce ruhsal bir nedenle hastanede yatarak tedavi gördüğünüz oldu mu?”',
  onceki_tedavi: '“Daha önce psikiyatrik ilaç ya da psikoterapi aldınız mı; hangisi size iyi geldi veya yaramadı?”',

  // 2. DUYGUDURUM VE AKTİVASYON — Çöken Uç
  cokkunluk: '“Son haftalarda günün büyük bölümünde içinizde ağır bir keder, boşluk ya da çökkünlük hissi var mı?”',
  ilgi_kaybi: '“Eskiden hevesle yaptığınız işlere, hobilerinize ya da insanlara karşı isteğiniz azaldı mı?”',
  anhedoni: '“Bir etkinliğin içine girseniz bile eskisi gibi tat, zevk ya da rahatlama alabiliyor musunuz?”',
  duygusal_kuntlesme: '“İyi ya da kötü bir şey olduğunda eskisi kadar hissedemiyor, içiniz donuklaşmış gibi mi geliyor?”',
  aglama: '“Normalden daha kolay gözleriniz doluyor, sık ağlıyor ya da ağlayamayıp içinizde boğuluyor musunuz?”',
  umutsuzluk: '“Geleceğe baktığınızda işlerin düzeleceğine dair bir umut görebiliyor musunuz?”',
  degersizlik: '“Kendinizi yetersiz, değersiz ya da sevdiklerinize yük olan biri gibi gördüğünüz oluyor mu?”',
  asiri_sucluluk: '“Küçük hatalarınız ya da elinizde olmayan olaylar için bile kendinizi ağır biçimde suçluyor musunuz?”',
  ice_cekilme: '“İnsanlarla görüşmekten, telefonları açmaktan ya da odanızdan çıkmaktan kaçınır oldunuz mu?”',
  sabah_agirligi: '“Günün hangi saatinde daha ağır hissediyorsunuz; sabah uyanmak ve güne başlamak akşama göre çok daha mı zor?”',
  olumlu_acilma_yok: '“Sizi sevindirecek güzel bir haber geldiğinde bile moraliniz kısa süreliğine dahi açılmıyor mu?”',
  ruminasyon: '“Aynı olumsuz düşünceler, keşkeler ya da pişmanlıklar aklınızda durmadan dönüp duruyor mu?”',
  kursun_agirligi: '“Kollarınız ve bacaklarınız sanki kurşun bağlanmış gibi ağırlaşmış, kaldırması güç geliyor mu?”',

  // 2. DUYGUDURUM VE AKTİVASYON — Yükselen Uç
  yukselme: '“Kendinizi olağan halinizden çok daha coşkulu, aşırı neşeli ya da taşkın hissettiğiniz günler oldu mu?”',
  irritabilite: '“Son zamanlarda tahammülünüz azaldı mı, normalde takmayacağınız küçük şeylere bile çabuk parlıyor musunuz?”',
  enerji_artisi: '“Enerjiniz olağandan belirgin biçimde arttı mı; aynı anda birçok yeni projeye ya da işe giriştiğiniz oldu mu?”',
  az_uyku_dinclik: '“Sadece birkaç saat uyuyup ertesi gün hiç yorgunluk duymadan dinç ve enerjik kalktığınız oldu mu?”',
  konusma_artisi: '“Çevrenizdekiler her zamankinden daha çok, hızlı ya da araya girilmesi zor biçimde konuştuğunuzu söyledi mi?”',
  dusunce_hizlanmasi: '“Düşünceleriniz zihninizde birbirini kovalıyormuş, yetişemiyormuşsunuz gibi hızlandığı oluyor mu?”',
  ozguven_abartisi: '“Kendinizi olağandan çok daha güçlü, özel yetenekli ya da her şeyi başarabilecek biri gibi hissettiğiniz oldu mu?”',
  celinebilirlik: '“Önemsiz sesler, görüntüler ya da yeni fikirler dikkatinizi hemen başka yöne çekiyor mu?”',
  durtusellik: '“Sonradan pişman olacağınız harcamalar, riskli araba kullanma, ani kararlar ya da cinsel dürtü artışı oldu mu?”',
  ani_duygu_degisimi: '“Aynı gün içinde çok kısa sürede bir anda aşırı yükselip hemen ardından dibe çöktüğünüz oluyor mu?”',
  es_zamanli_hizlanma: '“İçiniz çok çökkün ve acı içindeyken aynı anda zihninizde hızlanma, öfke ya da yerinde duramama yaşıyor musunuz?”',

  // 2A. Bipolarite & Yaşam Boyu Dönemler
  yb_az_uyku_enerji: '“Hayatınız boyunca en az birkaç gün üst üste az uyuyup çok enerjik ve hızlı olduğunuz ayrı bir dönem oldu mu?”',
  yb_4gun: '“O hızlı ve enerjik dönem en az 4 gün boyunca kesintisiz sürdü mü?”',
  yb_cevre_fark: '“O günlerdeki değişikliğinizi aileniz, arkadaşlarınız ya da iş çevreniz açıkça fark edip dile getirdi mi?”',
  yb_yatis_yikim: '“Böyle bir yükselme dönemi hastane yatışına, gerçeklikten kopmaya ya da iş/ilişki yıkımına yol açtı mı?”',
  yb_ilk_25: '“İlk belirgin çökkünlük ya da yükselme döneminiz 25 yaşından önce mi başladı?”',
  yb_5_depresif: '“Hayatınız boyunca 5 ya da daha fazla ayrı depresif dönem geçirdiğiniz oldu mu?”',
  yb_kisa_donem: '“Geçmişteki duygudurum dönemleriniz genellikle kısa sürüp (birkaç hafta-ay) belirgin biçimde sonlandı mı?”',
  yb_postpartum: '“Doğum sonrası haftalarda ağır çökkünlük, aşırı hızlanma ya da şaşkınlık yaşadığınız oldu mu?”',
  yb_psikotik_dep: '“Daha önceki depresyon dönemlerinizde ses duyma ya da gerçek dışı suçluluk/felaket inançları eşlik etti mi?”',
  yb_ad_kayma: '“Antidepresan başladıktan sonraki ilk haftalarda uykusuzluk, sinirlilik, hızlanma ya da taşkınlık yaşadınız mı?”',
  yb_aile_bipolar: '“Birinci derece akrabalarınızda bipolar bozukluk tanısı ya da lityum/duygudurum düzenleyici kullanımı var mı?”',

  // 2B. Depresyon Bağlamı
  dep_mevsim: '“Yakınmalarınız her yıl özellikle sonbahar-kış ya da ilkbahar gibi belirli mevsimlerde mi tekrarlıyor?”',
  dep_premenstruel: '“Adet döneminizden önceki hafta çökkünlük, gerginlik ya da sinirlilik belirgin biçimde artıyor mu?”',
  dep_gebelik_dogum: '“Yakınmalarınız gebelik sırasında ya da doğumdan sonraki ilk aylarda mı başladı?”',
  dep_madde_ilac: '“Belirtiler yeni bir ilaca başlama, kesme ya da alkol/madde kullanım değişikliğiyle aynı döneme mi denk geldi?”',
  dep_sanrisal_sucluluk: '“İç organlarınızın çürüdüğü, tamamen iflas ettiğiniz ya da affedilemez bir suç işlediğiniz düşüncesi kesin bir inanç gibi mi geliyor?”',

  // 3. ANKSİYETE, KORKU VE KAÇINMA — Psişik
  surekli_endise: '“Gündelik küçük konularda bile aklınız sürekli ‘ya kötü bir şey olursa’ diye endişeyle meşgul mü?”',
  endise_durduramama: '“Kendinize ‘düşünme artık’ deseniz de bu endişe döngüsünü durdurmakta zorlanıyor musunuz?”',
  felaketlestirme: '“Ufak bir gecikme ya da belirtide aklınız hemen olabilecek en kötü felaket senaryosuna mı gidiyor?”',
  ic_gerginlik: '“Gün içinde sanki her an kötü bir şey olacakmış gibi diken üstünde ve gergin mi dolaşıyorsunuz?”',
  icsel_huzursuzluk: '“İçinizde sanki yerinizde duramıyormuşsunuz gibi tarifsiz bir kıpırtı ve sıkışma hissi oluyor mu?”',
  kolay_irkilme: '“Ani bir kapı sesi, telefon çalması ya da dokunulma karşısında her zamankinden fazla sıçrıyor musunuz?”',
  kontrol_kaybi_korkusu: '“Yoğun kaygı anlarında kontrolünüzü yitireceğinizden ya da aklınızı kaybedeceğinizden korkuyor musunuz?”',
  olum_korkusu: '“Sıkıntı bastığında o an kalp krizi geçireceğiniz ya da öleceğiniz hissine kapılıyor musunuz?”',
  saglik_kaygisi: '“Tetkikler temiz çıksa bile ciddi, atlanmış bir bedensel hastalığınız olduğu kaygısı sürüyor mu?”',

  // 3. Bedensel & Otonomik
  carpinti: '“Kaygı ya da sıkıntı anlarında kalbinizin hızla veya yerinden çıkacakmış gibi attığını hissediyor musunuz?”',
  nefes_darligi: '“Derin nefes alsanız da hava yetmiyormuş, boğulacakmışsınız gibi nefes açlığı oluyor mu?”',
  goguste_sikisma: '“Göğsünüzde baskı, sıkışma ya da batma hissi yaşıyor musunuz?”',
  terleme: '“Ortam sıcak olmadığı hâlde avuç içlerinizde ya da vücudunuzda ani terleme basıyor mu?”',
  titreme: '“Ellerinizde, bacaklarınızda ya da içinizde titreme hissediyor musunuz?”',
  uyusma_karincalanma: '“Ellerinizde, ayaklarınızda ya da yüzünüzde uyuşma, karıncalanma oluyor mu?”',
  bas_donmesi: '“Başınız dönüyor, gözünüz kararıyor ya da dengenizi kaybedip bayılacakmış gibi hissediyor musunuz?”',
  bulanti_karin: '“Sıkıntı geldiğinde midenizde bulanma, kramp ya da tuvalete çıkma ihtiyacı oluyor mu?”',
  bogazda_yumru: '“Boğazınızda sanki bir yumru oturmuş ya da yutkunmak zorlaşmış gibi hissediyor musunuz?”',
  sicak_soguk_basmasi: '“Aniden yüzünüze veya vücudunuza ateş basması ya da üşüme ürpertisi geliyor mu?”',
  kas_gerginligi: '“Omuzlarınız, boynunuz ya da çeneniz gün boyu kasılmış ve ağrılı mı kalıyor?”',

  // 3. Ani Atak
  beklenmedik_atak: '“Ortada hiçbir neden yokken, durup dururken aniden bastıran yoğun korku ya da sıkıntı nöbeti yaşadınız mı?”',
  durumsal_atak: '“Bu ani sıkıntı nöbetleri özellikle kapalı yer, kalabalık gibi belirli durumlarda mı tetikleniyor?”',
  dakikalar_zirve: '“Başladıktan sonra birkaç dakika içinde en şiddetli noktasına ulaşıp ardından yavaşça azalıyor mu?”',
  beklenti_kaygisi: '“Ataklar arasında ‘ya yine gelirse’ diye sürekli bir beklenti korkusu taşıyor musunuz?”',
  uykudan_uyandiran_atak: '“Gece derin uykudan aniden çarpıntı, nefes darlığı ve yoğun panikle uyandığınız oldu mu?”',
  acile_basvuru: '“Bu ani sıkıntı nöbetleri nedeniyle acil servise başvurduğunuz oldu mu?”',

  // 3. Kaçınma
  kacinma_kalabalik: '“Toplu taşıma, AVM ya da kalabalık sıralara girmekten kaçınıyor ya da girince hemen çıkmak istiyor musunuz?”',
  kacinma_yalniz: '“Evde tek başınıza kalmaktan ya da dışarıya yalnız çıkmaktan çekiniyor musunuz?”',
  kacinma_acik_kapali: '“Asansör, tünel, köprü gibi kaçmanın zor olacağı alanlardan uzak duruyor musunuz?”',
  kacinma_sosyal: '“İnsan içinde konuşurken, yemek yerken ya da izlenirken rezil olmaktan korkup ortamlardan kaçınıyor musunuz?”',
  kacinma_performans: '“Topluluk önünde konuşma, sunum yapma ya da değerlendirilme durumlarında yoğun kaygı yaşıyor musunuz?”',
  kacinma_ozgul: '“Yükseklik, uçak, kan/iğne ya da belirli bir hayvan gibi özgül bir nesne/durumdan şiddetli korkunuz var mı?”',
  guvenlik_davranisi: '“Dışarı çıkarken yanınızda mutlaka su, ilaç, tansiyon aleti ya da güvendiğiniz bir refakatçi bulunduruyor musunuz?”',
  guvence_arama: '“Rahatlamak için yakınlarınıza ya da doktorlara aynı soruyu defalarca sorup onay alma ihtiyacı duyuyor musunuz?”',

  // 3A. Akatizi mi?
  aka_ilac_kullanim: '“Son dönemde antipsikotik, antidepresan (SSRI/SNRI) ya da bulantı giderici bir ilaç kullandınız mı?”',
  aka_doz_iliski: '“Bu içsel huzursuzluk ilaca yeni başlandıktan ya da dozu artırıldıktan sonraki günlerde mi ortaya çıktı?”',
  aka_hareket_zorunlulugu: '“Oturduğunuz yerde bacaklarınızı kıpırdatma ya da kalkıp yürüme yönünde durdurmakta zorlandığınız bir dürtü oluyor mu?”',
  aka_hareketsiz_artma: '“Sakin oturmaya ya da uzanmaya çalıştığınızda bu sıkıntı daha da dayanılmaz hâle geliyor mu?”',
  aka_dolasinca_rahatlama: '“Ayağa kalkıp odada dolaştığınızda ya da bacaklarınızı salladığınızda geçici de olsa rahatlama oluyor mu?”',
  aka_gozlem_bacak: 'Gözlem: Otururken bacak sallama/çaprazlama, ayakta ağırlık aktarma veya yerinde sayma hareketi.',
  aka_aksam_hbs: '“Bu bacaklardaki kıpırdatma dürtüsü gün içinden çok yalnızca akşamları ve yatağa uzanınca mı belirginleşiyor?”',

  // 4. UYKU, İŞTAH VE BEDEN — Uyku
  uyku_dalma: '“Yatağa girdikten sonra uykuya dalmanız yarım saatten uzun mu sürüyor?”',
  uyku_bolunme: '“Gece boyunca sık sık uyanıp tekrar dalmakta zorlandığınız oluyor mu?”',
  uyku_erken_uyanma: '“İstediğiniz saatten çok daha erken (ör. sabaha karşı 4–5 gibi) uyanıp bir daha uyuyamıyor musunuz?”',
  uyku_dinlendirmeyen: '“Yeterli saat uyusanız bile sabah hiç dinlenmemiş, dayak yemiş gibi yorgun mu kalkıyorsunuz?”',
  hipersomni: '“Normalden belirgin biçimde fazla uyuyor (ör. 10 saat üzeri) ama yine de uykuya doyamıyor musunuz?”',
  gunduz_uyuklama: '“Gün içinde otururken, okurken ya da araçta istemsizce göz kapaklarınız kapanıp uyukluyor musunuz?”',
  gece_gunduz_kaymasi: '“Uyku saatleriniz sabaha karşı yatıp öğlen/akşamüstü kalkacak şekilde tamamen kaydı mı?”',
  kabus: '“Sizi ter içinde ya da yoğun korkuyla uyandıran tekrarlayıcı kâbuslar görüyor musunuz?”',

  // 4. İştah / Enerji / Cinsellik
  istah_azalmasi: '“Yemek yeme isteğiniz azaldı mı, kendinizi zorlayarak mı öğün yiyorsunuz?”',
  istah_artisi: '“Normalden belirgin biçimde daha sık acıkıyor ya da özellikle karbonhidrat/tatlı yeme isteğiniz arttı mı?”',
  kilo_kaybi: '“Diyet yapmadığınız hâlde son aylarda belirgin kilo verdiniz mi; kaç kilo?”',
  kilo_alimi: '“Son aylarda fark edilir biçimde kilo aldınız mı; ilaç veya yeme değişikliğiyle ilişkili mi?”',
  tikinma: '“Kısa sürede kontrolü kaybetmiş gibi aşırı miktarda yemek yediğiniz ataklar oluyor mu?”',
  kisitlama_telafi: '“Kilo almamak için aşırı aç kalma, kendini kusturma, müshil kullanma ya da aşırı egzersiz yapıyor musunuz?”',
  yorgunluk: '“Gün içinde en basit işleri yaparken bile enerjiniz çabuk tükeniyor, bitkin düşüyor musunuz?”',
  libido_azalmasi: '“Cinsel isteğinizde önceki dönemlerinize kıyasla belirgin bir azalma oldu mu?”',
  libido_artisi: '“Cinsel dürtünüzde olağandan belirgin bir artış hissediyor musunuz?”',
  cinsel_islev_guclugu: '“Uyarılma, sertleşme ya da orgazma ulaşma konusunda (ilaç öncesi/sonrası) güçlük yaşıyor musunuz?”',
  adet_degisikligi: '“Adet düzeninizde gecikme, kesilme ya da belirgin bir değişiklik oldu mu?”',

  // 4. Somatik
  aciklanamayan_agri: '“Muayenelerde net bir neden bulunamayan ama sizi zorlayan vücut, sırt ya da eklem ağrılarınız var mı?”',
  bas_agrisi: '“Sık tekrarlayan, işinizi aksatan baş ağrılarınız oluyor mu?”',
  gis_yakinma: '“Mide yanması, şişkinlik, bulantı, kabızlık ya da ishal gibi süregelen sindirim yakınmalarınız var mı?”',
  gucsuzluk_bayilma: '“Kol/bacakta ani güçsüzlük, his kaybı, ses kısılması ya da açıklanamayan bayılma nöbetleri yaşadınız mı?”',
  yineleyen_hekim_tetkik: '“Aynı bedensel yakınmalar için kısa sürede birden çok branşa ve tetkike başvurduğunuz oldu mu?”',

  // 4A. Uyku Ayrıntısı
  uyk_3gece: '“Bu uyku güçlüğü haftada en az 3 gece tekrarlıyor mu?”',
  uyk_3ay: '“Uyku sorununuz en az 3 aydır mı devam ediyor?”',
  uyk_firsat_azligi: '“İş, çocuk bakımı ya da yaşam düzeni nedeniyle zaten uyumaya yeterli saat ayıramıyor musunuz?”',
  uyk_yatakta_uyanik: '“Uyuyamadığınızda yatakta dönüp durarak saatlerce saate bakıyor musunuz?”',
  uyk_gunduz_kestirme: '“Gündüzleri uyku açığını kapatmak için uzun kestirmeler yapıyor musunuz?”',
  uyk_kafein_ekran_alkol: '“Akşam saatlerinde kahve/çay, enerji içeceği, alkol ya da yatakta uzun telefon ekranı kullanımınız var mı?”',
  uyk_horlama_apne: '“Şiddetli horlama ya da uyurken nefesinizin durduğunu söyleyen bir yakınınız oldu mu?”',
  uyk_bacak_durtusu: '“Akşam yatağa uzanınca bacaklarınızda karıncalanma ve hareket ettirme dürtüsü uykuya dalmanızı engelliyor mu?”',
  uyk_rbd: '“Uyurken rüyalarınızı yumruk atma, bağırma ya da yataktan fırlama gibi hareketlerle yaşadığınızı söyleyen oldu mu?”',
  uyk_vardiya: '“Gece nöbeti ya da değişen vardiyalı çalışma düzeniniz var mı?”',
  uyk_ilac_iliski: '“Uyku sorununuz yeni bir ilaca başlama, saatini değiştirme ya da uyku ilacını bırakmayla mı başladı?”',

  // 5. DÜŞÜNCE, ALGI, ZORLANTI VE TRAVMA — Düşünce İçeriği
  sanri_referans: '“Televizyondan, sosyal medyadan ya da yoldaki insanların bakış ve sözlerinden size özel mesajlar veriliyormuş gibi geliyor mu?”',
  sanri_persekusyon: '“Birilerinin sizi takip ettiği, dinlediği, komplo kurduğu ya da size zarar vermeye çalıştığı düşüncesi oluyor mu?”',
  sanri_kontrol: '“Duygularınızın, düşüncelerinizin ya da hareketlerinizin dışarıdan bir güç veya cihazla yönetildiğini hissettiğiniz oldu mu?”',
  sanri_dusunce_yayilma: '“Zihninize size ait olmayan düşünceler sokuluyor, düşünceleriniz çekiliyor ya da başkaları tarafından okunuyor gibi geliyor mu?”',
  sanri_buyukluk: '“Size verilmiş çok özel bir görev, olağanüstü bir yetenek ya da üstün bir kimliğiniz olduğuna inanıyor musunuz?”',
  sanri_kiskanclik: '“Eşinizin ya da partnerinizin sizi aldattığına dair başkalarının ikna olmadığı kesin bir kanaatiniz var mı?”',
  sanri_bedensel_nihilistik: '“Bedeninizin değiştiği, organlarınızın yok olduğu ya da zaten ölmüş/bozulmuş olduğunuz hissi oluyor mu?”',
  sanri_tuhaf: '“Çevrenizdekilerin anlamakta zorlandığı, olağandışı veya gerçek dışı bulduğu başka inançlarınız oldu mu?”',

  // 5. Algı
  varsani_isitsel: '“Etrafta kimse yokken kulağınıza fısıltı, seslenme ya da konuşma sesleri geldiği oldu mu?”',
  varsani_yorum_ses: '“Yaptıklarınızı anbean yorumlayan ya da kendi aralarında sizin hakkınızda konuşan sesler duyuyor musunuz?”',
  varsani_emir_ses: '“Size bir şey yapmanızı söyleyen ya da emir veren sesler duyduğunuz oldu mu?”',
  varsani_gorsel: '“Başkalarının görmediği gölgeler, şekiller, yüzler ya da görüntüler gördüğünüz oldu mu?”',
  varsani_dokunma_koku: '“Ortada bir kaynak yokken garip kokular, tatlar ya da cildinizde dokunma/gezinme hissi oldu mu?”',

  // 5. Zorlantı (OKB)
  okb_istemsiz_dusunce: '“İstemediğiniz hâlde zihninize zorla giren, sizi rahatsız eden tekrarlayıcı düşünce, görüntü ya da dürtüler var mı?”',
  okb_bulas: '“Kirlenme, mikrop ya da bulaşma düşünceleri aklınızı yoğun biçimde meşgul ediyor mu?”',
  okb_kusku: '“‘Acaba ocağı/kapıyı kapattım mı, bir hata mı yaptım’ diye bitmeyen kuşku ve sorumluluk hissi yaşıyor musunuz?”',
  okb_zarar_cinsel_dini: '“İstemediğiniz hâlde sevdiğiniz birine zarar verme, günah/küfür ya da rahatsız edici cinsel görüntüler zihninizden geçiyor mu?”',
  okb_simetri: '“Eşyalar tam simetrik, eşit ya da ‘tam doğru’ hissedene kadar yoğun bir rahatsızlık duyuyor musunuz?”',
  okb_acik_rituel: '“Bu sıkıntıyı yatıştırmak için defalarca el yıkama, kapı/ocak kontrolü, sayma ya da tekrarlama yapıyor musunuz?”',
  okb_zihinsel_rituel: '“Dışarıdan görünmese de içinizden belirli duaları, kelimeleri tekrarlama ya da ‘kötü düşünceyi iyiyle silme’ yapıyor musunuz?”',

  // 5. Travma ve Kopma
  travma_yasantisi: '“Ayrıntısına girmeden, hayatınızda etkisi bugün de süren ağır, sarsıcı ya da tehdit edici bir olay yaşadınız mı?”',
  travma_yeniden_yasama: '“O olayın anıları istemeden gözünüzün önüne geliyor ya da sanki şu an yeniden oluyormuş gibi hissediyor musunuz?”',
  travma_bedensel_tepki: '“Olayı hatırlatan bir ses, koku ya da ortamla karşılaşınca aniden çarpıntı, terleme ya da kilitlenme yaşıyor musunuz?”',
  kopma_depersonalizasyon: '“Kendinize dışarıdan bir film izler gibi baktığınız ya da bedeninizin size yabancılaştığı anlar oluyor mu?”',
  kopma_derealizasyon: '“Etrafınızdaki dünya sanki bir sis perdesinin arkasındaymış, yapay ya da rüyadaymış gibi gerçek dışı geliyor mu?”',
  kopma_bellek_boslugu: '“Günün belirli bölümlerini nasıl geçirdiğinizi ya da oraya nasıl geldiğinizi hiç hatırlayamadığınız zaman boşlukları oluyor mu?”',
  travma_suren_tehdit: '“Şu an içinde bulunduğunuz ortamda fiziksel, duygusal ya da başka bir şiddet/tehdit hâlâ sürüyor mu?”',

  // 5B. Psikoz Bağlamı
  psk_yalniz_duygudurum: '“Bu olağandışı algı ya da inançlar yalnızca çok çökkün ya da çok hızlı olduğunuz dönemlerde mi ortaya çıktı?”',
  psk_madde_ilac: '“Bu yaşantılar esrar/madde kullanımı, alkol yoksunluğu ya da yeni bir ilaçla aynı dönemde mi başladı?”',
  psk_son_1yil_islev: '“Son 1 yıl içinde okul, iş ya da sosyal işlevselliğinizde önceki düzeyinize göre belirgin bir düşüş oldu mu?”',
  psk_emre_uyma: '“Emir veren sesler geldiğinde onlara uymaya kendinizi mecbur hissettiğiniz ya da geçmişte uyduğunuz oldu mu?”',
  psk_silahlanma: '“Kendinizi korumak amacıyla yanınızda kesici alet/silah taşıma ya da özel güvenlik önlemleri alma durumunuz var mı?”',
  psk_belirli_kisi: '“Size zarar vereceğine inandığınız bu düşünceler belirli, tanıdığınız bir kişiye mi odaklanıyor?”',

  // 5C. Zorlantı Ayrıntısı
  okb_egodistonik: '“Bu düşünceler kendi değerlerinize aykırı, saçma ya da yabancı mı geliyor?”',
  okb_direnc: '“Bu düşünceleri ya da tekrarlayıcı davranışları yapmamak için direnmeye çalışıyor musunuz?”',
  okb_kacinma: '“Bu takıntıları tetikleyen yerlerden, nesnelerden ya da kişilerden bilinçli olarak uzak duruyor musunuz?”',
  okb_aile_katma: '“Ailenizden de sizin gibi yıkama, kontrol etme ya da sürekli güvence verme kurallarına uymalarını istiyor musunuz?”',
  okb_tik: '“Çocukluktan beri ya da şimdi istemsiz göz kırpma, omuz silkme, boğaz temizleme gibi tikleriniz oldu mu?”',

  // 5D. Travma Ayrıntısı
  trv_kacinma: '“Olayı hatırlatan konuşmalardan, yerlerden, kişilerden ya da düşüncelerden yoğun biçimde kaçınıyor musunuz?”',
  trv_asiri_uyarilma: '“Sürekli arkanızı kollama, tetikte bekleme ve en ufak seste irkilme hâli yaşıyor musunuz?”',
  trv_olumsuz_inanc: '“Olaydan sonra ‘kimseye güvenilmez’ ya da ‘hepsi benim suçumdu’ gibi kalıcı olumsuz inançlar yerleşti mi?”',
  trv_tetiklenince_kopma: '“Hatırlatıcılarla karşılaştığınızda donup kalma, seslerin uzaklaşması ya da ortamdan kopma yaşıyor musunuz?”',
  trv_1aydan_uzun: '“Bu travma sonrası tepkiler olayın üzerinden 1 aydan uzun süredir devam ediyor mu?”',
  trv_guncel_tehdit: '“Bugün eve döndüğünüzde kendinizi güvende hissediyor musunuz; tehdit hâlâ devam ediyor mu?”',

  // 6. BİLİŞSEL İŞLEVLER — Temel
  bilis_uyaniklik: '“Gün içinde zihninizde bulanıklaşma, sersemlik ya da uyanıklık düzeyinizde saatler içinde dalgalanma oluyor mu?”',
  bilis_dikkat_toplayamama: '“Okuduğunuz bir paragrafı ya da izlediğiniz bir konuşmayı en baştan toparlayıp odaklanmakta zorlanıyor musunuz?”',
  bilis_dikkat_surdurememe: '“Başladığınız bir işte dikkatinizi sonuna kadar sürdüremeyip sık sık kopuyor musunuz?”',
  bilis_motivasyon_baslatma: '“Yapmanız gereken basit bir işe bile bir türlü ilk adımı atıp başlamakta zorlanıyor musunuz?”',
  bilis_zihinsel_yavaslama: '“Düşünceleriniz ve yanıt verme hızınız sanki ağır çekimdeymiş gibi yavaşlamış hissediyor musunuz?”',

  // 6. Bilişsel İşlevler — İkincil
  bilis_yakin_bellek: '“Kısa süre önce konuşulanları, yeni öğrendiğiniz isimleri ya da dün yaptıklarınızı unutuyor musunuz?”',
  bilis_esya_randevu: '“Anahtar, telefon gibi eşyaları sık kaybediyor ya da randevu ve faturaları unutuyor musunuz?”',
  bilis_planlama: '“Birden çok adımı olan bir işi sıraya koymakta, organize etmekte zorlanıyor musunuz?”',
  bilis_karar_verme: '“Ne giyeceğiniz ya da ne alacağınız gibi basit günlük kararlarda bile kilitlenip kararsız kalıyor musunuz?”',
  bilis_sozcuk_bulma: '“Konuşurken bildiğiniz kelimeleri bulmakta zorlandığınız ya da cümlenin ucunu kaçırdığınız oluyor mu?”',
  bilis_yol_yer: '“Daha önce iyi bildiğiniz sokaklarda, güzergâhlarda yönünüzü şaşırdığınız oldu mu?”',

  // 6A. Organik Kırmızı Bayraklar
  org_dalgalanma: '“Zihin açıklığı ve dikkati gün içinde saatler arasında belirgin biçimde bir açılıp bir kapanıyor mu (yakınına da sor)?”',
  org_afazi_apraksi: '“Konuşmayı anlama/ifade etmede yeni bozulma ya da düğme ilikleme gibi bilinen el becerilerinde kayıp oldu mu?”',
  org_fokal_basagrisi: '“Tek taraflı güçsüzlük, görme/konuşma kaybı ya da alışılmadık şiddette yeni bir baş ağrısı gelişti mi?”',
  org_nobet_dalma: '“Bayılma, kasılma nöbeti ya da etrafın farkında olmadan birkaç saniye boş bakıp dalma atakları oldu mu?”',
  org_kafa_travmasi: '“Yakın zamanda ya da geçmişte bilinç kaybına yol açan bir düşme veya kafa darbesi geçirdiniz mi?”',
  org_ates_enfeksiyon: '“Son günlerde ateş, idrar/akciğer enfeksiyonu ya da genel tıbbi durumda ani bozulma oldu mu?”',
  org_rijidite_otonom: '“Kaslarda belirgin sertlik, aşırı terleme, çarpıntı ya da tansiyon/ateş dalgalanması eşlik ediyor mu?”',
  org_yurume_parkinsonizm: '“Yürümede yavaşlama, küçük adımlar, düşme eğilimi ya da istirahatte elde titreme başladı mı?”',
  org_ilac_yuku_kesilme: '“Yakın zamanda steroid, antikolinerjik ilaç başlandı mı ya da alkol/benzodiazepin ani kesildi mi?”',
  org_temel_tetkik: 'Eylem: Vital bulgular, temel kan tetkikleri, görüntüleme veya acil tıbbi yönlendirme planı.',

  // 6B. DEHB mi, Dönemsel mi?
  dehb_12yas_oncesi: '“Bu dikkat dağınıklığı ve erteleme ilkokul çağından (12 yaş öncesinden) beri hep var mıydı?”',
  dehb_donem_disi: '“Moralinizin iyi olduğu, kaygısız dönemlerinizde de bu dağınıklık ve unutkanlık devam ediyor mu?”',
  dehb_coklu_ortam: '“Bu güçlük hem işte/okulda hem de ev düzeni ve ilişkiler gibi birden çok ortamda sorun çıkarıyor mu?”',
  dehb_suregen_durtusellik: '“Çocukluktan beri söz kesme, sırasını bekleyememe, içsel kıpırdanma ve sabırsızlık belirgin mi?”',
  dehb_aile_okul_dogrulama: '“Aileniz ya da eski okul karneleriniz çocuklukta da benzer dikkat/hareketlilik olduğunu doğruluyor mu?”',

  // 7. İŞLEVSELLİK, BAĞLAM VE SEÇİCİ EK SORGU — Bozulma
  isl_ozbakim: '“Duş alma, giyinme ya da düzenli beslenme gibi günlük özbakımınızı aksattığınız oluyor mu?”',
  isl_ev_ici: '“Ev işleri, alışveriş ya da evin günlük düzenini yürütmekte geri kalıyor musunuz?”',
  isl_devam: '“Bu yakınmalar yüzünden işe ya da okula gidemediğiniz, rapor aldığınız günler oldu mu?”',
  isl_performans: '“İşe/okula gitseniz bile eski hız ve veriminizde belirgin bir düşüş hissediyor musunuz?”',
  isl_yakin_iliski: '“Eşiniz, aileniz ya da yakın arkadaşlarınızla ilişkilerinizde gerginlik veya kopma yaşandı mı?”',
  isl_sosyal_katilim: '“Sosyal davetlere, arkadaş buluşmalarına ya da dışarı aktivitelerine katılımınız azaldı mı?”',
  isl_cocuk_bakim: '“Çocuklarınızın ya da bakımından sorumlu olduğunuz yakınlarınızın ihtiyaçlarına yetişmekte zorlanıyor musunuz?”',
  isl_para_ilac: '“Faturalarınızı, bütçenizi ya da kendi ilaçlarınızı düzenli takip etmekte aksama oluyor mu?”',
  isl_ek_caba: '“Dışarıdan her şey normal görünse bile işlerinizi yalnızca aşırı efor ve tükenme pahasına mı sürdürebiliyorsunuz?”',

  // 7. Güncel Yük
  kayip_yas: '“Yakın zamanda sevdiğiniz birinin kaybı ya da derin bir yas süreci yaşadınız mı?”',
  aile_catisma: '“Ev içinde eşinizle ya da aile bireyleriyle süregelen ağır bir çatışma veya ayrılık süreci var mı?”',
  ekonomik_barinma: '“Maddi geçim sıkıntısı, borç yükü ya da barınma güvencesiyle ilgili ciddi bir stresiniz var mı?”',
  is_yuku_kaybi: '“İş kaybı, mobbing ya da taşınması güç bir iş yükü altında mısınız?”',
  hukuki_surec: '“Sizi zorlayan devam eden bir dava, icra ya da hukuki süreç bulunuyor mu?”',
  ev_ici_siddet: '“Ev içinde ya da yakın ilişkinizde sözel, ekonomik veya fiziksel şiddete maruz kalıyor musunuz?”',
  desteksizlik: '“Zor bir anınızda arayıp yaslanabileceğiniz kimsenin olmadığını, yapayalnız kaldığınızı mı hissediyorsunuz?”',

  // 7. Süreğen Örüntü & Seçici Ek Sorgu
  ek_kimlik_belirsizlik: '“Uzun süredir kim olduğunuz, ne istediğiniz ve hayattaki yönünüz konusunda belirgin bir belirsizlik hissediyor musunuz?”',
  ek_kronik_bosluk: '“Dönemsel moral bozukluğunun ötesinde, yıllardır içinizde süregelen derin bir boşluk hissi var mı?”',
  ek_terk_edilme: '“Sevdiklerinizin sizi terk edeceği ya da dışlayacağı korkusu ilişkilerinizde çok yoğun tepkilere yol açıyor mu?”',
  ek_iliski_kirilma: '“İlişkilerinizde çok yoğun yakınlık ile ani öfke/kopuş arasında gidip gelen tekrarlayıcı kırılmalar oluyor mu?”',
  ek_genclikten_beri: '“Bu duygusal dalgalanma ve ilişki zorlukları ergenlik veya erken gençlik yıllarından beri mi sürüyor?”',
  ek_yeme_kisitlama_tikinma: '“Kilo ve beden algınızla ilgili yoğun uğraş, katı kısıtlama ya da kontrolsüz yeme döngünüz var mı?”',
  ek_biriktirme: '“Değeri olmasa bile eşyaları atmakta aşırı zorlanıp yaşam alanınızı dolduracak düzeyde biriktiriyor musunuz?”',
  ek_sac_deri_yolma: '“Gergin ya da dalgınken tekrarlayıcı biçimde saçınızı, kaşınızı ya da cildinizi yolduğunuz oluyor mu?”',
  ek_kumar_dijital: '“Bahis/kumar, oyun ya da ekran kullanımında durduramadığınız ve zarar veren bir kontrol kaybı var mı?”',
  ek_gelisimsel_iletisim: '“Çocukluktan beri sosyal ipuçlarını okumada, karşılıklı sohbette ya da duyusal hassasiyette belirgin güçlük yaşadınız mı?”',

  // 7A. Yas ve Kayıp Ayrıntısı
  yas_ani_travmatik: '“Bu kayıp beklenmedik, ani ya da sizi sarsan travmatik bir biçimde mi gerçekleşti?”',
  yas_vedalasma_eksik: '“Kaybettiğiniz kişiyle vedalaşamadığınızı ya da cenaze/taziye ritüelinin yarım kaldığını hissediyor musunuz?”',
  yas_dalgasal_aci: '“Acı ve özlem sürekli aynı yoğunlukta mı, yoksa özellikle anılar ve hatırlatıcılarla dalga dalga mı kabarıyor?”',
  yas_benlik_korunmus: '“Yoğun özleme karşın kendinizi değersiz ya da suçlu görmeden, kendinize olan saygınızı genel olarak koruyabiliyor musunuz?”',
  yas_kabullenme_guclugu: '“Onun artık olmadığı gerçeğini kabullenmekte zorlandığınız, hâlâ inanamıyormuş gibi hissettiğiniz oluyor mu?”',
  yas_anlamsizlik_kimlik: '“Bu kayıptan sonra kendi kimliğinizin bir parçasının koptuğunu ve hayatın tüm anlamını yitirdiğini mi hissediyorsunuz?”',
  yas_hatirlaticidan_kacinma: '“Acıyı tetiklediği için fotoğraflardan, eşyalardan, mezardan ya da onu hatırlatan yer ve kişilerden bilinçli olarak uzak duruyor musunuz?”',
  yas_kavusma_istegi: '“Özlemle ona kavuşma ya da yanına gitme isteği aklınızdan geçiyor mu?”',

  // 8. GÜVENLİK VE KORUYUCU BAĞLAR — Kendine Yönelik (Doğrudan ve Nötr)
  guv_pasif_olum: '“Yaşamaktan vazgeçmeyi ya da uyuyup uyanmamayı dilediğiniz oldu mu?”',
  guv_donem_aktif_intihar: '“Bu dönem içinde kendi yaşamınıza son vermeyi düşündünüz mü?”',
  guv_suan_aktif_intihar: '“Şu an, bugün kendinize zarar verme ya da yaşamınıza son verme düşünceniz var mı?”',
  guv_intihar_plani: '“Bunu nasıl, nerede veya ne zaman yapacağınıza ilişkin bir planınız var mı?”',
  guv_eylem_niyeti: '“Bu düşünceleri eyleme geçirme niyetiniz var mı?”',
  guv_hazirlik: '“İlaç biriktirme, not yazma veya yer/yöntem araştırma gibi bir hazırlık yaptınız mı?”',
  guv_arac_erisimi: '“Evinizde veya kolayca erişebileceğiniz yerde yüksek doz ilaç, kesici alet ya da silah bulunuyor mu?”',
  guv_gecmis_girisim: '“Geçmişte kendi yaşamınıza son verme girişiminiz oldu mu?”',
  guv_yakin_girisim: '“Son haftalarda veya son aylarda kendinize yönelik bir girişiminiz oldu mu?”',
  guv_intihar_disi_zarar: '“Ölme amacı olmadan kendinizi kesme, yakma veya bedeninize zarar verme davranışınız oldu mu?”',
  guv_aile_intihar: '“Ailenizde veya yakın çevrenizde intihar girişimi ya da intihar sonucu kayıp öyküsü var mı?”',

  // 8. Başkasına Yönelik & Özihmal (Doğrudan ve Nötr)
  guv_kontrolsuz_ofke: '“Öfkenizi kontrol etmekte zorlandığınız, eşyaya veya ortama zarar verdiğiniz oldu mu?”',
  guv_baskasina_zarar: '“Bir başkasına fiziksel zarar verme düşünceniz veya niyetiniz var mı?”',
  guv_belirli_hedef: '“Bu düşünce belirli bir kişiye mi yönelik?”',
  guv_gecmis_siddet: '“Geçmişte başkasına fiziksel şiddet uygulama veya adli süreç öykünüz var mı?”',
  guv_silah_erisimi: '“Ateşli silaha veya zarar verici bir araca erişiminiz var mı?”',
  guv_agir_ozihmal: '“Günlerce yemek/su almama, barınma veya hayati tedaviyi bırakma durumunuz oldu mu?”',
  guv_bakimdaki_tehlike: '“Bakımınız altındaki çocuk, yaşlı veya engelli bir yakının güvenliğini etkileyen bir durum var mı?”',
  guv_magduriyet: '“Şu an bir başkasından fiziksel, sözel, ekonomik şiddet veya tehdit görüyor musunuz?”',

  // 8. Koruyucu Bağlar
  kor_yakin_bag: '“Zorlandığınızda arayabileceğiniz veya yanınıza gelebilecek bir yakınız var mı?”',
  kor_cocuk_sorumluluk: '“Sizi yaşama bağlayan sorumluluklarınız, aileniz veya çocuklarınız neler?”',
  kor_yasam_nedenleri: '“Kendinize zarar vermekten sizi alıkoyan değerleriniz veya nedenleriniz neler?”',
  kor_yardim_isteme: '“Sıkıntınız artarsa acile başvurma veya yardım isteme konusunda destek alabiliyor musunuz?”',

  // 8A. Bugün Ne Değişti, Ne Yapıldı?
  guv_son_gun_yogunlasma: '“Bu düşünceler son günlerde daha sık veya daha yoğun hâle geldi mi?”',
  guv_yalniz_yasiyor: '“Evde yalnız mı yaşıyorsunuz; bugün ve önümüzdeki günlerde yanınızda kalabilecek biri var mı?”',
  guv_alkol_madde_artis: '“Alkol veya madde kullandığınızda bu düşünceler artıyor mu?”',
  guv_yakin_taburculuk: '“Yakın zamanda hastane taburculuğu, kayıp veya ayrılık yaşadınız mı?”',
  guv_arac_azaltma: 'Eylem: Evdeki ilaç, kesici alet veya silaha erişimin azaltılması planlandı.',
  guv_guvenlik_plani: 'Eylem: Uyarı işaretleri, başa çıkma adımları, destek kişileri ve acil başvuru planı oluşturuldu.',
  guv_yakin_bilgi: 'Eylem: Klinik güvenlik kapsamında yakını bilgilendirildi.',
  guv_acil_yatis: 'Eylem: Acil değerlendirme, yakın izlem veya yatarak tedavi endikasyonu gözden geçirildi.',

  // 9. TIBBİ, İLAÇ, MADDE, AİLE + MUAYENE GÖZLEMİ — Tıbbi
  tib_tiroid: '“Bilinen bir tiroid hastalığınız (hipotiroidi/hipertiroidi) ya da son dönemde bozuk TSH sonucunuz var mı?”',
  tib_epilepsi: '“Epilepsi (sara) tanınız ya da geçmişte geçirilmiş havale/nöbet öykünüz var mı?”',
  tib_kalp_qtc: '“Kalp ritim bozukluğu, uzun QT, bayılma ya da bilinen ciddi bir kalp hastalığınız var mı?”',
  tib_diyabet: '“Şeker hastalığınız (diyabet) ya da metabolik sendrom tanınız var mı?”',
  tib_bobrek_kc: '“Böbrek ya da karaciğer fonksiyonlarınızla ilgili bilinen bir hastalığınız var mı?”',
  tib_norolojik: '“Migren, inme, Parkinson, MS ya da başka bir nörolojik hastalığınız var mı?”',
  gebelik: '“Gebelik olasılığınız, adet gecikmeniz ya da yakın dönemde gebelik planınız var mı?”',
  emzirme: '“Şu an bebeğinizi emziriyor musunuz?”',
  tib_ilac_alerjisi: '“Herhangi bir ilaca karşı alerjiniz, döküntü ya da ciddi reaksiyon öykünüz oldu mu?”',

  // 9. İlaç
  ilac_guncel_psikotrop: '“Şu an düzenli kullandığınız psikiyatri ilaçları neler; hangi dozda ve kaç zamandır alıyorsunuz?”',
  ilac_doz_atlama: '“İlaçlarınızı sık unuttuğunuz, doz atladığınız ya da kendi başınıza aniden kestiğiniz oldu mu?”',
  ilac_yakin_degisiklik: '“Son haftalarda herhangi bir ilacınızın dozu artırıldı, azaltıldı ya da yeni bir ilaca geçildi mi?”',
  ilac_yan_etki: '“Kullandığınız ilaçlara bağlı gündüz uyuklama, kilo artışı, ağız kuruluğu, titreme ya da cinsel yan etki var mı?”',
  ilac_psikiyatri_disi: '“Tansiyon, tiroid, steroid, ağrı kesici ya da başka branşların yazdığı düzenli ilaçlarınız neler?”',
  ilac_otc_bitkisel: '“Reçetesiz takviye, sarı kantaron, zayıflama ürünü ya da bitkisel karışım kullanıyor musunuz?”',

  // 9. Madde
  madde_nikotin: '“Sigara, elektronik sigara ya da tütün ürünü kullanıyor musunuz; günde ne kadar?”',
  madde_kafein: '“Günde kaç fincan kahve/çay ya da enerji içeceği tüketiyorsunuz; özellikle akşam saatlerinde?”',
  madde_alkol: '“Alkol kullanıyor musunuz; haftada kaç gün ve bir oturuşta kaç standart içki?”',
  madde_esrar: '“Esrar ya da sentetik kannabinoid (bonzai vb.) kullanımınız oldu mu?”',
  madde_uyarici: '“Kokain, amfetamin, metamfetamin, ekstazi ya da reçetesiz uyarıcı kullanımınız oldu mu?”',
  madde_opioid: '“Eroin ya da reçetesiz güçlü ağrı kesici (opioid) kullanımınız oldu mu?”',
  madde_bzd_pregabalin: '“Yeşil reçeteli sakinleştirici (benzodiazepin), uyku ilacı ya da pregabalin/gabapentin kullanımınız var mı?”',

  // 9. Aile Öyküsü
  aile_bipolar: '“Ailenizde bipolar bozukluk ya da belirgin taşkınlık/çökkünlük dönemleri geçiren var mı?”',
  aile_depresyon: '“Ailenizde depresyon veya kaygı bozukluğu nedeniyle tedavi gören yakınınız var mı?”',
  aile_psikoz: '“Ailenizde şizofreni ya da psikotik bozukluk öyküsü olan bir yakınınız var mı?”',
  aile_bagimlilik: '“Ailenizde alkol ya da madde kullanım bozukluğu öyküsü var mı?”',
  aile_demans: '“Ailenizde erken başlangıçlı unutkanlık veya demans öyküsü bulunuyor mu?”',

  // 9A. Madde Kullanım Örüntüsü
  mad_son_kullanim: '“En son tam olarak hangi gün, saat kaçta ve ne miktarda kullandınız?”',
  mad_miktar_artisi: '“Aynı etkiyi almak için zamanla miktarı artırdığınız ya da planladığınızdan uzun kullandığınız oluyor mu?”',
  mad_birakamama: '“Azaltmayı veya bırakmayı denediğiniz hâlde kendinizi durduramadığınız oldu mu?”',
  mad_yoksunluk: '“Kullanmadığınız saatlerde ellerde titreme, terleme, çarpıntı, huzursuzluk ya da ağrı gibi yoksunluk belirtileri oluyor mu?”',
  mad_yoksunluk_nobet: '“Daha önce bırakma sırasında havale (nöbet) ya da ağır kafa karışıklığı/halüsinasyon (deliryum) geçirdiniz mi?”',
  mad_once_de_vardi: '“Ruhsal yakınmalarınız alkol/madde kullanımından önce ya da uzun temiz dönemlerde de mevcut muydu?”',
  mad_coklu_sedatif: '“Alkolle birlikte sakinleştirici, uyku ilacı, pregabalin ya da opioidleri aynı dönemde kullandığınız oluyor mu?”',

  // 9. Muayene Gözlemi (Objektif — Bildirim Cümlesi)
  obs_ozbakim_bozuk: 'Gözlem: Kıyafet temizliği, mevsime/sosyokültürel düzeye uygunluk, kişisel hijyen veya genel bakımda belirgin bozulma.',
  obs_iliski_guclugu: 'Gözlem: Göz teması kurmada, görüşmeciyle işbirliğinde veya görüşme tutumunda belirgin kısıtlılık ya da savunmacılık.',
  psikomotor_yavaslama: 'Gözlem: Hareketlerde, mimiklerde, yürüyüşte veya el-kol jestlerinde belirgin psikomotor retardasyon.',
  obs_ajitasyon: 'Gözlem: Huzursuz kıpırdanma, el ovuşturma, yerinde duramama veya taşkın motor hareketlilik.',
  obs_istemsiz_eps: 'Gözlem: Tremor, rijidite, distoni, diskinezi veya ilaç ilişkili istemsiz/ekstrapiramidal motor bulgu.',
  obs_basincli_konusma: 'Gözlem: Hızlı, yüksek hacimli, kesilmesi güç ve durmaksızın akan konuşma.',
  obs_konusma_az: 'Gözlem: Konuşma miktarında belirgin azalma, kısık/monoton ses tonu veya yavaşlamış konuşma ritmi.',
  obs_yanit_latansi: 'Gözlem: Soruyu anlamasına karşın yanıta başlamadan önce belirgin duraklama ve gecikme.',
  obs_depresif_duygulanim: 'Gözlem: Çökkün, üzgün, ağlamaklı veya kederli duygulanım dışavurumu.',
  obs_anksiyoz_duygulanim: 'Gözlem: Gergin, tedirgin, endişeli veya kolay irkilen duygulanım dışavurumu.',
  obs_eleve_duygulanim: 'Gözlem: Öforik, eleve, taşkın veya belirgin irritabl/hırçın duygulanım dışavurumu.',
  obs_kisitli_duygulanım: 'Gözlem: Mimik, ses tonu ve duygusal dışavurum aralığında daralma, donukluk veya küntleşme.',
  obs_labil_duygulanım: 'Gözlem: Görüşme içinde hızlı duygulanım değişimi veya düşünce içeriğiyle uyumsuz duygulanım.',
  obs_cagrisim_daginik: 'Gözlem: Sorudan kopma, konuya dönmeme (teğetsellik) veya çağrışımlarda amaca yönelim kaybı.',
  obs_dusunce_blogu: 'Gözlem: Konuşma ortasında cümlenin aniden kesilmesi ve düşünce akışında duraksama.',
  obs_sese_yanit: 'Gözlem: Boşluğa bakma, kendi kendine fısıldama/gülümseme veya dışarıdan görünmeyen uyarana yönelme.',
  obs_yonelim_bozuk: 'Gözlem: Bilinç bulanıklığı veya kişi, yer, zaman yöneliminde bozulma.',
  obs_dikkat_hatirlama_bozuk: 'Gözlem: Görüşmede dikkati/konsantrasyonu sürdürmede veya anlık/yakın/uzak bellek sınamasında bozulma.',
  obs_soyutlama_kisitli: 'Gözlem: Atasözü/benzerlik yorumlamada somut düşünme veya eğitim düzeyine göre kısıtlı soyutlama.',
  obs_yargilama_bozuk: 'Gözlem: Klinik veya günlük durumları değerlendirme, sonuç öngörme ve karar vermede (muhakemede) bozulma.',
  obs_durtu_zayif: 'Gözlem: Görüşmede öfke, söz kesme veya dürtüsel davranışları frenlemede belirgin zayıflık.',
  obs_icgoru_kisitli: 'Gözlem: Yaşanan belirtilerin ruhsal doğası veya tedavi gereksinimi konusunda kısıtlı ya da eksik içgörü.',
  obs_kat_stupor: 'Gözlem: Psikomotor aktivitede aşırı azalma ve çevre uyaranlarına belirgin tepkisizlik.',
  obs_kat_mutizm: 'Gözlem: Afazi olmaksızın hiç sözel yanıt vermeme veya neredeyse hiç konuşmama.',
  obs_kat_negativizm: 'Gözlem: Yönergelere veya pasif hareketlere amaçsız karşı koyma ya da tersini yapma.',
  obs_kat_postur: 'Gözlem: Yerçekimine karşı olağandışı bir duruşu kendiliğinden uzun süre koruma.',
  obs_kat_eko: 'Gözlem: Hekimin sözlerini (ekolali) veya hareketlerini (ekopraksi) istemsizce yineleme.',
};
