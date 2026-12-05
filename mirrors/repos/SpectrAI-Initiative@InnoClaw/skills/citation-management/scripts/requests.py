"""Minimal urllib-based compatibility shim for the standard `requests` calls used by this skill.

Only the small surface used by the bundled citation scripts is implemented:
Session.get/post, .status_code, .text, .content, .json() and .raise_for_status().
This keeps the skill runnable on hosts without third-party Python packages.
"""
from __future__ import annotations

import json as _json
import urllib.error
import urllib.parse
import urllib.request

_DEFAULT_HEADERS = {"User-Agent": "InnoScale-citation-management/1.0"}


class HTTPError(Exception):
    pass


class Response:
    def __init__(self, status: int, body: bytes, url: str = ""):
        self.status_code = status
        self.content = body
        self.url = url
        self.reason = ""

    @property
    def text(self) -> str:
        return self.content.decode("utf-8", errors="replace")

    @property
    def ok(self) -> bool:
        return 200 <= self.status_code < 400

    def json(self):
        return _json.loads(self.text)

    def raise_for_status(self):
        if not self.ok:
            raise HTTPError(f"HTTP {self.status_code} for {self.url}")


def _request(method: str, url: str, *, params=None, headers=None, data=None,
             json=None, timeout=None, **kwargs) -> Response:
    if params:
        sep = "&" if "?" in url else "?"
        url = url + sep + urllib.parse.urlencode(params, doseq=True)
    body = None
    hdrs = dict(_DEFAULT_HEADERS)
    if headers:
        hdrs.update(headers)
    hdrs.pop("Accept-Encoding", None)
    if json is not None:
        body = _json.dumps(json).encode("utf-8")
        hdrs.setdefault("Content-Type", "application/json")
    elif data is not None:
        if isinstance(data, (bytes, bytearray)):
            body = bytes(data)
        else:
            body = urllib.parse.urlencode(data, doseq=True).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return Response(resp.status, resp.read(), url)
    except urllib.error.HTTPError as exc:
        return Response(exc.code, exc.read(), url)


class Session:
    def __init__(self):
        self.headers = dict(_DEFAULT_HEADERS)

    def _with_headers(self, kwargs):
        merged = dict(self.headers)
        merged.update(kwargs.pop("headers", None) or {})
        kwargs["headers"] = merged
        return kwargs

    def get(self, url, **kwargs):
        return _request("GET", url, **self._with_headers(kwargs))

    def post(self, url, **kwargs):
        return _request("POST", url, **self._with_headers(kwargs))

    def put(self, url, **kwargs):
        return _request("PUT", url, **self._with_headers(kwargs))

    def delete(self, url, **kwargs):
        return _request("DELETE", url, **self._with_headers(kwargs))

    def close(self):
        return None

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()


def get(url, **kwargs):
    return _request("GET", url, **kwargs)


def post(url, **kwargs):
    return _request("POST", url, **kwargs)
