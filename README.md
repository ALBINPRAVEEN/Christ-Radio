<div align="center">
  <a href="https://christ.albinpraveen.com">
    <img src="site/icon-192.png" width="100" alt="Christ Radio app icon">
  </a>

  <h1>Christ Radio</h1>
  <h3>പ്രത്യാശയുടെ ശബ്ദം · A moment of faith and hope.</h3>

  <p>Malayalam Christian worship, prayer and spiritual radio — live in your browser.</p>

  <a href="https://christ.albinpraveen.com"><img src="https://img.shields.io/badge/Listen%20live-EBC76F?style=for-the-badge&logo=radio&logoColor=251B3B" alt="Listen live"></a>
  <a href="https://github.com/ALBINPRAVEEN/Christ-Radio/issues"><img src="https://img.shields.io/badge/Request%20a%20station-251B3B?style=for-the-badge&logo=github&logoColor=white" alt="Request a station"></a>
  <a href="https://albinpraveen.com"><img src="https://img.shields.io/badge/Portfolio-222222?style=for-the-badge&logo=firefoxbrowser&logoColor=white" alt="Portfolio"></a>

  <br>

  <img src="https://img.shields.io/badge/Language-Malayalam-251B3B?style=flat-square" alt="Malayalam">
  <img src="https://img.shields.io/badge/PWA-Installable-EBC76F?style=flat-square&logo=pwa&logoColor=251B3B" alt="Installable PWA">
  <img src="https://img.shields.io/badge/Playback-Browser%20native-251B3B?style=flat-square" alt="Native browser playback">
  <img src="https://img.shields.io/badge/Account-Not%20required-EBC76F?style=flat-square" alt="No account required">

  <p><a href="#features">Features</a> · <a href="#station-discovery">Station discovery</a> · <a href="#getting-started">Getting started</a> · <a href="#contributing">Contributing</a></p>

  <a href="https://christ.albinpraveen.com"><img src="docs/desktop.png" width="100%" alt="Christ Radio desktop interface in dark mode"></a>
</div>

## Features

<table>
  <tr>
    <td width="50%" valign="top"><h3>🎧 Listen live</h3>Built-in audio player, play/pause, volume, previous/next, random station, retry, alternate streams when available, and a persistent listening bar.</td>
    <td width="50%" valign="top"><h3>🔎 Find your station</h3>Browse Malayalam worship, prayer and teaching stations. Search, sort, switch grid/list views and discover a station of the day.</td>
  </tr>
  <tr>
    <td valign="top"><h3>❤️ Make it yours</h3>Favorites, personal collections, six numbered station presets, listening history, listening statistics and favorites import/export.</td>
    <td valign="top"><h3>🌙 Listen comfortably</h3>Light, dark and system themes, English/Malayalam interface, sleep timer, calendar reminders, and data saver.</td>
  </tr>
  <tr>
    <td valign="top"><h3>📱 Take it anywhere</h3>Installable progressive web app, mobile-first layout, device media controls, simplified car mode and Cast/AirPlay on supported devices.</td>
    <td valign="top"><h3>🔗 Share a station</h3>Direct station links, QR codes and native device sharing where supported. Links select the station and attempt playback; browsers may require a Play tap.</td>
  </tr>
</table>

<table>
  <tr>
    <td width="35%" align="center"><a href="https://christ.albinpraveen.com"><img src="docs/mobile.png" width="280" alt="Christ Radio mobile interface in light mode"></a></td>
    <td valign="middle">
      <h3>Designed for everyday listening</h3>
      <p>One familiar experience across desktop and mobile. Install it from your browser, keep your favorite stations close, and switch between light and dark themes at any time.</p>
      <p>Station images use existing broadcaster logos or distinct, locally generated artwork when an official logo is unavailable.</p>
      <p><a href="https://christ.albinpraveen.com"><strong>Open Christ Radio →</strong></a></p>
    </td>
  </tr>
</table>

## Station discovery

