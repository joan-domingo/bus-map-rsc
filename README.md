# QuanTriga.com

QuanTriga.com is a real-time Moventis bus map for stops and lines across
service areas in Catalonia and Navarra, including Alt Penedès, Baix Penedès,
Barcelona, Carrilets, Garraf, Girona/Costa Brava, Lleida, Llobregat, Maresme,
Pamplona, and the Vallès. The interface is in Catalan and includes line-specific
pages, live arrivals, starred stops, location-based navigation, and two stop
views.

## Requirements

- [Bun](https://bun.sh/)
- A public Mapbox access token with the required Maps APIs enabled

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=your_public_mapbox_token
```

This token is exposed to the browser by design. Use a public token, restrict it
to the production and development origins, and do not commit `.env.local`.

## Development

```bash
bun install
bun run dev
```

Open [http://localhost:5173](http://localhost:5173).

Useful project commands:

```bash
bun run test
bun run lint
bun run build
bun run start
```

`bun run start` serves the production build on port `5173`; run `bun run build`
first.

## Pages and data

- `/` — map of bus stops and lines.
- `/linies` — index of line pages.
- `/linia/[line]` — canonical page for a bus line.
- `/linea/[line]` — legacy Spanish-path redirect to the canonical line page.

Stop and route data is stored in the repository under `public/stops/`, with
line metadata in `lib/utils/busLineData.json`. To refresh this snapshot from
Moventis, run:

```bash
bun run downloadData
```

This command makes network requests, rewrites generated data files, and removes
files for retired lines. Review its changes before committing them. Live
arrival times are fetched separately when a stop is selected.

## Stop views

The departures sheet is the default stop view. **Vista clàssica** switches to a
Mapbox card anchored to the selected stop, showing live arrivals. The selected
view is remembered by the browser across pages and visits.
