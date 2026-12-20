(()=>{
    const el=id=>document.getElementById(id);
    function read(name){
        try{return JSON.parse(localStorage.getItem('universal-ai.'+name+'.v1'))||{};}catch{return {};}
    }
    function add(parent,tag,text){
        const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
    }
    const profiles=['Usuário de IA','Desenvolvedor com IA','Expert em IA','IA for Business'];
    const projects=[
        ['Atendimento inteligente','De 100 solicitações, 60 são dúvidas, 25 pedem troca e 15 contestam cobranças. O assistente errou 3 das 15 contestações.',
            ['Redija uma resposta a uma contestação sem prometer estorno.','Recebemos sua contestação e encaminhamos o pedido para análise.'],
            ['Defina uma fila segura para casos de baixa confiança e teste uma exceção.','Cobrança contestada → revisão humana, mesmo com confiança de 99%.'],
            ['Calcule a recuperação de contestações e explique o custo das perdas.','12 de 15 foram reconhecidas, com recall de 80%.'],
            ['Compare a economia de automatizar dúvidas com a revisão das exceções.','60 respostas de 3 minutos liberam até 180 minutos brutos.']],
        ['Inteligência comercial','A equipe recebeu 80 contatos. Dos 20 priorizados, 8 compraram. Entre os 60 restantes, houve 6 vendas. Não há dados de consentimento para novas mensagens.',
            ['Prepare uma ficha de qualificação com fatos e informações ausentes.','Origem e interesse registrados. Confirmar autorização antes do contato.'],
            ['Especifique a regra de envio e um teste de bloqueio.','Permissão desconhecida → bloquear envio e registrar o motivo.'],
            ['Compare as taxas de conversão sem atribuir causalidade.','40% contra 10%. A seleção dos contatos pode explicar a diferença.'],
            ['Defina um teste de priorização e o indicador principal.','Sortear grupos elegíveis e comparar vendas por hora da equipe.']],
        ['Análise documental','O contrato fictício C7 prevê pagamento em 30 dias. O aditivo A2, assinado depois, reduz o prazo para 20. Em 40 extrações, 5 ignoraram aditivos.',
            ['Resuma a mudança citando os dois documentos.','C7 previa 30 dias. A2 atualizou o prazo para 20 dias.'],
            ['Descreva como lidar com versões sem data.','Ordenar assinaturas e encaminhar divergências sem data para conferência.'],
            ['Calcule o erro observado e proponha uma validação.','5 de 40, ou 12,5%. Separar os testes por contrato.'],
            ['Defina quem aprova o prazo em caso de conflito.','Revisão pelo responsável pelo contrato antes de atualizar o cadastro.']],
        ['Assistente de conhecimento','A política P1 permite trocas em 7 dias. P2 substituiu P1 e permite 14 dias. Em 50 consultas, 8 respostas citaram somente P1 e 2 não citaram fonte.',
            ['Escreva uma resposta curta com a política vigente.','A política P2 prevê 14 dias para troca.'],
            ['Defina um filtro de recuperação e um teste sem fonte válida.','Excluir versões revogadas. Sem resultado, solicitar revisão.'],
            ['Meça a proporção de respostas sem referência atual verificável.','Pelo menos 10 em 50, ou 20%, exigem conferência.'],
            ['Planeje a atualização do acervo e um alerta de qualidade.','Reindexar a cada revisão aprovada e alertar ao detectar citação revogada.']]
    ];
    projects.forEach(([title,context,...paths],i)=>{
        const box=add(el('integradores'),'details','');box.id='integrador-'+i;
        add(box,'summary',title);add(box,'p','Dados fictícios · '+context);
        const select=add(add(box,'label','Sua perspectiva'),'select','');
        profiles.forEach((name,j)=>select.add(new Option(name,j)));
        select.selectedIndex=Math.max(0,(read('jornada').profile||1)-1);
        const content=add(box,'div','');
        function update(){
            content.replaceChildren();
            const [task,example]=paths[select.selectedIndex];
            add(content,'strong',task);
            add(content,'p','Entrega · Registre a decisão, cite um dado do caso e explique uma limitação. Compare sua solução com a de outro perfil.');
            const details=add(content,'details','');add(details,'summary','Ver exemplo de entrega');add(details,'p',example);
            const link=add(content,'a','Preparar minha entrega no portfólio →');
            link.href='#portfolio';link.dataset.import='integrador';
            link.onclick=e=>{
                const source=new URL('praticar.html#'+box.id,location.href).href;
                if(!window.importDemo([title+' · '+profiles[select.selectedIndex]+' — '+context,'',task,'','',source]))e.preventDefault();
            };
        }
        select.onchange=update;update();
    });
    const report=el('weekly-report');
    function updateReport(){
        const {records,day}=practice.snapshot();
        const week=new Date(day);week.setDate(week.getDate()-(week.getDay()+6)%7);
        const previous=new Date(week);previous.setDate(previous.getDate()-7);
        const history=read('horarios').log||[];
        const diary=read('metas');
        const rows=[...(diary.history||[]),diary];
        const attempts=Object.values(records).flatMap(r=>r.attempts||[]);
        const current=attempts.filter(a=>a.at>=week);
        const critical=current.filter(a=>a.confidence===3&&!a.ok);
        const reported=current.filter(a=>a.confidence>0);
        report.replaceChildren();
        add(report,'h3','Semana de '+week.toLocaleDateString('pt-BR'));
        const fmt=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
        const totals=[];
        for(const start of [week,previous]){
            const done=history.filter(h=>h.week===fmt(start));
            const minutes=done.reduce((sum,a)=>sum+a.min,0);
            const logged=rows.find(r=>r.week===fmt(start))?.values?.[5];
            totals.push({done,minutes,logged});
        }
        const max=Math.max(1,...totals.map(t=>t.minutes));
        totals.forEach(({done,minutes,logged},i)=>{
            const label=add(report,'label',(i?'Semana anterior':'Esta semana')+' · '+done.length+' entregas marcadas · '+minutes+' min estimados · '+(logged===undefined?'sem diário':logged+' min declarados'));
            const bar=add(label,'progress','');bar.max=max;bar.value=minutes;
        });
        const days=add(report,'div','');days.className='week-days';
        for(let i=0;i<7;i++){
            const d=new Date(week);d.setDate(d.getDate()+i);
            const count=totals[0].done.filter(a=>a.date===fmt(d)).length;
            add(days,'span',d.toLocaleDateString('pt-BR',{weekday:'short'})+' · '+count);
        }
        let retries=0,recovered=0;
        for(const r of Object.values(records)){
            const seq=r.attempts||[];
            seq.forEach((a,i)=>{if(i&&a.at>=week&&!seq[i-1].ok){retries++;if(a.ok)recovered++;}});
        }
        add(report,'p',retries?'Acertos logo após um erro · '+recovered+' de '+retries+' ('+Math.round(100*recovered/retries)+'%).':'Ainda sem novas tentativas após erro nesta semana.');
        add(report,'p',reported.length?'Confiança antes da resposta · '+reported.length+' registros, '+critical.length+(critical.length===1?' erro com confiança alta.':' erros com confiança alta.'):'Declare a confiança antes de responder a uma missão para acompanhar sua precisão.');
        for(const [i,name] of profiles.entries()){
            const range=[0,1,2].map(k=>3*i+k);
            const passed=range.filter(j=>Object.values(records['missao-'+j]?.first||{}).some(a=>a.ok&&a.mode==='demonstrar')).length;
            add(report,'p',name+' · '+passed+'/3 missões demonstradas · '+totals[0].done.filter(a=>a.profile===i).length+' atividades concluídas.');
        }
        const focus=Object.entries(records).find(([,r])=>!r.ok&&r.attempts?.at(-1)?.confidence===3);
        const advice=add(report,'a',focus?'Prioridade · rever '+practice.snapshot().tasks.get(focus[0]).title+' →':'Próxima semana · planejar os dias disponíveis →');
        advice.href=focus?'praticar.html#'+focus[0]:'#availability';
    }
    el('weekly-report-box').ontoggle=updateReport;
    el('print-week').onclick=()=>{
        updateReport();
        const sheet=add(document.body,'article','');sheet.id='portfolio-print';
        add(sheet,'h1','Universal AI · Evolução semanal');add(sheet,'p',report.innerText);
        window.addEventListener('afterprint',()=>sheet.remove(),{once:true});window.print();
    };
    function welcome(){
        const host=el('retomar');
        if(!host||document.body.dataset.space)return;
        const known=read('jornada').minutes||read('plano').track||Object.keys(practice.snapshot().records).length;
        host.hidden=!known;
        if(!known)return;
        host.replaceChildren();
        const title=document.querySelector('.hero h1');
        if(title)title.textContent='Continue seus estudos.';
        add(host,'strong',el('journey-title').textContent);
        add(host,'p',el('journey-reason').textContent);
        const href=el('journey-start').getAttribute('href');
        add(host,'a','Continuar atividade →').href=href.startsWith('#')?'aprendizado.html'+href:href;
        add(host,'a','Minha jornada →').href='aprendizado.html#jornada';
    }
    window.addEventListener('pageshow',welcome);welcome();
})();
