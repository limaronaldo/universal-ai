(() => {
    function simulate(id, update) {
        const input = document.getElementById(id);
        input.hidden = input.labels[0].hidden = false;
        const render = () => update(input.valueAsNumber);
        input.addEventListener('input', render);
        render();
    }

    // Mesmas observações de exercicios/alertas-de-anomalias.py, agrupadas por latência.
    const countAbove = (groups, limit) => groups.reduce((sum, [ms, n]) => sum + (ms > limit ? n : 0), 0);
    simulate('limit', limit => {
        const hits = countAbove([[180, 1], [250, 1], [270, 1], [400, 7]], limit);
        const falsePositives = countAbove([[120, 95], [240, 4], [350, 1]], limit);
        document.getElementById('ms').textContent = limit + ' ms';
        const result = document.getElementById('accuracy');
        result.replaceChildren();
        for (const [label, value] of [['Falhas detectadas', hits], ['Falhas perdidas', 10 - hits], ['Alertas falsos', falsePositives]]) {
            const bar = document.createElement('meter');
            bar.max = 10;
            bar.value = value;
            bar.setAttribute('aria-hidden', 'true');
            result.append(label + ' · ' + value, bar);
        }
        result.append('Taxa de falsos positivos de ' + falsePositives + '% em 100 intervalos normais.');
    });
    simulate('review', minutes => {
        document.getElementById('minutes').textContent = minutes + ' min';
        const hours = 12 * 4 * (15 - 6 - minutes) / 60;
        const number = document.createElement('strong');
        number.textContent = Math.abs(hours).toLocaleString('pt-BR') + ' h';
        document.getElementById('saving').replaceChildren(number, hours > 0
            ? 'de economia no mês. Confira também a qualidade das descrições.'
            : hours < 0 ? 'a mais no mês. A revisão consumiu toda a economia e ultrapassou o tempo manual.'
            : 'de economia. O processo leva o mesmo tempo com e sem IA.');
    });
    for (const card of document.querySelectorAll('.challenge')) {
        const group = card.querySelector('[role=group]');
        const solution = card.querySelector('details');
        group.hidden = false;
        for (const button of group.children) {
            button.addEventListener('click', () => {
                for (const option of group.children) option.setAttribute('aria-pressed', String(option === button));
                const correct = button.hasAttribute('data-correct');
                card.querySelector('[role=status]').textContent = (correct ? 'Correto. ' : 'Tente novamente. ') +
                    solution.querySelector('span').textContent;
            });
        }
    }
})();
