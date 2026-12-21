import json
import unittest
from pathlib import Path
from curriculo import compile_graph

ROOT=Path(__file__).resolve().parents[1]


class CurriculumTest(unittest.TestCase):
    def setUp(self):
        self.source=json.loads((ROOT/'scripts/curriculo.json').read_text())
        self.cards=json.loads((ROOT/'dados/catalogo.json').read_text())
        self.sequence=json.loads((ROOT/'sequencias.js').read_text().split('window.guideSequence = ')[1].split(';\n')[0])

    def compile(self):
        return compile_graph(self.source,self.cards,self.sequence)[0]

    def test_coverage(self):
        rows=self.compile()
        self.assertEqual(len(rows),219)
        self.assertEqual({r['competency'] for r in rows},set(range(6)))
        self.assertTrue(all(r['related'] and r['id'] not in r['related'] for r in rows))
        self.assertEqual(len({p['name'] for p in self.source['paths']}),16)

    def test_missing_card(self):
        self.source['groups'][0]['ids'].pop()
        with self.assertRaises(ValueError):
            self.compile()

    def test_duplicate(self):
        self.source['groups'][1]['ids'].append(self.source['groups'][0]['ids'][0])
        with self.assertRaises(ValueError):
            self.compile()

    def test_invalid_project(self):
        self.source['paths'][0]['project']='inexistente'
        with self.assertRaises(ValueError):
            self.compile()
