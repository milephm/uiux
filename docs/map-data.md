# Map data

The map of Hà Nội is a vector map we serve ourselves (FR-24). It is one file, `app/public/map/hanoi.pmtiles` (a [PMTiles v3](https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md) archive of Mapbox Vector Tiles), plus a small `app/public/map/hanoi.json` with its size in bytes and build.

| | |
|---|---|
| Source | Protomaps daily build `20261127` (`https://build.protomaps.com/20261127.pmtiles`, schema 4.15.2), read with HTTP range requests; only the tiles below were fetched |
| Bounding box | lon 105.76 to 105.88, lat 20.97 to 21.06 (min lon, min lat, max lon, max lat = `105.76,20.97,105.88,21.06`): the 27 demo places lie between lat 20.993 and 21.042 and lon 105.787 and 105.855, so the box adds 2 to 3 km all round |
| Zoom | 0 to 15 (vector tiles are drawn larger beyond 15) |
| Tiles | 180, kept gzip-compressed as in the source |
| Size | 8,088,871 bytes (7.71 MiB, shown to visitors as "8 MB"); `hanoi.json` 85 bytes. Largest share: zoom 15, 3.92 MiB; zoom 14, 1.40 MiB |
| Limits | target 8 MB, hard limit 20 MB (Cloudflare Pages caps one file at 25 MiB) |

## Rebuild

From `app/` (Node 22.18 or newer; `npm ci` first):

```bash
node scripts/build-map.ts --build 20261127 --max-zoom 15 --bbox 105.76,20.97,105.88,21.06
# the same as: npm run map:build   (these values are the defaults)
```

Pick a build name at `https://maps.protomaps.com/builds/` (a recent one; the newest day may still be uploading). The run is a one-off of about a minute: it makes at most 4 requests at a time, retries each with growing waits, and reads the tiles only. It prints the size per zoom level and finishes by reading every tile of the new file back with the `pmtiles` reader and comparing it with the source, so a file that is written is a file that reads. If the size passes 8 MB, lower `--max-zoom` (zoom 14 is about 4 MB); if the places move outside the box, change `--bbox`.

The output is deterministic: the same build, box and zoom give the same bytes. Commit both files in `app/public/map/`. A phone that saved the old file keeps it until the visitor removes it (Settings → Offline map) and saves again.

## Why a PMTiles file and not `{z}/{x}/{y}.mvt` files

- One file is one request to save and one entry in Cache Storage; 180 files (and their directories) would be 180 requests, and a `manifest` to keep in step.
- Pages serves the file with HTTP range requests, so an online phone that has not saved it reads only the tiles it shows (about 0.2 to 0.5 MB for a first view of the Old Quarter) from the same file.
- The writer is small (`app/scripts/pmtiles-writer.ts`, about 200 lines: 127-byte header, root directory with varint, delta-coded Hilbert tile ids, leaf directories only when the root would pass the first 16 KiB, gzip-compressed directories and metadata, tile data in id order with identical tiles stored once). The `pmtiles` package only reads archives, so the writer is ours; `app/src/map/writer.test.ts` writes archives and reads them back with the package.
- Both choices come out at the same size (the tiles are the same bytes); the single file is simpler.

## How the app uses it

- `app/src/ui/StallMap.tsx` draws it with `protomaps-leaflet` (flavor `light`, `dark` or, in sun mode, `white`, following Appearance and Sun mode) and uses OpenStreetMap raster tiles for any tile that does not touch the box, and for everything when the file cannot be read (offline and not saved).
- The file is not in the service worker's precache (`globPatterns` in `app/vite.config.ts` does not match `.pmtiles`) and nothing fetches it on first load.
- Saving for offline use (`app/src/state/offlineMap.ts`, shown by `app/src/ui/OfflineMap.tsx` in Settings and above the map on Explore): the visitor presses **Save the map for offline**; the file is downloaded once with progress, checked (it starts with `PMTiles` and has the size in `hanoi.json`) and put in Cache Storage (`streetbite-map`). The service worker's cache cannot answer range requests, so the app reads the saved copy itself: a custom PMTiles `Source` (`app/src/map/archive.ts`) cuts byte ranges out of the saved Blob, and asks the server only when nothing is saved.

## Credit

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL); tiles from the [Protomaps](https://protomaps.com) basemap build. The map shows "Protomaps · © OpenStreetMap contributors" in its credit line, beside Leaflet's.
