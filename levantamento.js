// Os gráficos usam as contagens publicadas na página, sem consultas externas.
const perfil = document.querySelector('#por-perfil tbody');
const grupos = Array.from(perfil.rows, row => ({
    nome: row.cells[0].textContent.trim(),
    valores: Array.from(row.cells).slice(1).map(cell => Number(cell.lastChild.textContent))
}));
const idiomas = ['Português', 'Inglês', 'Espanhol', 'Francês'];
const painel = document.querySelector('#grafico');
const medida = document.querySelector('#medida');
const proporcao = document.querySelector('#percentual');
const total = Number(painel.dataset.total);
const contagens = painel.dataset.idiomas.split(',').map(Number);

function desenhar() {
    const modo = medida.value;
    const porIdioma = modo === 'idiomas';
    const linhas = porIdioma
        ? idiomas.map((nome, i) => [nome, contagens[i], total])
        : grupos.map(({nome, valores}) => [nome, valores[Number(modo)], modo === '0' ? total : valores[0]]);
    const maximo = Math.max(...linhas.map(linha => linha[1]));
    const barras = linhas.map(([nome, valor, base]) => {
        const li = document.createElement('li');
        const numero = document.createElement('strong');
        const barra = document.createElement('span');
        const taxa = valor / base;
        numero.textContent = proporcao.checked
            ? taxa.toLocaleString('pt-BR', {style: 'percent', maximumFractionDigits: 1}) + ' (' + valor + '/' + base + ')'
            : valor;
        barra.style.width = (100 * (proporcao.checked ? taxa : valor / maximo)) + '%';
        barra.setAttribute('aria-hidden', 'true');
        const trilho = document.createElement('div');
        trilho.append(barra);
        li.append(nome, numero, trilho);
        return li;
    });
    painel.replaceChildren(...barras);
    document.querySelector('#escala').textContent = proporcao.checked
        ? 'Percentual sobre ' + (porIdioma || modo === '0' ? 'as 219 fichas.' : 'as fichas de cada perfil.')
        : 'Quantidade de fichas. A barra mais longa representa ' + maximo + ' fichas.';
}
medida.addEventListener('change', desenhar);
proporcao.addEventListener('change', desenhar);
desenhar();
document.querySelector('#explorar-dados').hidden = false;
