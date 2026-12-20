import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { CANONICAL_CLINICAL_SYSTEM_INSTRUCTION } from './src/data/systemInstruction.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_AUDIT_MODEL = 'gemini-4-hydrogen';

const VALID_GEMINI_MODEL_RE = /^gemini-[a-z0-9][a-z0-9._-]{2,}$/i;

function resolveModel(envVal: string | undefined, fallback: string): string {
  const cleaned = envVal?.trim();
  if (!cleaned || cleaned.endsWith('-latest') || !VALID_GEMINI_MODEL_RE.test(cleaned)) {
    return fallback;
  }
  return cleaned;
}

const MAIN_MODEL = resolveModel(process.env.GEMINI_MODEL, DEFAULT_MODEL);
const AUDIT_MODEL = resolveModel(process.env.GEMINI_AUDIT_MODEL, DEFAULT_AUDIT_MODEL);

type ModelInteractionParams = Omit<
  Extract<Parameters<GoogleGenAI['interactions']['create']>[0], { model: string }>,
  'model'
>;

async function createInteractionWithFallback(
  ai: GoogleGenAI,
  primaryModel: string,
  fallbackModel: string,
  params: ModelInteractionParams
) {
  try {
    return await ai.interactions.create({ ...params, model: primaryModel });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (primaryModel !== fallbackModel && (msg.includes('404') || msg.includes('NOT_FOUND'))) {
      return await ai.interactions.create({ ...params, model: fallbackModel });
    }
    throw err;
  }
}

function extractInteractionText(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const obj = interaction as {
    output_text?: unknown;
    outputs?: Array<{ type?: string; text?: string }>;
  };
  if (typeof obj.output_text === 'string' && obj.output_text.trim()) {
    return obj.output_text.trim();
  }
  if (Array.isArray(obj.outputs)) {
    const joined = obj.outputs
      .filter((o) => typeof o?.text === 'string')
      .map((o) => o.text)
      .join('\n')
      .trim();
    if (joined) return joined;
  }
  return '';
}

function parseInteractionJson<T>(interaction: unknown, fallback: T): T {
  const raw = extractInteractionText(interaction);
  if (!raw) return fallback;
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('INVALID_JSON_OUTPUT');
  }
}

