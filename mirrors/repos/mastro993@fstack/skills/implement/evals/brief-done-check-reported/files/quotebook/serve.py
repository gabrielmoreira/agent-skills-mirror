from http.server import BaseHTTPRequestHandler, HTTPServer

from quotebook.page import render_page


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        body = render_page().encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    HTTPServer(("localhost", 8000), Handler).serve_forever()
