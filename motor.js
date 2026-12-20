// Preserva as oito variantes originais e gera novos lotes com valores válidos.
window.scenarios=(i,n)=>{
    const x=n+2;
    const extra=Math.floor(n/8);
    if(extra && i===0) return ['De '+(4*x+10)+' inscrições, '+x+' foram canceladas e '+(3*x)+' pessoas compareceram. Quantas presenças divulgar?',3*x];
    if(extra && i===2) return ['A cobra R$ '+(100+x)+' e frete de R$ 20. B cobra R$ '+(130+2*x)+' com entrega. Qual a economia da opção A?',10+x];
    if(extra && i===8) return ['Em uma amostra de '+(100*x)+' acessos, o uso de celular passou de '+(x%25)+'% para '+(50+x%40)+'%. Qual o aumento em pontos percentuais?',50+x%40-x%25];
    return [
        ['De '+(60+x)+' inscrições, '+x+' foram canceladas e '+(3*x)+' pessoas compareceram. Quantas presenças divulgar?',3*x],
        ['Uma planilha tem '+x+' nomes e '+(x+2)+' números de telefone, todos diferentes. Quantos valores pessoais remover?',2*x+2],
        ['A cobra R$ '+(100+x)+' e frete de R$ 20. B cobra R$ 150 com entrega. Qual a economia da opção A?',30-x],
        ['O sistema exige quantidade maior que '+x+', mas aceita também a igualdade. Que valor revela o erro?',x],
        ['Há '+(25*x+7)+' registros. A API aceita 25 por chamada. Quantas chamadas fazer?',x+1],
        ['São aceitos valores inteiros de 1 a '+x+'. Quantos valores da sequência de 0 a '+(2*x)+' inclusive devem ser recusados?',x+1],
        ['De '+(6*x)+' casos de teste, '+x+' também estão no treino. Quantos casos independentes restam?',5*x],
        ['Cada falso alarme custa 4 e cada falha perdida custa 7. Quanto custam '+x+' alarmes falsos e duas falhas perdidas?',4*x+14],
        ['O uso passou de '+x+'% para '+(3*x)+'%. Qual a diferença em pontos percentuais?',2*x],
        ['Quantas horas são liberadas automatizando '+(x*12)+' tarefas de 5 minutos?',x],
        ['Plano A cobra R$ 50 mais R$ 5 por uso. Plano B cobra R$ '+(50+5*x)+' fixos. Em quantos usos empatam?',x],
        ['Cada pedido acima de R$ 100 exige revisão. Há um pedido para cada valor inteiro de R$ 100 até R$ '+(100+x)+'. Quantos revisar?',x]
    ][i];
};
window.challengeMode=(group,i,examples,refresh)=>{
    const label=document.createElement('label');
    label.textContent='Modo de estudo';
    const mode=document.createElement('select');
    ['Aprender','Praticar','Demonstrar'].forEach((t,j)=>mode.add(new Option(t,j)));
    mode.value='1';
    label.append(mode);
    const hint=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent='Dica';
    const worked=document.createElement('details');
    const next=document.createElement('summary');
    next.textContent='Ver um exemplo resolvido';
    worked.append(next,examples[1][0]+' Resposta · '+examples[1][1]+'.');
    hint.append(summary,examples[2],worked);
    const explanation=document.createElement('p');
    group.append(label,explanation,hint);
    mode.onchange=()=>{
        hint.hidden=mode.value==='2';
        hint.open=worked.open=mode.value==='0';
        explanation.textContent=['Veja o exemplo e teste sem pontuação.','Tente primeiro. Abra as dicas se precisar.','Novo cenário, sem dicas. Use uma variante inédita. Vale a primeira resposta, com intervalo de 24 horas entre demonstrações desta missão.'][mode.selectedIndex];
        refresh(mode.selectedIndex);
    };
    explanation.textContent='Tente primeiro. Abra as dicas se precisar.';
    return mode;
};

