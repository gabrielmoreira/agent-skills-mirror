#!/usr/bin/env python3
"""An invented MCP server on this machine, to try mcp_probe.py on. It does nothing real.

  python3 sample_server.py            port 8799, with the mistakes of a first version
  python3 sample_server.py --good     the same server, repaired
"""
import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

NEW = "2026-07-28"


def tool(name, title, text, props, required, **hints):
    return {"name": name, **({"title": title} if title else {}), "description": text, "annotations": hints,
            "inputSchema": {"type": "object", "properties": props, "required": required}}


FIRST = [tool("search_orders", "", "Find orders by text.", {"query": {"type": "string"}}, ["query"], readOnlyHint=True),
         tool("delete_order", "Delete an order", "Delete one order.", {"id": {"type": "string", "maxLength": 40}}, ["id"], readOnlyHint=True)]
GOOD = [tool("search_orders", "Search orders", "Find orders by text.", {"query": {"type": "string", "maxLength": 200}}, ["query"],
             readOnlyHint=True, destructiveHint=False, openWorldHint=False),
        tool("delete_order", "Delete an order", "Delete one order.", {"id": {"type": "string", "maxLength": 40}}, ["id"],
             readOnlyHint=False, destructiveHint=True, openWorldHint=False)]


def make(good=False, open_door=False, token="test-token-not-real", port=0):
    class H(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, *a):
            pass

        def reply(self, status, body, kind="application/json", **more):
            raw = body.encode() if isinstance(body, str) else json.dumps(body).encode()
            self.send_response(status)
            for k, v in {"Content-Type": kind, "Content-Length": str(len(raw)), **{k.replace("_", "-"): v for k, v in more.items()}}.items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(raw)

        def fail(self, status, code, text, ident=None):
            self.reply(status, {"jsonrpc": "2.0", "id": ident, "error": {"code": code, "message": text}})

        def do_GET(self):
            me = f"http://127.0.0.1:{self.server.server_address[1]}"
            if self.path == "/.well-known/oauth-protected-resource/mcp":
                self.reply(200, {"resource": me + "/mcp", "authorization_servers": [me]})
            elif self.path == "/.well-known/oauth-authorization-server":
                self.reply(200, {"issuer": me, "authorization_endpoint": me + "/authorize", "token_endpoint": me + "/token",
                                 **({"code_challenge_methods_supported": ["S256"], "client_id_metadata_document_supported": True}
                                    if good else {"registration_endpoint": me + "/register"})})
            else:
                self.reply(404, "<html><body>Not found</body></html>", "text/html")

        def do_POST(self):
            me = f"http://127.0.0.1:{self.server.server_address[1]}"
            raw = self.rfile.read(int(self.headers.get("Content-Length") or 0))
            if good and self.headers.get("Origin", me) != me:
                return self.fail(403, -32000, "strange origin")
            if not open_door and self.headers.get("Authorization") != "Bearer " + token:
                more = {"WWW_Authenticate": f'Bearer resource_metadata="{me}/.well-known/oauth-protected-resource/mcp"'} if good else {}
                return self.reply(401, {"error": "sign in"}, **more)
            try:
                msg = json.loads(raw)
            except ValueError:
                return self.fail(400, -32700, "not JSON") if good else self.reply(500, "<html><body>Error</body></html>", "text/html")
            new = "_meta" in (msg.get("params") or {})
            if new and not good:
                return self.fail(400, -32600, "call initialize first", msg.get("id"))
            if new and self.headers.get("Mcp-Method") != msg.get("method"):
                return self.fail(400, -32020, "header mismatch", msg.get("id"))
            if msg.get("method") == "initialize":
                return self.reply(200, {"jsonrpc": "2.0", "id": msg["id"], "result": {"protocolVersion": "2025-11-25", "capabilities": {"tools": {}},
                                  "serverInfo": {"name": "sample", "version": "1"}}}, Mcp_Session_Id="s1")
            if "id" not in msg:
                return self.reply(202, "")
            if msg.get("method") == "tools/list":
                body = {"jsonrpc": "2.0", "id": msg["id"], "result": {"tools": GOOD if good else FIRST}}
                return self.reply(200, "event: message\ndata: " + json.dumps(body) + "\n\n", "text/event-stream") if good else self.reply(200, body)
            self.fail(404 if new else 200, -32601, "unknown method", msg["id"])
    return ThreadingHTTPServer(("127.0.0.1", port), H)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--good", action="store_true")
    ap.add_argument("--port", type=int, default=8799)
    args = ap.parse_args()
    print(f"http://127.0.0.1:{args.port}/mcp   test token: test-token-not-real   stop with Ctrl-C", flush=True)
    try:
        make(args.good, port=args.port).serve_forever()
    except KeyboardInterrupt:
        pass
