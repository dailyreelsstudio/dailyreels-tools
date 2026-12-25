/* DailyReels Tools — all logic runs 100% in your browser.
   Nothing you paste or upload here leaves your device.
   Caption safe-zone presets ported from the open-source
   reelsafe-captions project (MIT): https://github.com/dailyreelsstudio/reelsafe-captions */
(function (global) {
  "use strict";

  /* ---------- subtitle parsing (SRT + WebVTT) ---------- */
  function tsToSeconds(h, m, s, ms) {
    ms = String(ms).padEnd(3, "0").slice(0, 3);
    return (+h) * 3600 + (+m) * 60 + (+s) + (+ms) / 1000;
  }
  var SRT_TIMING = /^\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/;

  function parseSRT(content) {
    content = String(content || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    var cues = [];
    content.split(/\n[ \t]*\n/).forEach(function (block) {
      var lines = block.split("\n").map(function (l) { return l.replace(/\s+$/, ""); })
        .filter(function (l) { return l.trim() !== ""; });
      if (!lines.length) return;
      var pos = /^\d+$/.test(lines[0].trim()) ? 1 : 0;
      if (pos >= lines.length) return;
      var m = SRT_TIMING.exec(lines[pos]);
      if (!m) return;
      var text = lines.slice(pos + 1);
      if (!text.length) return;
      cues.push({ start: tsToSeconds(m[1], m[2], m[3], m[4]), end: tsToSeconds(m[5], m[6], m[7], m[8]), lines: text });
    });
    cues.sort(function (a, b) { return a.start - b.start; });
    return cues;
  }

  function vttToSeconds(ts) {
    var parts = String(ts).trim().split(/\s+/)[0].replace(",", ".").split(":");
    var sec, ms = 0;
    function splitSec(x) { var p = x.split("."); sec = +p[0]; if (p[1]) ms = +p[1].slice(0, 3).padEnd(3, "0"); }
    if (parts.length === 3) { splitSec(parts[2]); return (+parts[0]) * 3600 + (+parts[1]) * 60 + sec + ms / 1000; }
    if (parts.length === 2) { splitSec(parts[1]); return (+parts[0]) * 60 + sec + ms / 1000; }
    return 0;
  }
  function decodeEntities(s) {
    return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ");
  }
  function parseVTT(content) {
    content = String(content || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    var blocks = content.split(/\n[ \t]*\n/);
    if (blocks.length && blocks[0].trim().indexOf("WEBVTT") === 0) blocks = blocks.slice(1);
    var cues = [];
    blocks.forEach(function (block) {
      var lines = block.split("\n").map(function (l) { return l.replace(/\s+$/, ""); })
        .filter(function (l) { return l.trim() !== ""; });
      if (!lines.length) return;
      if (/^(NOTE|STYLE|REGION|WEBVTT)(\s|$)/.test(lines[0].trim())) return;
      var idx = -1;
      for (var i = 0; i < Math.min(3, lines.length); i++) if (lines[i].indexOf("-->") !== -1) { idx = i; break; }
      if (idx === -1) return;
      var parts = lines[idx].split("-->");
      var start = vttToSeconds(parts[0]), end = vttToSeconds(parts[1] || "");
      var text = lines.slice(idx + 1).map(function (l) { return decodeEntities(l.replace(/<[^>]*>/g, "")); });
      if (end <= start || !text.some(function (l) { return l.trim(); })) return;
      cues.push({ start: start, end: end, lines: text });
    });
    cues.sort(function (a, b) { return a.start - b.start; });
    return cues;
  }
  function parseSubtitles(content) {
    var stripped = String(content || "").replace(/^\uFEFF/, "").trim();
    return stripped.indexOf("WEBVTT") === 0 ? parseVTT(content) : parseSRT(content);
  }

  /* ---------- safe-zone ASS rendering (same presets as reelsafe-captions) ---------- */
  var PLATFORMS = {
    generic:   { bottom: 0.18, top: 0.12, side: 0.06, right: 0.14 },
    instagram: { bottom: 0.21, top: 0.12, side: 0.06, right: 0.17 },
    youtube:   { bottom: 0.20, top: 0.12, side: 0.06, right: 0.15 },
    tiktok:    { bottom: 0.23, top: 0.12, side: 0.06, right: 0.17 }
  };
  var POSITIONS = { "bottom-safe": 2, "center": 5, "top-safe": 8 };
  var ALIVE_SPOTS = [[0.50,0.72,-2],[0.42,0.60,2],[0.58,0.66,-1.5],[0.50,0.30,1.5],[0.44,0.76,2.5],[0.56,0.55,-2.5]];

  function safeZone(width, height, position, platform) {
    var plat = PLATFORMS[platform] || PLATFORMS.generic;
    var marginV = position === "bottom-safe" ? Math.round(height * plat.bottom)
      : position === "top-safe" ? Math.round(height * plat.top) : 0;
    return {
      alignment: POSITIONS[position] || 2,
      marginL: Math.round(width * plat.side),
      marginR: Math.round(width * plat.right),
      marginV: marginV,
      top: Math.round(height * plat.top),
      bottom: Math.round(height * (1 - plat.bottom))
    };
  }
  function formatAssTime(seconds) {
    if (seconds < 0) seconds = 0;
    var cs = Math.round(seconds * 100);
    var h = Math.floor(cs / 360000); cs %= 360000;
    var m = Math.floor(cs / 6000); cs %= 6000;
    var s = Math.floor(cs / 100), c = cs % 100;
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return h + ":" + p(m) + ":" + p(s) + "." + p(c);
  }
  function escapeAssText(text) {
    return text.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}").replace(/\n/g, "\\N");
  }
  function renderASS(cues, opts) {
    opts = opts || {};
    var width = opts.width || 1080, height = opts.height || 1920;
    var position = opts.position || "bottom-safe", platform = opts.platform || "generic";
    var size = opts.fontSize || 64, alive = !!opts.alive;
    var zone = safeZone(width, height, position, platform);
    var out = "[Script Info]\nTitle: DailyReels Tools safe-zone captions\nScriptType: v4.00+\n" +
      "PlayResX: " + width + "\nPlayResY: " + height + "\nWrapStyle: 0\nScaledBorderAndShadow: yes\n\n" +
      "[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n" +
      "Style: Default,Arial," + size + ",&H00FFFFFF,&H0000FFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,4,2," +
      zone.alignment + "," + zone.marginL + "," + zone.marginR + "," + zone.marginV + ",1\n\n" +
      "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n";
    cues.forEach(function (cue, i) {
      var tags = "";
      if (alive) {
        var spot = ALIVE_SPOTS[i % ALIVE_SPOTS.length];
        var x = Math.max(zone.marginL, Math.min(width - zone.marginR, Math.round(width * spot[0])));
        var y = Math.max(zone.top, Math.min(zone.bottom, Math.round(height * spot[1])));
        tags += "\\an5\\pos(" + x + "," + y + ")\\frz" + spot[2];
      }
      tags += "\\fad(60,40)\\fscx85\\fscy85\\t(0,120,\\fscx100\\fscy100)";
      out += "Dialogue: 0," + formatAssTime(cue.start) + "," + formatAssTime(cue.end) +
        ",Default,,0,0,0,,{" + tags + "}" + escapeAssText(cue.lines.join("\n")) + "\n";
    });
    return out;
  }

  /* ---------- SRT time shifter ---------- */
  function formatSrtTime(seconds) {
    if (seconds < 0) seconds = 0;
    var ms = Math.round(seconds * 1000);
    var h = Math.floor(ms / 3600000); ms %= 3600000;
    var m = Math.floor(ms / 60000); ms %= 60000;
    var s = Math.floor(ms / 1000), milli = ms % 1000;
    function p(n, l) { return String(n).padStart(l || 2, "0"); }
    return p(h) + ":" + p(m) + ":" + p(s) + "," + p(milli, 3);
  }
  function shiftSubtitles(content, shiftSeconds) {
    var cues = parseSubtitles(content);
    var kept = [];
    cues.forEach(function (cue) {
      var start = cue.start + shiftSeconds, end = cue.end + shiftSeconds;
      if (end <= 0) return;               /* cue falls entirely before 0 — drop it */
      kept.push({ start: Math.max(0, start), end: end, lines: cue.lines });
    });
    var srt = kept.map(function (cue, i) {
      return (i + 1) + "\n" + formatSrtTime(cue.start) + " --> " + formatSrtTime(cue.end) + "\n" + cue.lines.join("\n");
    }).join("\n\n") + (kept.length ? "\n" : "");
    return { srt: srt, total: cues.length, kept: kept.length, dropped: cues.length - kept.length };
  }

  /* ---------- hashtag generator ---------- */
  var HASHTAG_PRESETS = {
    cafe:    { reach: ["cafe","coffee","foodie","cafehopping","coffeelover","foodstagram","instafood","brunch"],
               niche: ["cafereels","coffeeshopvibes","cafeindia","smallcafe","cafelife","coffeetime","latteart","cafedesign"],
               community: ["supportlocal","localcafe","cafeculture","foodblogger","coffeegram","weekendvibes"] },
    horror:  { reach: ["horror","scary","horrorstories","creepypasta","scarystories","horrortok","spooky","ghost"],
               niche: ["horrorshorts","scarystory","horrorreels","darkstories","midnightstories","horroranimation","creepystories","haunted"],
               community: ["horrorcommunity","horrorfans","spookyseason","storytime","animatedstories"] },
    kids:    { reach: ["kids","kidsstories","bedtimestories","kidslearning","children","parenting","storytime","kidsvideos"],
               niche: ["kidsanimation","moralstories","bedtimestory","learnwithfun","kidssongs","animatedstories","preschool","toddlerlearning"],
               community: ["momlife","parentsofinstagram","kidsactivities","familytime"] },
    fitness: { reach: ["fitness","gym","workout","fitnessmotivation","gymlife","health","fitfam","training"],
               niche: ["homeworkout","gymreels","fitnessindia","weightlossjourney","strengthtraining","dailyworkout","fitnesstips","workoutmotivation"],
               community: ["gymcommunity","fitnessjourney","healthylifestyle","nopainnogain"] },
    fashion: { reach: ["fashion","style","ootd","fashionreels","trending","outfit","fashionblogger","styleinspo"],
               niche: ["dailyoutfit","fashionindia","streetstyle","outfitideas","fashiontrends","lookbook","wardrobe","styling"],
               community: ["fashioncommunity","styleblogger","outfitoftheday","fashionlover"] },
    general: { reach: ["reels","viral","trending","reelsinstagram","explorepage","viralreels","instagood","reelkarofeelkaro"],
               niche: ["contentcreator","smallcreator","reelsindia","creatorsupport","dailyreels","videoediting","shorts","youtubeshorts"],
               community: ["creatorcommunity","supportcreators","growtogether","newcreator"] }
  };
  function cleanTag(word) {
    return "#" + String(word || "").toLowerCase().replace(/[^a-z0-9\u0900-\u097F]/g, "");
  }
  function generateHashtags(topic, niche) {
    var preset = HASHTAG_PRESETS[niche] || HASHTAG_PRESETS.general;
    var words = String(topic || "").toLowerCase().split(/[^a-z0-9\u0900-\u097F]+/).filter(Boolean);
    var topicTags = [];
    if (words.length) {
      topicTags.push(cleanTag(words.join("")));
      words.forEach(function (w) { if (w.length > 2) topicTags.push(cleanTag(w)); });
      if (words.length > 1) topicTags.push(cleanTag(words[0] + "reels"), cleanTag(words.join("") + "lover"));
    }
    function dedupe(arr) { var seen = {}, out = []; arr.forEach(function (t) { if (t.length > 1 && !seen[t]) { seen[t] = 1; out.push(t); } }); return out; }
    var groups = {
      topic: dedupe(topicTags),
      reach: dedupe(preset.reach.map(cleanTag)),
      niche: dedupe(preset.niche.map(cleanTag)),
      community: dedupe(preset.community.map(cleanTag))
    };
    var all = dedupe(groups.topic.concat(groups.niche, groups.reach, groups.community));
    return { groups: groups, all: all, recommended: all.slice(0, 30), overLimit: all.length > 30 };
  }

  /* ---------- hook generator (original templates) ---------- */
  var HOOKS_EN = [
    "Stop scrolling — {topic} is not what you think.",
    "Nobody talks about this side of {topic}.",
    "I tried {topic} for 7 days. Day 3 shocked me.",
    "Wait for the last 3 seconds of this {topic} video.",
    "3 mistakes everyone makes with {topic}.",
    "POV: you finally understand {topic}.",
    "This {topic} trick takes 10 seconds to learn.",
    "Why is nobody doing {topic} like this?",
    "The {topic} secret hiding in plain sight.",
    "Watch this before you try {topic} again.",
    "If I started {topic} from zero, I'd do this first.",
    "{topic}, but make it impossible to skip.",
    "One small change fixed my {topic} completely.",
    "Tell me you love {topic} without telling me.",
    "Rating {topic} until I find a 10/10.",
    "The {topic} mistake that costs you views.",
    "Save this {topic} idea for later — trust me.",
    "What happens when {topic} goes wrong?",
    "Beginners always miss this {topic} step.",
    "This is your sign to start {topic} today."
  ];
  var HOOKS_HINGLISH = [
    "Ruko ruko — {topic} mein ye wala twist dekha kya?",
    "Koi nahi batata {topic} ki ye baat.",
    "7 din {topic} try kiya, teesre din shock lag gaya.",
    "Last 3 second tak rukna, {topic} ka asli maza wahi hai.",
    "{topic} mein sab ye 3 galti karte hain.",
    "POV: {topic} finally samajh aa gaya.",
    "Ye {topic} trick sirf 10 second mein seekh jaoge.",
    "{topic} aise kyun nahi karta koi?",
    "{topic} ka secret jo sabke saamne chhupa hai.",
    "{topic} dobara try karne se pehle ye dekh lo.",
    "Zero se {topic} start karu toh pehle ye karunga.",
    "{topic}, lekin skip karna impossible.",
    "Ek chhoti si change ne mera {topic} fix kar diya.",
    "Bina bole batao ki tumhe {topic} pasand hai.",
    "{topic} ko rating dunga jab tak 10/10 na mile.",
    "{topic} ki wo galti jo views kha jati hai.",
    "Ye {topic} idea save kar lo, kaam aayega.",
    "{topic} galat ho jaye toh kya hota hai?",
    "Beginners hamesha ye {topic} step miss karte hain.",
    "Ye tumhara sign hai — {topic} aaj se start karo."
  ];
  function generateHooks(topic, lang) {
    var t = String(topic || "").trim() || "this";
    var templates = lang === "hinglish" ? HOOKS_HINGLISH : HOOKS_EN;
    return templates.map(function (tpl) {
      var line = tpl.split("{topic}").join(t);
      return line.charAt(0).toUpperCase() + line.slice(1);
    });
  }

  /* ---------- YouTube title checker ---------- */
  function checkTitle(title) {
    title = String(title || "");
    var chars = title.length;
    var words = title.trim() ? title.trim().split(/\s+/).length : 0;
    var hasNumber = /\d/.test(title);
    var hasEmoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(title);
    var letters = title.replace(/[^A-Za-z]/g, "");
    var capsRatio = letters.length ? (title.replace(/[^A-Z]/g, "").length / letters.length) : 0;
    var hasQuestion = title.indexOf("?") !== -1;
    var hasBracket = /[\[\(]/.test(title);
    var score = 100, tips = [];
    if (chars === 0) { score = 0; tips.push("Type a title first."); }
    if (chars > 0 && chars < 15) { score -= 30; tips.push("Far too short (" + chars + " chars) — nobody can tell what the video is about. Add a keyword and a curiosity gap; 40–60 characters usually works best."); }
    else if (chars >= 15 && chars < 25) { score -= 15; tips.push("Very short (" + chars + " chars). Add a keyword or curiosity gap — 40–60 characters usually works best."); }
    if (chars > 60 && chars <= 80) { score -= 10; tips.push(chars + " characters — the end may get cut off on mobile. Front-load the hook in the first 40."); }
    if (chars > 80) { score -= 25; tips.push(chars + " characters is too long — it will be truncated almost everywhere. Aim under 60."); }
    if (chars >= 40 && chars <= 60) tips.push("Length is in the sweet spot (40–60 characters).");
    if (!hasNumber && chars > 0) { score -= 8; tips.push("No number. Numbers (3 mistakes, 7 days, 10 seconds) lift clicks."); }
    if (!hasEmoji && chars > 0) { score -= 5; tips.push("No emoji. One relevant emoji can help it stand out in the feed — don't overdo it."); }
    if (capsRatio > 0.6 && letters.length > 8) { score -= 15; tips.push("Mostly ALL CAPS looks like spam. Capitalise 1–2 power words only."); }
    if (!hasQuestion && !hasBracket && chars > 0) { score -= 5; tips.push("Try a question or [bracket] — open loops make people click."); }
    if (words > 12) { score -= 8; tips.push(words + " words is a lot to scan. Shorter titles get read, long ones get skipped."); }
    score = Math.max(0, Math.min(100, score));
    var verdict = score >= 85 ? "Strong title" : score >= 65 ? "Good, small tweaks left" : score >= 40 ? "Needs work" : "Weak — rewrite it";
    return { chars: chars, words: words, hasNumber: hasNumber, hasEmoji: hasEmoji,
      capsPercent: Math.round(capsRatio * 100), score: score, verdict: verdict, tips: tips };
  }

  /* ---------- aspect ratio calculator ---------- */
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function aspectRatio(width, height) {
    width = +width; height = +height;
    if (!width || !height || width < 0 || height < 0) return null;
    var g = gcd(Math.round(width), Math.round(height)) || 1;
    var decimal = width / height;
    var targets = [["9:16 (Reels/Shorts)", 9, 16], ["16:9 (YouTube)", 16, 9], ["1:1 (Square)", 1, 1],
      ["4:5 (Feed portrait)", 4, 5], ["3:4", 3, 4], ["21:9 (Cinematic)", 21, 9]];
    var table = targets.map(function (t) {
      return { name: t[0], ratio: t[1] + ":" + t[2],
        heightForWidth: Math.round(width * t[2] / t[1]),
        widthForHeight: Math.round(height * t[1] / t[2]) };
    });
    var common = { "0.5625": "9:16", "1.7778": "16:9", "1.0000": "1:1", "0.8000": "4:5", "0.7500": "3:4", "1.3333": "4:3", "2.3333": "21:9" };
    return { simplified: Math.round(width) / g + ":" + Math.round(height) / g,
      decimal: Math.round(decimal * 10000) / 10000,
      commonName: common[decimal.toFixed(4)] || null, table: table };
  }

  /* ---------- video file size calculator ---------- */
  function fileSize(durationSec, videoMbps, audioKbps) {
    durationSec = +durationSec || 0; videoMbps = +videoMbps || 0; audioKbps = +audioKbps || 0;
    var totalMbps = videoMbps + audioKbps / 1000;
    var mb = totalMbps * durationSec / 8;
    function uploadTime(mbps) {
      var sec = mb * 8 / mbps;
      if (sec < 60) return Math.round(sec) + " sec";
      if (sec < 3600) return (sec / 60).toFixed(1) + " min";
      return (sec / 3600).toFixed(1) + " hours";
    }
    return { mb: Math.round(mb * 10) / 10, gb: Math.round(mb / 1024 * 1000) / 1000,
      totalMbps: Math.round(totalMbps * 100) / 100,
      upload10: uploadTime(10), upload25: uploadTime(25), upload50: uploadTime(50), upload100: uploadTime(100) };
  }

  /* ---------- word counter / speaking time ---------- */
  function wordStats(text) {
    text = String(text || "");
    var words = text.trim() ? text.trim().split(/\s+/).length : 0;
    var sentences = (text.match(/[.!?।]+/g) || []).length;
    function fmt(sec) {
      sec = Math.round(sec);
      if (sec < 60) return sec + " sec";
      return Math.floor(sec / 60) + " min " + (sec % 60) + " sec";
    }
    return { words: words, chars: text.length, charsNoSpaces: text.replace(/\s/g, "").length,
      sentences: sentences,
      readingTime: fmt(words / 200 * 60),          /* silent reading ~200 wpm */
      speakingSlow: fmt(words / 130 * 60),          /* calm narration ~130 wpm */
      speakingNormal: fmt(words / 150 * 60),        /* normal voiceover ~150 wpm */
      speakingFast: fmt(words / 180 * 60),          /* fast Shorts pace ~180 wpm */
      speakingNormalSec: Math.round(words / 150 * 60) };
  }

  /* ---------- copyright risk checker ----------
     Honest by design: this estimates risk from what the user tells us.
     No website can guarantee any file is copyright-free. */
  function attributionText(title, author, url, license) {
    title = String(title || "").trim() || "[Title]";
    author = String(author || "").trim() || "[Author]";
    url = String(url || "").trim();
    license = String(license || "CC BY").trim();
    return '"' + title + '" by ' + author + (url ? " (" + url + ")" : "") +
      " is licensed under " + license + ".";
  }
  function checkCopyright(input) {
    input = input || {};
    var type = input.type || "music", source = input.source || "unknown",
      license = input.license || "unknown", commercial = !!input.commercial,
      attribution = !!input.attribution, platform = input.platform || "youtube";
    var score = 0, reasons = [], actions = [];
    var clientWork = platform === "client";

    if (source === "own") {
      reasons.push("You created/recorded it yourself — you normally hold the rights.");
      actions.push("Make sure no background song, TV, or other person's work is audible/visible in it, and that anyone recognisable agreed to appear.");
    } else if (source === "youtube-audio-library") {
      reasons.push("YouTube Audio Library tracks are cleared for YouTube videos.");
      actions.push("Check the track's page: some tracks require attribution in your description. The clearance is for YouTube — re-check before using it in paid client work or ads.");
      if (platform !== "youtube") { score += 25; reasons.push("Audio Library clearance is aimed at YouTube; other platforms/client work are not automatically covered."); }
    } else if (source === "pixabay-pexels") {
      score += 10;
      reasons.push("Pixabay/Pexels content is generally free to use, including commercially, under their content license.");
      actions.push("Keep a screenshot/link of the item's license page. Don't resell the file as-is, and be careful with recognisable people, brands, and trademarks in frame.");
    } else if (source === "instagram-trending") {
      if (platform === "instagram" && !commercial && !clientWork) {
        score += 15;
        reasons.push("Trending audio picked inside Instagram is licensed for use inside Instagram.");
        actions.push("Use the audio from Instagram's own library (don't upload the song file yourself), and keep the original audio credit on the reel.");
      } else {
        score += 70;
        reasons.push("Instagram's trending-audio licence only covers Instagram. It does NOT transfer to YouTube, TikTok, ads, or paid client work.");
        actions.push("For YouTube use the YouTube Audio Library; for client work use a track with a commercial licence. Expect a claim or mute if you reuse the Instagram audio elsewhere.");
      }
    } else if (source === "downloaded") {
      score += 80;
      reasons.push("Downloading a song/clip/image from YouTube or Google gives you no rights to reuse it — the original owner still owns it.");
      actions.push("Replace it with a track from the YouTube Audio Library, Pixabay Music, or Pexels, or get written permission/a licence from the owner.");
    } else if (source === "ai-generated") {
      score += 25;
      reasons.push("AI-generated content can usually be used, but rights depend on the tool's terms and it must not copy a real artist's work, voice, or likeness.");
      actions.push("Check the AI tool's commercial-use terms (free plans sometimes restrict it), avoid prompting for a named artist/celebrity style or voice, and turn on the platform's AI-content disclosure.");
    } else if (source === "bought-license") {
      score += 10;
      reasons.push("A bought licence is strong protection — if it covers this exact use.");
      actions.push("Verify the licence covers commercial use, this platform, and client work if applicable. Keep the invoice/licence file saved.");
    } else {
      score += 60;
      reasons.push("Unknown source means unknown rights — treat it as copyrighted until proven otherwise.");
      actions.push("Find the original source and its licence, or replace it with something from a known free library.");
    }

    if (license === "cc0") {
      reasons.push("CC0 means the creator waived rights — about as safe as it gets.");
    } else if (license === "cc-by") {
      if (attribution) reasons.push("CC-BY with attribution given — that satisfies the licence.");
      else { score += 35; reasons.push("CC-BY is free ONLY with credit. Without attribution you are breaking the licence.");
        actions.push("Add the attribution text (generator below) to your description/caption before publishing."); }
    } else if (license === "royalty-free") {
      score += 10;
      reasons.push("'Royalty-free' means no per-use royalty — it does not mean no rules. Terms vary by site.");
      actions.push("Read the site's licence terms for commercial use, resale, and client work limits.");
    } else if (license === "editorial") {
      if (commercial || clientWork) { score += 60; reasons.push("Editorial-only content cannot be used commercially or in client/promotional work."); }
      else { score += 25; reasons.push("Editorial-only: usable for news/commentary contexts, not promotion."); }
    } else if (license === "none" && source !== "own") {
      score += 30;
      reasons.push("No licence shown — assume all rights reserved by the owner.");
    }

    if (clientWork && source !== "own" && source !== "bought-license") {
      score += 20;
      reasons.push("Paid client work needs a commercial licence — free/personal permissions often exclude it.");
    } else if (commercial && source === "instagram-trending") {
      score += 20;
      reasons.push("Commercial/promotional use is usually outside trending-audio permissions.");
    }
    if (type === "music" && platform === "youtube") {
      actions.push("Before publishing, upload as unlisted/private first and check YouTube Studio's copyright check result.");
    }
    actions.push("Remember: a 'no copyright' claim in a video title or description is not proof and gives you no legal protection.");

    score = Math.max(0, Math.min(100, score));
    var level = score >= 55 ? "High" : score >= 25 ? "Medium" : "Low";
    return { level: level, score: score, reasons: reasons, actions: actions,
      attribution: license === "cc-by" ? attributionText(input.title, input.author, input.url, "CC BY") : null };
  }

  var api = { parseSRT: parseSRT, parseVTT: parseVTT, parseSubtitles: parseSubtitles,
    checkCopyright: checkCopyright, attributionText: attributionText,
    PLATFORMS: PLATFORMS, safeZone: safeZone, formatAssTime: formatAssTime, renderASS: renderASS,
    formatSrtTime: formatSrtTime, shiftSubtitles: shiftSubtitles,
    HASHTAG_PRESETS: HASHTAG_PRESETS, generateHashtags: generateHashtags,
    generateHooks: generateHooks, checkTitle: checkTitle, aspectRatio: aspectRatio,
    fileSize: fileSize, wordStats: wordStats };
  global.DailyReelsTools = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  /* ---------- browser UI helpers (skipped under Node tests) ---------- */
  if (typeof document === "undefined") return;
  global.DRT = {
    download: function (filename, text) {
      var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    },
    copy: function (text, btn) {
      function done() { if (btn) { var old = btn.textContent; btn.textContent = "Copied ✓"; setTimeout(function () { btn.textContent = old; }, 1500); } }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
      else { var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} ta.remove(); done(); }
    },
    readFile: function (input, textarea, onload) {
      var file = input.files && input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () { textarea.value = reader.result; if (onload) onload(file.name); };
      reader.readAsText(file);
    },
    esc: function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  };
})(typeof window !== "undefined" ? window : globalThis);
