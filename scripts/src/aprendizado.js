(() => {
    const el=id=>document.getElementById(id);
    const add=(parent,tag,text,href)=>{
        const node=document.createElement(tag);
        node.textContent=text;
        if(href) node.href=href;
        parent.append(node);
        return node;
    };
    const skills=window.learningSkills;
    const profiles=['Usuário de IA','Desenvolvedor com IA','Expert em IA','IA for Business'];
    // Cenário, decisão ou parâmetro, cálculo e explicação.
    const labs=[
        ['O pedido “resuma o aviso” gerou uma página inteira. Você precisa de três linhas para clientes. Qual ajuste resolve os dois problemas?',
            ['Escreva melhor','Escreva três linhas para clientes e preserve as datas','Resuma para o diretor'],1,'Defina público e extensão. Confira as datas no aviso original.'],
        ['A ata informa que 20 pessoas foram convidadas. O resumo diz que 20 compareceram. O que publicar?',
            ['20 compareceram','Ninguém compareceu','20 foram convidadas'],2,'Preserve o verbo da fonte. A presença exige outra evidência.'],
        ['O contrato exige idade mínima de 18 anos. A IA escreveu idade > 18. Qual teste falha?',
            ['17 deve ser recusado','18 deve ser aceito','19 deve ser aceito'],1,'Use >= para incluir o valor de fronteira.'],
        ['A API exige um objeto JSON com apenas o campo total, um inteiro de 1 a 5. Corrija a saída e valide.',
            '{"total":"3"}',value=>{
                try {
                    const data=JSON.parse(value);
                    return Number.isInteger(data?.total)&&data.total>=1&&data.total<=5&&Object.keys(data).length===1;
                } catch {return false;}
            },'Use um número sem aspas, por exemplo {"total":3}. Um JSON válido também precisa respeitar o contrato.'],
        ['Há várias fotos de cada paciente. Como estimar o desempenho em pacientes novos?',
            ['Separar por paciente antes do treino','Sortear fotos individualmente','Usar todas as fotos nos dois conjuntos'],0,'Separar pessoas evita que o modelo reconheça um paciente já visto no treino.'],
        ['Em 100 previsões com confiança de 80%, houve 65 acertos. Qual a diferença absoluta em pontos percentuais?',
            '0',v=>Number(v)===15,'80 − 65 = 15 pontos. Nesse grupo, a confiança foi maior que a taxa de acertos.'],
        ['Um fluxo economiza R$ 900 por mês e custa R$ 600 por mês. Calcule o ROI mensal em %, sem outros custos.',
            '0',v=>Number(v)===50,'O ganho líquido é R$ 300. Divida por R$ 600 e multiplique por 100.'],
        ['Reembolsos até R$ 500 exigem comprovante para aprovação automática. Chegou um pedido de R$ 200 sem recibo.',
            ['Aprovar pelo valor','Recusar definitivamente','Pausar e pedir o comprovante'],2,'Registre a pendência e encaminhe a uma pessoa se a exceção persistir.']
    ];
    el('simulacoes').hidden=false;
    labs.forEach(([question,choices,answer,why],i)=>{
        const root=el('experiencias');
        if(i%2===0) add(root,'h3',profiles[i/2]);
        const lab=add(root,'details','');
        lab.id='sim-'+i;
        add(lab,'summary',practice.labs[i]);
        const form=add(lab,'form','');
        const field=add(form,'fieldset','');
        add(field,'legend',question);
        const pick=Array.isArray(choices);
        if(pick) choices.forEach((choice,j)=>{
            const label=add(field,'label',choice);
            const radio=document.createElement('input');
            radio.type='radio';
            radio.name='answer';
            radio.value=String(j);
            radio.required=true;
            label.prepend(radio);
        });
        else {
            const input=add(add(field,'label',i===3?'Objeto JSON':'Sua resposta numérica'),'input','');
            input.name='answer';
            input.type=i===3?'text':'number';
            input.required=true;
            input.maxLength=300;
            input.value=choices;
        }
        add(form,'button','Verificar');
        const feedback=add(form,'p','');
        feedback.setAttribute('role','status');
        form.onsubmit=e=>{
            e.preventDefault();
            const value=new FormData(form).get('answer');
            const ok=pick?Number(value)===answer:answer(value);
            feedback.textContent=(ok?'Correto. ':'Revise sua resposta. ')+why;
            practice.record(lab.id,ok);
        };
    });
    function dashboard(){
        const panel=el('resumo-semana');
        panel.replaceChildren();
        const {records,day,tasks}=practice.snapshot();
        const rows=Object.values(records);
        const start=new Date(day);
        start.setDate(start.getDate()-6);
        const week=rows.flatMap(r=>r.attempts||[]).filter(a=>a.at>=start&&a.at<=Date.now());
        const overdue=rows.filter(r=>r.due<day).length, due=rows.filter(r=>r.due===day).length;
        const next=el('study-today').querySelector('a');
        const weak=skills.map((_,i)=>practice.stats(i)).map((s,i)=>({...s,i})).sort((a,b)=>b.boost-a.boost)[0];
        const primary=add(panel,'div','');
        add(primary,'small','PRÓXIMA ATIVIDADE');
        if(overdue+due) add(primary,'a','Fazer a revisão pendente →','#revisoes');
        else if(weak.errors) add(primary,'a','Reforçar '+skills[weak.i][0]+' →','#ramo-'+weak.i);
        else if(next) add(primary,'a',next.textContent,next.hash==='#personal-plan'?'#diagnostico':next.href);
        else add(primary,'a','Montar meu plano →','#diagnostico');
        const stats=add(panel,'div','');
        const hits=week.filter(a=>a.ok).length;
        add(stats,'strong',week.length?hits+(hits===1?' acerto em ':' acertos em ')+week.length+(week.length===1?' tentativa':' tentativas'):'Nenhum desafio respondido');
        const distinct=rows.filter(r=>r.attempts?.some(a=>a.at>=start&&a.at<=Date.now()));
        add(stats,'span',(distinct.length===1?'1 desafio distinto':distinct.length+' desafios distintos')+' · últimos 7 dias');
        add(stats,'small','Até 30 tentativas por desafio. Repetições não aumentam a quantidade de desafios.');
        add(stats,'a',overdue+due?overdue+' em atraso · '+due+' para hoje →':'Praticar agora →','#revisoes');
        const latest=add(panel,'div','');
        add(latest,'strong','Portfólio');
        let projects=[];
        try { projects=JSON.parse(localStorage.getItem('universal-ai.colecao.v1'))?.projects||[]; } catch {}
        const last=(Array.isArray(projects)?projects:[]).filter(item=>Array.isArray(item?.history)&&item.history.length).map((item,index)=>({item,index,at:Date.parse(item.history.at(-1).at)})).sort((a,b)=>b.at-a.at)[0];
        const link=add(latest,'a',last?'Retomar '+last.item.name+' →':'Criar uma entrega →','#portfolio');
        if(last) link.onclick=e=>{
            const select=el('saved-work');
            el('collection').open=true;
            if(select.value===String(last.index)) return;
            select.value=String(last.index);
            select.dispatchEvent(new Event('change'));
            if(select.value!==String(last.index)) e.preventDefault();
        };
        const map=el('caminhos');
        const opened=map.querySelectorAll('details[open]');
        const expanded=[...opened].map(n=>n.id);
        map.replaceChildren();
        add(map,'p','Comece pelo uso cotidiano, aprenda a pedir e a verificar. Depois escolha uma especialidade. Os acertos mostram a última tentativa de cada desafio.');
        skills.forEach(([name,slug,step,project,resources],i)=>{
            const branch=add(map,'details','');
            branch.id='ramo-'+i;
            branch.open=expanded.includes(branch.id);
            const score=practice.stats(i);
            const top=add(branch,'summary',String(i+1).padStart(2,'0')+' · '+name);
            add(top,'small',score.total?score.correct+'/'+score.total+' corretos'+(score.errors?' · reforçar':''):'Sem tentativa');
            const pre=[-1,0,1,1,2,3][i];
            if(pre>=0) add(branch,'a','Antes · '+skills[pre][0],'#ramo-'+pre);
            else add(branch,'p','Sem pré-requisitos');
            add(branch,'a','Material de apoio','catalogo.html#'+resources[0]);
            add(branch,'a','Exercício guiado','percursos/'+slug+'/#etapa-'+step);
            add(branch,'a','Projeto · '+project.replaceAll('-',' '),'projetos/'+project+'/');
            const lab=[...tasks].find(([key,t])=>key.startsWith('sim-')&&t.skill===i);
            if(lab) add(branch,'a','Laboratório · '+lab[1].title,lab[1].href);
        });
    }
    function reveal(){
        const id=location.hash.slice(1);
        if(!/^(sim-\d|ramo-\d|revisoes|mapa|backup|meu-progresso|simulacoes)$/.test(id)) return;
        const target=el(id);
        if(!target) return;
        target.open=true;
        const parent=target.parentElement.closest('details');
        if(parent) parent.open=true;
        target.scrollIntoView({block:'start'});
    }
    dashboard();
    reveal();
    for(const event of ['evidencechange','planchange','collectionchange','pageshow']) window.addEventListener(event,dashboard);
    window.addEventListener('hashchange',reveal);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden) practice.refresh();});
})();
