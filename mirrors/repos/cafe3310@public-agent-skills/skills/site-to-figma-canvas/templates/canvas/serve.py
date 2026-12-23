#!/usr/bin/env python3
"""Zero-dependency local HTTP server for the Site-to-Figma Infinite Canvas."""
import http.server
import os
import socket
import socketserver
import sys
import webbrowser

os.chdir(os.path.dirname(os.path.abspath(__file__)))
start_port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765

def find_port(p):
    for port in range(p, p + 40):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", port)) != 0:
                return port
    return 0

port = find_port(start_port)
Handler = http.server.SimpleHTTPRequestHandler
with socketserver.TCPServer(("127.0.0.1", port), Handler) as httpd:
    actual = httpd.server_address[1]
    url = f"http://127.0.0.1:{actual}/index.html"
    print(f"Serving Infinite Canvas Studio at {url}", flush=True)
    if "--no-open" not in sys.argv:
        webbrowser.open(url)
    httpd.serve_forever()