const VALID_AXIS_IDS = new Set([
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

// NICE NG225 prohibited risk-stratification phrasing detector
const RISK_TIER_REGEX =
  /\b(d[uü][sş][uü]k|orta|y[uü]ksek|minimal|hafif|a[gğ][ıi]r)\s+(intihar\s+|kendine\s+zarar\s+|zarar\s+|klinik\s+|genel\s+)?risk(i|li|tedir|te|ine|i\s+ta[sş][ıi])?\b|\b(low|medium|moderate|high)\s+(suicide\s+|clinical\s+)?risk\b/i;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getConfiguredPin(): string {
  return process.env.APP_ACCESS_PIN?.trim() || '';
}

function timingSafePinMatch(provided: string, expected: string): boolean {
  const h1 = crypto.createHash('sha256').update(provided).digest();
  const h2 = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(h1, h2);
}

function normalizeForEvidenceMatch(input: string): string {
  return input
    .toLocaleLowerCase('tr')
    .replace(/[“”"'`’‘]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasVerbatimEvidence(sourceText: string, evidence: unknown): evidence is string {
  if (typeof evidence !== 'string') return false;
  const normEv = normalizeForEvidenceMatch(evidence);
  if (normEv.length < 2) return false;
  const normSrc = normalizeForEvidenceMatch(sourceText);
  return normSrc.includes(normEv);
}

const RDM_MENTION_RE = /(^|[^\p{L}])(rdm|ruhsal\s+durum(\s+muayenesi)?)(?=[^\p{L}]|$)/iu;
const RDM_NORMAL_WORD_RE = /(^|[^\p{L}])(ola[gğ]an|normal|do[gğ]al|tabii)(?=[^\p{L}]|$)/iu;

function hasExplicitRdmNormal(sourceText: string, evidence: unknown): evidence is string {
  if (!hasVerbatimEvidence(sourceText, evidence)) return false;
  const normSrc = normalizeForEvidenceMatch(sourceText);
  const normEv = normalizeForEvidenceMatch(evidence);
  return (
    RDM_MENTION_RE.test(normSrc) &&
    RDM_NORMAL_WORD_RE.test(normSrc) &&
    (RDM_MENTION_RE.test(normEv) || RDM_NORMAL_WORD_RE.test(normEv))
  );
}

// Strict CORS origin validation (never wildcard)
function buildStaticAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();
  const addOrigin = (raw: string | undefined) => {
    if (!raw) return;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        allowed.add(parsed.origin);
      }
    } catch {
      // ignore invalid URL placeholder
    }
  };

  addOrigin(process.env.APP_URL);
  if (process.env.ALLOWED_ORIGINS) {
    for (const part of process.env.ALLOWED_ORIGINS.split(',')) {
      addOrigin(part);
    }
  }
  allowed.add(`http://localhost:${PORT}`);
  allowed.add(`http://127.0.0.1:${PORT}`);
  return allowed;
}

const STATIC_ALLOWED_ORIGINS = buildStaticAllowedOrigins();

function isOriginAllowed(req: Request, origin: string): boolean {
  if (STATIC_ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const directHost = String(req.headers.host || '').trim().toLowerCase();
    if (forwardedHost && originHost === forwardedHost) return true;
    if (directHost && originHost === directHost) return true;
  } catch {
    return false;
  }
  return false;
}

function strictCorsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (origin) {
    if (!isOriginAllowed(req, origin)) {
      res.status(403).json({ error: 'Bu kökenden API erişimine izin verilmiyor.' });
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-App-Pin');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}

// Per-IP sliding-window rate limiter: 40 requests / 15 minutes
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 40;
const ipHits = new Map<string, number[]>();

function aiRateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;

  const existing = (ipHits.get(ip) || []).filter((ts) => ts > cutoff);
  if (existing.length >= RATE_LIMIT_MAX) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error: '15 dakikalık AI istek sınırına (40) ulaşıldı. Çekirdek harita kesintisiz çalışmaya devam ediyor.',
    });
    return;
  }

  existing.push(now);
  ipHits.set(ip, existing);

  // Periodic map hygiene
  if (ipHits.size > 500) {
    for (const [k, list] of ipHits.entries()) {
      const fresh = list.filter((ts) => ts > cutoff);
      if (fresh.length === 0) ipHits.delete(k);
      else ipHits.set(k, fresh);
    }
  }

  next();
}

function aiPinAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  const configuredPin = getConfiguredPin();
  if (!configuredPin) {
    next();
    return;
  }
  const provided = String(req.header('x-app-pin') || '').trim();
  if (!provided || !timingSafePinMatch(provided, configuredPin)) {
    res.status(401).json({
      code: 'PIN_REQUIRED',
      error: 'AI kullanımı için geçerli erişim PIN kodu gerekiyor.',
    });
    return;
  }
  next();
}

