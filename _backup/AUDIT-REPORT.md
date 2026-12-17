# COMETS — Repository Audit

> **Status (updated):** this is a *reading copy* of the audit only. The "Teaching Materials
> Library" rebuild it originally proposed was **not adopted** — the COMETS page keeps its
> original design. The one thing added to the site is a new **008 · PPTs and DOCs** tile that
> opens `PPTs and DOCs.html`, which lists the PowerPoint and Word downloads for each program.
> Nothing else on any page was changed, and no teaching program was edited.

**Date:** 2026-12-17
**Scope:** full audit of `Kreyzkai/Kreyzkai.github.io` (GitHub Pages root) before building the
COMETS Teaching Materials Library in `COMETS.html`.
**Base commit:** `6f88ef4` — *Add Watching Worlds Stamp Rally to COMETS launcher* (tag `pre-comets-audit-2026-12-17`).

---

## 1. What the audit found

The repository does **not** work as "one HTML file = one teaching resource". It is three layers:

1. **48 standalone HTML files** at the root (no sub-folders). Each one is self-contained vanilla
   HTML/CSS/JS.
2. **12 of them are "content" programs** that contain many resources inside a single page
   (lessons, presentations, drills, games, worksheets). These are where almost all teaching
   material actually lives.
3. **29 are teacher-side generators/tools** (numbers 001–031) that *produce* student files at
   runtime; they contain no fixed lesson content of their own.
4. Plus **non-HTML assets** used by those programs: 11 MP3s, 5 A4 PDFs, 2 ZIP packs.

| Layer | Count | Examples |
|---|---|---|
| Content programs (many resources each) | 8 | `006 BE ALT Resources.html`, `FINAL COMET I/II`, `COMET2_Drillbook`, `Best Ver So Far of lets Write and Learn`, `WW_Jeopardy`, `Watching Worlds Stamp Rally`, `028 IELTS…`, `BE GRAMMAR CHALLENGE` |
| Generators / tools | 29 | `001…027`, `031`, `transcriber.html` |
| Launchers | 2 | `index.html` (public), `COMETS.html` (password-gated) |
| Placeholder / archive / duplicates | 5 | `999 Under construction`, `Enhanced Jumbler`, backup jumbler, `fill_in_the_blank_game (1)` |
| Printable / audio assets | 18 | 11 × MP3, 5 × PDF, 2 × ZIP |

### Resource inventory (the 214 entries now in the library)

| Program | File | Internal resources | How they are reached |
|---|---|---|---|
| NEW 基本の英語 (BE ALT pack) | `006 BE ALT Resources.html` (1.5 MB) | **45 units** = Lessons 1–27 + Reviews R2–R7 + 接続詞 + 総合問題 ①/② + Step Up 1–2 + reference pages REF1–REF5/CP + Word List. Each unit has **11 tabs** (Warm-up, Grammar, Exercises, Quick Response, Reading, Notes, ALTopedia, Writing, Sentence Builder, Quiz Tournament, Translation) and 128 curated external ALTopedia activity links. | Unit list in left sidebar → tabs. No deep-link support. |
| COMET I Basic Note | `FINAL COMET I Basic Note.html` (200 KB) | **10 lessons**, each an answer presentation with 本文 / 単語・内容 / 文法 / 本文確認 tabs (L04–L10 have 2–3 text parts = extra tabs). | Sidebar TOC → tabs. No deep-link support. |
| COMET II Basic Note | `FINAL COMET II BASIC NOTE.html` (328 KB) | **12 lessons**, 2–3 parts each, same tab set. | Sidebar TOC → tabs. No deep-link support. |
| COMET II Drillbook | `COMET2_Drillbook.html` (268 KB) | **23 grammar drill parts** (01-1 … 12-2 + A-1), each with explanation, notes and 2 interactive check sets (multiple choice / re-ordering). Bilingual EN/JP toggle, zoom. | Part list in sidebar → Drill/Check. No deep-link support. |
| Let's Write! Learn English | `Best Ver So Far of lets Write and Learn.html` (4.4 MB) | **14 units** (01–14), 10 tabs each. Units 01–04 and 06–12 additionally embed a **downloadable PowerPoint (.pptx) and A4 worksheet (.pdf)** pair as base64 inside the page (11 pairs). | Unit list → tabs; downloads inside the ✍️ Writing tab. |
| Watching Worlds Jeopardy | `WW_Jeopardy.html` (100 KB) | **16 review boards** (Units 1–13 + Travel English + Talking about Japan + Links), 4 categories × 3 tiers = **192 questions**, speech playback, teacher key. | Splash → unit card → tile. No deep-link support. |
| Watching Worlds Stamp Rally | `Watching Worlds Stamp Rally.html` (136 KB) | **13 vocabulary stations** (Units 1–13), **156 picture questions** with audio, hints, stamps and passport. | Start → map pin. No deep-link support. |
| BE Grammar Challenge | `BE GRAMMAR CHALLENGE.html` (1.2 MB) | **1 board game**, 78 cards in 7 grammar stacks, Lessons 1–9, 1–4 players. | Splash → board. |
| IELTS Academic Reviewer | `028 IELTS Listening Speaking Reviewer.html` (260 KB) | **28 sections**: 9 Listening missions, 4 Speaking parts, 6 Academic Reading sets, 4 Writing labs, 5 core sections (Start / Needs Check / Test Day / Grammar Boost / Toolkit), plus 11 MP3s and 5 PDFs / 2 ZIPs. | **Hash routing already supported** — `#mission1`, `#reading-tfng`, `#writing-task1`, `#grammar`, … |
| Generators 001–027, 031, transcriber | 29 files | Each generates student quizzes/worksheets/games or converts media. No stored content. | Direct open. |

