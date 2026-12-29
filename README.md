# Christ Radio
 
Listen to live Malayalam Christian radio with a genuine browser audio player. Playback starts only after selecting a station. The persistent player has browser-native play/pause and volume controls, retry, stop, and broadcaster links. Artwork, search, program filters, local favorites, listening history, discovery, sorting, and a sleep timer remain available while listening.

Stream addresses were restored from the project's original GitHub source, official broadcaster pages, and recently checked public Radio Browser station metadata. Each retained source returned HTTP 200 with audio or HLS content-type metadata during a HEAD-only check on December 29, 2026. This is not proof of continuous live audio or codec compatibility. No live audio was downloaded or played during verification. Insecure HTTP addresses, embedded players and third-party CORS bypasses were not reused. Where no suitable HTTPS direct stream was found, other stations with existing secure stream addresses replaced those entries. Streams can become unavailable, change format, or reject browser playback; the UI reports failures and provides a broadcaster fallback. No content is stored, scraped, extracted, or rehosted.

## Development
Run `npm test` to validate source URLs, search, filters and favorites. Serve the `site/` directory through a static web server. Vercel runs the configured build and publishes that directory.

- `site/stations.js` — station catalog
- `site/radio-player.js` — native audio lifecycle, retry and error states
- `site/app.js` — search, filters, favorites and station actions
- `site/styles.css` — existing responsive design and listening bar
- `tests/stations.test.js` — catalog and source validation

Tests use synthetic silence only, not live broadcasts. Current live broadcaster availability is not guaranteed.

Originally created by Albin Praveen.

### Listening tools

- Grid and list layouts, sorting by favorites or listening history, quick resume and clearable history.
- Previous, next, random station, pause/resume, favorites, shareable station links and keyboard shortcuts.
- Native audio controls and device media-session controls (where supported).
- Saved volume/mute and sleep timer with a live countdown (15–120 minutes).
- Preferences are local to the browser. The homepage never starts playback; direct station links attempt playback subject to browser rules.

### Personalized listening
Pin up to six stations in numbered presets and use the 1–6 keyboard shortcuts.
Share a station from its card or the player; shared links open that station directly and attempt playback. Browser autoplay rules may require the recipient to press Play.
Install from the app's install button (or the browser menu); the app shell is available offline, but live broadcasts require a connection. Light / dark / system themes use the matching Albin Praveen logo, linked to the portfolio.

### Station artwork
Real broadcaster images already in the directory are preserved. Stations without an available image receive individually generated, original PNG radio artwork (no initials or remote images). The build generates deterministic station-ID-specific art for all current and newly discovered stations before tests. Discovery pull requests include the new station’s generated image path.

Discovery checks directory-reported availability and existing broadcaster HTTP headers without downloading broadcast audio. Header checks can be inconclusive, and discovered stream candidates still require human playback/language review before merging.
