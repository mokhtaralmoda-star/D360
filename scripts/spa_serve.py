import http.server, socketserver, os

os.chdir('/app/workspace/taqdeer/dist')


class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        p = self.translate_path(self.path)
        if not os.path.exists(p) and '.' not in os.path.basename(self.path):
            self.path = '/index.html'
        return super().do_GET()

    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('127.0.0.1', 8901), H) as s:
    s.serve_forever()