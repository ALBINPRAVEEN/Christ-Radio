# Christ Radio

A lightweight directory of Malayalam Christian radio and ministry broadcasters. Search stations, filter by programming, and save favorites in your browser. Links open official ministry or broadcaster websites; playback availability is managed by each broadcaster.

The previous jukebox used legacy insecure HTTP streams and outdated streaming endpoints. This version uses maintained broadcaster links, without proxying or rehosting audio.

## Development

Run `npm test` to validate station URLs, search, filters and favorites. Serve the `site/` directory with any static server. Vercel runs the tests and publishes that directory.

- `site/index.html` — accessible station directory
- `site/stations.js` — broadcaster links and filters
- `site/app.js` — search, categories and favorites
- `site/styles.css` — responsive styles
- `tests/stations.test.js` — automated data and filtering tests

Originally created by Albin Praveen.
