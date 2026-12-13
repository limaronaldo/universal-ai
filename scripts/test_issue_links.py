"""Teste sem rede: python3 -B scripts/test_issue_links.py"""
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import issue_links as issue

SUMMARY = "42 páginas; 320 URLs externas (verificadas); {} erros; 1 inconclusivas; 0 revisadas manualmente; 0 redirecionamentos."
URL = "https://example.org/@alguem/aula"
BROKEN = f"{URL} (HTTP 404)"
REPORT = "\n".join([f"ERROR: {BROKEN}", "ERROR: index.html → #sumiu (âncora local ausente)",
                    "NOTICE: https://example.org/a → https://example.org/b (redirecionamento)",
                    "WARNING: https://example.org/lenta (verificação inconclusiva: timed out)", SUMMARY.format(2)])
CLEAN = "WARNING: https://example.org/lenta (verificação inconclusiva: timed out)\n" + SUMMARY.format(0)
# O link que estava com erro agora só ficou sem resposta.
UNSURE = f"WARNING: {URL} (verificação inconclusiva: timed out)\n" + SUMMARY.format(0)
RUN = "https://github.com/dono/repo/actions/runs/7"
LISTED = issue.body(issue.errors(REPORT), SUMMARY.format(2), RUN)


class FakeGh:
    """Registra os comandos e devolve a lista de issues abertas combinada."""

    def __init__(self, issues=()):
        self.issues = list(issues)
        self.calls = []

    def __call__(self, args, body=None):
        self.calls.append((args, body))
        return json.dumps(self.issues) if args[:2] == ["issue", "list"] else ""

    def actions(self):
        return [args[:2] for args, _ in self.calls]


def tracked(number=5, title=issue.TITLE, bot=True, body=LISTED):
    author = {"is_bot": bot, "login": "app/github-actions" if bot else "alguem"}
    return {"number": number, "title": title, "author": author, "body": body}


def option(args, name):
    return args[args.index(name) + 1]


class ReportTests(unittest.TestCase):
    def test_only_errors_enter_the_issue(self):
        found = issue.errors(REPORT)
        self.assertEqual(found, [BROKEN, "index.html → #sumiu (âncora local ausente)"])
        self.assertEqual(issue.errors(CLEAN), [])

    def test_incomplete_report_has_no_summary(self):
        self.assertEqual(issue.summary(REPORT), SUMMARY.format(2))
        self.assertIsNone(issue.summary("Traceback (most recent call last):\n  ...\nValueError: x"))
        self.assertIsNone(issue.summary(""))

    def test_body_lists_errors_without_mentions_and_stays_within_the_limit(self):
        fence = LISTED.index("```")
        self.assertLess(fence, LISTED.index(BROKEN))
        self.assertLess(LISTED.index(BROKEN), LISTED.rindex("```"))
        self.assertIn(RUN, LISTED)
        self.assertIn(SUMMARY.format(2), LISTED)
        many = [f"https://example.org/{n} (HTTP 404)" for n in range(5000)]
        long = issue.body(many, SUMMARY.format(5000), RUN)
        self.assertLess(len(long), 60000)
        self.assertIn(f"e mais {5000 - issue.LIMIT}", long)
        # Uma linha de erro não pode fechar o bloco de código.
        self.assertEqual(issue.body(["a ``` @alguem"], CLEAN, RUN).count("```"), 2)
        widest = issue.body(["x" * 5000] * issue.LIMIT, SUMMARY.format(issue.LIMIT), RUN)
        self.assertLessEqual(max(map(len, widest.splitlines())), issue.LINE)
        self.assertLess(len(widest), 60000)

    def test_listed_reads_back_the_targets_of_the_issue(self):
        self.assertEqual(issue.listed(LISTED), {URL, "index.html"})
        self.assertEqual(issue.listed(""), set())
        self.assertEqual(issue.listed(None), set())

    def test_unsure_finds_listed_links_that_only_stopped_answering(self):
        self.assertEqual(issue.unsure(UNSURE, LISTED), {URL})
        self.assertEqual(issue.unsure(CLEAN, LISTED), set())


class PlanTests(unittest.TestCase):
    def test_actions(self):
        for report, current, expected in [(REPORT, None, "create"), (REPORT, tracked(), "update"),
                                          (CLEAN, tracked(), "close"), (CLEAN, None, "none"),
                                          (UNSURE, tracked(), "wait"), (UNSURE, None, "none")]:
            self.assertEqual(issue.plan(report, current), expected)

    def test_incomplete_report_never_closes_or_opens(self):
        for report in ("", "ERROR: x (HTTP 404)\nTraceback", "Traceback\nValueError"):
            for current in (None, tracked()):
                self.assertEqual(issue.plan(report, current), "none")


class TrackedTests(unittest.TestCase):
    def test_only_the_issue_opened_by_the_workflow_is_tracked(self):
        mine = tracked(5)
        for issues, expected in [([tracked(3, "Outro assunto"), tracked(4, bot=False), mine], mine),
                                 ([tracked(4, bot=False)], None), ([], None),
                                 ([{"number": 6, "title": issue.TITLE, "author": None}], None)]:
            self.assertEqual(issue.tracked(json.dumps(issues)), expected)

    def test_app_login_is_enough_when_the_cli_omits_the_bot_flag(self):
        item = {"number": 7, "title": issue.TITLE, "author": {"login": "app/github-actions"}}
        self.assertEqual(issue.tracked(json.dumps([item])), item)


