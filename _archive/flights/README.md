# Archived: Singapore to London and Manchester fare tracker

Taken off the site on 24 Dec 2026. Nothing here runs or shows on the page: GitHub Pages doesn't
publish folders that start with an underscore, and GitHub only runs workflows from
`.github/workflows/`.

- `index.html`: the fare page as it was before the map and tools were added
- `scripts/fetch_prices.py`: the Google Flights check (SerpApi)
- `track-prices.yml`: the workflow that ran it
- `data/prices.json`: every fare it saved, up to 13 Dec 2026
- `README-original.md`: its setup notes

**To look at it:** run `python3 -m http.server` in this folder and open the address it prints.

**To bring it back:** move `scripts/fetch_prices.py`, `data/prices.json` and `track-prices.yml` back to
`scripts/`, `data/` and `.github/workflows/`, then put `index.html` on the site under another name.
