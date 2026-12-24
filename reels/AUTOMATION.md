# Sakinat (@18.sakinat) — daily reel automation runbook

Goal: keep Google Drive folder `Sakinat Dec 14-25 posts` (id `1tkVAFTA7S-CF7OeLtXzqUyrnsGQAD0_X`) stocked with finished posts for at
least the next 3 days. Muse AI posts from that folder. Nothing is sent in chat unless the user asks.
Branch: `claude/uzbek-islamic-reels-s0wfuq` (commit + push everything, never another branch, never a PR).
Commit messages end with:
`Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_017oAb5Hx4CNq1e6L77RR7Lz`

## Private context (never put in content)
The page goal is follower growth; the store/goal is private. Never ask for follows, never write "follow", "obuna bo'ling",
missions or challenges. Growth comes from shares: every reel ends with a specific "send this to <person>" line.

## Daily steps
1. `git fetch origin claude/uzbek-islamic-reels-s0wfuq && git checkout` it; `git pull`. Check `ffmpeg`, `node`, Playwright exist
   (if not, tell the user and stop).
2. List the Drive folder (`search_files` with `parentId = '<folder id>'`). Find reels named `reel-<mon><dd>.mp4`.
   Today's UTC date + the next 3 days must all have a reel. Build only what is missing (usually one day).
   Already stocked: Dec 14-25 (reel-decNN), series "Nikoh oyatlari" Dec 26 - Jan 1 (reel-dec26..reel-jan01).
3. Analytics (Windsor `Windsor_ai_for_Social_Media`, connector `instagram`, account `18.sakinat`, `date_preset: last_30d`;
   fields: date, timestamp, media_product_type, media_caption, media_views, media_reach, media_like_count, media_comments_count,
   media_shares, media_saved, media_reel_skip_rate, media_reel_avg_watch_time. Do NOT request `media_reposts`).
   Read what worked in the last 7 days (low skip rate, shares per 1000 views). Use it to choose today's topic.
4. Topic rules: love / spouse / family / friends / parents content that people send to someone (shares per 1000 views was best:
   jannat+love 58, spouse duʼo 57, friend duʼo 56). Plain-verse posts do worst. Hook = a strong emotional question in the first
   spoken line. Last line = "send to <specific person>". Do not repeat a verse posted in the last 30 days
   (check captions in the Windsor data). Verses/hadith only from sources you are sure of; flag memory-based wording to the user.
5. TTS: Poyo `elevenlabs-v4-tts`, voice `Matilda`, stability 0.45, similarity_boost 0.85, language_code `uz`, timestamps true.
   Uzbek apostrophes: ʻ (U+02BB) in oʻ/gʻ, ʼ (U+02BC) in vaʼda/Qurʼon. Avoid word-initial "U"/"x" words (uni, unga, ular, uning, xotin..)
   because pronunciation was wrong; "uchun" is fine. 40-46 words total (voice about 20-22s). Check `poyo_account` credits first;
   each voice costs about 5 credits. If credits < 12, stop and tell the user.
6. Write a spec JSON (see `reels/html/build_daily.py` docstring; copy `reels/html/batch_series.py` entries as examples), then:
   `cd reels/html && python3 build_daily.py spec.json` after downloading nothing by hand (the script downloads the voice by job id).
   Scenes: land.py presets `b_mosque b_couple b_houses b_blossom b_sea b_palms b_bench b_reeds b_wheat b_pines`; rotate to the
   one used longest ago (record it in `reels/html/used_presets.json`). Output: `reels/schedule/daily/reel-<mon><dd>.mp4` + caption.
7. Check a few frames (hook at 0s, header not overlapped by card, text inside the iPhone safe zone, end card) before uploading.
8. Upload to Drive: `create_file` with `base64Content: "sha256:<hex>:<abs path>"`, `contentMimeType: video/mp4`,
   `disableConversionToGoogleType: true`, `parentId: <folder>`. Max about 7 MB (the build re-encodes to about 2-4 MB).
   Caption: `textContent`, mime `text/plain`, file name `caption-reel-<mon><dd>.txt`. Name the reel `reel-<mon><dd>.mp4`.
   Never replace a file in place (update_file changes metadata only): rename old ones to `old-...` instead.
9. Commit + push. Reply to the user only in the strict format: Status / Branch / Commit / Changes / Verification.
   Always say: voice not heard, verse wording and Arabic from memory must be checked against a trusted translation and a mushaf.
