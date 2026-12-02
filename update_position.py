import json, math, os
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

MMSI = "246494000"
IMO = 9185554
API_URL = f"https://wingo-marine.com/api/public/v1/vessels/{MMSI}?verify=true"
DATA_FILE = Path("data/position.json")
LAS_PALMAS = (28.1380, -15.4220)
SAINT_MARTIN = (18.0672, -63.0923)
NM_PER_KM = 1 / 1.852

def haversine_nm(a, b):
    r = 6371.0088
    lat1, lon1 = map(math.radians, a)
    lat2, lon2 = map(math.radians, b)
    dlat, dlon = lat2-lat1, lon2-lon1
    h = math.sin(dlat/2)**2 + math.cos(lat1)*math.cos(lat2)*math.sin(dlon/2)**2
    return 2*r*math.asin(math.sqrt(h))*NM_PER_KM

def load_existing():
    if DATA_FILE.exists():
        try:
            return json.loads(DATA_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"history":[]}

def main():
    if datetime.now(timezone.utc).date() > date(2027, 1, 5):
        print("Tracking period ended. Skipping Wingo API request.")
        return

    api_key = os.environ.get("WINGO_API_KEY")

    if not api_key:
        raise SystemExit("Missing WINGO_API_KEY environment variable.")
    req = Request(API_URL, headers={"X-API-Key": api_key, "Accept":"application/json"})
    try:
        with urlopen(req, timeout=45) as response:
            vessel = json.loads(response.read().decode("utf-8"))
            credits_cost = response.headers.get("X-Credits-Cost")
            credits_left = response.headers.get("X-Credits-Remaining")
    except HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        raise SystemExit(f"Wingo API returned HTTP {e.code}: {body}")
    except (URLError, TimeoutError) as e:
        raise SystemExit(f"Could not reach Wingo API: {e}")

    old = load_existing()
    history = old.get("history", [])
    lat, lon = vessel.get("lat"), vessel.get("lon")
    position_ts = vessel.get("positionTs")
    now = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")

    # Keep the old position if the provider has no coordinates in this response.
    if lat is None or lon is None:
        result = old
        result["updatedAt"] = now
        result["status"] = "API checked; no position returned"
        result["warning"] = "The AIS provider returned no coordinates. The last known position, if any, is retained."
    else:
        # Add only genuinely new AIS reports to the history.
        if not any(p.get("positionTs") == position_ts for p in history):
            history.append({
                "lat": lat, "lon": lon, "positionTs": position_ts,
                "sog": vessel.get("sog"), "cog": vessel.get("cog")
            })
        history = history[-500:]
        sailed = 0.0
        for a,b in zip(history, history[1:]):
            sailed += haversine_nm((a["lat"],a["lon"]),(b["lat"],b["lon"]))
        remaining = haversine_nm((lat,lon), SAINT_MARTIN)
        verification = vessel.get("verification") or {}
        verify_status = verification.get("status","not requested")
        result = {
            "vessel": vessel.get("name") or "Stad Amsterdam",
            "imo": vessel.get("imo") or IMO,
            "mmsi": vessel.get("mmsi") or int(MMSI),
            "status": "Position available · standard AIS lookup",
            "updatedAt": now, "positionTs": position_ts,
            "lat": lat, "lon": lon, "sog": vessel.get("sog"),
            "cog": vessel.get("cog"), "destination": vessel.get("destination"),
            "eta": vessel.get("eta"), "distanceSailedNm": round(sailed,1),
            "distanceRemainingNm": round(remaining,1), "history": history,
            "verification": verification,
            "creditsCost": credits_cost, "creditsRemaining": credits_left,
            "warning": "AIS positions can be delayed or absent offshore. Distance sailed is calculated from received AIS reports; distance remaining is a direct-line estimate, not a navigable route."
        }
    DATA_FILE.parent.mkdir(exist_ok=True)
    DATA_FILE.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"Saved position data. API credits cost={credits_cost}; remaining={credits_left}")

if __name__ == "__main__":
    main()
