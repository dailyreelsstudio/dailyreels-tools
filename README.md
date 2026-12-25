# DailyReels Tools

Free browser-based tools for reel / Shorts creators, by **DailyReels Studio** (Night).
Live (once deployed): https://dailyreelsstudio.github.io/dailyreels-tools/

All tools run 100% in the visitor's browser — no server, no uploads, no signup.
Static HTML/CSS/JS, no build step. Just open `index.html` or serve the folder.

## Tools

1. **Caption Safe-Zone Converter** — SRT/WebVTT → safe-zone ASS for Instagram/YouTube/TikTok
   (engine ported from the open-source [reelsafe-captions](https://github.com/dailyreelsstudio/reelsafe-captions))
2. **Copyright Risk Checker** — honest risk estimate + attribution generator
   (page built with the Claude setup, reviewed/fixed by Muse)
3. **SRT Time Shifter** — fix out-of-sync subtitles
4. **Hashtag Generator** — grouped sets by niche + topic
5. **Reel Hook Generator** — 20 first lines, English + Hinglish
6. **YouTube Title Checker** — score + CTR fixes
7. **Aspect Ratio Calculator** — 9:16 / 16:9 / 1:1 / 4:5 sizes
8. **Video File Size Calculator** — MB/GB + upload time
9. **Word Counter & Speaking Time** — script duration at voiceover pace

Shared logic lives in `assets/tools.js` (pure functions, also loadable in Node for tests).
Design system: `assets/style.css` (dark cinematic, orange/amber gradient, glass cards).

## Adding a tool

1. Add the pure function(s) to `assets/tools.js` and export them in the `api` object.
2. Create `tools/<slug>.html` following an existing tool page: SEO head (title, meta
   description, canonical, OG, JSON-LD WebApplication + FAQ), header/footer, tool form,
   how-to content, FAQ `<details>`, related-tools links, ad-slot placeholder.
3. Add a card to `index.html`, the URL to `sitemap.xml`, and related links on other pages.
4. Test the logic in Node with sample inputs before committing.

## Ads (AdSense) — honest notes

- Every page already has a marked ad placeholder:
  `<!-- AdSense ad unit goes here after approval -->` + `<div class="ad-slot">`.
  After approval, replace the placeholder div with the AdSense ad unit code, and add the
  AdSense script + `ads.txt` (publisher ID) at the site root.
- Approval is **not automatic**: Google reviews content quality, privacy policy (present),
  and site ownership. A `github.io` subdomain may be rejected or limited — a custom domain
  (bought later from first earnings, ~₹800–1,000/year) is the usual requirement for serious
  AdSense approval. Do not apply repeatedly back-to-back after a rejection; fix the stated
  issue, grow real traffic/content first.
- Traffic takes time: tools earn via Google search + links from YouTube descriptions,
  Instagram bio, and Fiverr gigs. Expect weeks–months, not days, before meaningful revenue.
- Never click your own ads or ask others to — that gets the account banned permanently.

## Deploy (GitHub Pages)

Repo: `dailyreelsstudio/dailyreels-tools` (public). Enable Pages from `main` branch root.
Push works over SSH via `ssh.github.com:443` if normal SSH is blocked.
