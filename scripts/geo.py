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
QUESTIONS.update({
    "revisar-resumo-com-fontes": "Como revisar um resumo comparando cada frase com a fonte?",
    "revisar-decisao-automatizada": "Como pedir revisão de uma decisão automatizada?",
    "teste-de-regressao": "Como criar um teste de regressão para um erro corrigido?",
    "testar-api-de-previsao": "Como testar os dados de entrada de uma API de previsão?",
    "validar-exportacao-onnx": "Como validar um modelo exportado para ONNX?",
    "classificacao-por-satelite": "Como separar imagens de satélite para testar um classificador?",
    "efeito-causal-e-associacao": "Como diferenciar correlação de efeito causal em uma campanha?",
    "alertas-de-anomalias": "Como escolher um limite para alertas de anomalias?",
    "calibrar-probabilidades": "Como conferir se uma probabilidade de 80% é confiável?",
    "triagem-com-revisao-humana": "Quando encaminhar uma triagem automática para revisão humana?",
    "estimar-ganho-com-ia": "Como estimar o tempo líquido economizado com IA?",
    "simular-falhas-de-agentes": "Como simular falhas de um agente sem duplicar ações?"
})
TARGETS.update({
    "revisar-resumo-com-fontes": [
        "projetos/revisar-resumo-com-fontes/",
        "Um aviso diz que a reunião mudou de terça para quinta. O resumo menciona quinta às 15h, mas o aviso não traz horário. Separe a data confirmada do horário sem evidência.",
        "Um resumo corrigido e uma tabela com três linhas, cada uma com afirmação, trecho da fonte e veredito."
    ],
    "revisar-decisao-automatizada": [
        "projetos/revisar-decisao-automatizada/",
        "Um sistema recusa o empréstimo de um livro por falta de endereço. Repita o pedido com o cadastro completo e compare as justificativas.",
        "Duas respostas ao solicitante e um procedimento de revisão para a equipe da biblioteca."
    ],
    "teste-de-regressao": [
        "projetos/teste-de-regressao/",
        "Uma função de paginação perde o último item quando a lista tem 11 elementos e cada página comporta 10. Confira também listas com 10 e 12 elementos.",
        "O teste automatizado, a correção mínima e o registro de execução antes e depois da mudança."
    ],
    "testar-api-de-previsao": [
        "projetos/testar-api-de-previsao/",
        "Monte uma API local para estimar a duração de uma viagem. Envie uma distância conhecida e depois uma requisição sem o campo de distância.",
        "Dois testes de integração, os resultados esperados e os comandos para iniciar o serviço e rodar os testes."
    ],
    "validar-exportacao-onnx": [
        "projetos/validar-exportacao-onnx/",
        "Use uma entrada típica, uma matriz de zeros e um exemplo próximo ao limite de decisão. Aplique o mesmo pré-processamento nos dois ambientes.",
        "O modelo exportado, as versões das bibliotecas e uma tabela das diferenças numéricas para cada entrada."
    ],
    "classificacao-por-satelite": [
        "projetos/classificacao-por-satelite/",
        "Separe água e vegetação em imagens de duas áreas. Reserve uma área inteira para avaliar a generalização espacial.",
        "Um mapa com legenda e região de teste identificada, a matriz de confusão e um recorte de um erro."
    ],
    "efeito-causal-e-associacao": [
        "projetos/efeito-causal-e-associacao/",
        "Simule um curso opcional em que experiência anterior influencia tanto a inscrição quanto a nota. Fixe um efeito conhecido do curso.",
        "O grafo causal, o código da simulação e uma tabela com o efeito real e as duas estimativas."
    ],
    "alertas-de-anomalias": [
        "projetos/alertas-de-anomalias/",
        "Simule a latência de uma aplicação com picos curtos. Marque os períodos de falha e conte os alertas durante o funcionamento normal.",
        "Um gráfico com o limiar escolhido e uma tabela com alertas verdadeiros, alertas falsos e eventos perdidos."
    ],
    "calibrar-probabilidades": [
        "projetos/calibrar-probabilidades/",
        "Agrupe previsões entre 75% e 85% de chance de chuva. Compare a média prevista com a fração de dias em que choveu.",
        "Duas curvas de confiabilidade e uma tabela com a quantidade de exemplos em cada faixa."
    ],
    "triagem-com-revisao-humana": [
        "projetos/triagem-com-revisao-humana/",
        "Um cliente escreve “Quero cancelar, mas ainda não recebi o pedido”. Defina se o caso segue para entregas, cancelamentos ou revisão por uma pessoa.",
        "Uma planilha com dez pedidos, destino esperado, destino observado e motivo de cada encaminhamento para revisão."
    ],
    "estimar-ganho-com-ia": [
        "projetos/estimar-ganho-com-ia/",
        "Uma loja prepara 12 descrições por semana. Cronometre a criação manual e depois a redação assistida, incluindo as correções.",
        "Uma planilha com volumes, tempos por tarefa, horas líquidas poupadas no mês e uma condição de interrupção."
    ],
    "simular-falhas-de-agentes": [
        "projetos/simular-falhas-de-agentes/",
        "Em uma simulação de agendamento, retire um horário, duplique uma solicitação e interrompa a resposta do calendário.",
        "Uma matriz com as três falhas, sinais de alerta, responsáveis e verificações para retomar o trabalho."
    ]
})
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
    parser.add_argument("--iniciar", help="Prepara as 20 amostras de hoje para o mecanismo informado")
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
