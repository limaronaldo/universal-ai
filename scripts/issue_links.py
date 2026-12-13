"""Mantenha uma issue com os erros do verificador de links.

Uso na CI: python3 scripts/issue_links.py "$RUNNER_TEMP/links.txt"
Requer a CLI gh autenticada (GH_TOKEN) e permissão de escrita em issues.
"""

import json
import os
import subprocess
import sys
from pathlib import Path

TITLE = "Links com erro na verificação automática"
LIMIT = 100
LINE = 400
FENCE = "```"


def errors(report):
    """Só os erros entram. Verificações inconclusivas dependem da rede do executor."""
    return [line.removeprefix("ERROR: ") for line in report.splitlines() if line.startswith("ERROR: ")]


def summary(report):
    """A linha final só existe quando o verificador chegou ao fim."""
    lines = [line for line in report.splitlines() if " páginas; " in line and " erros; " in line]
    return lines[-1] if lines else None


def body(found, total, run):
    # O bloco de código impede menções a usuários e links automáticos.
    shown = [line.replace(FENCE, "'''")[:LINE] for line in found[:LIMIT]]
    rest = len(found) - len(shown)
    count = "1 erro" if len(found) == 1 else f"{len(found)} erros"
    parts = [f"A verificação automática encontrou {count} nos links do guia.",
             "\n".join([FENCE + "text", *shown, FENCE])]
    if rest:
        parts.append(f"… e mais {rest}. Veja a lista completa na execução.")
    parts += [f"Resumo: {total}", f"Execução: {run}",
              "Esta issue é atualizada a cada verificação e fecha sozinha quando os links voltam a responder."]
    return "\n\n".join(parts) + "\n"


def listed(text):
    """Os destinos que a issue lista: o começo de cada linha do bloco de código."""
    lines = (text or "").splitlines()
    marks = [index for index, line in enumerate(lines) if line.startswith(FENCE)]
    if len(marks) < 2:
        return set()
    return {line.split(" ")[0] for line in lines[marks[0] + 1:marks[1]] if line}


def unsure(report, text):
    """Destinos listados na issue que, desta vez, só ficaram sem resposta conclusiva."""
    warned = {line.removeprefix("WARNING: ").split(" ")[0]
              for line in report.splitlines() if line.startswith("WARNING: ")}
    return warned & listed(text)


def plan(report, current):
    """Sem a linha final, o verificador não terminou: não abra nem feche nada."""
    if summary(report) is None:
        return "none"
    if errors(report):
        return "update" if current else "create"
    if not current:
        return "none"
    # Um link listado que só deixou de responder não está consertado.
    return "wait" if unsure(report, current.get("body")) else "close"


def tracked(listing):
    """A issue acompanhada tem o título fixo e foi aberta por um aplicativo, não por uma pessoa."""
    for item in json.loads(listing):
        author = item.get("author") or {}
        by_app = author.get("is_bot") or str(author.get("login", "")).startswith("app/")
        if item.get("title") == TITLE and by_app:
            return item
    return None


def sync(report, run, gh):
    current = tracked(gh(["issue", "list", "--state", "open", "--app", "github-actions",
                          "--limit", "200", "--json", "number,title,author,body"]))
    action = plan(report, current)
    if action == "create":
        gh(["issue", "create", "--title", TITLE, "--body-file", "-"],
           body(errors(report), summary(report), run))
    elif action == "update":
        gh(["issue", "edit", str(current["number"]), "--body-file", "-"],
           body(errors(report), summary(report), run))
    elif action == "close":
        gh(["issue", "close", str(current["number"]), "--comment",
            f"A verificação terminou sem erros. Execução: {run}"])
    return action


def run_gh(args, text=None):
    # Sem corpo a enviar, feche a entrada: a CLI nunca deve esperar pelo terminal.
    source = {"stdin": subprocess.DEVNULL} if text is None else {"input": text}
    return subprocess.run(["gh", *args], text=True, capture_output=True, check=True,
                          timeout=60, **source).stdout


def run_url(env):
    parts = [env.get(name) for name in ("GITHUB_SERVER_URL", "GITHUB_REPOSITORY", "GITHUB_RUN_ID")]
    return "{}/{}/actions/runs/{}".format(*parts) if all(parts) else "execução local"


def main(argv):
    if len(argv) != 2:
        print(__doc__)
        return 2
    path = Path(argv[1])
    if not path.is_file():
        print("Relatório ausente: o verificador de links não rodou. Nada a fazer.")
        return 0
    try:
        action = sync(path.read_text(encoding="utf-8"), run_url(os.environ), run_gh)
    except subprocess.CalledProcessError as error:
        print(f"A CLI gh falhou ({error.returncode}): {(error.stderr or '').strip()}")
        return 1
    except (subprocess.TimeoutExpired, OSError, ValueError, KeyError) as error:
        print(f"Não foi possível atualizar a issue de links: {error}")
        return 1
    print({"create": "Issue aberta com os erros.", "update": "Issue atualizada com os erros.",
           "close": "Issue fechada: a verificação terminou sem erros.",
           "wait": "Issue mantida: um link listado ficou sem resposta conclusiva.",
           "none": "Nenhuma issue a abrir, atualizar ou fechar."}[action])
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
