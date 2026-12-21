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
    const area=document.body.dataset.space;
    if(!area||area==='praticar')projects.forEach(([title,context,...paths],i)=>{
        const box=add(el('integradores'),'details','');box.id='integrador-'+i;
        add(box,'summary',title);add(box,'p','Dados fictícios · '+context);
        const select=add(add(box,'label','Sua perspectiva'),'select','');
        profiles.forEach((name,j)=>select.add(new Option(name,j)));
        select.selectedIndex=Math.max(0,(read('jornada').profile||1)-1);
        const data=[
            [['tipo','total','erros_conhecidos'],['dúvida',60,null],['troca',25,null],['contestação',15,3]],
            [['grupo','contatos','compras'],['priorizado',20,8],['outros',60,6]],
            [['documento','prazo_dias'],['C7',30],['A2',20]],
            [['referência','respostas'],['somente P1',8],['sem fonte',2],['outras',40]]
        ][i];
        function download(name,value,type){
            const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([value],{type}));
            a.download=box.id+'-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        }
        add(box,'button','Dados CSV').onclick=()=>download('dados.csv',data.map(r=>r.join(',')).join('\r\n'),'text/csv;charset=utf-8');
        add(box,'button','Dados JSON').onclick=()=>download('dados.json',JSON.stringify({context,data},null,2),'application/json');
        const content=add(box,'div','');
        const draftKey=j=>'edicao-'+i+'-'+j;
        const copies=j=>Object.entries(read(draftKey(j))).map(([id,r])=>({...r,id})).sort((a,b)=>b.at-a.at);
        const uid=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random();
        const owners=paths.map(()=>uid()), active=paths.map((_,j)=>copies(j)[0]), removed=[];
        const drafts=paths.map((_,j)=>copies(j)[0]?.text??read('integradores')[i+'-'+j]?.at(-1)?.text??'');
        const entry=()=>i+'-'+select.selectedIndex;
        const versionKey=v=>v?.id||v?.at||null;
        function outdated(all,j){
            for(let k=j;k>0;k--){
                const saved=all[i+'-'+k]?.at(-1);
                if(!saved)return false;
                const source=all[i+'-'+(k-1)]?.at(-1);
                if((saved.inputId||saved.inputAt||null)!==versionKey(source))return true;
            }
            return false;
        }
        function update(){
            content.replaceChildren();
            const j=select.selectedIndex,[task,example]=paths[j];
            const versions=read('integradores')[entry()]||[];
            const previous=j?read('integradores')[i+'-'+(j-1)]?.at(-1):null;
            if(j)add(content,'p',previous?'Recebido de '+profiles[j-1]+' · '+previous.text:'Etapa independente · use os dados fictícios como entrada.');
            const stale=outdated(read('integradores'),j);
            if(stale){
                const warning=add(content,'section','');
                warning.className='revision-warning';
                warning.setAttribute('role','status');
                add(warning,'strong','Revisar entrada · a etapa anterior mudou');
                const saved=versions.at(-1);
                const old=read('integradores')[i+'-'+(j-1)]?.find(v=>versionKey(v)===(saved.inputId||saved.inputAt));
                add(warning,'p','Base da sua entrega · '+(old?.text||'Versão anterior indisponível'));
                add(warning,'p','Compare com a entrada recebida acima. Revise o texto ou confirme a mesma decisão salvando uma nova versão.');
            }
            add(content,'strong',task);
            add(content,'p','Registre a decisão, cite um dado do caso e explique uma limitação. Cada versão salva fica disponível para a próxima perspectiva.');
            const details=add(content,'details','');add(details,'summary','Ver exemplo de entrega');add(details,'p',example);
            const answer=add(add(content,'label','Minha entrega'),'textarea','');
            answer.maxLength=2500;answer.rows=5;answer.value=drafts[j];
            const key='universal-ai.'+draftKey(j)+'.v1';
            const state=add(content,'small','');state.setAttribute('role','status');
            const options=add(content,'div','');
            const sourceId=versionKey(previous);
            let draftBase=active[j]?.base;
            if(draftBase===undefined){
                const original=versions.at(-1);
                draftBase=original&&original.text===answer.value?(original.inputId||original.inputAt||null):sourceId;
            }
            function list(){
                options.replaceChildren();
                const rows=copies(j),selectedId=active[j]?.id;
                state.textContent=rows.length?'Rascunho local · '+new Date(rows[0].at).toLocaleString('pt-BR')+' · '+rows.length+' cópia(s)':'';
                for(const row of rows){
                    if(row.base!==sourceId){
                        const old=read('integradores')[i+'-'+(j-1)]?.find(v=>versionKey(v)===row.base);
                        add(options,'p','A entrada mudou. Base do rascunho · '+(old?.text||'sem versão disponível'));
                    }
                    if(row.id!==selectedId||row.text!==answer.value){
                        const preview=add(options,'details','');
                        add(preview,'summary','Comparar cópia de '+new Date(row.at).toLocaleString('pt-BR'));
                        add(preview,'p',row.text);
                        add(preview,'button','Recuperar esta cópia').onclick=()=>{
                            owners[j]=uid();
                            answer.value=row.text;draftBase=row.base;answer.oninput();answer.focus();
                        };
                    }
                }
                const selected=active[j];
                function store(data){
                    localStorage.setItem(key,JSON.stringify(data));
                }
                if(selected)add(options,'button','Descartar rascunho exibido').onclick=()=>{
                    try{
                        const data=read(draftKey(j)), live=data[selected.id];
                        if(!live||live.at!==selected.at||live.text!==answer.value){
                            state.textContent='A cópia mudou. Compare as versões antes de descartar.';return;
                        }
                        delete data[selected.id];store(data);
                        removed[j]=live;owners[j]=uid();active[j]=copies(j)[0];
                        drafts[j]=active[j]?.text??versions.at(-1)?.text??'';update();
                    }catch{state.textContent='Não foi possível descartar a cópia.';}
                };
                if(removed[j])add(options,'button','Desfazer descarte').onclick=()=>{
                    owners[j]=uid();answer.value=removed[j].text;draftBase=removed[j].base;
                    if(answer.oninput()){delete removed[j];list();}
                };
            }
            list();
            answer.oninput=()=>{
                drafts[j]=answer.value;
                try{
                    const data=read(draftKey(j)),id=owners[j];
                    data[id]={text:answer.value,at:Math.max(Date.now(),(copies(j)[0]?.at||0)+1),base:draftBase};
                    localStorage.setItem(key,JSON.stringify(data));active[j]={...data[id],id};list();return true;
                }catch{state.textContent='Sem espaço para salvar. Copie o texto antes de sair.';return false;}
            };
            box.onDraft=list;
            if(versions.length){
                const past=add(content,'details','');add(past,'summary','Histórico · '+versions.length);
                versions.forEach(v=>add(past,'p',new Date(v.at).toLocaleString('pt-BR')+' · '+v.text));
            }
            const error=add(content,'p','');error.setAttribute('role','status');
            add(content,'button',j===3?'Salvar etapa final':'Salvar e passar à próxima etapa').onclick=()=>{
                const text=answer.value.trim();
                if(!text){error.textContent='Escreva sua entrega antes de avançar.';return;}
                try{
                    const all=read('integradores');
                    if(versionKey(all[entry()]?.at(-1))!==versionKey(versions.at(-1))||
                        (j&&versionKey(all[i+'-'+(j-1)]?.at(-1))!==versionKey(previous))){
                        update();
                        content.querySelector('[role=status]').prepend('Outra aba alterou a entrega. Confira o histórico antes de salvar outra vez. ');
                        return;
                    }
                    if(j&&outdated(all,j-1)){
                        error.textContent='Revise a etapa anterior antes de confirmar esta versão.';
                        return;
                    }
                    const version={id:crypto.randomUUID?.()||Date.now()+'-'+Math.random(),at:Date.now(),text,
                        inputAt:previous?.at||0,inputId:versionKey(previous)};
                    all[entry()]=[...versions,version].slice(-15);
                    localStorage.setItem('universal-ai.integradores.v1',JSON.stringify(all));
                    const saved=read(draftKey(j));
                    const selected=active[j];
                    if(selected&&saved[selected.id]?.at===selected.at&&saved[selected.id].text.trim()===text)delete saved[selected.id];
                    active[j]=null;owners[j]=uid();
                    if(Object.keys(saved).length)localStorage.setItem(key,JSON.stringify(saved));
                    else localStorage.removeItem(key);
                    drafts[j]=text;
                    if(j<3)select.selectedIndex++;
                    update();select.focus();
                }catch{error.textContent='Não foi possível salvar. Copie o texto antes de sair.';}
            };
            qualityReview(content,box.id+'-'+j,[task,'Cite os dados usados · '+context,'Explique a sequência adotada para a perspectiva '+profiles[j]+'.','Compare sua entrega com o exemplo e justifique as diferenças.','Indique o que os dados simulados não permitem concluir.','Deixe uma orientação concreta para '+(profiles[j+1]||'o responsável pela decisão')+'.'],()=>{
                const all=read('integradores'),last=versions.at(-1);
                return last&&last.text===answer.value.trim()&&!outdated(all,j)&&
                    versionKey(last)===versionKey(all[entry()]?.at(-1))?versionKey(last):null;
            });
            const link=add(content,'a','Preparar minha entrega no portfólio →');
            link.href='#portfolio';link.dataset.import='integrador';
            link.onclick=e=>{
                const source=new URL('praticar.html#'+box.id,location.href).href;
                const all=read('integradores'),last=all[entry()]?.at(-1);
                const changed=draftBase!==sourceId||outdated(all,j)||versionKey(last)!==versionKey(versions.at(-1))||
                    (j>0&&versionKey(all[i+'-'+(j-1)]?.at(-1))!==sourceId);
                if(changed&&!confirm('A entrada mudou. Transferir apenas como rascunho pendente de revisão? Para atualizar, cancele e salve a etapa novamente.')){
                    e.preventDefault();e.stopPropagation();update();return;
                }
                const status=changed?'Rascunho · revisar entrada':last&&last.text===answer.value.trim()?'Entrega salva':'Rascunho sem confirmação';
                const ref=status+' · '+profiles[j]+' · versão de origem '+(versionKey(versions.at(-1))||'não salva')+' · entrada '+(draftBase||'independente');
                if(!window.importDemo([title+' · '+profiles[j]+' — '+context,'',task,answer.value,ref,source]))e.preventDefault();
            };
        }
        select.onchange=update;update();
        window.addEventListener('storage',e=>{
            if(e.key==='universal-ai.'+draftKey(select.selectedIndex)+'.v1')box.onDraft();
            if(e.key==='universal-ai.integradores.v1'){
                const current=content.querySelector('textarea');
                const message=content.querySelector('[role=status]');
                if(current&&message)message.textContent='Outra aba salvou uma etapa. Confira as versões antes de enviar.';
            }
        });
        add(box,'button','Baixar projeto completo (.json)').onclick=()=>{
            const all=read('integradores'),grades=read('rubricas');
            const stages=paths.map(([task],j)=>({profile:profiles[j],task,draft:drafts[j],needsReview:outdated(all,j),versions:all[i+'-'+j]||[],reviews:grades[box.id+'-'+j]||[]}));
            download('projeto.json',JSON.stringify({title,context,data,stages},null,2),'application/json');
        };
    });
    const report=el('weekly-report');
    let alternative=0;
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
        const options=[...practice.snapshot().tasks].filter(([id])=>id.startsWith('missao-'));
        function priority([id]){
            const row=records[id];
            if(!row)return 3;
            if(!row.ok)return row.attempts?.at(-1)?.confidence===3?0:1;
            return row.due<=day?2:4;
        }
        options.sort((a,b)=>priority(a)-priority(b));
        const option=options[alternative%options.length];
        const [id,task]=option;
        const reason=['Você errou com confiança alta. Confira o dado decisivo antes de responder.',
            'Sua última tentativa não acertou o critério. Experimente outro exemplo.',
            'Chegou a data da revisão. Tente resolver sem consultar a resposta.',
            'Você ainda não tentou esta missão. Use-a para identificar o que precisa estudar.',
            'Você já acertou. Experimente aplicar o critério em outro contexto.'][priority(option)];
        const advice=add(report,'a','Praticar · '+task.title+' →');
        advice.href='praticar.html#'+id;
        const slot=window.reviewSlot?.(advice.getAttribute('href'));
        const choice=add(report,'div','');
        add(choice,'strong','Por que estudar isso agora?');
        add(choice,'p',reason);
        add(choice,'button','Outra sugestão').onclick=()=>{
            alternative++;updateReport();report.querySelector('a[href*="missao-"]')?.focus();
        };
        function defer(until){
            try{localStorage.setItem('universal-ai.sugestao.v1',JSON.stringify({id,until}));}
            catch{choice.prepend('Não foi possível salvar a preferência. ');return;}
            updateReport();
        }
        const pause=read('sugestao');
        if(pause.id===id&&pause.until>Date.now()){
            advice.remove();
            choice.replaceChildren();
            add(choice,'p',pause.until===Number.MAX_SAFE_INTEGER?'Sugestão dispensada.':'Sugestão adiada por 24 horas.');
            add(choice,'button','Mostrar sugestão').onclick=()=>defer(0);
            add(choice,'button','Outra sugestão').onclick=()=>{alternative++;updateReport();};
            return;
        }
        add(choice,'button','Adiar 24 horas').onclick=()=>defer(Date.now()+86400000);
        add(choice,'button','Dispensar').onclick=()=>defer(Number.MAX_SAFE_INTEGER);
        if(slot){
            add(choice,'p',slot);
            if(!slot.startsWith('Já'))add(choice,'button','Reservar revisão').onclick=()=>window.reviewSlot(advice.getAttribute('href'),true);
        }else add(choice,'a','Consultar a disponibilidade antes de reservar →').href='#availability';
        add(choice,'button','Agora não').onclick=()=>{choice.remove();advice.remove();};
    }
    el('weekly-report-box').ontoggle=updateReport;
    document.addEventListener('DOMContentLoaded',()=>{
        if(el('weekly-report-box').open)updateReport();
    });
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
        const [task]=window.reviewPlan(5);
        if(task.rank<3){
            add(host,'strong',task.title);
            add(host,'p',task.why);
            add(host,'a','Revisar agora · 5 min →').href=window.reviewLink([task],0);
            add(host,'a','Escolher duração →').href='aprendizado.html#sessao';
            add(host,'p','Depois · '+el('journey-title').textContent);
        }else add(host,'strong',el('journey-title').textContent);
        add(host,'p',el('journey-reason').textContent);
        const href=el('journey-start').getAttribute('href');
        add(host,'a','Continuar atividade →').href=href.startsWith('#')?'aprendizado.html'+href:href;
        add(host,'a','Minha jornada →').href='aprendizado.html#jornada';
        const overview=add(host,'div','');overview.className='overview';
        for(const stat of el('journey-metrics').children)overview.append(stat.cloneNode(true));
        const upcoming=el('week-strip').querySelectorAll('a');
        if(upcoming.length){
            const section=add(host,'details','');
            add(section,'summary','Agenda · próximos horários');
            for(const a of [...upcoming].slice(0,3))add(section,'a',a.firstChild.textContent+' · '+a.children[1].textContent).href=a.href;
        }
        add(host,'a','Minha biblioteca →').href='catalogo.html#biblioteca-local';
    }
    window.addEventListener('pageshow',welcome);welcome();
})();
