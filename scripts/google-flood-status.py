"""Fetch the latest quality-verified Google Flood Hub statuses for Malaysia."""

import getpass
import json
import os
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


URL = "https://floodforecasting.googleapis.com/v1/floodStatus:searchLatestFloodStatusByArea"


def fetch_statuses(api_key):
    payload = {"regionCode": "MY", "pageSize": 100, "includeNonQualityVerified": False}
    statuses = []
    seen_tokens = set()
    while True:
        request = Request(
            URL,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json", "X-Goog-Api-Key": api_key},
            method="POST",
        )
        with urlopen(request, timeout=30) as response:
            page = json.load(response)
        statuses.extend(page.get("floodStatuses", []))
        token = page.get("nextPageToken")
        if not token:
            return statuses
        if token in seen_tokens:
            raise ValueError("Google returned a repeated page token.")
        seen_tokens.add(token)
        payload["pageToken"] = token


def main():
    api_key = os.environ.get("GOOGLE_FLOOD_API_KEY", "").strip()
    if not api_key and sys.stdin.isatty():
        api_key = getpass.getpass("Google Flood Forecasting API key: ").strip()
    if not api_key:
        print("Set GOOGLE_FLOOD_API_KEY or run from an interactive PowerShell window.", file=sys.stderr)
        return 2

    try:
        statuses = fetch_statuses(api_key)
    except HTTPError as error:
        print(f"Google Flood Forecasting API returned HTTP {error.code}.", file=sys.stderr)
        if error.code in (400, 401, 403):
            print("Check that the key is valid and your project has Flood Forecasting API access.", file=sys.stderr)
        return 1
    except (URLError, TimeoutError, ValueError) as error:
        print(f"Could not fetch flood statuses: {error}", file=sys.stderr)
        return 1

    print(json.dumps({"regionCode": "MY", "count": len(statuses), "floodStatuses": statuses}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