---

## 2. How each resource is linked (no duplication, no invented URLs)

**80 resources are direct links** (deep link or the file itself):

- **28** IELTS reviewer sections — the program already routes on `location.hash` and activates the
  correct tab; the library links `…Reviewer.html#mission1`, `#reading-tfng`, `#writing-task1`, `#grammar`, etc.
  Every fragment was checked against the program's own `LEGACY` map / panel ids.
- **11 MP3 tracks**, **5 PDFs**, **2 ZIPs** — plain file URLs, relative, URL-encoded.
- **34 generator/tool/archive entries** — the files themselves.

**134 resources are guided links** (`In-program` badge):

The program has no hash routing (verified: `grep location.hash` → 0 hits in those files), so a deep
link cannot exist without editing the program — which the preservation rules forbid. Instead each
card carries the **exact click path**, generated from the program's real data, e.g.

- `TOC → “05 Morita Yuko: Hospital Facility Dog Handler” → tabs ① 本文 · ② 単語・内容 · ③ 文法 · ④ 本文確認`
- `Left sidebar → “5 I was busy yesterday” → any tab (Warm-up · Grammar · … · Translation)`
- `Sidebar → “05-1” → read the explanation, then use the Drill / Check buttons at the bottom`
- `Unit 07 → ✍️ Writing tab → ⬇️ Download Slides (.pptx) / ⬇️ Download Worksheet (.pdf)`
- `Open → Start the rally → click the “Kenya” pin on the world map`

The Open button opens the parent program in a new tab, so the library stays open behind it.

**Nothing could not be linked.** No resource was dropped as un-openable; the only limitation is that
guided programs require the click shown on the card.

---

## 3. Verification performed

- `COMETS.html` **214 resource entries / 13 folders, 0 duplicate ids, 0 unknown folders.**
- Every `file` value checked with `fs.existsSync` → **0 missing files**.
- Every `#fragment` checked against the target file's real `id="…"`, its `"…":` route map, or `panel-…`
  panel id → **0 invalid fragments**.
- Every `.html/.pdf/.zip/.mp3` at the repo root is referenced by at least one library entry →
  **0 unreferenced files**.
- Page executed headlessly (jsdom): password gate (wrong + correct), folder rendering (45 cards in
  Basic English), type filters, hash routing (`#/f/…`, `#/q/onigiri`, `#/all`), search relevance,
  deep links, copy-link buttons — **no JavaScript errors**.
- `git status` after the build: only `COMETS.html` modified plus the new `_backup/` folder.
  **No teaching program was touched.**

---

## 4. Issues found during the audit (not fixed — reported only)

1. **`repository.bundle` (55 MB)** sits in the published site root. It is a git bundle
   (`git bundle list-heads` works) containing this repository's history plus Arena checkpoint refs.
   It is downloadable by anyone who guesses the URL. Consider moving it out of the Pages root or
   deleting it if it was uploaded by mistake (a copy is preserved by the git tag/history).
2. **`/_sdk/data_sdk.js` and `/_sdk/element_sdk.js`** are referenced by tools 009, 011, 012 and 017.
   Those are absolute paths from another hosting environment; on GitHub Pages they 404. The tools
   still run (the SDK is only used for the original builder integration), but the requests fail.
3. **Orphan files** not linked from either launcher: `021 TTS Voice Clone.html` (index.html points to
   the HuggingFace space instead), `Enhanced Jumbler.html`,
   `Enhanced jumbler generator this is not live just a backup.html`, `fill_in_the_blank_game (1).html`.
   They are listed in the library's *Archive & Variants* folder so they are discoverable but clearly
   marked as superseded.
4. **Duplicate numbering**: `006` is used twice — `006 BE ALT Resources.html` and
   `006 Multiple Choices With Image upload.html`. The library labels them by title, not number.
5. **Wrong tool tips in `index.html`** for 024 and 025 — their `info-tip` text is copied from the OCR
   tool. The library uses correct descriptions (click-to-reveal vocabulary decks).
6. **Online-only images**: `Watching Worlds Stamp Rally.html` loads 39 photos from Unsplash and one
   map from Wikimedia. Without internet the pictures fail (text/questions still work). Worth knowing
   for exam-day offline use.
7. **Other network dependencies** in tools: Tailwind CDN and Google Fonts (009/011/012/017/018/020/021),
   `unpkg docx` (010/012), `jszip` (013/019), `xlsx` (022/023), `pdf.js` (023). They need internet on
   first load.
8. `UPLOAD-CHECKLIST.txt` describes the IELTS pack accurately — used as a cross-check for the audio
   titles and print-pack page counts.

---

## 5. Reverting

See `_backup/REVERT-INSTRUCTIONS.md`. Three independent safety nets exist:
the plain copy `_backup/COMETS.html.original-2026-12-17.html`, the git tag
`pre-comets-audit-2026-12-17`, and the pre-existing `repository.bundle`.