class SyncTests(unittest.TestCase):
    def test_lists_open_issues_of_the_workflow_with_the_fields_it_reads(self):
        gh = FakeGh()
        issue.sync(CLEAN, RUN, gh)
        args = gh.calls[0][0]
        self.assertEqual(option(args, "--state"), "open")
        self.assertEqual(option(args, "--app"), "github-actions")
        self.assertEqual(set(option(args, "--json").split(",")), {"number", "title", "author", "body"})
        self.assertGreaterEqual(int(option(args, "--limit")), 100)

    def test_creates_once_with_body_from_stdin(self):
        gh = FakeGh()
        self.assertEqual(issue.sync(REPORT, RUN, gh), "create")
        self.assertEqual(gh.actions(), [["issue", "list"], ["issue", "create"]])
        args, body = gh.calls[1]
        self.assertEqual(option(args, "--title"), issue.TITLE)
        self.assertEqual(option(args, "--body-file"), "-")
        self.assertIn(BROKEN, body)
        self.assertNotIn(BROKEN, " ".join(args))

    def test_updates_the_tracked_issue(self):
        gh = FakeGh([tracked(3, "Outro assunto"), tracked(4, bot=False), tracked(5)])
        self.assertEqual(issue.sync(REPORT, RUN, gh), "update")
        args, body = gh.calls[1]
        self.assertEqual(args[:3], ["issue", "edit", "5"])
        self.assertEqual(option(args, "--body-file"), "-")
        self.assertIn(BROKEN, body)

    def test_closes_when_links_are_back(self):
        gh = FakeGh([tracked(5)])
        self.assertEqual(issue.sync(CLEAN, RUN, gh), "close")
        args, _ = gh.calls[1]
        self.assertEqual(args[:3], ["issue", "close", "5"])
        self.assertIn(RUN, option(args, "--comment"))

    def test_keeps_the_issue_while_a_listed_link_is_inconclusive(self):
        gh = FakeGh([tracked(5)])
        self.assertEqual(issue.sync(UNSURE, RUN, gh), "wait")
        self.assertEqual(gh.actions(), [["issue", "list"]])

    def test_does_nothing_when_clean_or_incomplete(self):
        for report, issues in [(CLEAN, []), ("Traceback", [tracked(5)]), (CLEAN, [tracked(4, bot=False)])]:
            gh = FakeGh(issues)
            self.assertEqual(issue.sync(report, RUN, gh), "none")
            self.assertEqual(gh.actions(), [["issue", "list"]])


class CommandTests(unittest.TestCase):
    def test_gh_never_waits_for_the_terminal(self):
        with patch("issue_links.subprocess.run") as run:
            run.return_value.stdout = "[]"
            self.assertEqual(issue.run_gh(["issue", "list"]), "[]")
            self.assertEqual(run.call_args.kwargs["stdin"], subprocess.DEVNULL)
            issue.run_gh(["issue", "create"], "corpo")
            self.assertEqual(run.call_args.kwargs["input"], "corpo")
            self.assertNotIn("stdin", run.call_args.kwargs)
            self.assertTrue(run.call_args.kwargs["check"] and run.call_args.kwargs["timeout"])

    def test_run_url_needs_the_three_variables(self):
        env = {"GITHUB_SERVER_URL": "https://github.com", "GITHUB_REPOSITORY": "dono/repo", "GITHUB_RUN_ID": "7"}
        self.assertEqual(issue.run_url(env), RUN)
        for name in env:
            self.assertEqual(issue.run_url({**env, name: ""}), "execução local")

    def test_main_reads_the_report_and_reports_the_action(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder, "links.txt")
            path.write_text(REPORT, encoding="utf-8")
            gh = FakeGh()
            with patch("issue_links.run_gh", gh), patch("builtins.print") as out:
                self.assertEqual(issue.main(["issue_links.py", str(path)]), 0)
            self.assertEqual(gh.actions(), [["issue", "list"], ["issue", "create"]])
            self.assertIn("aberta", out.call_args.args[0])
        with patch("builtins.print"):
            self.assertEqual(issue.main(["issue_links.py"]), 2)

    def test_failures_are_reported_without_traceback(self):
        failures = [subprocess.CalledProcessError(1, "gh", stderr="HTTP 403"),
                    subprocess.TimeoutExpired("gh", 60), ValueError("JSON inválido"), KeyError("number")]
        for failure in failures:
            with patch("issue_links.sync", side_effect=failure), patch("builtins.print") as out:
                self.assertEqual(issue.main(["issue_links.py", __file__]), 1)
                self.assertTrue(out.call_args.args[0])

    def test_missing_report_is_not_an_error(self):
        with patch("issue_links.sync") as sync, patch("builtins.print"):
            self.assertEqual(issue.main(["issue_links.py", "/nao/existe.txt"]), 0)
            sync.assert_not_called()


if __name__ == "__main__":
    unittest.main()
