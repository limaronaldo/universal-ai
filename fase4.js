(() => {
    const el=id=>document.getElementById(id);
    function add(parent,tag,text){
        const element=document.createElement(tag);
        element.textContent=text;
        parent.append(element);
        return element;
    }
    const profiles=['Usuário de IA','Desenvolvedor com IA','Expert em IA','IA for Business'];
    // Cada variante preserva a competência e muda os dados ou a decisão correta.
    const cases=[
        [['O relatório registrou 80 inscrições e 52 presenças. Quantas pessoas participaram?',52],['O resumo diz que 45 terminaram. A fonte registra 45 inscritos e 31 conclusões. Quantas conclusões publicar?',31],'A contagem deve corresponder ao evento descrito na fonte.'],
        [['Um texto contém nome, CPF e uma opinião. Quantos identificadores diretos remover antes de resumir?',2],['O texto contém telefone, e-mail e CPF. Quantos desses campos são identificadores?',3],'Remova identificadores e verifique também pistas indiretas antes de enviar o texto.'],
        [['A custa R$ 200 mais R$ 30 de frete. B custa R$ 245 com entrega. Quanto economiza escolhendo a mais barata?',15],['A custa R$ 300 mais R$ 50 de frete. B custa R$ 325 com entrega. Qual a economia?',25],'Compare o custo total incluindo frete.'],
        [['O requisito aceita até 12 itens, mas a correção aceita apenas n < 12. Que valor revela a regressão?',12],['O contrato exige n > 8 e o programa usa n >= 8. Qual entrada falha?',8],'Teste o valor na fronteira entre aceitação e rejeição.'],
        [['A API retorna 25 itens por página. Para 76 itens, quantas páginas solicitar?',4],['O lote aceita 40 itens. Para 81, quantas chamadas são necessárias?',3],'Arredonde para cima e trate a última página parcial.'],
        [['O valor válido vai de 1 a 10. Quantos casos entre 0, 1, 9, 10 e 11 devem ser rejeitados?',2],['O intervalo válido vai de 2 a 4. Quantos casos entre 1, 2, 3, 5 e 6 devem ser rejeitados?',3],'Cubra valores aceitos e os imediatamente externos.'],
        [['Há 100 pessoas no treino. Das 20 no teste, 4 também aparecem no treino. Quantas manter no teste independente?',16],['De 60 amostras de teste, 9 são duplicatas do treino. Quantas restam após a remoção?',51],'Separe por entidade e elimine sobreposição antes da avaliação.'],
        [['Um falso positivo custa 2 e um falso negativo custa 8. Qual o custo de 3 positivos falsos e 2 negativos falsos?',22],['Cada alarme falso custa 3 e cada falha perdida custa 9. Quanto custam 4 alarmes falsos e 1 falha perdida?',21],'Compare os modelos pela soma dos custos ponderados pelos erros.'],
        [['A participação de textos em espanhol subiu de 12% para 27%. Qual a variação em pontos percentuais?',15],['O tráfego móvel caiu de 70% para 48%. Qual a queda em pontos percentuais?',22],'Uma mudança de distribuição exige investigar o desempenho em cada grupo.'],
        [['São 120 solicitações de 5 minutos. Metade pode ser automatizada. Quantas horas mensais são liberadas?',5],['Há 90 tarefas de 8 minutos. Um quarto pode ser automatizado. Quantas horas são liberadas?',3],'Multiplique volume, duração e fração automatizada. Converta minutos em horas.'],
        [['Fornecedor A cobra R$ 100 mais R$ 2 por consulta. B cobra R$ 400 fixos. Com quantas consultas os custos se igualam?',150],['O plano variável cobra R$ 60 mais R$ 3 por uso. O fixo custa R$ 300. Em quantos usos empatam?',80],'Divida a diferença de custos fixos pelo preço de cada uso. Compare também privacidade e suporte.'],
        [['Aprovação humana acima de R$ 500. Quantos pedidos entre 100, 500, 501 e 700 exigem aprovação?',2],['Revisão humana a partir de R$ 300. Quantos pedidos entre 299, 300, 310 e 500 seguem para revisão?',3],'Documente se o valor limite está incluído e teste a regra na fronteira.']
    ];
    const missions=el('missoes');
    missions.hidden=false;
    cases.forEach((variants,i)=>{
        if(i%3===0) add(missions,'h3',profiles[i/3]);
        const id='missao-'+i;
        const group=add(missions,'details','');
        group.id=id;
        add(group,'summary',practice.missions[i][0]);
        const form=add(group,'form','');
        const question=add(form,'label','');
        const input=add(form,'input','');
        input.required=true;
        input.type='number';
        input.id=id+'-valor';
        question.htmlFor=input.id;
        add(form,'button','Conferir');
        const variation=add(form,'button','Outro cenário');
        variation.type='button';
        const result=add(form,'p','');
        result.setAttribute('role','status');
        let index=(practice.snapshot().records[id]?.attempts?.length||0)%2;
        function show(){
            question.textContent=variants[index][0];
            input.value='';
            result.textContent='';
        }
        variation.onclick=()=>{index=1-index;show();input.focus();};
        form.onsubmit=e=>{
            e.preventDefault();
            const ok=input.valueAsNumber===variants[index][1];
            result.textContent=(ok?'Correto. ':'Tente novamente. ')+variants[2];
            practice.record(id,ok);
        };
        show();
    });

    const key='universal-ai.metas.v1';
    const form=el('weekly');
    const fields=[...form.querySelectorAll('select,input,textarea')];
    function read(name){
        try{return JSON.parse(localStorage.getItem('universal-ai.'+name+'.v1'))||{};}catch{return {};}
    }
    const start=new Date();
    start.setHours(0,0,0,0);
    start.setDate(start.getDate()-(start.getDay()+6)%7);
    const weekId=[start.getFullYear(),start.getMonth()+1,start.getDate()].join('-');
    const goal=read('metas');
    const preset=[[150,5,3,1],[105,4,2,0],[120,3,2,1],[150,6,4,1],[90,3,2,1],[120,5,4,0]];
    window.validGoals=v=>Array.isArray(v.values)&&v.values.length===fields.length&&v.values.every((x,i)=>{
        if(typeof x!=='string') return false;
        if(i===0) return [...fields[0].options].some(o=>o.value===x);
        if(fields[i].type==='number') return /^\d+$/.test(x)&&Number(x)<=Number(fields[i].max);
        return x.length<=600;
    })&&typeof v.week==='string';
    if(window.validGoals(goal)) fields.forEach((field,i)=>{
        if(i<5||goal.week===weekId) field.value=goal.values[i];
    });
    fields[0].onchange=()=>{
        preset[fields[0].selectedIndex].forEach((v,i)=>fields[i+1].value=v);
        render();
    };
    form.oninput=render;
    form.onsubmit=e=>{
        e.preventDefault();
        try {
            localStorage.setItem(key,JSON.stringify({values:fields.map(f=>f.value),week:weekId}));
            el('weekly-msg').textContent='Metas e retrospectiva salvas neste navegador.';
        }catch{el('weekly-msg').textContent='Não foi possível salvar neste aparelho.';}
    };
    const levels=['Inicial','Em desenvolvimento','Aplicado','Autônomo','Avançado'];
    function render(){
        const {records,tasks}=practice.snapshot();
        const rows=Object.entries(records);
        const saved=read('colecao').projects||[];
        const collection=Array.isArray(saved)?saved:[];
        const week=rows.filter(([,r])=>r.attempts?.some(a=>a.at>=start));
        const counts=[fields[5].value,week.length,week.filter(([,r])=>r.attempts.some(a=>a.review&&a.at>=start)).length,
            collection.filter(p=>p.history?.some(h=>Date.parse(h.at)>=start)).length];
        el('weekly-count').textContent=['Minutos declarados','Desafios distintos','Desafios revistos no prazo ou depois','Projetos salvos'].map((n,i)=>n+' '+counts[i]+'/'+fields[i+1].value).join(' · ');
        const pass=el('passport-body');
        pass.replaceChildren();
        learningSkills.forEach(([name],i)=>{
            const entries=rows.filter(([id])=>tasks.get(id).skill===i);
            const correct=entries.filter(([,r])=>r.ok);
            const retained=correct.filter(([,r])=>r.attempts?.some(a=>a.review&&a.ok));
            const projects=collection.filter(p=>p.skill===i&&p.history?.at(-1)?.draft?.values?.filter(v=>v.trim().length>=24&&!v.startsWith('http')).length>=3);
            const level=!correct.length?0:correct.length<2?1:!retained.length||!projects.length?2:retained.length<2||projects.length<2?3:4;
            const card=add(pass,'article','');
            add(card,'strong',name+' · '+levels[level]);
            add(card,'p',correct.length+' desafios com último acerto · '+retained.length+' confirmados em revisão · '+projects.length+' projetos documentados');
            const evidence=[...correct.map(([k])=>tasks.get(k).title),...projects.map(p=>p.name)];
            if(evidence.length) add(card,'small',evidence.join(' · '));
            add(card,'a','Praticar →').href='#ramo-'+i;
        });
    }
    el('pass-export').onclick=()=>{
        const text='Universal AI · Registro independente de aprendizagem · '+new Date().toLocaleDateString('pt-BR')+'\nNão é uma certificação. Evidências locais e projetos declarados.\n\n'+el('passport-body').innerText.replaceAll('Praticar →','');
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
        a.download='passaporte-universal-ai.txt';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
    for(const event of ['collectionchange','evidencechange','pageshow','storage']) window.addEventListener(event,render);
    render();
})();