The station directory is maintained through an automated, review-first GitHub Actions workflow. It runs daily and can also be started manually from [Actions](https://github.com/ALBINPRAVEEN/Christ-Radio/actions).

```mermaid
flowchart TD
    A["Daily discovery"] --> B["Find Malayalam stations in Radio Browser"]
    B --> C["Filter Christian stations · HTTPS · duplicates"]
    C --> D["Check availability metadata and assign artwork"]
    D --> E["Open or update discovery pull request"]
    E --> F["Review language and playback"]
    F --> G["Merge to main"]
    G --> H["Deploy automatically on Vercel"]
```

- Discovery proposes up to ten new candidates per run and may suggest alternate stream addresses.
- Existing broadcaster logos are preserved. Stations without suitable artwork receive a distinct local image during the build.
- Candidates do not go live until reviewed and merged. Directory metadata and HTTP header checks are useful indicators, not guarantees of playable audio or language accuracy.

## Technology

<div align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js">
  
  <img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions">
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel">
  <img src="https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare">
</div>

## Getting started

You only need Node.js, npm and a modern browser. Python 3 is used below solely to serve the static site locally.

```bash
git clone https://github.com/ALBINPRAVEEN/Christ-Radio.git
cd Christ-Radio
npm test
python3 -m http.server 8080 --directory site
```

Open [http://localhost:8080](http://localhost:8080). No API keys, database or listener account are required.

| Command | Purpose |
| --- | --- |
| `npm test` | Generate missing station artwork and run the test suite |
| `npm run artwork` | Regenerate station-specific artwork |
| `node scripts/check-streams.mjs` | Check existing station availability through HTTP headers |
 
<details>
<summary><strong>Repository structure</strong></summary>

```text
Christ-Radio/
├── site/
│   ├── index.html              # App shell
│   ├── styles.css              # Responsive design, themes
│   ├── app.js                  # Catalog and station navigation
│   ├── radio-player.js         # Audio playback and failure handling
│   ├── stations.js             # Curated directory
│   ├── discovered.js           # Reviewed discoveries
│   ├── features.js             # Language, metadata and media tools
│   ├── presets.js              # Station presets
│   ├── extras.js / more.js     # Additional listening tools
│   ├── logos/                  # Station artwork
│   └── sw.js                   # Offline app shell
├── scripts/                    # Discovery, stream checks, artwork
├── tests/                      # Automated tests
├── docs/                       # Interface screenshots
└── vercel.json                 # Deployment and security headers
```

</details>

<details>
<summary><strong>Keyboard shortcuts</strong></summary>

| Shortcut | Action |
| --- | --- |
| <kbd>/</kbd> | Focus station search |
| <kbd>1</kbd>–<kbd>6</kbd> | Play a saved preset |
| <kbd>Space</kbd> | Play or pause the selected station |
| <kbd>M</kbd> | Mute / unmute |
| <kbd>Alt</kbd> + <kbd>←</kbd> / <kbd>→</kbd> | Previous / next station |

Shortcuts apply outside form fields and dialogs.

</details>

## Privacy and playback

- Preferences, favorites and listening history stay in local browser storage. No listener login is required.
- The app connects directly to broadcaster streams over HTTPS; it does not store or rehost broadcasts. Your connection to the stream is subject to the provider's policies.
- Content Security Policy and other security headers are configured in `vercel.json`.
- Live broadcasts require an internet connection. The installed app shell can be opened offline, but audio cannot be played offline.
- Streams may change or become unavailable, and some browser/device combinations may not support every format. The player includes retry and station information links. See [stream sources](STREAM-SOURCES.md) for provenance; automated tests do not play live broadcasts.

## Contributing

Found a station that is missing or no longer works?

1. [Open an issue](https://github.com/ALBINPRAVEEN/Christ-Radio/issues/new) with the station name, website, language and issue.
2. For a new station, include a public HTTPS stream provided by the broadcaster when available.
3. Review proposed additions, verify language and playback, and run the tests before submitting a pull request.

## Related project

[**Malayalam Radio**](https://malayalam.albinpraveen.com) — explore Malayalam FM and online radio from Kerala and around the world. · [GitHub](https://github.com/ALBINPRAVEEN/Malayalam-Radio)

---

<div align="center">
  <a href="https://albinpraveen.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="site/brand-dark.png">
      <img src="site/brand-light.png" width="70" alt="Albin Praveen">
    </picture>
  </a>

  <p><strong>Albin Praveen</strong></p>
  <a href="https://albinpraveen.com"><img src="https://img.shields.io/badge/Website-251B3B?style=flat-square&logo=firefoxbrowser&logoColor=white" alt="Website"></a>
  <a href="https://github.com/ALBINPRAVEEN"><img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub"></a>
  <a href="mailto:hi@albinpraveen.com"><img src="https://img.shields.io/badge/Contact-EBC76F?style=flat-square&logo=gmail&logoColor=251B3B" alt="Email"></a>
  <a href="https://buymeacoffee.com/ALBINPRAVEEN"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=flat-square&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>
</div>
