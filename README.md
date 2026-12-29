# Christ Radio
 
Listen to live Malayalam and international Christian radio with a genuine browser audio player. Playback starts only after selecting a station. The persistent player has browser-native play/pause and volume controls, retry, stop, and broadcaster links. Artwork, search, language and program filters, local favorites, listening history, discovery, sorting, and a sleep timer remain available while listening.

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
