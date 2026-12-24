#!/usr/bin/env python3
"""
On-demand train, coach and flight prices between UK and European places.

Source: Omio, queried through SerpApi (https://serpapi.com/omio-search-api).
One run makes one search. There is no schedule: it runs only from the Actions tab.

Rules this script follows (the same as fetch_prices.py):
  * Only prices returned by the API are written to data/trains.json.
  * If a search fails, saved results are left untouched and the failure is recorded in `lastRun`.
  * It refuses to search once the month's budget is used, counting the flight checks too.

Settings (environment variables):
  SERPAPI_KEY            your SerpApi key (a GitHub Actions secret)
  FROM_PLACE, TO_PLACE   names from PLACES below, e.g. "Leeds" and "London"
  TRAVEL_DATE            YYYY-MM-DD
  EARLIEST_TIME          optional HH:MM; Omio uses it on some train routes
  UNDER_26, ADULTS, OVER_57   passengers in each age band, default 1, 0 and 0
  TRAIN_SEARCH_BUDGET    most train searches in a month, default 60
  MONTHLY_SEARCH_BUDGET  most searches of any kind in a month, default 230 (free plan is 250)
"""

import datetime as dt
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "trains.json"
FLIGHTS_FILE = ROOT / "data" / "prices.json"
API_URL = "https://serpapi.com/search.json"
ACCOUNT_URL = "https://serpapi.com/account.json"
SGT = dt.timezone(dt.timedelta(hours=8))

# Omio's own place ids. A city id covers every station in that city.
# To add a place: open its route page on omio.co.uk and take the id from the page's data.
PLACES = {
    "Leeds": "380520",
    "London": "380553",
    "Manchester": "380575",
    "Manchester Airport": "319690",
    "York": "380882",
    "Edinburgh": "380324",
    "Paris": "379727",
    "Lucerne": "373152",
    "Como": "387984",
}
# Omio prices by age band, so any age inside the band gives the same fare.
AGE_UNDER_26 = "22"
AGE_OVER_57 = "60"

MODES = {"trains": "train", "buses": "coach", "flights": "flight", "ferries": "ferry"}
MAX_PER_MODE = 15
MAX_SAVED_SEARCHES = 40
KEEP_IN_RESERVE = 10  # searches left on the SerpApi account below which this script stops


class Refused(Exception):
    """A search that was not made, or that returned nothing usable."""


def now_sgt():
    return dt.datetime.now(SGT).replace(microsecond=0)


def count(name, default):
    raw = os.environ.get(name, "").strip() or default
    if not raw.isdigit():
        raise Refused(f"{name} must be a whole number, got {raw!r}")
    return int(raw)


def read_request():
    origin = os.environ.get("FROM_PLACE", "").strip()
    dest = os.environ.get("TO_PLACE", "").strip()
    for place in (origin, dest):
        if place not in PLACES:
            raise Refused(f"unknown place {place!r}; choose from {', '.join(PLACES)}")
    if origin == dest:
        raise Refused("the two places are the same")
    raw_date = os.environ.get("TRAVEL_DATE", "").strip()
    try:
        date = dt.datetime.strptime(raw_date, "%Y-%m-%d").date()
    except ValueError:
        raise Refused(f"the date must look like 2027-02-13, got {raw_date!r}") from None
    if date < now_sgt().date():
        raise Refused(f"{raw_date} is in the past")
    earliest = os.environ.get("EARLIEST_TIME", "").strip()
    if earliest and not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", earliest):
        raise Refused(f"the earliest time must look like 09:00, got {earliest!r}")
    people = {"under26": count("UNDER_26", "1"), "adults": count("ADULTS", "0"), "over57": count("OVER_57", "0")}
    if not 1 <= sum(people.values()) <= 9:
        raise Refused("choose between 1 and 9 passengers")
    return {"from": origin, "to": dest, "date": date.isoformat(), "earliest": earliest or None, "people": people}


def search_key(req):
    p = req["people"]
    parts = [req["from"], req["to"], req["date"], f"{p['under26']}-{p['adults']}-{p['over57']}"]
    if req["earliest"]:
        parts.append(req["earliest"])
    return "|".join(parts)


def load_json(path, default):
    if not path.exists():
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_data():
    empty = {"schema": 1, "source": "Omio via SerpApi", "lastRun": {"status": "never"}, "usage": {"month": None, "searches": 0}, "searches": {}}
    return {**empty, **load_json(DATA_FILE, {})}


