"""Teste sem rede: python3 -B scripts/test_projetos.py"""
import csv
import json
import re
import struct
import unittest
from unittest.mock import patch

import projetos


class ProjectCase(unittest.TestCase):
    def setUp(self):
        self.cards, _ = projetos.read_catalog()
        self.key = next(iter(projetos.PROJECTS))

    def page(self, **changes):
        item = {**projetos.PROJECTS[self.key], **changes}
        item = {name: value for name, value in item.items() if value is not None}
        with patch.dict(projetos.PROJECTS, {self.key: item}):
            return projetos.project_page(self.key, self.cards, "<header></header>")


class ProjectDiscoveryTests(ProjectCase):
    def test_projects_are_reachable_without_javascript(self):
        expected = {item["slug"] for item in projetos.PROJECTS.values()}
        for folders in [("percursos",), ("temas", "universidades")]:
            found = set()
            for folder in folders:
                for page in (projetos.ROOT / folder).glob("*/index.html"):
                    links = re.findall(r'href="../../projetos/([^/]+)/"', page.read_text(encoding="utf-8"))
                    self.assertTrue(links, page)
                    found.update(links)
            self.assertEqual(found, expected)

    def test_distinct_titles_and_worked_examples(self):
        for field in ("titulo_busca", "solucao", "descricao"):
            values = [item[field].strip() for item in projetos.PROJECTS.values()]
            self.assertTrue(all(values))
            self.assertEqual(len(set(values)), len(values))


class PublishedAssetTests(unittest.TestCase):
    def test_export_matches_catalog(self):
        folder = projetos.ROOT / "dados"
        rows = json.loads((folder / "catalogo.json").read_text(encoding="utf-8"))
        _, catalog = projetos.read_catalog()
        self.assertEqual(list(catalog), [row["id"] for row in rows])
        with (folder / "catalogo.csv").open(encoding="utf-8", newline="") as source:
            self.assertEqual(list(csv.DictReader(source)), [
                {k: "|".join(v) if isinstance(v, list) else v for k, v in row.items()}
                for row in rows
            ])

    def test_dataset_and_profile_statistics(self):
        html = (projetos.ROOT / "metodologia/index.html").read_text(encoding="utf-8")
        graph = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)[1])["@graph"]
        dataset, = [node for node in graph if node["@type"] == "Dataset"]
        self.assertEqual(dataset["url"], projetos.SITE + "metodologia/#dados")
        self.assertEqual({entry["encodingFormat"]: entry["contentUrl"] for entry in dataset["distribution"]
                          if entry["@type"] == "DataDownload"},
                         {"text/csv": projetos.SITE + "dados/catalogo.csv",
                          "application/json": projetos.SITE + "dados/catalogo.json"})
        rows = json.loads((projetos.ROOT / "dados/catalogo.json").read_text(encoding="utf-8"))
        self.assertIn(f"{len(rows)} fichas", dataset["description"])
        table = html.split('id="por-perfil"')[1].split("</table>")[0]
        for key, (path, _) in projetos.PROFILES.items():
            subset = [row for row in rows if key in row["percursos"]]
            expected = [len(subset), sum(r["nivel"] == "Iniciante" for r in subset),
                        sum("Português" in r["idiomas"] for r in subset)]
            line = table.split(f'../percursos/{path}/"')[1].split("</tr>")[0]
            self.assertEqual(list(map(int, re.findall(r"</span>([0-9]+)</td>", line))), expected)

    def test_recommendations(self):
        destinations = set()
        for key, item in projetos.PROJECTS.items():
            links = {item[field] for field in ('reforco', 'proximo', 'relacionado')}
            self.assertEqual(len(links), 3)
            self.assertNotIn(key, links)
            self.assertNotEqual(projetos.PROJECTS[item['relacionado']]['relacionado'], key)
            destinations.update(links - {None})
            visited = set()
            cursor = key
            while cursor:
                self.assertNotIn(cursor, visited)
                visited.add(cursor)
                node = projetos.PROJECTS[cursor]
                self.assertEqual(node["percurso"], item["percurso"])
                cursor = node["proximo"]
        self.assertEqual(destinations, set(projetos.PROJECTS))

    def test_manifest_and_access(self):
        folder = projetos.ROOT / 'dados'
        manifest = json.loads((folder / 'manifesto.json').read_text())
        self.assertEqual(manifest['atual'], manifest['edicoes'][-1]['versao'])
        rows = json.loads((folder / 'catalogo.json').read_text())
        schema = json.loads((folder / 'catalogo.csv-metadata.json').read_text())
        self.assertEqual(list(rows[0]), [c['name'] for c in schema['tableSchema']['columns']])
        self.assertTrue(all(r['disponibilidade'] and r['verificacao'] for r in rows))
        wits = next(r for r in rows if r['id'] == 'wits-visao')
        self.assertIn('502', wits['disponibilidade'])
        self.assertIn('cs231n.github.io', wits['alternativa'])
        self.assertIn('wits.ac.za', wits['fonte'])

    def test_versioned_catalog(self):
        folder = projetos.ROOT / 'dados'
        for ext in ('json', 'csv'):
            self.assertEqual((folder / f'catalogo.{ext}').read_bytes(),
                             (folder / '2026-12-20-v4' / f'catalogo.{ext}').read_bytes())
        for release in ('2026-12-18-v1', '2026-12-18-v2', '2026-12-20-v3', '2026-12-20-v4'):
            rows = json.loads((folder / release / 'catalogo.json').read_text(encoding='utf-8'))
            with (folder / release / 'catalogo.csv').open(encoding='utf-8') as file:
                self.assertEqual([r['id'] for r in rows], [r['id'] for r in csv.DictReader(file)])

    def test_project_files(self):
        slugs = {item["slug"] for item in projetos.PROJECTS.values()}
        self.assertEqual(set(projetos.EXERCISES), slugs)
        for slug, (ext, _) in projetos.EXERCISES.items():
            self.assertTrue((projetos.ROOT / "exercicios" / f"{slug}.{ext}").is_file())
        for slug in slugs:
            png = projetos.ROOT / "assets" / "projetos" / f"{slug}.png"
            with png.open("rb") as image:
                self.assertEqual(struct.unpack(">II", image.read(24)[16:24]), (1200, 630))


