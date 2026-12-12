# Universal AI

**[Abrir o guia Universal AI](https://limaronaldo.github.io/universal-ai/)**

[![Publicação no GitHub Pages](https://github.com/limaronaldo/universal-ai/actions/workflows/pages/pages-build-deployment/badge.svg?branch=main)](https://github.com/limaronaldo/universal-ai/actions/workflows/pages/pages-build-deployment)

O Universal AI é um guia independente, escrito em português, para quem quer estudar inteligência artificial por conta própria. Reúne cursos, aulas, livros e ideias de projetos e mostra como os assuntos se conectam. Você pode começar por programação em Python, aprender a treinar e avaliar modelos ou se aprofundar em temas como visão computacional e modelos de linguagem.

## Como usar o guia

A página inicial oferece [quatro percursos por perfil](https://limaronaldo.github.io/universal-ai/#percursos). Você pode usar assistentes no dia a dia, aplicar IA ao desenvolvimento de software, estudar os modelos em profundidade ou criar fluxos e agentes para processos de negócio.

| Percurso | Primeira prática | Tempo sugerido |
|---|---|---|
| [Usuário de IA](https://limaronaldo.github.io/universal-ai/percursos/ia-para-iniciantes/) | Conferir os fatos de um resumo | 30 min |
| [Desenvolvedor com IA](https://limaronaldo.github.io/universal-ai/percursos/programacao-com-ia/) | Testar uma correção em Python | 30 min |
| [Expert em IA](https://limaronaldo.github.io/universal-ai/percursos/especialista-em-ia/) | Comparar previsões pelo erro absoluto médio | 1 h |
| [IA for Business](https://limaronaldo.github.io/universal-ai/percursos/ia-para-negocios/) | Simular uma triagem com revisão humana | 1 h |

Cada página traz uma resolução comentada, perguntas frequentes e sugestões de prática. A [metodologia](https://limaronaldo.github.io/universal-ai/metodologia/) explica os critérios de seleção, os tipos de acesso e como informar uma correção.

## Guias por universidade e por tema

Escolha uma universidade para comparar os cursos ou um tema para estudar com materiais de várias instituições. Cada guia traz uma sequência sugerida, uma prática com resposta comentada e links para as fontes originais.

- **Universidades** · [Stanford](https://limaronaldo.github.io/universal-ai/universidades/stanford/), [Harvard](https://limaronaldo.github.io/universal-ai/universidades/harvard/), [MIT](https://limaronaldo.github.io/universal-ai/universidades/mit/) e [Oxford](https://limaronaldo.github.io/universal-ai/universidades/oxford/).
- **Temas** · [Machine learning](https://limaronaldo.github.io/universal-ai/temas/machine-learning/), [modelos de linguagem](https://limaronaldo.github.io/universal-ai/temas/modelos-de-linguagem/), [agentes de IA](https://limaronaldo.github.io/universal-ai/temas/agentes-de-ia/) e [automação com IA](https://limaronaldo.github.io/universal-ai/temas/automacao-com-ia/).

## Outros pontos de partida

- **Se está começando**, faça uma atividade em português sem programação. Em duas horas você cria e testa uma regra para classificar mensagens. [Começar do zero](https://limaronaldo.github.io/universal-ai/#primeiras-duas-horas)
- **Se já conhece Python, álgebra linear e cálculo**, siga o [roteiro técnico em seis fases](https://limaronaldo.github.io/universal-ai/#roteiro).
- **Se já tem um objetivo**, explore as trilhas por tema. Em Stanford, por exemplo, CS230 é uma opção para aprender a treinar redes neurais, enquanto CS224U explora como avaliar a compreensão de linguagem por um modelo. [Explorar trilhas por tema](https://limaronaldo.github.io/universal-ai/#trilhas)
- **Se procura uma universidade**, use o índice por instituição. Há seções de Stanford, Harvard, MIT, Carnegie Mellon, UC Berkeley, Princeton e Oxford, além de uma seleção internacional com materiais em português. [Ver cursos pelo mundo](https://limaronaldo.github.io/universal-ai/#cursos-mundo)
- **Se quer aplicar o que estudou**, consulte as sugestões para desenvolver um projeto, avaliar os resultados e documentar o trabalho no seu portfólio. [Explorar prática e portfólio](https://limaronaldo.github.io/universal-ai/#validacao)

As fichas apontam para as páginas de origem, onde você pode consultar a edição do material, os pré-requisitos e as condições de acesso de cada curso.

## Catálogo e verificação

[Consultar o catálogo por idioma, nível e acesso](https://limaronaldo.github.io/universal-ai/catalogo.html). Antes de atualizar uma ficha, consulte a fonte da instituição para conferir a edição, os materiais abertos e as condições de matrícula e certificação.

Na raiz do repositório, execute `python3 scripts/check_links.py --local-only` para conferir os arquivos e destinos internos. O comando `python3 scripts/check_links.py` também consulta os endereços externos. A cada atualização da `main`, o GitHub Actions registra os redirecionamentos, os erros confirmados e as respostas inconclusivas para revisão.

## Publicação

O GitHub Pages publica os arquivos estáticos a cada push na branch `main`. Para testar os caminhos de diretório localmente, execute `python3 -m http.server 8000 --bind 127.0.0.1` na raiz e abra [o guia local](http://127.0.0.1:8000/). Não há etapa de compilação.

Ao criar uma página pública, inclua sua URL canônica no [sitemap](https://limaronaldo.github.io/universal-ai/sitemap.xml) e confira os metadados e a imagem de compartilhamento com `python3 scripts/check_links.py --local-only`. Mantenha os identificadores antigos no índice da inicial para preservar links já compartilhados.

Nos guias em `universidades/` e `temas/`, use o mesmo identificador da ficha no catálogo. Atualize o link de volta na ficha, a lista de fontes em JSON-LD e os dados de idioma e acesso junto com o conteúdo visível. O [robots.txt do domínio](https://github.com/limaronaldo/limaronaldo.github.io/blob/main/robots.txt) fica no repositório do portfólio e deve continuar apontando para os dois sitemaps.
