# Gedi stats

A small Cloudflare Worker with a D1 database. It keeps anonymous play counts for the game: no names, no IP addresses.

- `POST /e` takes events from the game.
- `GET /data?r=7` returns the numbers for the stats page. It needs the header `x-key` with your `ADMIN_KEY`.
