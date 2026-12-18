"""Execute com Python 3. A API de demonstração é local e termina após os testes."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread
from urllib.request import urlopen
from urllib.parse import parse_qs, urlsplit
from urllib.error import HTTPError


class Viagem(BaseHTTPRequestHandler):
    def do_GET(self):
        km = parse_qs(urlsplit(self.path).query).get('km', [''])[0]
        if not km.isdecimal() or len(km) > 5:
            self.send_error(422, 'Informe km')
            return
        self.send_response(200)
        self.end_headers()
        self.wfile.write(str(2 * int(km)).encode())


if __name__ == '__main__':
    with HTTPServer(('127.0.0.1', 0), Viagem) as api:
        thread = Thread(target=api.serve_forever, daemon=True)
        thread.start()
        url = f'http://127.0.0.1:{api.server_port}/viagem'
        try:
            with urlopen(url + '?km=6', timeout=3) as resposta:
                assert resposta.status == 200 and resposta.read() == b'12'
            try:
                urlopen(url, timeout=3)
            except HTTPError as erro:
                assert erro.code == 422 and 'km' in erro.reason
                erro.close()
            else:
                raise AssertionError('A API aceitou um pedido sem distância')
            print('Dois testes passaram: 6 km em 12 minutos e erro 422 sem distância.')
        finally:
            api.shutdown()
            thread.join()