def save_data(data):
    # Drop the oldest saved searches first, so the file stays small.
    keep = sorted(data["searches"].items(), key=lambda kv: kv[1]["fetchedAt"])[-MAX_SAVED_SEARCHES:]
    data["searches"] = dict(keep)
    tmp = DATA_FILE.with_suffix(".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1, ensure_ascii=False)
        f.write("\n")
    tmp.replace(DATA_FILE)


def get_json(url, params):
    req = urllib.request.Request(url + "?" + urllib.parse.urlencode(params), headers={"User-Agent": "flight-price-tracker/3.0"})
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            return json.load(resp)
    except urllib.error.HTTPError as e:
        body = " ".join(e.read().decode("utf-8", "replace").split())[:300]
        raise RuntimeError(f"SerpApi HTTP {e.code}: {body}") from None


def searches_left(api_key):
    """SerpApi's own count. This call is free. Returns None if it can't be read."""
    try:
        left = get_json(ACCOUNT_URL, {"api_key": api_key}).get("total_searches_left")
        return left if isinstance(left, int) else None
    except Exception:  # noqa: BLE001 - the local budget still applies
        return None


def check_budget(data, month, api_key):
    train_budget = int(os.environ.get("TRAIN_SEARCH_BUDGET", "60"))
    total_budget = int(os.environ.get("MONTHLY_SEARCH_BUDGET", "230"))
    trains = data["usage"]["searches"]
    flight_usage = load_json(FLIGHTS_FILE, {}).get("usage") or {}
    flights = flight_usage.get("searches", 0) if flight_usage.get("month") == month else 0
    if trains >= train_budget:
        raise Refused(f"this month's {train_budget} train searches are used")
    if trains + flights >= total_budget:
        raise Refused(f"this month's budget of {total_budget} searches is used ({flights} for flights, {trains} for trains)")
    left = searches_left(api_key)
    if left is not None and left <= KEEP_IN_RESERVE:
        raise Refused(f"only {left} searches are left on the SerpApi account")


def search(req, api_key):
    p = req["people"]
    params = {
        "engine": "omio",
        "departure_id": PLACES[req["from"]],
        "arrival_id": PLACES[req["to"]],
        "outbound_date": req["date"],
        "currency": "GBP",
        "hl": "en-gb",
        "api_key": api_key,
    }
    if p["adults"]:
        params["adults"] = str(p["adults"])
    if p["under26"]:
        params["youth_ages"] = ",".join([AGE_UNDER_26] * p["under26"])
    if p["over57"]:
        params["senior_ages"] = ",".join([AGE_OVER_57] * p["over57"])
    if req["earliest"]:
        params["outbound_time"] = req["earliest"]
    payload = get_json(API_URL, params)
    status = (payload.get("search_metadata") or {}).get("status")
    if payload.get("error"):
        raise RuntimeError(f"SerpApi error: {payload['error']}")
    if status != "Success":
        raise RuntimeError(f"SerpApi search status was {status!r}")
    return payload


def omio_link(url):
    """Keep a booking link only when it is an https address on Omio's own domain."""
    try:
        parts = urllib.parse.urlsplit(url or "")
        host = (parts.hostname or "").lower()
    except ValueError:
        return None
    return url if parts.scheme == "https" and re.fullmatch(r"(?:[a-z0-9-]+\.)*omio\.(?:com|co\.uk)", host) else None


def parse_journeys(payload):
    """Every option with a real price, cheapest first, at most MAX_PER_MODE for each way to travel."""
    out = []
    for key, mode in MODES.items():
        rows = []
        for j in payload.get(key) or []:
            price = j.get("price")
            if not isinstance(price, (int, float)) or isinstance(price, bool) or price <= 0 or j.get("car_pooling"):
                continue
            dep, arr = j.get("departure_station") or {}, j.get("arrival_station") or {}
            if not dep.get("time") or not arr.get("time"):
                continue
            companies = [c.get("name") for c in (j.get("companies") or []) if c.get("name")] or [j.get("company")]
            duration = j.get("total_duration")
            rows.append({
                "mode": mode,
                "company": " + ".join(dict.fromkeys(c for c in companies if c)) or None,
                "depStation": dep.get("name"),
                "depTime": dep.get("time"),
                "arrStation": arr.get("name"),
                "arrTime": arr.get("time"),
                "durationMin": duration if isinstance(duration, int) and duration > 0 else None,
                "changes": max(len(j.get("segments") or []) - 1, 0),
                "ticketsLeft": j.get("tickets_left") if isinstance(j.get("tickets_left"), int) else None,
                "nearby": bool(j.get("alternative_route")),
                "price": round(float(price), 2),
                "link": omio_link(j.get("booking_link")),
            })
        rows.sort(key=lambda r: (r["price"], r["depTime"]))
        out += rows[:MAX_PER_MODE]
    return out


def cheapest_by_mode(journeys):
    best = {}
    for j in journeys:
        best[j["mode"]] = min(best.get(j["mode"], j["price"]), j["price"])
    return best


def main():
    data = load_data()
    started = now_sgt()
    month = started.strftime("%Y-%m")
    if data["usage"].get("month") != month:
        data["usage"] = {"month": month, "searches": 0}
    label = "Train check"
    try:
        req = read_request()
        label = f"{req['from']} to {req['to']} on {req['date']}"
        api_key = os.environ.get("SERPAPI_KEY", "").strip()
        if not api_key:
            raise Refused("SERPAPI_KEY is not set. Add it under Settings > Secrets and variables > Actions")
        check_budget(data, month, api_key)
        payload = search(req, api_key)
        data["usage"]["searches"] += 1
        journeys = parse_journeys(payload)
        if not journeys:
            raise Refused("Omio returned no prices. Tickets for this date may not be on sale yet")
    except Exception as e:  # noqa: BLE001 - record any failure, never invent data
        data["lastRun"] = {"at": started.isoformat(), "status": "error", "message": f"{label}: {e}"}
        save_data(data)
        print(f"::error::{label}: {e}")
        return 1

    key = search_key(req)
    best = cheapest_by_mode(journeys)
    checks = (data["searches"].get(key) or {}).get("checks", [])
    data["searches"][key] = {
        **req,
        "fetchedAt": started.isoformat(),
        "searchId": (payload.get("search_metadata") or {}).get("id"),
        "currency": "GBP",
        "journeys": journeys,
        "checks": (checks + [{"t": started.isoformat(), "best": best}])[-30:],
    }
    data["lastRun"] = {"at": started.isoformat(), "status": "ok", "message": f"Checked {label}"}
    save_data(data)
    summary = ", ".join(f"{mode} from £{price:.2f}" for mode, price in best.items())
    print(f"{label}: {len(journeys)} options, {summary}. {data['usage']['searches']} train searches used this month.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
