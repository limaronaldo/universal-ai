"""Teste sem rede: python3 -B scripts/test_links.py"""
import http.client
import socket
import ssl
import unittest
from datetime import date, timedelta
from unittest.mock import patch
from urllib.error import HTTPError, URLError

import check_links as links
import recheck


class ContentTests(unittest.TestCase):
    def test_signals(self):
        data = '<script>subscription required</script>Fall 2026 <b>Lecture notes</b> free access'
        self.assertEqual(links.editorial_signals(data.encode()),dict(edicao='fall 2026',tipo='disciplina',acesso='gratuito'))
        self.assertEqual(links.editorial_signals(b'Browse courses. Enrollment closed. Payment required'),
                         dict(tipo='portal',situacao='oferta',acesso='pagamento'))

    def test_heading(self):
        signal=links.editorial_signals
        self.assertNotEqual(signal(b'<h1>Database Systems</h1>'),signal(b'<h1>Portal</h1>'))
        self.assertEqual(signal(b'<h1>Database <b>Systems</b></h1>'),signal(b'<h1>Database Systems</h1>'))

    def test_alerts(self):
        for title, expected in [('Log in','login'), ('Access denied','bloqueio'), ('Page not found','remoção')]:
            self.assertIn(expected,links.content_alert('https://example.org/',f'<title>{title}</title>'.encode()))
        self.assertIsNone(links.content_alert('https://example.org/',b'<title>Machine Learning</title>'))


class IndependentCheckTests(unittest.TestCase):
    def test_only_final_transport_failures(self):
        history = {"tentativas": {
            "https://example.org/recovered": [{"falha": "timeout"}, {"resultado": ["ok"]}],
            "https://example.org/permanent": [{"http": 404}],
            "https://example.org/blocked": [{"http": 403}],
            "https://example.org/timeout": [{"falha": "timeout"}],
            "https://example.org/gateway": [{"http": 502}],
            "file:///tmp/example": [{"falha": "reset"}],
        }}
        self.assertEqual(list(recheck.pending(history)), [
            "https://example.org/timeout", "https://example.org/gateway"])

    @patch("recheck.subprocess.run")
    def test_only_complete_nonempty_200_is_available(self, run):
        for code, response, expected in [(0, "200 321 text/html", True), (0, "200 0 ", False),
                                         (28, "200 5 text/html", False), (0, "502 12 text/html", False)]:
            run.return_value.stdout = response
            run.return_value.returncode = code
            self.assertEqual(recheck.probe("https://example.org")["disponivel"], expected)


class LinkReviewTests(unittest.TestCase):
    url = "https://example.org/aula"

    def record(self, age=0):
        return {self.url: {
            "data": (date.today() - timedelta(days=age)).isoformat(),
            "resultado": "Material revisado",
            "http": [403],
            "rede": ["timeout", "tls-emissor-ausente"]
        }}

    def test_http_requires_same_url_code_and_valid_date(self):
        for age, code, expected in [(29, 403, "reviewed"), (30, 403, "warning"),
                                    (-1, 403, "warning"), (0, 202, "warning")]:
            self.assertEqual(links.http_issue(self.url, code, self.record(age))[0], expected)
        self.assertEqual(links.http_issue(self.url + "2", 403, self.record())[0], "warning")

    def test_broken_links_cannot_be_waived(self):
        checks = self.record()
        for code in (404, 410):
            checks[self.url]["http"].append(code)
            self.assertEqual(links.http_issue(self.url, code, checks)[0], "error")

    @patch("check_links.time.sleep")
    def test_recovery_and_changed_error(self, sleep):
        for error in [URLError(TimeoutError()), ConnectionResetError(),
                      URLError(socket.gaierror(socket.EAI_AGAIN, "temporary"))]:
            with patch("check_links.fetch_remote", side_effect=[error, []]) as get:
                self.assertEqual(links.check_remote(self.url, [], self.record()), [])
                self.assertEqual(get.call_count, 2)
        missing = HTTPError(self.url, 404, "missing", {}, None)
        with patch("check_links.fetch_remote", side_effect=[TimeoutError(), missing]):
            self.assertEqual(links.check_remote(self.url, [], self.record())[0][0], "error")

    @patch("check_links.time.sleep")
    def test_network_review_expires_and_does_not_mask_other_errors(self, sleep):
        for age, error, expected in [(6, TimeoutError(), "reviewed"), (7, TimeoutError(), "warning"),
                                     (0, ConnectionResetError(), "warning"),
                                     (0, socket.gaierror(socket.EAI_NONAME, "unknown"), "warning")]:
            with patch("check_links.fetch_remote", side_effect=URLError(error)):
                self.assertEqual(links.check_remote(self.url, [], self.record(age))[0][0], expected)

    @patch("check_links.time.sleep")
    def test_backoff_and_history(self, sleep):
        history = []
        transient = HTTPError(self.url, 502, "gateway", {}, None)
        with patch("check_links.fetch_remote", side_effect=[transient, TimeoutError(), []]):
            self.assertEqual(links.check_remote(self.url, [], {}, history), [])
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [2, 6])
        self.assertEqual(history, [{"timeout": 10, "http": 502}, {"timeout": 15, "falha": "timeout"},
                                   {"timeout": 25, "resultado": ["ok"]}])

    def test_certificate_validation_remains_specific(self):
        for code, expected in [(20, "reviewed"), (10, "warning"), (62, "warning")]:
            error = ssl.SSLCertVerificationError("certificate")
            error.verify_code = code
            with patch("check_links.fetch_remote", side_effect=URLError(error)) as get:
                self.assertEqual(links.check_remote(self.url, [], self.record())[0][0], expected)
                self.assertEqual(get.call_count, 1)

    def test_malformed_response_is_inconclusive_for_that_url(self):
        for error in [http.client.IncompleteRead(b""), http.client.BadStatusLine("x"),
                      LookupError("unknown encoding: x-foo")]:
            with patch("check_links.fetch_remote", side_effect=error):
                level, message = links.check_remote(self.url, [], self.record())[0]
            self.assertEqual(level, "warning")
            self.assertIn(self.url, message)


class CardFactsTests(unittest.TestCase):
    guide = {"url": "https://example.org/curso", "info": "Português · Iniciante · Curso gratuito"}

    def test_declared_workload_in_the_catalog_matches_the_guide(self):
        self.assertTrue(links.same_card(self.guide, self.guide))
        for extra in [" · 4 h", " · 9 semanas, de 3 a 9 h por semana"]:
            catalog = {**self.guide, "info": self.guide["info"] + extra}
            self.assertTrue(links.same_card(self.guide, catalog))

    def test_address_language_level_and_access_still_have_to_match(self):
        for change in [{"url": "https://example.org/outro"}, {"info": "Inglês · Iniciante · Curso gratuito"},
                       {"info": "Português · Avançado · Curso gratuito"}, {"info": "Português · Iniciante · Materiais abertos"},
                       {"info": "Português · Iniciante"}]:
            self.assertFalse(links.same_card(self.guide, {**self.guide, **change}))
            self.assertFalse(links.same_card({**self.guide, **change}, self.guide))
        self.assertFalse(links.same_card(self.guide, None))
        self.assertFalse(links.same_card(None, self.guide))

    def test_only_the_catalog_may_carry_the_extra_item(self):
        longer = {**self.guide, "info": self.guide["info"] + " · 4 h"}
        self.assertFalse(links.same_card(longer, self.guide))
        self.assertFalse(links.same_card(longer, longer))


if __name__ == "__main__":
    unittest.main()
