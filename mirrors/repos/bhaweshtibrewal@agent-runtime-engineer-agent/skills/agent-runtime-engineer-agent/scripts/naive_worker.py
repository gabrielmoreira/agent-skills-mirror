#!/usr/bin/env python3
"""The worker most people write first: post, charge, done. Run it through kill_test.py to see where it goes wrong."""
import json
import os
import urllib.request

BASE = os.environ["OUTSIDE_URL"]


def send(path, body):
    req = urllib.request.Request(BASE + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=5))


send("/messages", {"text": "Your order left today."})
send("/charges", {"amount": 200, "currency": "usd"})
