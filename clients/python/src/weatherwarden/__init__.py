"""A small client for the public WeatherWarden API. Show the "attribution" lines of an answer with its data."""

import json
from urllib.error import HTTPError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

__version__ = "0.1.0"
__all__ = ["WeatherWarden", "WeatherWardenError"]


class WeatherWardenError(Exception):
    def __init__(self, code, status, retry_after_seconds=None):
        super().__init__(f"WeatherWarden API answered {status}: {code}")
        self.code = code
        self.status = status
        self.retry_after_seconds = retry_after_seconds


class WeatherWarden:
    def __init__(self, base_url="https://weather-warden.vercel.app", api_key=None, timeout=20, opener=urlopen):
        self._base = base_url.rstrip("/") + "/api/v1"
        self._headers = {"Accept": "application/json", "User-Agent": f"weatherwarden-python/{__version__}"}
        if api_key:
            self._headers["Authorization"] = f"Bearer {api_key}"
        self._timeout = timeout
        self._open = opener

    def _get(self, path):
        request = Request(self._base + path, headers=self._headers)
        try:
            with self._open(request, timeout=self._timeout) as response:
                return json.load(response)
        except HTTPError as error:
            try:
                code = json.load(error).get("error", error.reason)
            except ValueError:
                code = error.reason
            retry = error.headers.get("Retry-After")
            raise WeatherWardenError(code, error.code, int(retry) if retry else None) from error

    def _city(self, slug, rest=""):
        return self._get(f"/city/{quote(slug, safe='')}{rest}")

    def cities(self):
        return self._get("/cities")

    def city(self, slug):
        return self._city(slug)

    def hourly(self, slug):
        return self._city(slug, "/hourly")

    def daily(self, slug):
        return self._city(slug, "/daily")

    def air_quality(self, slug, source=None):
        return self._city(slug, "/aq?" + urlencode({"source": source}) if source else "/aq")

    def accuracy(self, slug):
        return self._city(slug, "/accuracy")

    def ward(self, slug, ward):
        return self._city(slug, f"/ward/{quote(ward, safe='')}")
