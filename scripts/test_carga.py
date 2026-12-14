"""Teste sem rede: python3 -B scripts/test_carga.py

A duração de uma ficha só entra quando a fonte a declara. Ela fica no fim da
linha de dados da ficha, em catalogo.html. Cada plano de percurso repete as
durações das fichas que cita e soma as que são totais.
"""
import re
import unittest
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TRACKS = ["ia-para-iniciantes", "programacao-com-ia", "especialista-em-ia", "ia-para-negocios"]
ITEM = r'<(time|span) class="workload"( datetime="([^"]*)")?>([^<]*)</\1>'
NONE = "Nenhum material deste plano tem duração total registrada."
COURSES = {1: "um curso", 2: "dois cursos", 3: "três cursos", 4: "quatro cursos", 5: "cinco cursos"}


def plain(text):
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", "", text))).strip()


def minutes(duration):
    match = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?", duration)
    if not match or not any(match.groups()):
        raise ValueError(f"Duração fora do formato PT#H#M: {duration!r}")
    return int(match[1] or 0) * 60 + int(match[2] or 0)


def label(total):
    hours, rest = divmod(total, 60)
    return " ".join(part for part in [f"{hours} h" if hours else "", f"{rest} min" if rest else ""] if part)


def catalog():
    """Devolve, por ficha, a linha de dados e a duração: (texto, minutos ou None)."""
    source = (ROOT / "catalogo.html").read_text(encoding="utf-8")
    cards = {}
    for key, body in re.findall(r'<li id="([^"]+)"[^>]*>\s*<p class="institution">(.*?)<p class="reference">',
                                source, re.S):
        meta = re.search(r'<p class="meta">(.*?)</p>', body, re.S)[1]
        found = re.findall(ITEM, meta)
        workload = None
        if found:
            _, _, duration, text = found[0]
            workload = (text, minutes(duration) if duration else None)
        lang, title = re.search(r'<h2><a href="[^"]+"[^>]*? lang="([^"]+)"[^>]*>(.*?)</a>', body, re.S).groups()
        notes = plain(body[body.index("</p>", body.index('class="meta"')) + 4:])
        cards[key] = dict(meta=meta, body=body, workload=workload, title=plain(title), lang=lang.split("-")[0], notes=notes)
    return cards


def plan(track):
    page = (ROOT / "percursos" / track / "index.html").read_text(encoding="utf-8")
    section = page[page.index('<section class="lesson" id="materiais">'):page.index('<section class="lesson" id="praticas">')]
    notes = re.findall(r'<p class="plan-workload">(.*?)</p>', section, re.S)
    rest = re.sub(r'<p class="plan-workload">.*?</p>', "", section, flags=re.S)
    return section, notes, rest


class CatalogWorkloadTests(unittest.TestCase):
    def setUp(self):
        self.cards = catalog()

    def test_every_card_is_read(self):
        source = (ROOT / "catalogo.html").read_text(encoding="utf-8")
        self.assertEqual(len(self.cards), source.count('class="study-next"'))
        self.assertGreater(len(self.cards), 200)

    def test_hours_in_the_description_agree_with_the_declared_total(self):
        for key, card in self.cards.items():
            if card["workload"] and card["workload"][1]:
                with self.subTest(card=key):
                    for hours in re.findall(r"(\d+) h\b", card["notes"]):
                        self.assertEqual(f"{hours} h", card["workload"][0])

    def test_workload_closes_the_data_line(self):
        marked = {key: card for key, card in self.cards.items() if "workload" in card["body"]}
        self.assertTrue(marked)
        for key, card in marked.items():
            with self.subTest(card=key):
                self.assertEqual(card["body"].count("workload"), 1)
                self.assertRegex(card["meta"], r'<span class="access">[^<]+</span> · ' + ITEM + r"$")

    def test_total_is_a_time_element_and_the_text_matches_it(self):
        for key, card in self.cards.items():
            if not card["workload"]:
                continue
            tag, _, duration, text = re.findall(ITEM, card["meta"])[0]
            with self.subTest(card=key):
                self.assertTrue(text.strip() and text == text.strip())
                if tag == "time":
                    self.assertEqual(text, label(minutes(duration)))
                else:
                    self.assertEqual(duration, "")


class PlanWorkloadTests(unittest.TestCase):
    def setUp(self):
        self.cards = catalog()

    def cited(self, html):
        keys = re.findall(r'href="[^"]*#([\w-]+)"', html)
        return [key for key in dict.fromkeys(keys) if key in self.cards]

    def test_each_plan_repeats_what_the_cited_cards_declare(self):
        for track in TRACKS:
            _, notes, rest = plan(track)
            with self.subTest(track=track):
                self.assertEqual(len(notes), 1)
                note = notes[0]
                expected = {key for key in self.cited(rest) if self.cards[key]["workload"]}
                shown = re.findall(r'<a href="[^"]*catalogo\.html\?[^"#]*#([\w-]+)"[^>]*>.*?</a> \((.*?)\)', note, re.S)
                self.assertEqual({key for key, _ in shown}, expected)
                self.assertEqual(len(shown), len(expected))
                self.assertEqual(len(re.findall(r"<a ", note)), len(shown))
                for key, lang, name in re.findall(r'<a href="[^"]*#([\w-]+)"( lang="[^"]+")?>(.*?)</a>', note):
                    self.assertEqual(plain(name), self.cards[key]["title"], key)
                    self.assertEqual(lang, "" if self.cards[key]["lang"] == "pt" else f' lang="{self.cards[key]["lang"]}"', key)
                for key, inside in shown:
                    text, total = self.cards[key]["workload"]
                    self.assertEqual(plain(inside), text, key)
                    stamp = re.findall(r'<time datetime="([^"]+)">', inside)
                    self.assertEqual([minutes(value) for value in stamp], [total] if total else [], key)

    def test_each_plan_adds_only_the_declared_totals(self):
        for track in TRACKS:
            _, notes, rest = plan(track)
            with self.subTest(track=track):
                self.assertEqual(len(notes), 1)
                note = notes[0]
                totals = [self.cards[key]["workload"][1] for key in self.cited(rest) if self.cards[key]["workload"]]
                totals = [value for value in totals if value]
                shown = re.findall(r'<time class="plan-total" datetime="([^"]+)">([^<]+)</time>', note)
                if totals:
                    self.assertEqual(len(shown), 1)
                    self.assertEqual(minutes(shown[0][0]), sum(totals))
                    self.assertEqual(shown[0][1], label(sum(totals)))
                    self.assertIn(f"</time> em {COURSES[len(totals)]}: ", note)
                    self.assertNotIn(NONE, plain(note))
                else:
                    self.assertEqual(shown, [])
                    self.assertIn(NONE, plain(note))

    def test_practice_time_is_the_sum_of_the_three_steps(self):
        def spent(text):
            hours = re.search(r"(\d+) h", text)
            rest = re.search(r"(\d+) min", text)
            return int(hours[1] if hours else 0) * 60 + int(rest[1] if rest else 0)

        for track in TRACKS:
            section, _, _ = plan(track)
            with self.subTest(track=track):
                steps = re.findall(r'<p class="kicker">Etapa \d · ([^<]+)</p>', section)
                total = re.search(r'<p class="needs">3 etapas · ([^.]+) de prática\.', section)[1]
                self.assertEqual(len(steps), 3)
                self.assertEqual(spent(total), sum(spent(step) for step in steps))


if __name__ == "__main__":
    unittest.main()
