"""Gera uma medição local por pergunta e mecanismo, sem enviar dados do visitante."""

import argparse
import csv
import re
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from urllib.parse import unquote, urlsplit

QUESTIONS = {
    "fontes": "Como verificar se um resumo de IA inventou uma afirmação?",
    "mutacao": "Como saber se meus testes detectam uma alteração no limite?",
    "custo": "Como comparar classificadores quando um falso negativo custa mais?",
    "triagem": "Como testar a aprovação humana em reembolsos com IA?",
    "iniciante": "Onde estudar IA em português sem programar?",
    "programacao": "Como testar uma correção de código feita por IA?",
    "modelos": "Como escolher entre CS229 e CS230 para aprender machine learning?",
    "negocios": "Quando usar um agente de IA em vez de uma automação por regras?",
}
TARGETS = {
    "iniciante": ("percursos/ia-para-iniciantes/", "Três opções em português", "Revisar um resumo"),
    "programacao": ("percursos/programacao-com-ia/", "Teste de regressão", "Reproduzir o erro"),
    "modelos": ("universidades/stanford/", "CS229 e CS230", "Comparar previsões"),
    "negocios": ("temas/agentes-de-ia/", "Um pedido, duas abordagens", "Testar a triagem"),
    "fontes": ("projetos/verificar-afirmacoes-da-ia/", "Participação e melhora", "Conferir a afirmação"),
    "mutacao": ("projetos/testes-de-mutacao/", "Limite inclusivo", "Alterar o operador"),
    "custo": ("projetos/erros-de-classificacao/", "Custo dos erros", "Calcular a perda"),
    "triagem": ("projetos/avaliar-fluxo-de-triagem/", "Alçada humana", "Testar a exceção"),
}
SITE = Path(__file__).resolve().parents[1]
URL = re.compile(r"https?://[^\s<>\[\]()\"']+", re.I)
BRAND = re.compile(r"\bUniversal AI\b", re.I)


def classify(text):
    """Analisa somente o corpo da resposta e suas fontes, sem o enunciado."""
    links = set()
    for raw in URL.findall(text):
        try:
            parsed = urlsplit(raw.rstrip(".,:;!?"))
        except ValueError:
            continue
        path = unquote(parsed.path)
        if parsed.hostname == "limaronaldo.github.io" and path.startswith("/universal-ai/"):
            if ".." in path.split("/"):
                continue
            links.add(path.removesuffix("index.html"))
    if links:
        return "com link", sorted(links)
    if not text.strip():
        return "inconclusivo", []
    if BRAND.search(text):
        return "menção a conferir", []
    return "ausente", []


def measure(folder):
    totals = defaultdict(Counter)
    rows = []
    for file in sorted(folder.glob("*/*/*.txt")):
        day, engine, _ = file.relative_to(folder).parts
        if date.fromisoformat(day).isoformat() != day:
            raise ValueError(f"Data inválida em {file}")
        if file.stem not in QUESTIONS or not re.fullmatch(r"[a-z0-9][a-z0-9-]*", engine):
            raise ValueError(f"Confira o mecanismo e a pergunta em {file}")
        status, links = classify(file.read_text(encoding="utf-8-sig"))
        group = "busca" if engine.startswith("busca-") else "resposta"
        totals[day, group, engine][status] += 1
        target,excerpt,activity=TARGETS[file.stem]
        manual=file.with_suffix('.revisao')
        verdict=manual.read_text(encoding='utf-8').strip() if manual.exists() else 'pendente de revisão'
        rows.append([day, group, engine, file.stem, QUESTIONS[file.stem], status, " ".join(links), "pt-BR", target, excerpt, activity, "sim" if "/universal-ai/"+target in links else "não", verdict])
    with (folder / "resultados.csv").open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.writer(stream, delimiter=";")
        writer.writerow(["Data", "Tipo", "Mecanismo", "Perfil", "Pergunta", "Resultado", "Destinos", "Idioma", "Página esperada", "Trecho a conferir", "Prática", "Destino encontrado", "Exatidão da citação"])
        writer.writerows(rows)
    report = [
        "# Universal AI · Presença por pergunta", "",
        "Amostras de busca e de respostas são medidas separadamente. Uma resposta com várias fontes do guia conta uma vez.",
        "Uma menção ao nome exige conferência. Amostras vazias ou ausentes não entram no denominador.", "",
        "| Data | Tipo | Mecanismo | Com link / válidas | Menções sem link | Inconclusivas |",
        "|---|---|---|---|---|---|",
    ]
    for (day, group, engine), count in sorted(totals.items()):
        valid = sum(count.values()) - count["inconclusivo"]
        score = f"{count['com link']} / {valid}" if valid else "Sem medição"
        report.append(f"| {day} | {group} | {engine} | {score} | {count['menção a conferir']} | {count['inconclusivo']} |")
    report.extend(["", "## Perguntas fixas", ""])
    report.extend(f"- **{key}** · {question}" for key, question in QUESTIONS.items())
    report.extend(["", "## Como interpretar", "",
        "Confira os destinos em [resultados.csv](resultados.csv) e valide se as fontes sustentam as informações de idioma e acesso.",
        "Para comparar períodos, mantenha as mesmas perguntas, o mesmo mecanismo e o mesmo modo de pesquisa. "
        "Uma amostra de resultados de busca não comprova citação em uma resposta de IA.", "",
        "[Search Console do guia](https://search.google.com/search-console?resource_id=https%3A%2F%2Flimaronaldo.github.io%2Funiversal-ai%2F) · "
        "[IA generativa no Google](https://support.google.com/webmasters/answer/16984139) · "
        "[Bing Webmaster Tools](https://www.bing.com/webmasters/)", ""])
    (folder / "relatorio.md").write_text("\n".join(report), encoding="utf-8")
    return len(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pasta", type=Path, default=SITE.parent / "universal-ai-geo")
    parser.add_argument("--iniciar", help="Prepara as oito amostras de hoje para o mecanismo informado")
    args = parser.parse_args()
    folder = args.pasta.expanduser().resolve()
    if folder.is_relative_to(SITE):
        parser.error("Use uma pasta fora do site público.")
    folder.mkdir(parents=True, exist_ok=True)
    if args.iniciar:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", args.iniciar):
            parser.error("Use letras minúsculas, números e hífens.")
        batch = folder / date.today().isoformat() / args.iniciar
        batch.mkdir(parents=True, exist_ok=True)
        for key, question in QUESTIONS.items():
            file = batch / (key + ".txt")
            if not file.exists():
                file.touch(exist_ok=False)
            print(f"{question}  →  {file}")
    print(f"{measure(folder)} amostras · {folder / 'relatorio.md'}")


if __name__ == "__main__":
    main()
