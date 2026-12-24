# Leeds map and tools

A single page for the Leeds exchange, at <https://yipinjustice1-oss.github.io/flight-price/>. It opens
on the map and is built for phones first.

- **Map.** Lupton, St Marks and the shops, pharmacies, stations and campus buildings around them, with
  distances and walking directions. Leaflet with OpenStreetMap tiles (free, no key). To add or remove
  a pin, edit the `PLACES` list in `index.html`.
- **Currency converter.** Pounds, euros and Singapore dollars in any direction, pounds to SGD by
  default. Rates come from [Frankfurter](https://frankfurter.dev/) (free, no key), loaded by the page
  itself. If they can't be loaded, the last saved rate is used and the page says so.
- **Train, coach and flight prices.** From Omio through
  [SerpApi](https://serpapi.com/omio-search-api). There is no schedule: Actions tab → "Check train
  prices" → Run workflow, then pick the places and the date (like `2027-02-13`). Each run uses
  one search and saves the result to `data/trains.json`. To add a place, add its Omio id to `PLACES`
  in `scripts/fetch_trains.py` and its name to both lists in `.github/workflows/check-trains.yml`.

Lookups stop at 60 a month, or when SerpApi says 10 or fewer searches are left, so the free plan's
250 is never reached. The SerpApi key is an Actions secret named `SERPAPI_KEY`.

## Where the numbers come from

This is kept here and off the page on purpose. The page itself shows only when each figure was checked.

- **Exchange rates:** Frankfurter, a blend of rates published by central banks (mid-market), loaded each
  time the page opens.
- **Travel prices:** Omio, through SerpApi. Every saved lookup in `data/trains.json` has its time,
  passengers and SerpApi search id, and `usage` counts the searches made this month.
- **Places and positions:** OpenStreetMap, looked up on 24 Dec 2026. The small credit in the corner of
  the map has to stay: OpenStreetMap's licence asks for it.
- **Old flight fares:** Google Flights, through SerpApi. The page's former "Where these numbers come
  from" section is in `_archive/flights/index.html`.

## Files

- `index.html`: the page
- `scripts/fetch_trains.py`: the train, coach and flight lookup (standard library only)
- `.github/workflows/check-trains.yml`: runs that lookup by hand
- `data/trains.json`: saved lookups
- `server.py`: optional local preview (`python3 server.py`)
- `_archive/flights/`: the old Singapore to London and Manchester fare tracker. It isn't published
  and doesn't run; its README says how to look at it or bring it back

In Google Sites, use Insert → Embed → By URL with the address above.
