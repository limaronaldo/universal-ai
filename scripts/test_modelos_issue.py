"""Teste sem rede dos formulários de issue: python3 -B scripts/test_modelos_issue.py"""
import os
import re
import unittest
from pathlib import Path

try:
    import yaml
except ImportError:  # O teste exige PyYAML; sem ele, fica marcado como pulado.
    yaml = None

ROOT = Path(__file__).resolve().parent.parent
FOLDER = ROOT / ".github" / "ISSUE_TEMPLATE"
SITE = "https://limaronaldo.github.io/universal-ai/"
FORMS = {"corrigir-ficha.yml", "sugerir-fonte.yml"}
# Etiquetas que existem no repositório. Uma etiqueta inexistente é ignorada em silêncio.
LABELS = {"bug", "accessibility", "documentation", "duplicate", "enhancement",
          "good first issue", "help wanted", "invalid", "question", "wontfix"}
FIELDS = {"input": {"label", "description", "placeholder", "value"},
          "textarea": {"label", "description", "placeholder", "value", "render"},
          "dropdown": {"label", "description", "options", "multiple", "default"},
          "checkboxes": {"label", "description", "options"}}
UNKNOWN = "Não sei"


def load(name):
    return yaml.safe_load((FOLDER / name).read_text(encoding="utf-8"))


def fields(form):
    return [item for item in form["body"] if item["type"] != "markdown"]


def field(form, key):
    found = [item for item in fields(form) if item["id"] == key]
    return found[0] if found else None


def required(item):
    return bool(item) and (item.get("validations") or {}).get("required") is True


def target(url):
    """O arquivo local de uma página do guia e a âncora pedida, se houver."""
    path, _, anchor = url.removeprefix(SITE).partition("#")
    local = ROOT / path
    return (local / "index.html" if local.is_dir() else local), anchor


def page_terms(path, tag, css=None):
    pattern = rf'<{tag} class="{css}">([^<]+)<' if css else rf"<{tag}>([^<]+)<"
    return set(re.findall(pattern, (ROOT / path).read_text(encoding="utf-8")))


class DependencyTests(unittest.TestCase):
    def test_ci_cannot_skip_the_forms(self):
        # Sem PyYAML os demais testes são pulados; na CI isso tem de aparecer como falha.
        if os.environ.get("GITHUB_ACTIONS"):
            self.assertIsNotNone(yaml, "instale python3-yaml no executor")


@unittest.skipUnless(yaml, "PyYAML ausente")
class FormTests(unittest.TestCase):
    def test_only_the_expected_forms_exist(self):
        self.assertEqual({path.name for path in FOLDER.iterdir()}, FORMS | {"config.yml"})

    def test_forms_follow_the_schema(self):
        names = set()
        for name in sorted(FORMS):
            form = load(name)
            with self.subTest(form=name):
                self.assertLessEqual({"name", "description", "body"}, set(form))
                self.assertLessEqual(set(form), {"name", "description", "body", "title", "labels"})
                self.assertGreater(len(form["name"]), 3)
                self.assertNotIn(form["name"], names)
                names.add(form["name"])
                self.assertLessEqual(set(form.get("labels", [])), LABELS)
                ids, labels = [], []
                for item in form["body"]:
                    if item["type"] == "markdown":
                        self.assertTrue(item["attributes"]["value"].strip())
                        continue
                    self.assertIn(item["type"], FIELDS)
                    self.assertRegex(item["id"], r"^[A-Za-z0-9_-]+$")
                    attributes = item["attributes"]
                    self.assertLessEqual(set(attributes), FIELDS[item["type"]])
                    self.assertIsInstance(attributes["label"], str)
                    self.assertLessEqual(set(item.get("validations") or {}), {"required"})
                    ids.append(item["id"])
                    labels.append(attributes["label"])
                    if item["type"] == "dropdown":
                        options = attributes["options"]
                        self.assertTrue(options and all(isinstance(option, str) for option in options))
                        self.assertEqual(len(options), len(set(options)))
                    if item["type"] == "checkboxes":
                        self.assertTrue(attributes["options"])
                        for option in attributes["options"]:
                            self.assertIsInstance(option["label"], str)
                            self.assertLessEqual(set(option), {"label", "required"})
                            self.assertIs(option.get("required"), True, option["label"])
                            labels.append(option["label"])
                self.assertTrue(ids)
                self.assertEqual(len(ids), len(set(ids)))
                self.assertEqual(len(labels), len(set(labels)))

    def test_both_forms_ask_for_source_date_and_no_personal_data(self):
        for name in sorted(FORMS):
            form = load(name)
            with self.subTest(form=name):
                for key in ("titulo", "fonte", "data"):
                    self.assertEqual(field(form, key)["type"], "input")
                    self.assertTrue(required(field(form, key)), key)
                boxes = field(form, "confirmacoes")["attributes"]["options"]
                self.assertTrue([box for box in boxes if "dados pessoais" in box["label"]])
                # O endereço colado pode identificar quem envia.
                self.assertIn("login", field(form, "fonte")["attributes"]["description"])
                intro = form["body"][0]
                self.assertEqual(intro["type"], "markdown")
                self.assertIn("público", intro["attributes"]["value"])

    def test_correction_says_what_is_wrong_and_what_it_should_say(self):
        form = load("corrigir-ficha.yml")
        for key in ("mudanca", "atual", "correto"):
            self.assertTrue(required(field(form, key)), key)

    def test_suggestion_uses_the_terms_of_the_guide(self):
        form = load("sugerir-fonte.yml")
        for key, expected in [("acesso", page_terms("metodologia/index.html", "dt")),
                              ("nivel", page_terms("catalogo.html", "span", "level"))]:
            item = field(form, key)
            options = set(item["attributes"]["options"])
            self.assertTrue(expected, f"termos de {key} não encontrados no HTML do guia")
            self.assertTrue(required(item), key)
            self.assertIn(UNKNOWN, options)
            self.assertEqual(options - {UNKNOWN}, expected, key)
        for key in ("idioma", "condicoes", "objetivo"):
            self.assertTrue(required(field(form, key)), key)
        self.assertIn(SITE + "metodologia/", form["body"][0]["attributes"]["value"])

    def test_chooser_keeps_blank_issues_and_points_to_existing_pages(self):
        config = load("config.yml")
        self.assertLessEqual(set(config), {"blank_issues_enabled", "contact_links"})
        # Issues em branco continuam permitidas: servem a assuntos fora dos dois formulários.
        self.assertIs(config["blank_issues_enabled"], True)
        self.assertTrue(config["contact_links"])
        for link in config["contact_links"]:
            self.assertEqual(set(link), {"name", "url", "about"})
            self.assertTrue(link["url"].startswith(SITE))
            self.assertTrue(target(link["url"])[0].is_file(), link["url"])

    def test_links_in_the_forms_point_to_existing_pages(self):
        for name in sorted(FORMS):
            text = (FOLDER / name).read_text(encoding="utf-8")
            for url in re.findall(r"https://[^\s)\"'>]+", text):
                with self.subTest(form=name, url=url):
                    self.assertTrue(url.startswith(SITE))
                    page, anchor = target(url)
                    self.assertTrue(page.is_file())
                    if anchor:
                        self.assertIn(f'id="{anchor}"', page.read_text(encoding="utf-8"))

    def test_readme_links_open_the_forms_that_exist(self):
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        self.assertEqual(set(re.findall(r"issues/new\?template=([\w.-]+)", readme)), FORMS)


if __name__ == "__main__":
    unittest.main()