class ProjectDateTests(ProjectCase):
    def test_review_date_reaches_page_and_sitemap_stamp(self):
        _, stamp, html, _ = self.page(revisado="2027-01-05")
        self.assertEqual(stamp, "2027-01-05")
        self.assertIn('"dateModified": "2027-01-05"', html)
        self.assertIn('datetime="2027-01-05">05/01/2027<', html)

    def test_project_without_review_date_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "revisado"):
            self.page(revisado=None)

    def test_review_date_must_be_a_real_iso_date(self):
        for value in ["13/12/2026", "2026-13-01", "2026-2-3", ""]:
            with self.assertRaisesRegex(ValueError, "revisado"):
                self.page(revisado=value)


class ProjectWorkloadTests(ProjectCase):
    def test_declared_workload_in_the_card_keeps_the_project_page(self):
        card = self.cards[self.key]
        expected = self.page()
        for mark in ['<time class="workload" datetime="PT4H">4 h</time>', '<span class="workload">9 semanas</span>']:
            marked = card["html"].replace('<span class="access">Materiais abertos</span></p>',
                                          f'<span class="access">Materiais abertos</span> · {mark}</p>')
            self.assertNotEqual(marked, card["html"])
            with self.subTest(mark=mark), patch.dict(self.cards, {self.key: {**card, "html": marked}}):
                self.assertEqual(self.page(), expected)


READY = {"preparo": "você separou a afirmação e a fonte.", "caso": "você anotou o que <ficou> sem evidência.",
         "resultado": ["a tabela tem três linhas.", "outra pessoa localiza cada trecho."]}


class ProjectStepTests(ProjectCase):
    def test_each_step_shows_when_it_is_done(self):
        _, _, html, _ = self.page(pronto=READY)
        steps = re.findall(r'<li data-step="(\d)">(.*?)</li>\s*(?=<li data-step|</ol>)', html, re.S)
        self.assertEqual([number for number, _ in steps], ["1", "2", "3"])
        for _, body in steps:
            self.assertEqual(body.count("<strong>Pronto quando"), 1)
        self.assertIn("<strong>Pronto quando</strong> você separou a afirmação e a fonte.</p>", steps[0][1])
        self.assertIn("você anotou o que &lt;ficou&gt; sem evidência.", steps[1][1])
        self.assertEqual(re.findall(r"<li>(.*?)</li>", steps[2][1]),
                         ["a tabela tem três linhas.", "outra pessoa localiza cada trecho."])

    def test_every_project_has_valid_criteria(self):
        for key in projetos.PROJECTS:
            with self.subTest(project=key):
                texts = [*projetos.ready(key)[:2], *projetos.ready(key)[2]]
                self.assertEqual(len(set(texts)), len(texts))
                self.assertNotIn("revisao", projetos.PROJECTS[key])

    def test_criteria_are_statements_in_the_agreed_shape(self):
        broken = [None, {}, {**READY, "caso": ""}, {**READY, "preparo": "Você separou a fonte."},
                  {**READY, "caso": "você anotou a evidência"}, {**READY, "preparo": "a fonte confirma? sim."},
                  {**READY, "resultado": {"a tabela tem três linhas.": 1, "outra pessoa localiza cada trecho.": 2}},
                  {**READY, "resultado": ["a tabela tem três linhas."]},
                  {**READY, "resultado": "a tabela tem três linhas."},
                  {**READY, "resultado": ["a.", "b.", "c.", "d."]},
                  {**READY, "caso": "x" * 220 + "."}, {**READY, "extra": "x."}]
        for value in broken:
            with self.subTest(value=value), self.assertRaisesRegex(ValueError, "pronto"):
                self.page(pronto=value)


if __name__ == "__main__":
    unittest.main()