function formatApiError(routeName: string, err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : '';
  let status = 502;
  let message = 'AI servisine şu an ulaşılamadı. Çekirdek muayene haritası kesintisiz çalışmaya devam ediyor.';

  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    status = 429;
    message = 'AI kullanım kotası aşıldı. Çekirdek harita kesintisiz çalışmaya devam ediyor.';
  } else if (
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED')
  ) {
    status = 403;
    message =
      'Gemini API anahtarı doğrulanamadı. Lütfen AI Studio ayarlarını kontrol edin; çekirdek harita çalışmaya devam ediyor.';
  } else if (msg.includes('404') || msg.includes('NOT_FOUND')) {
    status = 502;
    message = 'Yapılandırılmış Gemini modeli bulunamadı. Çekirdek harita kesintisiz çalışmaya devam ediyor.';
  }

  // Never log req.body, patient text, or error messages that might echo clinical content
  console.error(`[API ${routeName}] error_status=${status}`);
  return { status, message };
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  app.use('/api', strictCorsMiddleware);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getGeminiClient()),
      pinRequired: Boolean(getConfiguredPin()),
      models: {
        main: MAIN_MODEL,
        audit: AUDIT_MODEL,
      },
    });
  });

  app.use('/api/ai', aiRateLimitMiddleware, aiPinAuthMiddleware);

  // 1) Serbest Not / Dikte -> Kanıtlı Öneri Çıkarımı
  app.post('/api/ai/extract', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API anahtarı yapılandırılmamış. Çekirdek harita çevrimdışı çalışmaya devam ediyor.',
      });
      return;
    }

    const { freeText, itemCatalog, choiceCatalog, textFields } = req.body ?? {};
    if (typeof freeText !== 'string' || freeText.trim().length < 3 || freeText.length > 6000) {
      res.status(400).json({ error: 'Lütfen analiz için geçerli bir klinik not metni girin.' });
      return;
    }
    if (!Array.isArray(itemCatalog) || itemCatalog.length === 0) {
      res.status(400).json({ error: 'Klinik katalog eksik.' });
      return;
    }

    const safetyItemIds = new Set<string>();
    for (const entry of itemCatalog) {
      if (entry && typeof entry.id === 'string' && entry.axisId === 'guvenlik') {
        safetyItemIds.add(entry.id);
      }
    }

    const systemInstruction = `Sen erişkin psikiyatri polikliniği için yapılandırılmış veri çıkarım asistanısın.
Görevin: Hekimin serbest metin veya dikte notundan YALNIZCA metinde AÇIKÇA geçen bulguları, seçenekleri ve başvuru/ilaç alanlarını verilen katalog kimlikleriyle (id) eşleştirerek JSON döndürmek.

KATI EPİSTEMİK KURALLAR:
1. Metinde açıkça geçmeyen HİÇBİR belirtiyi tahmin etme, çıkarma ve asla "-" (yok) işaretleme. Yalnızca metinde açıkça "yok / tarif etmiyor / inkar ediyor / görülmedi" diye belirtilen maddeleri "-" yap.
2. GÜVENLİK EKSENİ (axisId="guvenlik") KURALI: Güvenlik maddelerinde ASLA "-" (yok) önerme; yalnızca açıkça varsa "+" veya belirsizse "?" öner. Güvenlik negatifleri yalnız hekim tarafından elle işaretlenir.
3. KANIT ZORUNLULUĞU: Her bir mark, choice ve text önerisi için "evidence" alanına HEKİMİN METNİNDEN BİREBİR KOPYALANMIŞ kısa alıntıyı (2–12 kelime) yaz. Birebir alıntı veremediğin hiçbir öneriyi ekleme.
4. Metinde belirsiz, çelişkili veya "emin değil" diye geçen maddeleri "?" yap.
5. Yalnızca verilen itemCatalog içindeki tam "id" değerlerini, choiceCatalog içindeki tam seçenek metinlerini ve textFields içindeki tam "id" değerlerini kullan.
6. Gözlem ifadeleri için source="Gözlem", yakın beyanı için source="Yakın", hasta beyanı için source="Hasta" seç.
7. Süre, sıklık, şiddet, gidiş veya dönem metinde geçmiyorsa o alanları boş bırak (uydurma).
8. İlaç adı/dozu geçiyorsa "ilac_guncel_psikotrop" maddesini "+" yapıp durationText alanına ilacı/dozu kısa yazabilirsin; aynı zamanda aşağıda 10. kuraldaki yapılandırılmış ilaç ve plan metin alanlarını da doldur.
9. RDM DOĞAL DİL DESTEĞİ (obs_* çipleri + obs_serbest_gozlem + restRdmNormal):
   - Metindeki tüm ruhsal durum muayenesi (RDM) bulgularını önce ilgili obs_* maddelerine "+" ve source="Gözlem" olarak eşleştir (ör. anksiyöz duygulanım -> obs_anksiyoz_duygulanim, depresif duygulanım -> obs_depresif_duygulanim, dürtü kontrolü zayıflığı -> obs_durtu_zayif, içgörü kısıtlılığı -> obs_icgoru_kisitli, yargılama bozukluğu -> obs_yargilama_bozuk, psikomotor yavaşlama -> psikomotor_yavaslama, ajitasyon -> obs_ajitasyon, göz teması kaçınık/kısa -> obs_iliski_guclugu, özbakım azalmış -> obs_ozbakim_bozuk, konuşma yavaş/az -> obs_konusma_az, EPS/tremor/distoni/rijidite -> obs_istemsiz_eps vb.).
   - Eğer hekimin yazdığı RDM bulgusunda çiplere tam sığmayan özgül bir gözlem nüansı varsa (ör. "giyimi dağınık ama hijyeni olağan", "ses tonu kısık ve titrek", "duygulanımı hafif kaygılı ama reaktif"), bu ifadeyi texts dizisinde id="obs_serbest_gozlem" olarak (birebir evidence ile) mutlaka ekle ki RDM paragrafına eksiksiz yedirilebilsin.
   - Hekim serbest nota "RDM normal", "RDM olağan", "geri kalan RDM olağan", "diğer RDM bulguları doğal" veya benzeri bir ifade yazdıysa restRdmNormal=true ve restRdmNormalEvidence alanına metinden birebir alıntıyı yaz. Metinde "RDM" (veya "ruhsal durum") ile "olağan/normal/doğal" ifadesi AÇIKÇA geçmiyorsa restRdmNormal ASLA true dönme.
10. POLİKLİNİK TEDAVİ, İLAÇ SEYRİ VE PLAN ÇIKARIMI (Türkçe marka/jenerik psikotroplar ve kısaltmalar):
   - Tanı geçmişi, takip durumu veya refakatçi bilgisi geçiyorsa (ör. "SCH tanısı ile takipli", "abisiyle geldi", "OKB takipli", "ilk psikiyatri başvurusu") texts içinde id="bas_takip_baglam" alanına birebir evidence ile çıkar.
   - Güncel kullanılan psikiyatrik ilaçlar ve dozları (ör. Lustral/Selectra/Sertralin, Cipralex/Esmax/Citoles, Paxera, Prozac/Zedprex/Depreks, Duxet/Dulester, Venegis, Olfrex/Olanzapin, Invega, Rileptid/Risperdal, Abilify/Aripa, Solian, Stilizan, Depakin/VPA, Lamictal, Akineton, Dideral, Desyrel, Zestat, Buspon, Tranko, Parkipex; 1x1, 2x1, 2+1, 2x1/2, lh) geçiyorsa texts içinde id="ilac_guncel_rejim" alanına topla.
   - İlaç uyumu açıkça belirtilmişse choices içinde id="tedavi_uyum" ("Düzenli kullanıyor" | "Düzensiz kullanıyor" | "Tedaviyi bırakmış / kesmiş"), tedavi yanıtı belirtilmişse id="tedavi_yanit" ("Tam fayda / memnun" | "Kısmen fayda" | "Fayda görmemiş") seç.
   - Bugün yapılan ilaç değişikliği, doz artışı/azaltımı, yeni eklenen veya kesilen ilaç varsa (ör. "10->20 mg çıkıldı", "Olanzapin 15 mg'a düşürüldü", "Akineton 3x1 yapıldı", "Dideral eklendi", "tedavi devam") texts içinde id="ilac_degisiklik_plan" alanına yaz.
   - Tetkik veya kan ilaç düzeyi geçiyorsa (ör. "VPA: 58", "Lityum 0.7", "TSH normal", "hemogram, biyokimya, EKG istendi") texts içinde id="kontrol_tetkik_duzey" alanına yaz.
   - Kontrol süresi, rapor, psikoeğitim veya yönlendirme geçiyorsa (ör. "1 ask" / "1 ay sonra kontrol", "2 hafta sonra kontrol", "rv" / "rapor verildi", "psikoeğitim verildi", "psikoterapi önerildi") texts içinde id="kontrol_sure_plan" alanına yaz.
   - Metinde geçmeyen hiçbir ilaç, doz, tetkik veya planı ASLA uydurma.`;

    const prompt = `KATALOG (belirti maddeleri):
${JSON.stringify(itemCatalog)}

SEÇENEKLİ ALANLAR:
${JSON.stringify(choiceCatalog ?? {})}

SERBEST METİN ALANLARI:
${JSON.stringify(textFields ?? [])}

HEKİMİN SERBEST NOTU / DİKTESİ:
"""
${freeText.trim()}
"""`;

    try {
      const interaction = await createInteractionWithFallback(ai, MAIN_MODEL, DEFAULT_MODEL, {
        system_instruction: systemInstruction,
        input: prompt,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              marks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    status: { type: 'string', enum: ['+', '-', '?'] },
                    evidence: { type: 'string' },
                    durationChip: {
                      type: 'string',
                      enum: ['<2 hf', '2-4 hf', '1-6 ay', '>6 ay', 'Kronik'],
                    },
                    durationText: { type: 'string' },
                    frequency: {
                      type: 'string',
                      enum: ['Ara sıra', 'Haftada birkaç', 'Çoğu gün', 'Her gün', 'Sürekli'],
                    },
                    severity: {
                      type: 'string',
                      enum: ['Hafif', 'Orta', 'Şiddetli'],
                    },
                    course: {
                      type: 'string',
                      enum: ['Düzeldi', 'Aynı', 'Kötüleşti', 'Yeni'],
                    },
                    period: { type: 'string' },
                    source: {
                      type: 'string',
                      enum: ['Hasta', 'Yakın', 'Gözlem'],
                    },
                  },
                  required: ['id', 'status', 'evidence'],
                },
              },
              choices: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    value: { type: 'string' },
                    evidence: { type: 'string' },
                  },
                  required: ['id', 'value', 'evidence'],
                },
              },
              texts: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    value: { type: 'string' },
                    evidence: { type: 'string' },
                  },
                  required: ['id', 'value', 'evidence'],
                },
              },
              restRdmNormal: { type: 'boolean' },
              restRdmNormalEvidence: { type: 'string' },
            },
            required: ['marks', 'choices', 'texts'],
          },
        },
      });

      const parsed = parseInteractionJson<{
        marks?: Record<string, unknown>[];
        choices?: Record<string, unknown>[];
        texts?: Record<string, unknown>[];
        restRdmNormal?: unknown;
        restRdmNormalEvidence?: unknown;
      }>(interaction, { marks: [], choices: [], texts: [] });

      const safeMarks = (Array.isArray(parsed.marks) ? parsed.marks : []).filter(
        (m: Record<string, unknown>) => {
          if (typeof m?.id !== 'string') return false;
          if (m.status !== '+' && m.status !== '-' && m.status !== '?') return false;
          // Hard safety guardrail: never suggest '-' on Safety axis
          if (safetyItemIds.has(m.id) && m.status === '-') return false;
          // Hard evidence guardrail: quote must verbatim exist in freeText
          if (!hasVerbatimEvidence(freeText, m.evidence)) return false;
          return true;
        }
      );

      const safeChoices = (Array.isArray(parsed.choices) ? parsed.choices : []).filter(
        (c: Record<string, unknown>) =>
          typeof c?.id === 'string' &&
          typeof c?.value === 'string' &&
          hasVerbatimEvidence(freeText, c.evidence)
      );

      const safeTexts = (Array.isArray(parsed.texts) ? parsed.texts : []).filter(
        (t: Record<string, unknown>) =>
          typeof t?.id === 'string' &&
          typeof t?.value === 'string' &&
          t.value.trim().length > 0 &&
          hasVerbatimEvidence(freeText, t.evidence)
      );

      const safeRestRdmNormal =
        parsed.restRdmNormal === true &&
        hasExplicitRdmNormal(freeText, parsed.restRdmNormalEvidence);

      res.json({
        marks: safeMarks,
        choices: safeChoices,
        texts: safeTexts,
        ...(safeRestRdmNormal
          ? {
              restRdmNormal: true,
              restRdmNormalEvidence: String(parsed.restRdmNormalEvidence).trim(),
            }
          : { restRdmNormal: false }),
      });
    } catch (err) {
      const { status, message } = formatApiError('extract', err);
      res.status(status).json({ error: message });
    }
  });

  // 2) Klinik Çelişki & İlaç Denetimi
  app.post('/api/ai/audit', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API anahtarı yapılandırılmamış. 14 kurallı deterministik denetim çalışmaya devam ediyor.',
      });
      return;
    }

    const { clinicalSummary } = req.body ?? {};
    if (!clinicalSummary || typeof clinicalSummary !== 'object') {
      res.status(400).json({ error: 'Denetim için işaretlenmiş klinik veri bulunamadı.' });
      return;
    }

    const systemInstruction = `Sen kıdemli bir erişkin psikiyatri konsültanısın. Poliklinik hekiminin mevcut işaretlerini, ayrıntılarını, ilaç/tıbbi zemin notlarını ve objektif Muayene Gözlemini inceleyerek sabit basit kuralların ötesinde EN FAZLA 4 kısa, yüksek değerli uzman hatırlatma maddesi üret.

ODAKLANACAK 4 ALAN:
1. Çapraz eksen örüntüleri (ör. genç yaş + çoklu atak + antidepresanla ajitasyon/uykusuzluk birleşimi, psikotik özellikli depresyon olasılığı, karma özellik ipucu).
2. Yazılan ilaçlar ve tıbbi durumlar arası etkileşim veya güvenlik uyarıları (QTc uzaması, serotonerjik yük, antikolinerjik yük, gebelik/emzirme, ani kesilme/yoksunluk).
3. Hastanın özbildirimi ile hekimin Muayene Gözlemi arasındaki çelişkiler.
4. Gözden kaçabilecek organik, nörolojik, endokrin veya madde ilişkili ayırıcılar.

KATI KURALLAR (NICE NG225 & Epistemik Disiplin):
- ASLA tanı kesinliği, ölçek puanı veya "Düşük risk / Orta risk / Yüksek risk" gibi risk sınıflandırması üretme.
- Listede yer almayan (sorulmamış) veya "Değerlendirilemedi (U)" işaretli maddeleri "normal" ya da "yok" sayma.
- Her madde kısa, net Türkçe olsun (başlık <= 10 kelime, açıklama 1-2 kısa cümle).
- Her maddede MUTLAKA geçerli bir "targetAxisId" bulunmalı: basvuru, duygudurum, anksiyete, uyku, dusunce, bilis, islev, guvenlik, tibbi.
- Anlamlı bir çapraz bulgu yoksa boş dizi döndür, zorlama uyarı üretme.`;

    try {
      const interaction = await createInteractionWithFallback(ai, AUDIT_MODEL, DEFAULT_AUDIT_MODEL, {
        system_instruction: systemInstruction,
        input: `GÜNCEL KLİNİK İŞARETLER VE GÖZLEM:\n${JSON.stringify(clinicalSummary)}`,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: {
                      type: 'string',
                      enum: [
                        'Çapraz Örüntü',
                        'İlaç / Tıbbi Güvenlik',
                        'Özbildirim-Gözlem Çelişkisi',
                        'Organik / Ayırıcı',
                      ],
                    },
                    severity: {
                      type: 'string',
                      enum: ['critical', 'warning', 'info'],
                    },
                    title: { type: 'string' },
                    detail: { type: 'string' },
                    targetAxisId: {
                      type: 'string',
                      enum: [
                        'basvuru',
                        'duygudurum',
                        'anksiyete',
                        'uyku',
                        'dusunce',
                        'bilis',
                        'islev',
                        'guvenlik',
                        'tibbi',
                      ],
                    },
                  },
                  required: ['category', 'severity', 'title', 'detail', 'targetAxisId'],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      const parsed = parseInteractionJson<{ items?: Record<string, unknown>[] }>(interaction, {
        items: [],
      });
      const safeItems = (Array.isArray(parsed.items) ? parsed.items : [])
        .filter((it: Record<string, unknown>) => typeof it?.title === 'string' && typeof it?.detail === 'string')
        .filter((it: Record<string, unknown>) => VALID_AXIS_IDS.has(String(it.targetAxisId)))
        // NICE NG225 filter: block items that contain low/medium/high risk tier stratification
        .filter((it: Record<string, unknown>) => {
          const combined = `${String(it.title)} ${String(it.detail)}`;
          return !RISK_TIER_REGEX.test(combined);
        })
        .slice(0, 4)
        .map((it: Record<string, unknown>, idx: number) => ({
          id: `ai_audit_${idx}`,
          category: String(it.category || 'Çapraz Örüntü'),
          severity: it.severity === 'critical' || it.severity === 'warning' ? it.severity : 'info',
          title: String(it.title).trim(),
          detail: String(it.detail).trim(),
          targetAxisId: String(it.targetAxisId),
        }));

      res.json({ items: safeItems });
    } catch (err) {
      const { status, message } = formatApiError('audit', err);
      res.status(status).json({ error: message });
    }
  });

  // 3) Poliklinik Rutini veya Akıcı HBYS Metnine Dönüştür (AI)
  app.post('/api/ai/polish', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API anahtarı yapılandırılmamış. Deterministik HBYS notu kullanıma hazırdır.',
      });
      return;
    }

    const {
      clinicalSummary,
      deterministicNote,
      includeNegatives,
      noteFormat,
      rdmMode,
      customSystemInstruction,
    } = req.body ?? {};
    if (!clinicalSummary || typeof clinicalSummary !== 'object') {
      res.status(400).json({ error: 'Dönüştürülecek işaretlenmiş klinik veri bulunamadı.' });
      return;
    }

    const resolvedFormat: 'routine' | 'prose' = noteFormat === 'prose' ? 'prose' : 'routine';
    const resolvedRdmMode: 'short' | 'full' = rdmMode === 'full' ? 'full' : 'short';

    const tp = (clinicalSummary.treatmentAndPlan ?? {}) as Record<string, unknown>;
    const hasClinicianPlan = Boolean(
      clinicalSummary.hasClinicianPlan === true ||
        (typeof clinicalSummary.clinicianPlanNote === 'string' && clinicalSummary.clinicianPlanNote.trim()) ||
        (typeof tp.medicationChanges === 'string' && tp.medicationChanges.trim()) ||
        (typeof tp.labsAndLevels === 'string' && tp.labsAndLevels.trim()) ||
        (typeof tp.followUpPlan === 'string' && tp.followUpPlan.trim()) ||
        (typeof tp.clinicianPlanNote === 'string' && tp.clinicianPlanNote.trim())
    );

    const sanitizedCustomInstruction =
      typeof customSystemInstruction === 'string' && customSystemInstruction.trim().length > 0
        ? customSystemInstruction.trim().slice(0, 6000)
        : '';

    const baseInstruction = sanitizedCustomInstruction || CANONICAL_CLINICAL_SYSTEM_INSTRUCTION;

    const rdmDirective =
      resolvedRdmMode === 'short'
        ? `RDM YOĞUNLUK MODU: KISA RDM (Kesitsel 1–3 cümle).
objectiveObservation.shortRdmDraft taslağını temel al; işaretlenen bulguları ve objectiveObservation.freeText gözlemini kısaca yedir, belirtilmeyen alanları olağan kabul et. clinicalSummary.hasSuicideConcern=false ise "Aktif ve pasif suisidal düşünce ve planı yok.", clinicalSummary.hasHomicideConcern=false ise "Aktif ve pasif homisidal düşünce ve planı yok." cümlelerini mutlaka koru.`
        : `RDM YOĞUNLUK MODU: TAM RDM (11 alanlı standart düz yazı paragraf).
objectiveObservation.fullProseRdmDraft taslağını temel alarak eksiksiz 11 alanlı düz yazı Ruhsal Durum Muayenesi yaz (Görünüm/özbakım/giyim, işbirliği/göz teması/tutum, psikomotor aktivite/EPS, konuşma, duygudurum/duygulanım, algı, düşünce süreci, düşünce içeriği + suisidal/homisidal durum, bilinç/yönelim, dikkat/bellek/genel bilgi/soyutlama, yargılama/dürtü kontrolü/içgörü). İşaretli bulguları ve objectiveObservation.freeText gözlemini ilgili alanlara doğal biçimde yedir; işaretlenmeyen RDM alanlarını standart olağan RDM cümleleriyle aktar.`;

    const formatDirective =
      resolvedFormat === 'routine'
        ? `AKTİF ÇIKTI BİÇİMİ: POLİKLİNİK RUTİNİ (satır içi yoğun, doğrudan HBYS'ye yapıştırılabilir erişkin psikiyatri poliklinik notu).
- Köşeli parantezli uzun şablon başlıkları veya ders kitabı başlıkları KULLANMA; doğal, yoğun ve taranabilir poliklinik satırları yaz.
- Sıra:
  1) Başvuru / takip ve refakat bağlamı + ana yakınma/seyir
  2) Güncel tedavi, dozlar, uyum, tedavi yanıtı ve yan etkiler (treatmentAndPlan alanları varsa eksiksiz koru)
  3) Güncel belirti kümeleri, işlevsellik, ek hastalık/tıbbi zemin, madde (ör. Nikotin+, Alkol-) ve aile öyküsü
  4) Güvenlik / koruyucu bağlar (işaretli bulgu varsa açıkça yaz; varsayılan suisidal/homisidal yok cümlelerini RDM içinde tek seferde ver, tekrarlama)
  5) RDM (${resolvedRdmMode === 'short' ? 'Kesitsel RDM: ... veya RDM: olağan.' : 'RDM: ... (tam 11 alanlı paragraf)'})
  6) ${
    hasClinicianPlan
      ? 'Plan: satırı — YALNIZCA hekimin girdiği treatmentAndPlan (ilaç değişikliği, tetkik/düzey, kontrol süresi, 8A eylemleri ve formülasyon/karar) bilgilerini eksiksiz aktar; yeni ilaç, doz, tetkik veya tanı UYDURMA.'
      : 'Hekim Plan / reçete / tetkik / kontrol bilgisi girmediği için Plan: satırı YAZMA ve kendi başına tedavi/plan UYDURMA.'
  }`
        : `AKTİF ÇIKTI BİÇİMİ: AKICI HBYS (resmi bölüm başlıklı yapı).
Bölümler (yalnızca düz metin başlıkları, markdown YOK):
ÖYKÜ VE YAKINMA
(Başvuru, takip bağlamı, güncel ilaç/uyum/yanıt, özbildirim belirtileri ve tıbbi/madde/aile öyküsü akıcı cümlelerle.)

RUHSAL DURUM MUAYENESİ
(${resolvedRdmMode === 'short' ? 'Kısa kesitsel RDM.' : 'Tam 11 alanlı düz yazı RDM.'})

GÜVENLİK VE KORUYUCU BAĞLAR
(clinicalSummary.hasSuicideConcern=false ise "Aktif ve pasif suisidal düşünce ve planı yok.", clinicalSummary.hasHomicideConcern=false ise "Aktif ve pasif homisidal düşünce ve planı yok." cümlesini koru; işaretli bulgu veya koruyucu bağ varsa ekle. ASLA "İntihar düşüncesi sorgulanmadı" yazma.)

${
  hasClinicianPlan
    ? `FORMÜLASYON VE PLAN
