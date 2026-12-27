# Covenant of the Cheap

A map and tools for the Leeds exchange, on a single page at <https://yipinjustice1-oss.github.io/flight-price/>. It opens
on the map and is built for phones first.

- **Map.** Lupton, St Marks and the shops, pharmacies, stations and campus buildings around them, with
  distances and walking directions. Leaflet with OpenStreetMap tiles (free, no key). To add or remove
  a pin, edit the `PLACES` list in `animated/src/lib/places.ts`.
- **3D rooms.** A Lupton and a St Marks bedroom you can turn. Tapping something opens a pop-up that
  says whether it comes with the room and where to buy what doesn't, on Amazon and in Leeds shops. The
  words and links are in `animated/src/lib/room-items.ts`; the model is in `animated/src/lib/room.js`. It uses
  three.js, which loads only when the section is close to the screen. Until then, or with no 3D support,
  the pictures in `img/` show instead and the pop-ups still open from the buttons below.
- **Currency converter.** Pounds, euros and Singapore dollars in any direction, pounds to SGD by
  default. The rate is new every day at about 8 am Singapore time and is loaded by the page itself,
  with no key, no schedule and no SerpApi search. If it can't be loaded, the last saved rate is used
  and the page says so.
- **Train, coach and flight prices.** From Omio through
  [SerpApi](https://serpapi.com/omio-search-api). There is no schedule: Actions tab → "Check train
  prices" → Run workflow, then pick the places and the date (like `2027-02-13`). Each run uses
  one search and saves the result to `data/trains.json`. To add a place, add its Omio id to `PLACES`
  in `scripts/fetch_trains.py` and its name to both lists in `.github/workflows/check-trains.yml`.
- **Useful links.** Official pages for the railcard, buses, the university, doctors and settling in. Live
  bus times use bustimes.org, which isn't official, because West Yorkshire Metro's own page answered
  the site's owner with a 403. All were checked on 27 Dec 2026. To change one, edit
  `animated/src/lib/links.ts`. Company names in the price table go to each company's own site (`SITES` in
  `Trains.tsx`), because the links Omio gives with a lookup stop working within days.

The page is animated: headlines and pins arrive as you scroll, a strip of prices moves (it has a stop button),
and the room is yours to turn by dragging, swiping or using the arrows. With reduced motion turned on in a phone or computer, nothing moves.

## Changing the page

`index.html` and `assets/` are built files, so edit the source in `animated/` instead. Then, in that folder, run
`npm ci` once and `npm run release`, which builds the page and copies it to the top folder. New lookups in
`data/trains.json` need no build.

## Going back to the page before the animated one

The page as it was on 26 Dec 2026 is kept on the branch `before-animated`. Two ways back:

- **For good:** `git rm -rq animated assets && git checkout before-animated -- . ':!data'` on `main`, then commit and
  push. Saved train lookups stay.
- **Fast, from a phone:** repository Settings, Pages, change the branch from `main` to `before-animated`, Save.
  Change it back to `main` to return to the animated page.

Lookups stop at 60 a month, or when SerpApi says 10 or fewer searches are left, so the free plan's
250 is never reached. The SerpApi key is an Actions secret named `SERPAPI_KEY`.

## Where the numbers come from

This is kept here and off the page on purpose. The page itself shows only when each figure was checked.

- **Exchange rates:** [HexaRate](https://hexarate.paikama.co/), the market's mid rate, taken once a day
  just after midnight UTC. It doesn't name its own source, so the page compares it with
  [Frankfurter](https://frankfurter.dev/), an average of central banks' published rates, and uses
  Frankfurter instead if the two are more than 2% apart or HexaRate can't be reached. Both are free with
  no key. Checked 24 Dec 2026, 08:24 UTC, for £1: HexaRate S$1.6590, Frankfurter S$1.6621, live
  market on exchangerates.org.uk S$1.6588. Frankfurter averages a few days, so it lags.
- **Travel prices:** Omio, through SerpApi. Every saved lookup in `data/trains.json` has its time,
  passengers and SerpApi search id, and `usage` counts the searches made this month.
- **Places and positions:** OpenStreetMap, looked up on 24 Dec 2026. The small credit in the corner of
  the map has to stay: OpenStreetMap's licence asks for it.
- **3D rooms:** what comes with a room is from the university's
  [furniture page](https://accommodation.leeds.ac.uk/info/6/living_in_a_residence/25/furniture_and_facilities).
  Neither residence publishes room sizes or a floor plan, so every measurement is an estimate. The Lupton
  layout follows the 360 view and a bedroom photo on the university's
  [Lupton page](https://accommodation.leeds.ac.uk/residence/7/lupton-residences), seen on 25 Dec 2026, and
  three photos in a [room advert](https://www.spareroom.co.uk/flatshare/west_yorkshire/headingley/17491193).
  The two university photos show different rooms: one has patterned curtains, the other orange like the model.
  St Marks follows one photo in [another advert](https://www.spareroom.co.uk/flatshare/west_yorkshire/leeds/16649838).
  The photos themselves aren't used. Guessed: all sizes, the doors and what's on the door wall, and at
  St Marks the exact colours. For show only: bedding, books, plants, papers and the St Marks desk lamp.
- **Room pop-ups:** what is and isn't included is from the furniture page above and each hall's own page.
  Things "not on the university's list" (hangers, lamp, extension lead, pins) are left out of it, which
  isn't proof that a room has none. Some Lupton rooms also have a washbasin.
- **Shops:** each shop's own store page, read on 25 Dec 2026. Hours showed Christmas times then,
  so the page links to them instead of listing them. The two Dunelm prices are the only ones on the page and
  carry their date. Every Argos, Dunelm and Primark link was checked that day, a few from a saved copy
  of the page. Amazon's site couldn't be opened to check, so its links are search pages found through a
  web search, with no prices. None of the links are affiliate links.
- **Old flight fares:** Google Flights, through SerpApi. The page's former "Where these numbers come
  from" section is in `_archive/flights/index.html`.

## Files

- `index.html` and `assets/`: the built page
- `animated/`: its source, and `animated/brief/creative-brief.md`: the design and motion plan
- `img/`: a still picture of each 3D room
- `scripts/fetch_trains.py`: the train, coach and flight lookup (standard library only)
- `.github/workflows/check-trains.yml`: runs that lookup by hand
- `data/trains.json`: saved lookups
- `server.py`: optional local preview (`python3 server.py`)
- `_archive/flights/`: the old Singapore to London and Manchester fare tracker. It isn't published
  and doesn't run; its README says how to look at it or bring it back

In Google Sites, use Insert → Embed → By URL with the address above.
