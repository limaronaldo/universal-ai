(() => {
    const printButton = document.getElementById('print-es');
    printButton.hidden = false;
    printButton.addEventListener('click', () => window.print());

    function simulate(id, update) {
        const input = document.getElementById(id);
        input.hidden = input.labels[0].hidden = false;
        const pin = document.createElement('button');
        const clear = document.createElement('button');
        const comparison = document.createElement('p');
        pin.type = clear.type = 'button';
        pin.textContent = 'Fixar cenário';
        clear.textContent = 'Limpar comparação';
        clear.hidden = true;
        comparison.setAttribute('role', 'status');
        const result = input.nextElementSibling;
        result.after(pin, comparison, clear);
        let baseline;
        const render = () => {
            const current = update(input.valueAsNumber);
            if (baseline) comparison.textContent = baseline.summary + ' ' + current.compare(baseline);
        };
        pin.addEventListener('click', () => {
            baseline = update(input.valueAsNumber);
            if (id === 'limit') input.dataset.baseline = JSON.stringify({limit: input.valueAsNumber,
                missed: 10 - baseline.hits, false: baseline.falsePositives});
            comparison.textContent = baseline.summary + ' Mova o controle para comparar.';
            clear.hidden = false;
            pin.textContent = 'Substituir referência';
        });
        clear.addEventListener('click', () => {
            baseline = null;
            delete input.dataset.baseline;
            pin.textContent = 'Fixar cenário';
            pin.focus();
            clear.hidden = true;
            comparison.textContent = '';
        });
        input.addEventListener('input', render);
        render();
    }

    // Mesmas observações de exercicios/alertas-de-anomalias.py, agrupadas por latência.
    const countAbove = (groups, limit) => groups.reduce((sum, [ms, n]) => sum + (ms > limit ? n : 0), 0);
    function change(delta, unit) {
        if (!delta) return unit + ' sem alteração';
        if (Math.abs(delta) === 1) unit = unit.replace('alertas falsos', 'alerta falso').replace('falhas perdidas', 'falha perdida');
        return Math.abs(delta).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' ' + unit +
            (delta > 0 ? ' a mais' : ' a menos');
    }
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
        return {
            hits, falsePositives,
            summary: 'Referência de ' + limit + ' ms · Alertas falsos ' + falsePositives + ' · Falhas perdidas ' + (10 - hits) + '.',
            compare: base => change(falsePositives - base.falsePositives, 'alertas falsos') + ' e ' +
                change(base.hits - hits, 'falhas perdidas') + '.'
        };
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
        return {
            hours,
            summary: 'Referência de ' + minutes + ' min · Saldo de ' + hours.toLocaleString('pt-BR') + ' h no mês.',
            compare: base => change(hours - base.hours, 'h de economia') + '.'
        };
    });
    for (const card of document.querySelectorAll('.challenge')) {
        const group = card.querySelector('[role=group]');
        const solution = card.querySelector('details');
        group.hidden = false;
        for (const button of group.children) {
            button.addEventListener('click', () => {
                for (const option of group.children) option.setAttribute('aria-pressed', String(option === button));
                const correct = button.hasAttribute('data-correct');
                solution.open = false;
                card.querySelector('[role=status]').textContent = correct
                    ? 'Correto. ' + solution.querySelector('span').textContent
                    : 'Tente novamente. ' + button.dataset.hint;
            });
        }
    }
})();

(() => {
    const options = document.getElementById('predict-options');
    options.hidden = false;
    const limit = document.getElementById('limit');
    for (const button of options.children) {
        button.addEventListener('click', () => {
            const correct = button.value === '1';
            limit.value = 240;
            limit.dispatchEvent(new Event('input'));
            options.nextElementSibling.textContent = (correct ? 'Correto. ' : '') +
                'Sua previsão foi ' + button.value + '. Em 240 ms resta 1 alerta falso. Os quatro intervalos iguais ao limite deixam de disparar.';
            document.getElementById('second-limit').hidden = false;
        });
    }
    const second = document.getElementById('second-limit');
    for (const button of second.querySelectorAll('button')) {
        button.addEventListener('click', () => {
            limit.value = 270;
            limit.dispatchEvent(new Event('input'));
            second.querySelector('[role=status]').textContent = 'Você previu ' + button.value +
                '. As falhas perdidas passam de 2 para 3. O intervalo de 270 ms fica fora do alerta e continua havendo 1 alerta falso.';
        });
    }
    const quality = document.getElementById('quality');
    quality.addEventListener('change', () => {
        quality.querySelector('[role=status]').textContent = quality.querySelector('input:not(:checked)')
            ? 'Revise a qualidade antes de escolher a IA.'
            : 'A IA economiza 6 minutos e atende aos dois critérios de qualidade.';
    });

    const check = document.getElementById('check-total');
    check.hidden = false;
    check.addEventListener('click', () => {
        const manual = document.getElementById('manual-total').valueAsNumber;
        const assisted = document.getElementById('assisted-total').valueAsNumber;
        quality.hidden = manual !== 360 || assisted !== 378;
        document.getElementById('total-result').textContent =
            manual !== 360 ? 'Calcule 12 minutos para cada um dos 30 vídeos.' :
            assisted !== 378 ? 'Some ao tempo assistido a correção dos seis vídeos.' :
            'Correto. O trabalho manual economiza 18 minutos. Como você verificaria a qualidade?';
    });
})();

