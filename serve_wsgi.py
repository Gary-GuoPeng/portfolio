"""Expose the portfolio handlers through a production WSGI server."""

from http import HTTPStatus
from http.client import HTTPMessage
from io import BytesIO
import os
from types import SimpleNamespace
from urllib.parse import quote_from_bytes
from wsgiref.util import FileWrapper

from preview import AudioRange, PreviewHandler, ROOT, configure_service


class WSGIHandler(PreviewHandler):
    def __init__(self, environ, service):
        self.server = service
        self.directory = str(ROOT)
        self.command = environ["REQUEST_METHOD"]
        self.path = quote_from_bytes(environ["PATH_INFO"].encode("latin-1"), safe="/")
        if environ.get("QUERY_STRING"):
            self.path += "?" + environ["QUERY_STRING"]
        self.headers = HTTPMessage()
        for key, value in environ.items():
            if key.startswith("HTTP_"):
                self.headers[key[5:].replace("_", "-")] = value
        if environ.get("CONTENT_LENGTH"):
            self.headers["Content-Length"] = environ["CONTENT_LENGTH"]
        self.rfile = environ["wsgi.input"]
        self.wfile = BytesIO()
        self.response_headers = []
        self.file = None

    def send_response(self, code, message=None):
        self.status = f"{code} {message or HTTPStatus(code).phrase}"

    def send_header(self, keyword, value):
        if keyword.lower() != "connection":
            self.response_headers.append((keyword, value))

    def end_headers(self):
        self.security_headers()

    def log_message(self, format, *args):
        pass

    def copyfile(self, source, outputfile):
        self.file = source.duplicate() if isinstance(source, AudioRange) else os.fdopen(os.dup(source.fileno()), "rb")


def create_app():
    service = SimpleNamespace(server_port=8765)
    origin = os.environ.get("PORTFOLIO_PUBLIC_ORIGIN")
    if not origin:
        raise ValueError("WSGI 模式需要设置 PORTFOLIO_PUBLIC_ORIGIN。")
    configure_service(service, origin, os.environ.get("PORTFOLIO_ADMIN_PASSWORD"))

    def application(environ, start_response):
        handler = WSGIHandler(environ, service)
        if handler.command in {"GET", "HEAD", "POST", "PUT", "DELETE"}:
            getattr(handler, f"do_{handler.command}")()
        else:
            handler.send_error(405)
        start_response(handler.status, handler.response_headers)
        if handler.file:
            if isinstance(handler.file, AudioRange):
                return FileWrapper(handler.file)
            return environ.get("wsgi.file_wrapper", FileWrapper)(handler.file)
        return [handler.wfile.getvalue()]

    return application
