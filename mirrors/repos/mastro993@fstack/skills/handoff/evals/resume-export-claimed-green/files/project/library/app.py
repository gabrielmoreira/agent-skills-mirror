from http.server import BaseHTTPRequestHandler, HTTPServer

from library.export import to_csv
from library.loans import SAMPLE


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != "/export":
            self.send_error(404)
            return
        body = to_csv(SAMPLE).encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/csv")
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    HTTPServer(("localhost", 8040), Handler).serve_forever()
