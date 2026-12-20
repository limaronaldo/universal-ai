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
 let pending=false, recovery=null;
 function draft(){
    pending=true;
    if(recovery){msg.textContent="Restaure ou descarte o rascunho anterior antes de continuar. Alterações ainda não salvas.";return;}
    if(!check.checked){msg.textContent='Alterações ainda não salvas.';return;}
    try{
        localStorage.setItem(key,JSON.stringify({auto:true,values:fields.map(f=>f.value),at:Date.now()}));
        pending=false;msg.textContent='Rascunho local salvo. Use Salvar semana para atualizar o histórico.';
    }catch{msg.textContent='Falha ao gravar. Salve antes de sair.';}
 }
 weekly.addEventListener('input',draft);
 weekly.addEventListener('change',draft);
 check.onchange=()=>{
    if(check.checked) return draft();
    if(!confirm('Desligar o salvamento e remover o rascunho local?')){check.checked=true;return;}
    try{localStorage.removeItem(key);recovery?.remove();recovery=null;draft();}catch{check.checked=true;}
 };
 const old=read(key);
 check.checked=!!old.auto;
 if(old.values?.length===fields.length){
    const recover=add(panel,'button','Restaurar rascunho de '+new Date(old.at).toLocaleString('pt-BR'));
    recovery=recover;
    recover.onclick=()=>{
        if(pending&&!confirm('Substituir as alterações atuais?')) return;
        fields.forEach((f,i)=>f.value=old.values[i]);
        recovery=null;weekly.oninput();draft();recover.remove();
    };
 }
 weekly.addEventListener('submit',e=>{
    if(recovery&&!confirm('Salvar esta semana e descartar o rascunho anterior?')){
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
    pending=false;recovery=null;msg.textContent='';panel.querySelector('button')?.remove();
    try{if(check.checked)localStorage.setItem(key,'{"auto":true}');}catch{}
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
 courseCases.forEach(([name,skill,slug,title,context,a,b,correct,risk,why,project],i)=>{
    const box=el('caso-'+i);box.replaceChildren();
    if(i%3===0)box.before(Object.assign(document.createElement('h3'),{textContent:profiles[i/3]}));
    add(box,'summary',title);add(box,'p',context);
    const buttons=[a,b].map(t=>add(box,'button',t));
    const answer=add(box,'p','');answer.setAttribute('role','status');
    const action=add(box,'a','Registrar análise no projeto →','projetos/'+project+'/#avaliar');
    action.hidden=true;
    buttons.forEach((btn,n)=>btn.onclick=()=>{
        const ok=n===correct;
        answer.textContent=(ok?'Decisão adequada. ':risk+' Tente outra decisão. ')+why;
        practice.record(box.id,ok);
        action.hidden=false;
        action.href='projetos/'+project+'/?caso='+i+'&escolha='+n+'#avaliar';
    });
 });
 view.onchange=showMap;time.onchange=recommend;
 function refresh(){showMap();recommend();}
 window.addEventListener('evidencechange',refresh);refresh();
})();
