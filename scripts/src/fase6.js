(()=>{
 const el=id=>document.getElementById(id);
 function add(root,tag,text,href){
    const node=document.createElement(tag);
    node.textContent=text;
    if(href) node.href=href;
    root.append(node);
    return node;
 }
 function read(key){
    try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}
 }
 const weekly=el('weekly'),panel=el('draft-week'),key='universal-ai.diario.rascunho';
 const fields=[...weekly.querySelectorAll('select,input,textarea')];
 const check=add(add(panel,'label',' Salvar meu rascunho neste navegador'),'input','');
 check.type='checkbox';check.parentElement.prepend(check);
 const msg=add(panel,'p','');msg.setAttribute('role','status');
 const archiveKey='universal-ai.rascunhos.v1';
 const snapshots=add(panel,'div','');
 const previous=read(key);
 check.checked=!!previous.auto;
 let pending=false, recovery=!!previous.values, conflict=false;
 function raw(k){try{return localStorage.getItem(k);}catch{return null;}}
 let baseline=raw(key), savedWeek=raw('universal-ai.metas.v1');
 function history(){return read(archiveKey).versions||[];}
 function compare(){
    snapshots.replaceChildren();
    const latest=read(key);
    const items=[latest,...history()].filter(v=>Array.isArray(v.values)&&v.values.length===fields.length);
    items.forEach((v,i)=>{
        const box=add(snapshots,'details','');
        box.open=i===0&&(recovery||conflict);
        add(box,'summary',(i?'Versão anterior':'Último rascunho')+' · '+new Date(v.at).toLocaleString('pt-BR'));
        v.values.forEach((value,j)=>{
            if(value!==fields[j].value)add(box,'p',(fields[j].labels?.[0]?.firstChild?.textContent.trim()||'Campo '+(j+1))+' · Atual “'+fields[j].value+'” → salvo “'+value+'”');
        });
        add(box,'button','Restaurar rascunho').onclick=()=>{
            if((pending||conflict||!recovery)&&!confirm('Trocar o texto atual pela versão selecionada?'))return;
            fields.forEach((f,j)=>f.value=v.values[j]);
            weekly.oninput();baseline=raw(key);conflict=recovery=false;
            draft();compare();
        };
    });
    if(conflict||recovery)add(snapshots,'button','Manter minha edição').onclick=()=>{
        if(!confirm('Guardar o rascunho anterior no histórico e usar esta edição?'))return;
        baseline=raw(key);conflict=recovery=false;draft();compare();
    };
 }
 function preserve(){
    const old=read(key);
    if(old.values)localStorage.setItem(archiveKey,JSON.stringify({versions:[old,...history()].slice(0,12)}));
 }
 function warn(){
    conflict=true;msg.textContent='Outra aba alterou o diário. Compare as versões antes de salvar.';compare();
 }
 function draft(){
    pending=true;
    if(baseline!==raw(key)||conflict)return warn();
    if(recovery){msg.textContent='Compare o rascunho anterior antes de salvar.';compare();return;}
    if(!check.checked){msg.textContent='Alterações ainda não salvas.';return;}
    try{
        const values=fields.map(f=>f.value),at=Date.now(),old=read(key);
        if(old.values&&JSON.stringify(values)===JSON.stringify(old.values)){pending=false;return;}
        if(old.values&&(at-old.at>30000||old.tab!==tab||old.field!==fields.indexOf(document.activeElement)))preserve();
        const data=JSON.stringify({auto:true,values,at,tab,field:fields.indexOf(document.activeElement)});
        localStorage.setItem(key,data);baseline=data;
        pending=false;msg.textContent='Rascunho local salvo às '+new Date(at).toLocaleTimeString('pt-BR')+'.';
    }catch{msg.textContent='Falha ao gravar. Salve antes de sair.';}
 }
 const tab=Math.random().toString(36).slice(2);
 compare();
 weekly.addEventListener('input',draft);
 window.addEventListener('storage',e=>{
    if(e.key===key&&baseline!==raw(key))warn();
 });
 check.onchange=()=>{
    if(check.checked)return draft();
    if(baseline!==raw(key)){check.checked=true;return warn();}
    if(!confirm('Desligar o salvamento e apagar os rascunhos e suas versões neste navegador?')){check.checked=true;return;}
    try{localStorage.removeItem(key);localStorage.removeItem(archiveKey);baseline=null;conflict=recovery=false;compare();draft();}catch{check.checked=true;}
 };
 weekly.addEventListener('submit',e=>{
    if(conflict||baseline!==raw(key)){
        e.preventDefault();e.stopImmediatePropagation();warn();return;
    }
    if((recovery||savedWeek!==raw('universal-ai.metas.v1'))&&!confirm('Há outra versão no diário. Substituir pela edição atual?')){
        e.preventDefault();e.stopImmediatePropagation();
    }
 },true);
 window.addEventListener('beforeunload',e=>{if(pending){e.preventDefault();e.returnValue=true;}});
 const period=el('periodos');
 const range=add(add(period,'label','Período'),'select','');
 for(const n of [4,12,52]) range.add(new Option(n+' semanas',n));
 const report=add(period,'div','');
 function analyze(){
    const data=read('universal-ai.metas.v1');
    report.replaceChildren();
    const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7);
    start.setDate(start.getDate()-7*(+range.value-1));
    const rows=[...(data.history||[]),data].filter(r=>r.week&&new Date(r.week.split('-').map(v=>v.padStart(2,'0')).join('-')+'T00:00:00')>=start);
    const sum=i=>rows.reduce((n,r)=>n+Number(i?r.counts?.[i]||0:r.values[5]),0);
    add(report,'p',rows.length+' semanas salvas · '+sum(0)+' min declarados · '+sum(1)+' desafios semanais acumulados · '+sum(2)+' revisões · '+sum(3)+' projetos por semana acumulados.');
    const compare=add(report,'details','');
    add(compare,'summary','Reflexões e edições anteriores');
    for(const row of [...rows,...(data.edits||[]).filter(e=>rows.some(r=>r.week===e.week))]){
        add(compare,'p',row.week+' · '+row.values.slice(6).join(' / '));
    }
 }
 range.onchange=analyze;analyze();
 window.addEventListener('weekly-saved',()=>{
    pending=recovery=conflict=false;msg.textContent='';
    savedWeek=raw('universal-ai.metas.v1');
    try{if(check.checked){preserve();localStorage.setItem(key,'{"auto":true}');baseline=raw(key);compare();}}catch{msg.textContent='Semana salva. O rascunho foi mantido.';}
    analyze();
 });
 function exportLog(pdf){
    const body=['# Diário de aprendizagem · '+range.value+' semanas',report.firstChild.textContent,...[...report.querySelectorAll('details p')].map(p=>p.textContent)].join('\n\n');
    if(pdf){
        const sheet=add(document.body,'article','');sheet.id='portfolio-print';add(sheet,'p',body);
        window.addEventListener('afterprint',()=>sheet.remove(),{once:true});window.print();return;
    }
    const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([body],{type:'text/markdown'}));link.download='diario.md';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 add(period,'button','Markdown').onclick=()=>exportLog(false);
 add(period,'button','Imprimir / PDF').onclick=()=>exportLog(true);

 const profiles=['Usuário','Desenvolvedor','Expert','Business'];
 const map=el('competencias-ia'),view=add(map,'select','');view.setAttribute('aria-label','Organização');
 for(const name of ['Por percurso','Por competência','Por dependência'])view.add(new Option(name));
 const list=add(map,'div','');
 const tutor=el('orientador'),time=add(add(tutor,'label','Tempo disponível'),'select','');
 for(const n of [5,15,30,60]) time.add(new Option(n+' min',n));
 const suggestion=add(tutor,'div','');
 let offset=0;
 add(tutor,'button','Outra atividade').onclick=()=>{offset++;recommend();};
 function showMap(){
    list.replaceChildren();
    const {records}=practice.snapshot();
    const rows=courseCases.map((c,i)=>({c,i}));
    if(view.selectedIndex===1) rows.sort((a,b)=>a.c[0].localeCompare(b.c[0],'pt'));
    if(view.selectedIndex===2) rows.sort((a,b)=>(a.c[11]??-1)-(b.c[11]??-1));
    for(const {c,i} of rows){
        if(!view.selectedIndex&&i%3===0)add(list,'h3',profiles[i/3]);
        const box=add(list,'article','');
        add(box,'a',c[0],'competencias/'+c[2]+'/');
        if(view.selectedIndex===2)add(box,'p',c[11]===null?'Ponto de partida':'Antes · '+courseCases[c[11]][0]);
        const done=records['caso-'+i]?.ok;
        add(box,'a',done?'Documentar projeto →':'Praticar · '+c[3]+' →',done?'projetos/'+c[10]+'/':'praticar.html#caso-'+i);
    }
 }
 function recommend(){
    const {records,day}=practice.snapshot();
    const plan=read('universal-ai.plano.v1'),study=read('universal-ai.estudo.v1');
    const profile=['ia-para-iniciantes','programacao-com-ia','especialista-em-ia','ia-para-negocios'].indexOf(plan.track);
    const choices=courseCases.map((c,i)=>{
        const row=records['caso-'+i],stats=practice.stats(c[1]);
        const due=row?.due<=day,errors=stats.errors;
        const started=study.tasks?.some(t=>t.startsWith(c[10]+'/'));
        const score=(due?12:0)+Math.min(errors,3)*2+(started?4:0)+(profile===Math.floor(i/3)?3:0)-(row?.ok?5:0);
        const reason=due?'Revisão pendente':errors?'Reforço após erros nesta competência':started?'Projeto iniciado':profile===Math.floor(i/3)?'Seu percurso salvo':row?.ok?'Consolidar resultado':'Explorar uma competência';
        return {c,i,score,reason};
    }).sort((a,b)=>b.score-a.score);
    const {c,i,reason}=choices[offset%choices.length];
    suggestion.replaceChildren();add(suggestion,'p',reason+' · '+c[0]);
    const steps=[[5,c[3],'praticar.html#caso-'+i],[10,'Estudar os critérios e o exemplo','competencias/'+c[2]+'/'],[15,'Experimentar o projeto','projetos/'+c[10]+'/'],[30,'Documentar resultados e limitações','portfolio.html']];
    let budget=+time.value;
    for(const [mins,title,url] of steps)if(budget>=mins){add(suggestion,'a',mins+' min · '+title+' →',url);budget-=mins;}
 }
 const consequences=[
    ['O prazo foi corrigido. O anexo cita uma exceção sem data.','Enviar sem o anexo','Sinalizar a exceção para revisão',1,'Uma exceção pendente precisa acompanhar o resumo.'],
    ['A tabela mostra R$ 300 e R$ 325. B oferece um cupom de R$ 30 já validado.','Atualizar B para R$ 295 e escolher B','Manter A sem recalcular',0,'A diferença passou a ser de R$ 5 a favor de B.'],
    ['Os 120 pedidos cobrem dois meses. Os 100 anteriores, um mês.','Manter a alta de 20%','Comparar 60 por mês com 100 por mês',1,'A média mensal caiu 40%.'],
    ['O teste de 18 anos falhou.','Corrigir a condição e repetir os três testes','Excluir o teste que falhou',0,'O limite de 18 precisa continuar coberto.'],
    ['A espera terminou e o servidor recebeu uma parte do lote.','Reenviar tudo','Reconciliar os IDs antes de retomar',1,'Reenvios cegos podem duplicar registros.'],
    ['A simulação criou duas cobranças para um pedido.','Bloquear o envio e testar uma chave por pedido','Liberar e estornar depois',0,'A segunda tentativa deve produzir uma única cobrança.'],
    ['A precisão urbana é 90% e a rural, 60%. Os grupos têm o mesmo peso na população.','Publicar 88,5%','Estimar 75% e informar a incerteza',1,'A média com pesos iguais é 75%.'],
    ['O custo da perda cai para 2. Cada alarme continua custando 1.','Escolher A com custo 9','Manter B com custo 11',0,'Os novos pesos mudam a escolha.'],
    ['As unidades foram normalizadas.','Medir de novo no mesmo conjunto de referência','Declarar a recuperação sem testar',0,'A comparação precisa manter a mesma base.'],
    ['Os nomes foram removidos. Há telefones no texto livre.','Enviar as mensagens','Remover os números e revisar uma amostra',1,'Identificadores também aparecem em campos livres.'],
    ['A auditoria encontrou um grupo com o dobro de recusas indevidas.','Suspender a expansão e investigar o grupo','Aprovar pela média global',0,'A média pode esconder a diferença entre grupos.'],
    ['O cliente pede dois reembolsos de R$ 425 para o mesmo pedido.','Aprovar os dois valores','Somar por pedido e encaminhar à revisão',1,'O limite se aplica ao total de R$ 850.']
 ];
 courseCases.forEach(([name,skill,slug,title,context,a,b,correct,risk,why,project],i)=>{
    const box=el('caso-'+i);box.replaceChildren();
    if(i%3===0)box.before(Object.assign(document.createElement('h3'),{textContent:profiles[i/3]}));
    add(box,'summary',title);add(box,'p',context);
    const buttons=[a,b].map(t=>add(box,'button',t));
    const answer=add(box,'p','');answer.setAttribute('role','status');
    const action=add(box,'a','Registrar análise no projeto →','projetos/'+project+'/#avaliar');
    action.hidden=true;
    const stage=add(box,'div','');
    const [prompt,left,right,target,lesson]=consequences[i];
    function decide(ok){
        action.hidden=true;action.removeAttribute('href');
        stage.replaceChildren();
        answer.textContent=(ok?'Decisão adequada. ':risk+' Tente outra decisão. ')+why;
        if(!ok){practice.record(box.id,false);return;}
        add(stage,'p','Etapa 2 de 2 · '+prompt);
        const result=add(stage,'p','');result.setAttribute('role','status');
        const options=[left,right].map(t=>add(stage,'button',t));
        options.forEach((button,n)=>button.onclick=()=>{
            const complete=n===target;
            practice.record(box.id,complete,true,'simulacao',null,0,'Simulação');
            const assisted=practice.classify(practice.basis(practice.snapshot().records[box.id]))==='apoio';
            result.textContent=(complete?'2 de 2 decisões corretas. ':'1 de 2 · Revise a decisão. ')+lesson+(complete&&assisted?' Treino com apoio. Confirme sem ajuda na revisão.':'');
            if(!complete)return;
            options.forEach(o=>o.disabled=true);
            action.hidden=false;
            action.href='projetos/'+project+'/?caso='+i+'&escolha='+correct+'&etapa=concluida#avaliar';
            box.append(action);
        });
    }
    buttons.forEach((btn,n)=>btn.onclick=()=>decide(n===correct));
 });
 view.onchange=showMap;time.onchange=recommend;
 function refresh(){showMap();recommend();}
 window.addEventListener('evidencechange',refresh);refresh();
})();
