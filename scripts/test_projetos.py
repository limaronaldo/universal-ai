"""Teste sem rede: python3 -B scripts/test_projetos.py"""
import unittest
from unittest.mock import patch

import projetos


class ProjectDateTests(unittest.TestCase):
    def setUp(self):
        self.cards, _ = projetos.read_catalog()
        self.key = next(iter(projetos.PROJECTS))

    def page(self, **changes):
        item = {**projetos.PROJECTS[self.key], **changes}
        item = {name: value for name, value in item.items() if value is not None}
        with patch.dict(projetos.PROJECTS, {self.key: item}):
            return projetos.project_page(self.key, self.cards, "<header></header>")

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


if __name__ == "__main__":
    unittest.main()
