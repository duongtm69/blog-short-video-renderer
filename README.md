# Blog Short Video Renderer (PetCare84 & MaiMaiNho)

Standalone, zero-secret Remotion 9:16 short video renderer running on GitHub Actions (Public Repo — free unlimited minutes, 0 MB VPS/Raspberry Pi RAM).

## Brand Compositions
- **`PetCare84Short`**: Emerald Green (`#018749`) & Gold/Orange (`#F99D2A`), `Be Vietnam Pro` + `Inter`, lively pet-care storytelling.
- **`MaiMaiNhoShort`**: Deep Forest (`#0D1F19` / `#3E6C60`) & Bronze/Gold (`#C69D45` / `#F0C869`), `Playfair Display` + `Inter`, respectful serene commemorative tone.

## Required GitHub Repository Secrets
Add in `Settings → Secrets and variables → Actions`:
- `GEMINI_API_KEY`: Gemini 2.5 Flash storyboard + Gemini 2.5 Flash TTS
- `GOOGLE_CLOUD_TTS_API_KEY` *(optional)*: Secondary Vietnamese TTS fallback
- `R2_ENDPOINT`: `https://<account-id>.r2.cloudflarestorage.com`
- `R2_ACCESS_KEY_ID`: Scoped R2 Access Key ID for `blog-social-videos-temp`
- `R2_SECRET_ACCESS_KEY`: Scoped R2 Secret Access Key for `blog-social-videos-temp`
- `R2_BUCKET`: `blog-social-videos-temp`
- `R2_PUBLIC_BASE_URL`: `https://pub-xxxx.r2.dev`
- `N8N_PETCARE84_VIDEO_WEBHOOK_URL`: `https://n8n.duongtrinh.com/webhook/petcare84-short-video`
- `N8N_PETCARE84_VIDEO_WEBHOOK_SECRET`: Matches `PetCare84 Video Webhook Auth` on n8n
- `N8N_MAIMAINHO_VIDEO_WEBHOOK_URL`: `https://n8n.duongtrinh.com/webhook/maimainho-short-video`
- `N8N_MAIMAINHO_VIDEO_WEBHOOK_SECRET`: Matches `MaiMaiNho Video Webhook Auth` on n8n

## Local Dry-Run
```bash
npm install
npm run typecheck
GEMINI_API_KEY=... node scripts/render-blog-job.mjs --brand petcare84 --wp-post-id 2902 --skip-upload
GEMINI_API_KEY=... node scripts/render-blog-job.mjs --brand maimainho --wp-post-id 3571 --skip-upload
```