// Cada desafio usa os mesmos dados do simulador, com uma pergunta por nível.
(() => {
    const sets = [
        ['limit', [
            ['Em 240 ms, quantos alertas falsos restam?',1,'Quatro intervalos iguais ao limite deixam de disparar. Apenas o de 350 ms supera 240 ms.'],
            ['De 200 para 300 ms, quantas falhas adicionais deixam de ser detectadas?',2,'As falhas de 250 e 270 ms deixam de disparar. A de 180 ms já ficava de fora.'],
            ['Cada falha perdida custa 8 pontos e cada falso alerta custa 1. Qual o custo total em 300 ms?',25,'Três falhas perdidas custam 24 pontos. Some o único alerta falso.']
        ]],
        ['review', [
            ['Com 6 minutos de IA, quantos minutos de revisão igualam o tempo manual de 15?',9,'Subtraia 6 de 15 para encontrar o ponto de equilíbrio.'],
            ['Com revisão de 4 minutos, quantos minutos você poupa em 4 semanas?',240,'São 48 descrições com economia de 5 minutos cada.'],
            ['Além de revisar por 4 minutos, você refaz 6 das 48 descrições em 15 minutos extras cada. Quantos minutos ainda economiza?',150,'Desconte 90 minutos de retrabalho dos 240 poupados.']
        ]],
        ['manual-total', [
            ['Quanto tempo, em minutos, levam 30 vídeos a 12 minutos cada?',360,'Multiplique 30 por 12.'],
            ['Seis correções com IA custam 8 minutos extras cada. Quanto o processo de 330 minutos ultrapassa o manual de 360?',18,'Some 48 a 330 e subtraia 360.'],
            ['Para economizar tempo sobre os 360 minutos manuais, quantas correções inteiras de 8 minutos cabem, no máximo, depois dos 330 minutos com IA?',3,'Três custam 24 minutos. Quatro custam 32 e ultrapassam a margem de 30.']
        ]]
    ];
    for (const [id, tasks] of sets) {
        const form=document.createElement('form');
        form.className='ua-case';
        form.innerHTML='<label>Desafio por nível<select><option>Essencial</option><option>Intermediário</option><option>Avançado</option></select></label><label><span></span><input required type="number" min="0" step="1"></label><button>Conferir resposta</button><p role="status"></p>';
        const select=form.querySelector('select'), answer=form.querySelector('input'), feedback=form.querySelector('p');
        const current=()=>tasks[select.selectedIndex];
        select.onchange=()=>{
            form.querySelector('span').textContent=current()[0];
            answer.value='';
            feedback.textContent='';
        };
        select.onchange();
        form.onsubmit=event=>{
            event.preventDefault();
            window.practice.record(id+'-'+select.selectedIndex,answer.valueAsNumber===current()[1]);
            feedback.textContent=answer.valueAsNumber===current()[1] ? 'Correto. '+current()[2] : 'Tente novamente. '+current()[2];
        };
        function revisit() {
            const index=[0,1,2].find(n=>location.hash==='#pratica-'+id+'-'+n);
            if (index===undefined) return;
            const details=form.closest('details');
            if (details) details.open=true;
            select.selectedIndex=index;
            select.onchange();
            answer.focus();
            form.scrollIntoView({block:'center'});
        }
        window.addEventListener('hashchange',revisit);
        const parent=document.getElementById(id).closest('.experiment, #legendas');
        (id==='manual-total' ? parent.querySelector('div') : parent).append(form);
        revisit();
    }
})();
