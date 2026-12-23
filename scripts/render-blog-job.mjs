#!/usr/bin/env node
/**
 * PetCare84 & MaiMaiNho — Short Video 9:16 Production Render Runner
 *
 * Pipeline:
 * 1. Fetch real published article + media from WordPress REST API (`_embed`)
 * 2. Generate strict-grounded 4-scene Vietnamese storyboard + video captions via Gemini 2.5 Flash
 * 3. Synthesize scene voiceovers via 3-tier TTS: Gemini 2.5 Flash TTS -> Google Cloud TTS -> gTTS
 * 4. Download verified blog photos + synthesize copyright-safe brand ambient WAV bed
 * 5. Render 1080x1920 30fps H.264 MP4 + cover JPEG via Remotion CLI
 * 6. Upload temporary artifacts to Cloudflare R2 (`temp-social-videos/<brand>/...`)
 * 7. POST webhook callback to n8n Short Video Fan-out workflow (`X-Webhook-Secret`)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const RUNTIME_DIR = path.join(ROOT_DIR, "public", "runtime");
const OUT_DIR = path.join(ROOT_DIR, "out");

const FPS = 30;
const TRANSITION_FRAMES = 10;

const argv = process.argv.slice(2);
function getArg(flag) {
  const idx = argv.indexOf(flag);
  return idx >= 0 ? argv[idx + 1] : undefined;
}

const BRAND = (process.env.BRAND || getArg("--brand") || "").trim().toLowerCase();
const WP_POST_ID = (process.env.WP_POST_ID || getArg("--wp-post-id") || "").trim();
const JOB_ID = (process.env.JOB_ID || getArg("--job-id") || `job-${Date.now()}`).trim();
const TARGET_CHANNELS_RAW = (
  process.env.TARGET_CHANNELS ||
  getArg("--channels") ||
  "tiktok,youtube_shorts,instagram_reel,instagram_story,facebook_reel,facebook_story"
).trim();
const SKIP_UPLOAD = argv.includes("--skip-upload");
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const GOOGLE_CLOUD_TTS_API_KEY = (process.env.GOOGLE_CLOUD_TTS_API_KEY || "").trim();
const GITHUB_RUN_ID = (process.env.GITHUB_RUN_ID || "").trim() || null;
const GITHUB_SERVER_URL = (process.env.GITHUB_SERVER_URL || "https://github.com").trim();
const GITHUB_REPOSITORY = (process.env.GITHUB_REPOSITORY || "").trim();
const GITHUB_RUN_URL =
  GITHUB_REPOSITORY && GITHUB_RUN_ID
    ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`
    : null;

const BRAND_CONFIGS = {
  petcare84: {
    brand: "petcare84",
    compositionId: "PetCare84Short",
    brandName: "PetCare84",
    blogBaseUrl: "https://blog.petcare84.com",
    publicUrlDisplay: "blog.petcare84.com",
    brandTagline: "Cộng Đồng Pet Sitter & Chăm Sóc Thú Cưng Hàng Đầu Việt Nam",
    ctaBadge: "ĐỌC CẨM NANG ĐẦY ĐỦ TẠI",
    defaultHashtags: ["#PetCare84", "#ChamSocThuCung", "#PetSitterVietnam", "#ThuCung"],
    voiceName: "Aoede",
    ttsStyleInstruction:
      "Đọc tự nhiên bằng giọng nữ tiếng Việt ấm áp, thân thiện, nhịp nhanh vừa phải cuốn hút kiểu video ngắn chăm sóc thú cưng, không ngắt nghỉ dài",
    directorRole:
      "Bạn là Giám đốc Nội dung Video Ngắn của PetCare84 (blog.petcare84.com) — cộng đồng chăm sóc thú cưng & Pet Sitter uy tín hàng đầu Việt Nam. Văn phong ấm áp, thực tế, dễ hiểu, giàu giá trị cho người nuôi chó mèo.",
    outroNarration: "Đọc hướng dẫn đầy đủ tại blog chấm petcare84 chấm com.",
    outroSubtitle: "Đọc hướng dẫn đầy đủ tại blog.petcare84.com.",
    webhookUrlEnv: "N8N_PETCARE84_VIDEO_WEBHOOK_URL",
    webhookSecretEnv: "N8N_PETCARE84_VIDEO_WEBHOOK_SECRET",
  },
  maimainho: {
    brand: "maimainho",
    compositionId: "MaiMaiNhoShort",
    brandName: "Mãi Mãi Nhớ",
    blogBaseUrl: "https://blog.maimainho.com",
    publicUrlDisplay: "blog.maimainho.com",
    brandTagline: "Không Gian Tưởng Niệm Trang Trọng & Lưu Giữ Ký Ức Yêu Thương",
    ctaBadge: "ĐỌC TRỌN VẸN BÀI VIẾT TẠI",
    defaultHashtags: ["#MaiMaiNho", "#LuuGiuKyUc", "#TrangTuongNiem", "#VanHoaViet"],
    voiceName: "Kore",
    ttsStyleInstruction:
      "Đọc bằng giọng tiếng Việt trầm ấm, nhẹ nhàng, trang trọng và truyền cảm, tốc độ vừa phải tự nhiên, không vội vàng và không ngắt nghỉ quá dài",
    directorRole:
      "Bạn là Biên tập viên Video Ngắn của Mãi Mãi Nhớ (blog.maimainho.com) — nền tảng lưu giữ ký ức và không gian tưởng niệm trang trọng, nhân văn tại Việt Nam. Văn phong sâu lắng, tôn trọng, chân thành, tuyệt đối không giật gân hay cợt nhả.",
    outroNarration: "Đọc trọn vẹn câu chuyện tại blog chấm mãi mãi nhớ chấm com.",
    outroSubtitle: "Đọc trọn vẹn bài viết tại blog.maimainho.com.",
    webhookUrlEnv: "N8N_MAIMAINHO_VIDEO_WEBHOOK_URL",
    webhookSecretEnv: "N8N_MAIMAINHO_VIDEO_WEBHOOK_SECRET",
  },
};

const StoryboardSceneSchema = z.object({
  sceneNumber: z.number().int().min(1).max(4),
  layout: z.enum(["hook", "insight", "takeaway", "split", "outro"]),
  tag: z.string().min(1).max(48),
  headline: z.string().min(1).max(85),
  subheadline: z.string().max(110).default(""),
  narrationVi: z.string().min(6).max(175),
  factHighlight: z.string().max(52).nullable().optional(),
  bulletPoints: z.array(z.string().max(72)).max(3).optional(),
  imageIndex: z.number().int().min(0).default(0),
  secondaryImageIndex: z.number().int().min(0).nullable().optional(),
  motion: z.enum(["zoom-in", "zoom-out", "pan-left", "pan-right"]).default("zoom-in"),
});

const StoryboardSchema = z.object({
  hookTitle: z.string().min(1).max(90),
  categoryLabel: z.string().min(1).max(80),
  scenes: z.array(StoryboardSceneSchema).min(3).max(4),
  captions: z.object({
    tiktok: z.string().min(1).max(2000),
    youtubeTitle: z.string().min(1).max(98),
    youtubeDescription: z.string().min(1).max(4500),
    instagramReel: z.string().min(1).max(2100),
    facebookReel: z.string().min(1).max(2100),
  }),
});

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
const VI_DIACRITIC_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

// Unmistakable unaccented Vietnamese words/phrases that never appear in proper accented Vietnamese prose or English.
const UNACCENTED_VI_PHRASES_RE =
  /(?<![\p{L}])(?:bi quyet|cam nang|huong dan|toan dien|thu cung|cho meo|cham soc|tim nha|ha noi|bai viet|chi tiet|day du|doc ngay|doc bai|xem chi|giup ban|cua ban|cho nguoi|nguoi nuoi|chu nuoi|dia diem|dia chi|kham pha|hanh trinh|tuong nho|chua lanh|mat mat|tinh yeu|khong con|khong the|khong nen|can biet|nhung dieu|nhung loi|tai ha|ve nha|meo nay|cac meo|danh cho|duoc to|ung y|luu giu|ky uc|noi dau|gia dinh|suc khoe|benh da|ve ran|nguoi ban|bon chan|cach chon|tieu chi)(?![\p{L}])/iu;

const UNACCENTED_VI_WORDS_RE =
  /(?<![\p{L}])(?:khong|nguoi|duoc|huong|toan|dien|quyet|tiet|viet|nuoi|nhat|nhieu|thuong|khac|dieu|viec|chuyen|kham|tuong|biet|thieu|hieu|chon|cach|diem|luu|giu|tron|kien|thuc|khuyen|truoc|duong|phuong|chuong|truong|guong|luong|suong|buoc|nuoc|cuoc|thoi|gioi|tieng|camm)(?![\p{L}])/giu;

const ALLOWED_ASCII_TERMS = new Set([
  "pet", "friendly", "housing", "hanoi", "vietnam", "sitter", "sitters", "expat", "expats",
  "spa", "shorts", "blog", "link", "bio", "petcare84", "maimainho", "qr", "code", "online",
  "service", "services", "guide", "tips", "top", "review", "hotline", "website", "app",
  "facebook", "instagram", "tiktok", "youtube", "threads", "linkedin", "pinterest", "boss",
  "sen", "dog", "cat", "hotel", "cafe", "park", "clinic", "vet", "grooming", "boarding",
  "check", "in", "list", "checklist", "full", "free", "vip", "pro", "com", "vn", "vs",
  "hcm", "tphcm", "tp", "ai", "seo", "love", "that", "lasts", "forever",
]);

function checkVietnameseDiacritics(text, { minWords = 5 } = {}) {
  if (!text || !String(text).trim()) return { ok: true, reason: null };
  // Strip URLs, hashtags, and brand domains before evaluating Vietnamese prose
  const stripped = String(text)
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\bblog\.(?:petcare84|maimainho)\.com\b/gi, " ")
    .replace(/#[\p{L}\p{N}_-]+/gu, " ")
    .replace(/[0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!stripped) return { ok: true, reason: null };

  const phraseMatch = stripped.match(UNACCENTED_VI_PHRASES_RE);
  if (phraseMatch) {
    return { ok: false, reason: `unaccented phrase "${phraseMatch[0]}"` };
  }

  const badWords = stripped.match(UNACCENTED_VI_WORDS_RE) || [];
  if (badWords.length >= 2) {
    return { ok: false, reason: `unaccented words (${badWords.slice(0, 4).join(", ")})` };
  }

  const tokens = (stripped.match(/[\p{L}]+/gu) || []).filter(
    (w) => w.length >= 2 && !ALLOWED_ASCII_TERMS.has(w.toLowerCase())
  );
  if (tokens.length >= minWords) {
    const accentedCount = tokens.filter((w) => VI_DIACRITIC_RE.test(w)).length;
    const ratio = accentedCount / tokens.length;
    if (ratio < 0.2) {
      return {
        ok: false,
        reason: `low Vietnamese diacritic ratio (${accentedCount}/${tokens.length} = ${Math.round(ratio * 100)}%)`,
      };
    }
  }

  return { ok: true, reason: null };
}

function auditStoryboardDiacritics(sb) {
  const issues = [];
  const check = (field, val, opts) => {
    const r = checkVietnameseDiacritics(val, opts);
    if (!r.ok) issues.push({ field, reason: r.reason, sample: String(val || "").slice(0, 90) });
  };

  check("hookTitle", sb.hookTitle, { minWords: 4 });
  check("categoryLabel", sb.categoryLabel, { minWords: 4 });
  for (let i = 0; i < (sb.scenes || []).length; i++) {
    const s = sb.scenes[i];
    const p = `scenes[${i}]`;
    check(`${p}.tag`, s.tag, { minWords: 4 });
    check(`${p}.headline`, s.headline, { minWords: 4 });
    check(`${p}.subheadline`, s.subheadline, { minWords: 4 });
    check(`${p}.narrationVi`, s.narrationVi, { minWords: 4 });
    if (s.factHighlight) check(`${p}.factHighlight`, s.factHighlight, { minWords: 4 });
    for (let j = 0; j < (s.bulletPoints || []).length; j++) {
      check(`${p}.bulletPoints[${j}]`, s.bulletPoints[j], { minWords: 4 });
    }
  }
  if (sb.captions) {
    check("captions.tiktok", sb.captions.tiktok, { minWords: 5 });
    check("captions.youtubeTitle", sb.captions.youtubeTitle, { minWords: 4 });
    check("captions.youtubeDescription", sb.captions.youtubeDescription, { minWords: 5 });
    check("captions.instagramReel", sb.captions.instagramReel, { minWords: 5 });
    check("captions.facebookReel", sb.captions.facebookReel, { minWords: 5 });
  }
  return issues;
}

function patchFailedFieldsWithFallback(sb, fallback, issues) {
  const failed = new Set(issues.map((x) => x.field));
  if (failed.has("hookTitle")) sb.hookTitle = fallback.hookTitle;
  if (failed.has("categoryLabel")) sb.categoryLabel = fallback.categoryLabel;
  for (let i = 0; i < sb.scenes.length; i++) {
    const fb = fallback.scenes[i] || fallback.scenes[0];
    const s = sb.scenes[i];
    const p = `scenes[${i}]`;
    if (failed.has(`${p}.tag`)) s.tag = fb.tag;
    if (failed.has(`${p}.headline`)) s.headline = fb.headline;
    if (failed.has(`${p}.subheadline`)) s.subheadline = fb.subheadline;
    if (failed.has(`${p}.narrationVi`)) s.narrationVi = fb.narrationVi;
    if (failed.has(`${p}.factHighlight`)) s.factHighlight = fb.factHighlight ?? null;
    if ((s.bulletPoints || []).some((_, j) => failed.has(`${p}.bulletPoints[${j}]`))) {
      s.bulletPoints = fb.bulletPoints || [];
    }
  }
  for (const key of ["tiktok", "youtubeTitle", "youtubeDescription", "instagramReel", "facebookReel"]) {
    if (failed.has(`captions.${key}`)) {
      sb.captions[key] = fallback.captions[key];
    }
  }
  return sb;
}

function decodeHtmlEntities(str) {
  if (!str) return "";
  return String(str)
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&hellip;/g, "...");
}

function stripHtml(html) {
  return decodeHtmlEntities(String(html || ""))
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/(p|h1|h2|h3|h4|li|br|div)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function cleanText(str, maxLen = 400) {
  if (!str) return "";
  return decodeHtmlEntities(String(str))
    .replace(EMOJI_RE, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function cleanMultilineText(str, maxLen = 2000) {
  if (!str) return "";
  return decodeHtmlEntities(String(str))
    .replace(EMOJI_RE, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxLen);
}

function splitSentences(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 18);
}

// ─── Step 1: Fetch Real WordPress Post (or use verified inline payload from n8n) ─
async function fetchWordPressPost(brandCfg, wpPostId) {
  const inlineB64 = String(process.env.POST_PAYLOAD_B64 || "").trim();
  if (inlineB64) {
    const parsed = JSON.parse(Buffer.from(inlineB64, "base64").toString("utf8"));
    const title = cleanText(stripHtml(parsed.title || ""), 160);
    const plainContent = stripHtml(parsed.plainContent || parsed.content || "");
    const excerpt = cleanText(stripHtml(parsed.excerpt || ""), 280);
    const headings = Array.isArray(parsed.headings)
      ? parsed.headings.map((h) => cleanText(stripHtml(h), 90)).filter((h) => h.length >= 6)
      : [];
    const imageUrls = (Array.isArray(parsed.imageUrls) ? parsed.imageUrls : [])
      .filter((u) => typeof u === "string" && /^https?:\/\//i.test(u));
    const categories = (Array.isArray(parsed.categories) ? parsed.categories : [])
      .map((c) => cleanText(String(c || ""), 48))
      .filter(Boolean);
    if (title && parsed.link) {
      return {
        wpPostId: String(parsed.wpPostId || wpPostId),
        slug: String(parsed.slug || `post-${wpPostId}`),
        link: String(parsed.link),
        title,
        excerpt,
        plainContent,
        headings: headings.slice(0, 8),
        categories: categories.length ? categories : [brandCfg.brandName],
        imageUrls: imageUrls.slice(0, 6),
      };
    }
  }

  const url = `${brandCfg.blogBaseUrl}/wp-json/wp/v2/posts/${encodeURIComponent(wpPostId)}?_embed`;
  const wpHeaders = { "User-Agent": "BlogShortVideoRenderer/1.0", Accept: "application/json" };
  if (process.env.WP_RENDERER_AUTH_KEY) {
    wpHeaders["X-Renderer-Auth"] = process.env.WP_RENDERER_AUTH_KEY;
  }
  const res = await fetch(url, { headers: wpHeaders });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`WordPress REST API HTTP ${res.status}: ${body.slice(0, 280)}`);
  }
  const post = await res.json();
  if (!post?.id || !post?.link) {
    throw new Error("Invalid WordPress post JSON payload");
  }

  const title = cleanText(stripHtml(post.title?.rendered || ""), 160);
  const plainContent = stripHtml(post.content?.rendered || "");
  const excerpt = cleanText(stripHtml(post.excerpt?.rendered || ""), 280);
  const categories = (post._embedded?.["wp:term"]?.[0] || [])
    .map((t) => cleanText(t?.name || "", 48))
    .filter(Boolean);

  // Extract headings (h2/h3) for accurate key points
  const headings = [];
  const headingRe = /<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi;
  let hm;
  while ((hm = headingRe.exec(post.content?.rendered || "")) !== null) {
    const h = cleanText(stripHtml(hm[1]), 90);
    if (h.length >= 6) headings.push(h);
  }

  // Collect real images: featured media first + any inline images in post body
  const imageUrls = [];
  const featured = post._embedded?.["wp:featuredmedia"]?.[0]?.source_url;
  if (featured && /^https?:\/\//i.test(featured)) {
    imageUrls.push(featured);
  }
  const imgRe = /<img[^>]+src=["']([^"']+)["']/gi;
  let im;
  while ((im = imgRe.exec(post.content?.rendered || "")) !== null) {
    const src = im[1];
    if (/^https?:\/\//i.test(src) && !imageUrls.includes(src)) {
      imageUrls.push(src);
    }
  }

  return {
    wpPostId: String(post.id),
    slug: String(post.slug || `post-${post.id}`),
    link: String(post.link),
    title,
    excerpt,
    plainContent,
    headings: headings.slice(0, 8),
    categories: categories.length ? categories : [brandCfg.brandName],
    imageUrls: imageUrls.slice(0, 6),
  };
}

// ─── Step 2: Gemini 2.5 Flash Strict-Grounded Storyboard ──────────────────────
function buildDeterministicStoryboard(brandCfg, post) {
  const sentences = splitSentences(post.plainContent);
  const primaryCat = (post.categories[0] || brandCfg.brandName).toUpperCase();
  const hashtagsLine = brandCfg.defaultHashtags.join(" ");
  const photoCount = Math.max(1, post.imageUrls.length);
  const pick = (i) => i % photoCount;

  const bullets = (post.headings.length ? post.headings : sentences.slice(1, 4))
    .slice(0, 3)
    .map((x) => cleanText(x, 66));

  return {
    hookTitle: cleanText(post.title, 85),
    categoryLabel: `${primaryCat} • ${brandCfg.brandName.toUpperCase()}`.slice(0, 76),
    scenes: [
      {
        sceneNumber: 1,
        layout: "hook",
        tag: primaryCat.slice(0, 40),
        headline: cleanText(post.title, 76),
        subheadline: cleanText(post.excerpt || brandCfg.brandTagline, 96),
        narrationVi: cleanText(sentences[0] || post.title, 125),
        factHighlight: null,
        imageIndex: pick(0),
        motion: "zoom-in",
      },
      {
        sceneNumber: 2,
        layout: "insight",
        tag: "ĐIỂM QUAN TRỌNG",
        headline: cleanText(post.headings[0] || post.title, 76),
        subheadline: cleanText(sentences[1] || post.excerpt, 100),
        narrationVi: cleanText(sentences[1] || sentences[0] || post.title, 125),
        factHighlight: cleanText(post.categories[0] || brandCfg.brandName, 36),
        imageIndex: pick(1),
        motion: "pan-left",
      },
      {
        sceneNumber: 3,
        layout: "takeaway",
        tag: "TÓM TẮT GIÁ TRỊ",
        headline: cleanText(post.headings[1] || "Những điều cần ghi nhớ", 72),
        subheadline: "",
        narrationVi: cleanText(sentences[2] || sentences[1] || post.title, 125),
        bulletPoints: bullets,
        imageIndex: pick(2),
        secondaryImageIndex: pick(0),
        motion: "pan-right",
      },
      {
        sceneNumber: 4,
        layout: "outro",
        tag: brandCfg.brandName.toUpperCase(),
        headline: cleanText(post.title, 76),
        subheadline: brandCfg.brandTagline,
        narrationVi: brandCfg.outroSubtitle,
        imageIndex: pick(0),
        motion: "zoom-out",
      },
    ],
    captions: {
      tiktok: cleanMultilineText(`${post.title}\n\n${post.excerpt || sentences[0] || ""}\n\n${brandCfg.publicUrlDisplay}\n${hashtagsLine}`, 1900),
      youtubeTitle: cleanText(`${post.title} #Shorts`, 96),
      youtubeDescription: cleanMultilineText(
        `${post.title}\n\n${post.excerpt || sentences[0] || ""}\n\nĐọc bài viết đầy đủ tại: ${post.link}\n\n#Shorts ${hashtagsLine}`,
        4200
      ),
      instagramReel: cleanMultilineText(
        `${post.title}\n\n${post.excerpt || sentences[0] || ""}\n\nĐọc bài viết đầy đủ tại ${brandCfg.publicUrlDisplay} (link in bio).\n\n${hashtagsLine}`,
        2000
      ),
      facebookReel: cleanMultilineText(
        `${post.title}\n\n${post.excerpt || sentences[0] || ""}\n\nĐọc chi tiết tại: ${post.link}\n\n${hashtagsLine}`,
        2000
      ),
    },
  };
}

async function generateGroundedStoryboard(brandCfg, post) {
  const deterministicFallback = buildDeterministicStoryboard(brandCfg, post);
  if (!GEMINI_API_KEY) {
    console.log("[Director] GEMINI_API_KEY not set — using deterministic grounded storyboard.");
    return deterministicFallback;
  }

  const systemInstruction =
    "Bạn là biên tập viên tiếng Việt chuyên nghiệp. QUY TẮC BẮT BUỘC SỐ 1: MỌI nội dung tiếng Việt trong JSON (hookTitle, categoryLabel, tag, headline, subheadline, narrationVi, factHighlight, bulletPoints và toàn bộ lời dẫn trong captions) PHẢI viết 100% tiếng Việt CÓ DẤU ĐẦY ĐỦ, chuẩn chính tả Unicode UTF-8. TUYỆT ĐỐI KHÔNG BAO GIỜ viết tiếng Việt không dấu (ví dụ SAI: 'Bi quyet tim nha cho thu cung tai Ha Noi', ĐÚNG: 'Bí quyết tìm nhà cho thú cưng tại Hà Nội'). Chỉ duy nhất phần #Hashtag và các từ tiếng Anh gốc (như Pet Friendly, Pet Sitter, Expat) mới không dấu.";

  const basePrompt = `${brandCfg.directorRole}

Hãy tạo kịch bản video dọc 9:16 gồm ĐÚNG 4 CẢNH (tổng thời lượng 25–34 giây, chặt chẽ, cuốn hút) ở định dạng STRICT JSON dựa 100% vào bài blog WordPress thật dưới đây.

QUY TẮC BẮT BUỘC:
1. TIẾNG VIỆT CÓ DẤU ĐẦY ĐỦ 100% (QUAN TRỌNG NHẤT):
   - Toàn bộ hookTitle, categoryLabel, tag, headline, subheadline, narrationVi, factHighlight, bulletPoints và phần văn bản mô tả trong tất cả captions (tiktok, youtubeTitle, youtubeDescription, instagramReel, facebookReel) PHẢI viết bằng tiếng Việt CÓ DẤU ĐẦY ĐỦ, đúng chính tả, không sai ký tự (tuyệt đối không viết 'Bi quyet', 'Huong dan', 'Cam nang', 'Thu cung', 'Ha Noi', 'Doc ngay'... không dấu).
   - Kể cả khi tiêu đề bài gốc có từ tiếng Anh (như "Pet Friendly Hanoi"), phần tiếng Việt đi kèm vẫn PHẢI có dấu đầy đủ 100%.
   - Chỉ các #Hashtag (ví dụ ${brandCfg.defaultHashtags.join(", ")}) mới viết liền không dấu, đúng chính tả.
2. STRICT GROUNDING: Tuyệt đối KHÔNG bịa số liệu, giá tiền, địa chỉ hay sự kiện không có trong nội dung bài blog nguồn.
3. KHÔNG EMOJI: Tuyệt đối không dùng bất kỳ emoji nào trong headline, tag, narrationVi hay captions.
4. LỜI THOẠI NGẮN GỌN, CHẮC NHỊP (ĐỂ VIDEO DƯỚI 35 GIÂY):
   - Đúng 4 cảnh:
     - Cảnh 1 (layout="hook"): Hook mở đầu gây chú ý ngay trong 2 giây đầu. narrationVi 14–22 từ tiếng Việt có dấu đầy đủ (1 câu rõ ràng, tối đa 130 ký tự).
     - Cảnh 2 (layout="insight"): Ý đắt giá/thông tin quan trọng nhất từ bài viết, kèm factHighlight ngắn gọn (2–5 chữ tiếng Việt có dấu) nếu có. narrationVi 14–22 từ tiếng Việt có dấu đầy đủ (tối đa 130 ký tự).
     - Cảnh 3 (layout="takeaway"): 3 gạch đầu dòng ngắn gọn (bulletPoints, mỗi dòng <= 52 ký tự, tiếng Việt có dấu đầy đủ) tóm tắt lời khuyên/giá trị cốt lõi từ bài viết. narrationVi 14–22 từ tiếng Việt có dấu đầy đủ (tối đa 130 ký tự).
     - Cảnh 4 (layout="outro"): Lời kết ngắn gọn mời đọc bài đầy đủ. narrationVi phải là: "${brandCfg.outroSubtitle}"
5. CHỈ SỐ ẢNH: imageIndex và secondaryImageIndex nằm trong khoảng 0 đến ${Math.max(0, post.imageUrls.length - 1)}.
6. CAPTIONS CHUẨN TỪNG KÊNH (PHẢI VIẾT TIẾNG VIỆT CÓ DẤU ĐẦY ĐỦ):
   - tiktok: Tóm tắt cuốn hút bằng tiếng Việt có dấu + ${brandCfg.publicUrlDisplay} + 4-5 hashtags không lỗi chính tả (có ${brandCfg.defaultHashtags[0]}).
   - youtubeTitle: Dưới 94 ký tự, tiếng Việt có dấu đầy đủ, kết thúc bằng #Shorts.
   - youtubeDescription: Tóm tắt giá trị bằng tiếng Việt có dấu + link bài viết thật (${post.link}) + #Shorts + hashtags.
   - instagramReel: Tóm tắt giá trị bằng tiếng Việt có dấu + lời mời đọc tại link bio (${brandCfg.publicUrlDisplay}, không đặt URL dài) + hashtags.
   - facebookReel: Tóm tắt giá trị bằng tiếng Việt có dấu + link bài viết thật (${post.link}) + hashtags.

DỮ LIỆU BÀI BLOG THẬT:
${JSON.stringify(
    {
      brand: brandCfg.brandName,
      title: post.title,
      link: post.link,
      categories: post.categories,
      headings: post.headings,
      excerpt: post.excerpt,
      contentPreview: post.plainContent.slice(0, 3200),
      imageCount: post.imageUrls.length,
    },
    null,
    2
  )}

Chỉ trả về JSON hợp lệ đúng schema:
{
  "hookTitle": "Tiêu đề tiếng Việt có dấu đầy đủ",
  "categoryLabel": "CHUYÊN MỤC CÓ DẤU • TÊN THƯƠNG HIỆU",
  "scenes": [
    {
      "sceneNumber": 1,
      "layout": "hook|insight|takeaway|outro",
      "tag": "TAG NGẮN IN HOA CÓ DẤU",
      "headline": "Tiêu đề ngắn sắc nét có dấu (<= 75 ký tự)",
      "subheadline": "Phụ đề ngắn có dấu (<= 95 ký tự)",
      "narrationVi": "Câu thoại tiếng Việt có dấu đầy đủ tự nhiên",
      "factHighlight": "Điểm nhấn 2-5 chữ có dấu hoặc null",
      "bulletPoints": ["Ý 1 có dấu", "Ý 2 có dấu", "Ý 3 có dấu"],
      "imageIndex": 0,
      "secondaryImageIndex": 0,
      "motion": "zoom-in|zoom-out|pan-left|pan-right"
    }
  ],
  "captions": {
    "tiktok": "Nội dung tiếng Việt có dấu... ${brandCfg.publicUrlDisplay} ${brandCfg.defaultHashtags.slice(0, 3).join(" ")}",
    "youtubeTitle": "Tiêu đề tiếng Việt có dấu #Shorts",
    "youtubeDescription": "Mô tả tiếng Việt có dấu... ${post.link} #Shorts ${brandCfg.defaultHashtags.slice(0, 3).join(" ")}",
    "instagramReel": "Mô tả tiếng Việt có dấu... ${brandCfg.publicUrlDisplay} ${brandCfg.defaultHashtags.slice(0, 3).join(" ")}",
    "facebookReel": "Mô tả tiếng Việt có dấu... ${post.link} ${brandCfg.defaultHashtags.slice(0, 3).join(" ")}"
  }
}`;

  const normalizeStoryboard = (rawParsed) => {
    const parsed = StoryboardSchema.parse(rawParsed);
    parsed.hookTitle = cleanText(parsed.hookTitle, 88);
    parsed.categoryLabel = cleanText(parsed.categoryLabel, 78);
    parsed.scenes = parsed.scenes.slice(0, 4).map((s, idx) => ({
      ...s,
      sceneNumber: idx + 1,
      layout: idx === 0 ? "hook" : idx === 1 ? "insight" : idx === 2 ? "takeaway" : "outro",
      tag: cleanText(s.tag, 44),
      headline: cleanText(s.headline, 82),
      subheadline: cleanText(s.subheadline || "", 105),
      narrationVi: idx === 3 ? brandCfg.outroSubtitle : cleanText(s.narrationVi, 168),
      factHighlight: s.factHighlight ? cleanText(s.factHighlight, 48) : null,
      bulletPoints: (s.bulletPoints || []).map((b) => cleanText(b, 68)).filter(Boolean).slice(0, 3),
    }));
    parsed.captions = {
      tiktok: cleanMultilineText(parsed.captions.tiktok, 2000),
      youtubeTitle: cleanText(
        parsed.captions.youtubeTitle.includes("#Shorts")
          ? parsed.captions.youtubeTitle
          : `${parsed.captions.youtubeTitle.slice(0, 86)} #Shorts`,
        98
      ),
      youtubeDescription: cleanMultilineText(parsed.captions.youtubeDescription, 4500),
      instagramReel: cleanMultilineText(parsed.captions.instagramReel, 2100),
      facebookReel: cleanMultilineText(parsed.captions.facebookReel, 2100),
    };
    return parsed;
  };

  const callGeminiJson = async (promptText) => {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: "application/json",
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`Gemini 2.5 Flash HTTP ${res.status}: ${(await res.text()).slice(0, 240)}`);
    }
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini returned empty response");
    return normalizeStoryboard(JSON.parse(text));
  };

  try {
    let parsed = await callGeminiJson(basePrompt);
    let issues = auditStoryboardDiacritics(parsed);

    for (let attempt = 2; attempt <= 3 && issues.length > 0; attempt++) {
      console.warn(
        `[Director] Diacritics audit found ${issues.length} unaccented field(s): ${issues.map((i) => `${i.field} (${i.reason})`).join("; ")} — repairing (attempt ${attempt}/3)...`
      );
      const repairPrompt = `Bản JSON trước bị LỖI NGHIÊM TRỌNG: viết tiếng Việt KHÔNG DẤU ở các trường sau:
${issues.map((i) => `- ${i.field}: ${i.reason} ("${i.sample}")`).join("\n")}

Hãy sửa lại TOÀN BỘ JSON dưới đây để 100% nội dung tiếng Việt đều CÓ DẤU ĐẦY ĐỦ chuẩn chính tả Unicode UTF-8 (giữ nguyên cấu trúc JSON, giữ nguyên URL thật và chỉ giữ không dấu ở phần #Hashtag / từ tiếng Anh gốc).

JSON CẦN SỬA:
${JSON.stringify(parsed, null, 2)}`;
      parsed = await callGeminiJson(repairPrompt);
      issues = auditStoryboardDiacritics(parsed);
    }

    if (issues.length > 0) {
      console.warn(
        `[Director] ${issues.length} field(s) still failed diacritics audit after repair — replacing with verified accented WordPress text: ${issues.map((i) => i.field).join(", ")}`
      );
      parsed = patchFailedFieldsWithFallback(parsed, deterministicFallback, issues);
    } else {
      console.log(`[Director] Diacritics audit PASSED (0 unaccented fields).`);
    }

    console.log(
      `[Director] Generated grounded storyboard via Gemini 2.5 Flash (${brandCfg.brandName}) | hook="${parsed.hookTitle}" | ytTitle="${parsed.captions.youtubeTitle}"`
    );
    return parsed;
  } catch (err) {
    console.warn("[Director] Gemini failed, using deterministic fallback:", err instanceof Error ? err.message : String(err));
    return deterministicFallback;
  }
}

// ─── Step 3: 3-Tier TTS (Gemini TTS -> Google Cloud TTS -> gTTS) ──────────────
function wrapPcmAsWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

function parseWavDurationSec(wavBuffer) {
  if (wavBuffer.length < 44) return 4.5;
  const sampleRate = wavBuffer.readUInt32LE(24) || 24000;
  const byteRate = wavBuffer.readUInt32LE(28) || sampleRate * 2;
  return Math.max(1.5, (wavBuffer.length - 44) / byteRate);
}

function trimPcmSilence(pcmBuffer, sampleRate = 24000, threshold = 260, padMs = 95) {
  const totalSamples = Math.floor(pcmBuffer.length / 2);
  if (totalSamples < sampleRate * 0.4) return pcmBuffer;
  let first = 0;
  while (first < totalSamples && Math.abs(pcmBuffer.readInt16LE(first * 2)) < threshold) first++;
  let last = totalSamples - 1;
  while (last > first && Math.abs(pcmBuffer.readInt16LE(last * 2)) < threshold) last--;
  if (last <= first) return pcmBuffer;
  const padSamples = Math.round((padMs / 1000) * sampleRate);
  const start = Math.max(0, first - padSamples);
  const end = Math.min(totalSamples, last + padSamples + 1);
  return pcmBuffer.subarray(start * 2, end * 2);
}

function probeAudioDurationSec(filePath) {
  if (filePath.endsWith(".wav")) return parseWavDurationSec(fs.readFileSync(filePath));
  const probe = spawnSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath,
  ]);
  if (probe.status === 0) {
    const val = Number(String(probe.stdout).trim());
    if (Number.isFinite(val) && val > 0.5) return val;
  }
  return Math.max(3.5, fs.statSync(filePath).size / 4200);
}

async function synthesizeWithGeminiTts(text, brandCfg, outBasePath) {
  if (!GEMINI_API_KEY) return null;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const instruction = `${brandCfg.ttsStyleInstruction}: ${text}`;
  let lastErr = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(75_000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: instruction }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: brandCfg.voiceName } },
            },
          },
        }),
      });
      if (!res.ok) throw new Error(`Gemini TTS HTTP ${res.status}: ${(await res.text()).slice(0, 180)}`);
      const json = await res.json();
      const inline = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inline?.data) throw new Error("Gemini TTS returned empty audio");
      const raw = Buffer.from(inline.data, "base64");
      const mime = String(inline.mimeType || "audio/L16;rate=24000");
      const rateMatch = mime.match(/rate=(\d+)/i);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      const pcm = mime.includes("wav") && raw.length > 44 ? raw.subarray(44) : raw;
      const wav = wrapPcmAsWav(trimPcmSilence(pcm, sampleRate), sampleRate, 1, 16);
      const filePath = `${outBasePath}.wav`;
      fs.writeFileSync(filePath, wav);
      return { filePath, durationSec: parseWavDurationSec(wav), provider: "gemini-2.5-flash-tts" };
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        console.warn(`[TTS] Gemini TTS attempt ${attempt} failed, retrying...`);
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }
  throw lastErr;
}

async function synthesizeWithGoogleCloudTts(text, brandCfg, outBasePath) {
  if (!GOOGLE_CLOUD_TTS_API_KEY) return null;
  const endpoint = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(GOOGLE_CLOUD_TTS_API_KEY)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(75_000),
    body: JSON.stringify({
      input: { text },
      voice: {
        languageCode: "vi-VN",
        name: brandCfg.brand === "maimainho" ? "vi-VN-Wavenet-C" : "vi-VN-Wavenet-A",
      },
      audioConfig: {
        audioEncoding: "LINEAR16",
        sampleRateHertz: 24000,
        speakingRate: brandCfg.brand === "maimainho" ? 0.98 : 1.08,
      },
    }),
  });
  if (!res.ok) throw new Error(`Google Cloud TTS HTTP ${res.status}`);
  const json = await res.json();
  if (!json?.audioContent) throw new Error("Google Cloud TTS empty audioContent");
  const wav = Buffer.from(json.audioContent, "base64");
  const filePath = `${outBasePath}.wav`;
  fs.writeFileSync(filePath, wav);
  return { filePath, durationSec: parseWavDurationSec(wav), provider: "google-cloud-tts" };
}

function synthesizeWithGtts(text, outBasePath) {
  const filePath = `${outBasePath}.mp3`;
  const pyCode = "import sys; from gtts import gTTS; gTTS(text=sys.argv[1], lang='vi', slow=False).save(sys.argv[2])";
  const res = spawnSync("python3", ["-c", pyCode, text, filePath], { encoding: "utf8" });
  if (res.status !== 0 || !fs.existsSync(filePath)) {
    throw new Error(`gTTS failed: ${(res.stderr || "").slice(0, 180)}`);
  }
  return { filePath, durationSec: probeAudioDurationSec(filePath), provider: "gtts-fallback" };
}

function synthesizeSilentFallback(text, outBasePath) {
  const words = text.split(/\s+/).filter(Boolean).length;
  const durationSec = Math.min(8.5, Math.max(4.5, words / 2.6));
  const sampleRate = 24000;
  const wav = wrapPcmAsWav(Buffer.alloc(Math.round(durationSec * sampleRate) * 2), sampleRate, 1, 16);
  const filePath = `${outBasePath}.wav`;
  fs.writeFileSync(filePath, wav);
  return { filePath, durationSec, provider: "silent-fallback" };
}

async function synthesizeSceneVoiceover(text, brandCfg, outBasePath) {
  const spoken = text.replace(/blog\.petcare84\.com/gi, "blog chấm petcare84 chấm com").replace(/blog\.maimainho\.com/gi, "blog chấm mãi mãi nhớ chấm com");
  for (const run of [
    () => synthesizeWithGeminiTts(spoken, brandCfg, outBasePath),
    () => synthesizeWithGoogleCloudTts(spoken, brandCfg, outBasePath),
    () => Promise.resolve(synthesizeWithGtts(spoken, outBasePath)),
  ]) {
    try {
      const r = await run();
      if (r) return r;
    } catch (err) {
      console.warn("[TTS] Provider fallback:", err instanceof Error ? err.message : String(err));
    }
  }
  return synthesizeSilentFallback(spoken, outBasePath);
}

// ─── Step 4: Download Verified Media & Brand Ambient Audio ────────────────────
async function downloadImages(imageUrls) {
  const saved = [];
  for (let i = 0; i < imageUrls.length; i++) {
    const url = imageUrls[i];
    try {
      const imgHeaders = { "User-Agent": "BlogShortVideoRenderer/1.0" };
      if (process.env.WP_RENDERER_AUTH_KEY) {
        imgHeaders["X-Renderer-Auth"] = process.env.WP_RENDERER_AUTH_KEY;
      }
      const res = await fetch(url, { headers: imgHeaders });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1024) continue;
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      const ext = ct.includes("png") ? "png" : ct.includes("webp") ? "webp" : "jpg";
      const relPath = `runtime/photo-${i}.${ext}`;
      fs.writeFileSync(path.join(ROOT_DIR, "public", relPath), buf);
      saved.push(relPath);
    } catch (err) {
      console.warn(`[Media] Download failed (${url}):`, err instanceof Error ? err.message : String(err));
    }
  }
  return saved;
}

function generateBrandAmbientWav(outPath, brand, durationSec = 42) {
  const sampleRate = 22050;
  const totalSamples = Math.round(sampleRate * durationSec);
  const pcm = Buffer.alloc(totalSamples * 2);

  // PetCare84: bright warm C-major acoustic pad; MaiMaiNho: gentle calm low D-minor/F-major meditative pad
  const freqs =
    brand === "maimainho"
      ? [110.0, 164.81, 220.0, 261.63, 329.63]
      : [130.81, 196.0, 261.63, 329.63, 392.0];
  const swellRate = brand === "maimainho" ? 0.08 : 0.16;
  const gain = brand === "maimainho" ? 0.18 : 0.22;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 2.0);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 2.5));
    const swell = 0.68 + 0.32 * Math.sin(2 * Math.PI * swellRate * t);
    let sample = 0;
    for (let fIdx = 0; fIdx < freqs.length; fIdx++) {
      const f = freqs[fIdx];
      const mod = 0.72 + 0.28 * Math.sin(2 * Math.PI * (0.07 + fIdx * 0.025) * t);
      sample += Math.sin(2 * Math.PI * f * t) * mod * (1 / (fIdx + 1.5));
    }
    const clamped = Math.max(-0.9, Math.min(0.9, sample * gain * fadeIn * fadeOut * swell));
    pcm.writeInt16LE(Math.round(clamped * 32767), i * 2);
  }
  fs.writeFileSync(outPath, wrapPcmAsWav(pcm, sampleRate, 1, 16));
}

// ─── Step 6: Upload to Cloudflare R2 ──────────────────────────────────────────
async function uploadToR2(mp4Path, coverPath, brand, slug, jobId) {
  const endpoint = (process.env.R2_ENDPOINT || "").trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || "").trim();
  const bucket = (process.env.R2_BUCKET || "").trim();
  const publicBase = (process.env.R2_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket || !publicBase) {
    throw new Error("Missing Cloudflare R2 environment variables (R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_BASE_URL)");
  }

  const s3 = new S3Client({
    region: "auto",
    endpoint,
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    credentials: { accessKeyId, secretAccessKey },
  });

  const safeSlug = String(slug || "blog").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 56);
  const shortJob = String(jobId || "job").replace(/[^a-z0-9-]/gi, "").slice(0, 14);
  const videoStorageKey = `temp-social-videos/${brand}/${safeSlug}-${shortJob}.mp4`;
  const coverStorageKey = `temp-social-videos/${brand}/${safeSlug}-${shortJob}.jpg`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: videoStorageKey,
      Body: fs.readFileSync(mp4Path),
      ContentType: "video/mp4",
      CacheControl: "public, max-age=86400",
    })
  );
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: coverStorageKey,
      Body: fs.readFileSync(coverPath),
      ContentType: "image/jpeg",
      CacheControl: "public, max-age=86400",
    })
  );

  return {
    videoStorageKey,
    videoUrl: `${publicBase}/${videoStorageKey}`,
    coverStorageKey,
    coverUrl: `${publicBase}/${coverStorageKey}`,
  };
}

// ─── Step 7: Callback to n8n Short Video Webhook ──────────────────────────────
async function postN8nCallback(brandCfg, payload) {
  const webhookUrl = (process.env[brandCfg.webhookUrlEnv] || "").trim();
  const webhookSecret = (process.env[brandCfg.webhookSecretEnv] || "").trim();
  if (!webhookUrl || !webhookSecret || SKIP_UPLOAD) {
    console.log("[Callback] Skipped (dry-run or webhook not configured).");
    return;
  }
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Webhook-Secret": webhookSecret,
    },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`n8n video webhook HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  console.log(`[Callback] Dispatched to n8n successfully (HTTP ${res.status}).`);
}

async function main() {
  const brandCfg = BRAND_CONFIGS[BRAND];
  if (!brandCfg) {
    throw new Error(`Invalid BRAND="${BRAND}". Must be "petcare84" or "maimainho".`);
  }
  if (!WP_POST_ID) {
    throw new Error("Missing WP_POST_ID (--wp-post-id or env WP_POST_ID).");
  }

  fs.rmSync(RUNTIME_DIR, { recursive: true, force: true });
  fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log(`[RenderJob] Starting ${brandCfg.brandName} short video for WP Post #${WP_POST_ID} (jobId=${JOB_ID})`);
  const post = await fetchWordPressPost(brandCfg, WP_POST_ID);
  console.log(`[RenderJob] Fetched WP post: "${post.title}" (${post.imageUrls.length} image(s))`);

  const [storyboard, photos] = await Promise.all([
    generateGroundedStoryboard(brandCfg, post),
    downloadImages(post.imageUrls),
  ]);
  console.log(`[RenderJob] Downloaded ${photos.length} real blog photo(s).`);

  const ttsProviders = new Set();
  const renderScenes = [];

  for (let i = 0; i < storyboard.scenes.length; i++) {
    const s = storyboard.scenes[i];
    const outBase = path.join(RUNTIME_DIR, `scene-${i + 1}`);
    const tts = await synthesizeSceneVoiceover(s.narrationVi, brandCfg, outBase);
    ttsProviders.add(tts.provider);

    const audioRel = `runtime/${path.basename(tts.filePath)}`;
    const durationInFrames = Math.min(285, Math.max(85, Math.ceil((tts.durationSec + 0.38) * FPS)));
    const primaryPhoto = photos.length > 0 ? photos[s.imageIndex % photos.length] : null;
    const secondaryPhoto =
      photos.length > 1
        ? photos[(s.secondaryImageIndex ?? s.imageIndex + 1) % photos.length]
        : primaryPhoto;

    renderScenes.push({
      sceneNumber: i + 1,
      layout: s.layout,
      tag: s.tag,
      headline: s.headline,
      subheadline: s.subheadline || "",
      narrationVi: s.narrationVi,
      factHighlight: s.factHighlight ?? null,
      bulletPoints: s.bulletPoints || [],
      imageSrc: primaryPhoto,
      secondaryImageSrc: secondaryPhoto,
      audioSrc: audioRel,
      durationInFrames,
      motion: s.motion,
    });
  }

  const totalFrames =
    renderScenes.reduce((acc, s) => acc + s.durationInFrames, 0) -
    Math.max(0, renderScenes.length - 1) * TRANSITION_FRAMES;
  const totalDurationSec = Number((totalFrames / FPS).toFixed(2));

  const ambientPath = path.join(RUNTIME_DIR, "ambient.wav");
  generateBrandAmbientWav(ambientPath, brandCfg.brand, Math.ceil(totalDurationSec + 4));

  const props = {
    jobId: JOB_ID,
    brand: brandCfg.brand,
    categoryLabel: storyboard.categoryLabel,
    articleTitle: post.title,
    brandTagline: brandCfg.brandTagline,
    publicUrlDisplay: brandCfg.publicUrlDisplay,
    ctaBadge: brandCfg.ctaBadge,
    ambientAudioSrc: "runtime/ambient.wav",
    scenes: renderScenes,
  };

  const outPrefix = `${brandCfg.brand}-post-${post.wpPostId}`;
  const propsPath = path.join(OUT_DIR, `${outPrefix}-props.json`);
  const mp4Path = path.join(OUT_DIR, `${outPrefix}.mp4`);
  const coverPath = path.join(OUT_DIR, `${outPrefix}-cover.jpg`);
  fs.writeFileSync(propsPath, JSON.stringify(props, null, 2));

  console.log(
    `[RenderJob] Rendering ${brandCfg.compositionId} 1080x1920 (${totalDurationSec}s, ${totalFrames} frames, TTS=${Array.from(ttsProviders).join(",")})...`
  );

  execFileSync(
    "npx",
    [
      "remotion",
      "render",
      "src/index.ts",
      brandCfg.compositionId,
      mp4Path,
      "--props",
      propsPath,
      "--codec=h264",
      "--pixel-format=yuv420p",
      "--audio-codec=aac",
      "--crf=23",
    ],
    { cwd: ROOT_DIR, stdio: "inherit" }
  );

  execFileSync(
    "npx",
    [
      "remotion",
      "still",
      "src/index.ts",
      brandCfg.compositionId,
      coverPath,
      "--frame=18",
      "--image-format=jpeg",
      "--props",
      propsPath,
    ],
    { cwd: ROOT_DIR, stdio: "inherit" }
  );

  const targetChannels = TARGET_CHANNELS_RAW.split(",")
    .map((c) => c.trim())
    .filter(Boolean);

  if (SKIP_UPLOAD) {
    console.log(`[RenderJob] Dry-run complete!\n  MP4: ${mp4Path}\n  Cover: ${coverPath}\n  Duration: ${totalDurationSec}s\n  TTS: ${Array.from(ttsProviders).join(",")}`);
    return;
  }

  const uploaded = await uploadToR2(mp4Path, coverPath, brandCfg.brand, post.slug, JOB_ID);
  console.log(`[RenderJob] Uploaded to R2: ${uploaded.videoUrl}`);

  await postN8nCallback(brandCfg, {
    event: "blog.video_rendered",
    brand: brandCfg.brand,
    jobId: JOB_ID,
    wpPostId: post.wpPostId,
    slug: post.slug,
    postTitle: post.title,
    postUrl: post.link,
    videoUrl: uploaded.videoUrl,
    videoStorageKey: uploaded.videoStorageKey,
    coverUrl: uploaded.coverUrl,
    coverStorageKey: uploaded.coverStorageKey,
    durationSec: totalDurationSec,
    ttsProvider: Array.from(ttsProviders).join(","),
    githubRunId: GITHUB_RUN_ID,
    githubRunUrl: GITHUB_RUN_URL,
    targetChannels,
    captions: storyboard.captions,
  });
}

main().catch((err) => {
  console.error("[RenderJob] Fatal error:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
