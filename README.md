# Teaching Tools

A static collection of classroom games, worksheet generators and other teaching utilities. Open `index.html` for the launcher. Each numbered HTML file is a standalone tool; many generate a separate student-facing HTML game. Some older or backup pages are not linked from the launcher.

## Run locally

No build is required for most pages. From the repository root, run:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/`. A local server is useful because browser security rules can restrict features when opening files directly. The repository also supports Jekyll / GitHub Pages. `_config.yml` excludes development files and `repository.bundle` from Jekyll's output; it does not remove the bundle from Git history or prevent access to it through the GitHub repository itself. If the site is deployed without Jekyll, configure equivalent exclusions in that deployment method.

## Privacy and connectivity

Do not assume every tool is offline or that input stays on the device. Check the individual tool and the service's terms before using sensitive information, student work or recordings. In particular:

- **018 Image Generator** sends prompts to Hugging Face; if enabled, Google Gemini also receives prompts and selected images for analysis. Keys are encrypted in browser local storage using the chosen password; this does not protect an unlocked session from malicious scripts or extensions.
- **020 Text To Speech Beta** sends text and any voice samples to ElevenLabs, with the API key in requests. The launcher’s **021** card links to an external Hugging Face Space with its own behavior and privacy terms.
- The separate **021 TTS Voice Clone.html** sends its API key, text and voice samples directly to Fish Audio. It no longer uses the public CORS proxy. Fish Audio may block direct browser requests; if so, this standalone file will not work without a trusted, properly configured backend or provider-supported browser access. No such backend is included. Obtain the speaker's consent before using a voice recording.
- **023 OCR text from image Extractor** sends document images to Google Gemini and stores the Gemini key in browser local storage.
- Other tools may load libraries, fonts, models or media from third-party hosts, or use network APIs. A loaded page is not necessarily functional offline. The IELTS offline ZIP is a separate, specifically packaged resource; external links inside it still require internet.

Local storage is shared by pages on the same origin and can be read by scripts running there. Avoid entering sensitive keys on untrusted copies of the site; restrict and rotate keys with the provider as appropriate.

## Tests

Install Node.js 20 or newer and `unzip`, then:

```sh
npm ci
npx playwright install chromium
npm test
```

On Linux, Playwright may also need system dependencies; `npx playwright install --with-deps chromium` installs them where supported. The tests use jsdom and a headless Chromium browser to cover exporting, playing and re-importing tools 001 and 003, validation, injection edge cases, voice-key verification, launcher links and IELTS offline ZIP consistency. They do not call paid services and do not test every tool. The same checks run in GitHub Actions, along with the Jekyll build.

## Updating games and offline packages

- Test both the editor and the generated student file, including preview, download, re-import and optional next-game links. Only load game HTML from people you trust: a linked next-game file is itself executable HTML.
- Use HTML-safe JSON serialization for values inside generated `<script>` elements. Use DOM properties or `textContent` for user-provided text; do not interpolate it into `innerHTML`. Preserve compatibility when changing the import format.
- Keep launcher links and filenames in sync. When editing the IELTS reviewer, audio or PDFs, regenerate `IELTS-Reviewer-Offline.zip` and the print pack as appropriate. `UPLOAD-CHECKLIST.txt` records the intended contents. The test suite checks the offline ZIP against copies present at the repository root.
- `repository.bundle`, a large Git bundle containing historical refs, was removed from the current working tree after a backup was confirmed. It remains in Git history and may exist in previously published copies; deleting it from the current tree or excluding it from Jekyll does not erase those copies.