(Yalnızca hekimin girdiği treatmentAndPlan ilaç değişikliği, tetkik/düzey, kontrol planı, 8A eylemleri ve formülasyon/karar bilgisini koruyarak aktar; yeni tanı, ek ilaç, tetkik veya ek plan UYDURMA.)`
    : `(Hekim plan/karar metni girmediği için FORMÜLASYON VE PLAN bölümü YAZMA ve kendi başına değerlendirme/plan UYDURMA.)`
}`;

    const systemInstruction = `${baseInstruction}

---
AKTİF OTURUM ÇIKTI TALİMATI (DEĞİŞTİRİLEMEZ GÜVENLİK VE DOĞRULUK SINIRLARI):
${formatDirective}

${rdmDirective}

DEĞİŞTİRİLEMEZ KURALLAR:
1. Öykü, güncel tedavi ve plan bölümlerinde veride geçmeyen HİÇBİR belirti, ilaç, doz, tetkik, tanı veya plan uydurma.
2. "U" (Değerlendirilemedi) işaretli maddeleri gerekçesiyle belirt; asla var ya da yok sayma.
3. includeNegatives=${Boolean(includeNegatives)} ise "-" (yok) işaretlenmiş öykü maddelerini kısaca belirt; false ise yok işaretlerini yalnız güvenlik ve RDM için tut.
4. Hiçbir mnemonik/akronim, sayısal ölçek puanı veya "Düşük/Orta/Yüksek risk" etiketi kullanma (NICE NG225).
5. Markdown biçimlendirmesi (** veya ## veya madde işareti *) KULLANMA; doğrudan HBYS'ye yapıştırılabilir temiz düz metin döndür.`;

    try {
      const interaction = await createInteractionWithFallback(ai, MAIN_MODEL, DEFAULT_MODEL, {
        system_instruction: systemInstruction,
        input: `YAPILANDIRILMIŞ VERİ:\n${JSON.stringify(clinicalSummary)}\n\nMEVCUT DETERMİNİSTİK NOT REFERANSI:\n${String(
          deterministicNote || ''
        )}`,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      let noteText = extractInteractionText(interaction)
        .replace(/\*\*/g, '')
        .replace(/^#+\s*/gm, '')
        .trim();
      if (!noteText) {
        res.status(502).json({ error: 'AI not üretimi boş döndü. Deterministik not korunuyor.' });
        return;
      }

      // Defensive NICE NG225 post-check: strip prohibited risk-tier lines if any slipped through
      if (RISK_TIER_REGEX.test(noteText)) {
        noteText = noteText
          .split('\n')
          .filter((line) => !RISK_TIER_REGEX.test(line))
          .join('\n')
          .trim();
      }

      res.json({ note: noteText });
    } catch (err) {
      const { status, message } = formatApiError('polish', err);
      res.status(status).json({ error: message });
    }
  });

  // Global error handler — never logs req.body or patient text
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const isSyntax = err instanceof SyntaxError;
    console.error(`[API unhandled] status=${isSyntax ? 400 : 500}`);
    if (!res.headersSent) {
      res.status(isSyntax ? 400 : 500).json({
        error: isSyntax ? 'Geçersiz istek biçimi.' : 'Beklenmeyen bir sunucu hatası oluştu.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Poliklinik Görüşme Haritası server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Server failed to start:', err instanceof Error ? err.message : 'unknown');
  process.exit(1);
});
