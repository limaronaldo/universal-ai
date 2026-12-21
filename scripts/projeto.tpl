<!doctype html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>$seo_title | Universal AI</title>
    <meta name="description" content="$description">
    <meta name="author" content="Ronaldo Lima">
    <link rel="canonical" href="$url">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="Universal AI">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:title" content="$seo_title | Universal AI">
    <meta property="og:description" content="$description">
    <meta property="og:url" content="$url">
    <meta property="og:image" content="$image">
    <meta property="og:image:alt" content="$seo_title · $primary · Universal AI">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image" content="$image">
    <link rel="icon" type="image/svg+xml" href="../../assets/universal.svg">
    <link rel="preload" href="../../assets/inter.woff2" as="font" type="font/woff2" crossorigin>
    <script src="../../theme.js?v=$theme_js"></script>
    <link rel="stylesheet" href="../../theme.css?v=$theme_css">
    <link rel="stylesheet" href="../../projeto.css?v=$project_css">
    <script src="../../casos.js?v=$case_js" defer></script>
    <script src="../../revisao.js?v=$review_js" defer></script>
    <script src="../../evidencias.js?v=$evidence_js" defer></script>
    <script src="../../validar.js?v=$validation_js" defer></script>
    <script src="../../estudo.js?v=$study_js" defer></script>
    <script type="application/ld+json">
$schema
    </script>
</head>
<body>
<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
$header
<main id="conteudo" class="shell" tabindex="-1" data-project="$key">
    <nav aria-label="Caminho" class="crumbs"><a href="../../">Início</a> / <a href="../../#projetos">Projetos</a> / $level</nav>
    <div class="brief">
        <div>
            <h1>$title</h1>
            <p class="task">$task</p>
            <p class="skill"><strong>Competência</strong> · $skill.</p>
            <p class="paths">$paths</p>
        </div>
        <section class="delivery">
            <h2>O que entregar</h2>
            <p>$deliverable</p>
            <a href="#roteiro">Começar o projeto ↓</a>
        </section>
    </div>
    <div class="work">
        <section id="roteiro" data-track="$track">
            <h2>Roteiro de trabalho</h2>$return_step
            <ol>
                <li data-step="1"><h3>Prepare o material</h3><p>$preparation</p><p class="ready"><strong>Pronto quando</strong> $ready_1</p></li>
                <li data-step="2"><h3>Experimente este caso</h3><p>$example</p><p class="ready"><strong>Pronto quando</strong> $ready_2</p></li>
                <li data-step="3"><h3>Confira o resultado</h3><p class="ready"><strong>Pronto quando:</strong></p><ul class="ready-list">$ready_3</ul></li>
            </ol>
            <details class="solution" id="evoluir">
                <summary>Desenvolver o projeto em três versões</summary>
                <ol>
                    <li><strong>V1 · Resolver</strong><p>$example</p><p>Registre a solução e o resultado inicial na avaliação.</p></li>
                    <li><strong>V2 · Melhorar</strong><p>$ready_2</p><p>Corrija um limite da primeira solução e compare o resultado com a mesma entrada.</p></li>
                    <li><strong>V3 · Demonstrar</strong><p>Altere uma condição do caso, repita o teste e explique se a decisão se mantém. Confira os critérios de entrega.</p><ul>$ready_3</ul></li>
                </ol>
                <p id="version-guide"></p>
            </details>
            <div id="project-progress"></div>
            $exercise<details class="solution">
                <summary>Ver exemplo resolvido</summary>
                <p><strong>Cenário simulado</strong> · $solution</p>
            </details>
        </section>
        <aside>
            <h2>Material de apoio</h2>
            <p class="source">$institution</p>
            <h3>$source</h3>
            <p class="access">$languages · $access</p>
            $notes
            <a class="card-link" href="../../catalogo.html?q=projetos#$key">Ver ficha no catálogo →</a>
        </aside>
    </div>
    <nav class="more" aria-label="Continuar estudando">
        <a href="../../portfolio.html?caso=$key#estudos-de-caso">Avaliar e documentar o projeto</a>
        <a href="../../percursos/$track/#materiais">Ver plano e progresso</a>
        <a href="../../#projetos">← Projetos por perfil</a>
        <div class="directions">
            $recommendations
        </div>
    </nav>
</main>
<footer class="shell guide-footer">
    <span>Revisão de conteúdo em <time data-revision datetime="$date">$display_date</time></span>
    <a href="../../metodologia/">Como selecionamos os materiais</a>
</footer>
</body>
</html>