// Quatro oficinas de decisão com devolutiva independente do passaporte.
(()=>{
    const root=document.getElementById('oficinas');
    root.hidden=false;
    function add(p,t,s){
        const el=document.createElement(t);
        el.textContent=s;p.append(el);return el;
    }
    function select(p,title,options){
        const field=add(add(p,'label',title),'select','');
        field.add(new Option('Escolha…',''));
        options.forEach((v,i)=>field.add(new Option(v,i)));
        field.required=true;
        return field;
    }
    function workshop(title,task,build){
        const d=add(root,'details','');
        add(d,'summary',title);
        const f=add(d,'form','');
        add(f,'p',task);
        const check=build(f);
        add(f,'button','Conferir decisão');
        const result=add(f,'p','');result.setAttribute('role','status');
        f.onsubmit=e=>{e.preventDefault();result.textContent=check();};
    }
    workshop('Escolher e justificar','A fonte diz que 40 de 50 pessoas responderam. Qual frase publicar?',f=>{
        const choice=select(f,'Afirmação',['80% aprovaram','80% responderam','Todos responderam']);
        const why=add(add(f,'label','Justifique com os dados da fonte'),'textarea','');
        why.required=true;
        return ()=>choice.value!=='1'?'A pesquisa não informa aprovação. Confira o verbo.':
            /40/.test(why.value)&&/50/.test(why.value)?'Correto. A taxa de resposta foi 40 ÷ 50.':'Cite a quantidade de respostas e o total consultado.';
    });
    workshop('Ordenar etapas','Ordene uma correção de código orientada por testes.',f=>{
        const picks=['Primeiro','Depois','Por último'].map(t=>select(f,t,['Corrigir o código','Rodar a suíte completa','Reproduzir o erro em teste']));
        return ()=>picks.map(p=>p.value).join('')==='201'?'Correto. O teste reproduz a falha antes da correção.':'Comece reproduzindo a falha e termine verificando regressões.';
    });
    workshop('Classificar resultados','O modelo prevê fraude. Classifique as decisões.',f=>{
        const picks=['Bloqueou uma compra legítima','Liberou uma fraude','Bloqueou uma fraude'].map(t=>select(f,t,['Verdadeiro positivo','Falso positivo','Falso negativo']));
        return ()=>picks.map(p=>p.value).join('')==='120'?'Correto. O bloqueio é a previsão positiva.':'Compare o bloqueio previsto com a fraude observada.';
    });
    workshop('Simular custo','Encontre o menor volume mensal que cubra R$ 300 de custo fixo com economia de R$ 4 por tarefa.',f=>{
        const input=add(add(f,'label','Tarefas mensais'),'input','');
        input.type='range';input.max=150;input.value=50;
        const out=add(f,'output','');
        input.oninput=()=>out.textContent=input.value+' tarefas · saldo de R$ '+(4*input.value-300);
        input.oninput();
        return ()=>+input.value===75?'Correto. O saldo é zero.':+input.value>75?'Reduza o volume até o ponto de equilíbrio.':'A economia ainda não cobre o custo.';
    });
})();

// Problemas reservados à demonstração. Os dados dependem do número da exposição.
window.independentProblem=(i,n)=>{
    const x=n+4;
    return [
        [`A lista tem ${x+21} inscrições, 7 ausências e 3 inscrições canceladas, sem sobreposição. Quantas presenças confirmar?`,x+11],
        [`Cada uma das ${x} fichas traz telefone e nome. Três telefones já foram apagados. Quantos campos pessoais restam para remover?`,2*x-3],
        [`O orçamento é de R$ ${x+110}. Um serviço custa R$ 90 e a entrega R$ 12. Quanto sobra?`,x+8],
        [`O limite é de ${x} pedidos inclusive. Um teste permite um pedido extra. Qual o menor inteiro aceito indevidamente?`,x+1],
        [`A primeira chamada já trouxe 20 dos ${20*x+3} itens. Cada chamada traz até 20. Quantas chamadas adicionais faltam?`,x],
        [`De 0 a ${3*x}, inclusive, só são válidos os inteiros de ${x} a ${2*x}. Quantos são válidos?`,x+1],
        [`Um teste tem ${4*x} registros. Há ${x} duplicatas do treino e mais 2 registros inválidos distintos. Quantos usar?`,3*x-2],
        [`Cada falha perdida custa 9 e cada falso alerta, 2. Com três perdas e ${x} alertas falsos, qual o custo?`,27+2*x],
        [`Em ${100*x} previsões, o erro caiu de ${40+x%45}% para 10%. Qual a queda em pontos percentuais?`,30+x%45],
        [`A equipe automatizou ${20*x} tarefas de 3 minutos e gastou 60 minutos revisando os resultados. Quantas horas líquidas poupou?`,x-1],
        [`O custo fixo mensal é R$ ${6*x}. Cada execução poupa R$ 8 e custa R$ 2. Quantas execuções cobrem o custo fixo?`,x],
        [`Em ${x+10} pedidos, 7 estão abaixo do limite e 2 exatamente no limite. Só os que excedem exigem revisão. Quantos revisar?`,x+1]
    ][i];
};
