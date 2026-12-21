// Só consulta o currículo quando o leitor abre uma ficha de estudo.
let cache;
export async function openBlock(start,id){
    const [graph,cards]=await (cache??=Promise.all(['competencias-recursos','catalogo'].map(async file=>{
        const response=await fetch('dados/'+file+'.json');
        if(!response.ok)throw Error();
        return response.json();
    })).catch(e=>{cache=null;throw e;}));
    const node=graph.find(x=>x.id===id),card=cards.find(x=>x.id===id);
    const box=document.createElement('details');box.className='micro23';
    const add=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
    const summary=add(box,'summary','Estudar em blocos · '+node.topic);
    add(box,'p',node.outcome+'. Tempo sugerido pelo guia para um trecho. Duração do material completo · '+(card.duracao||'não informada')+'.');
    const time=add(add(box,'label','Tempo para estudar '),'select','');
    const steps=[
        [5,'Localize um exemplo no material. Anote a decisão que ele ilustra e a seção em que aparece.'],
        [10,'Explique o exemplo sem consultar a fonte. Reabra o trecho e corrija uma omissão.'],
        [15,'Altere uma condição do exemplo. Preveja o resultado e explique o motivo.'],
        [30,'Compare o caso original com a variação. Registre o que mudou e um possível erro.'],
        [60,'Aplique a ideia a um problema seu. Documente o procedimento, uma limitação e como reproduzir o teste.']
    ];
    for(const [min] of steps)time.add(new Option(min+' min',min));
    const storage='universal-ai.blocos.v1';
    const read=()=>JSON.parse(localStorage.getItem(storage)||'{}');
    let row={},failed=false;
    try{
        row=read()[id]||{};
        time.value=row.time||'5';
        const [key,min]=(sessionStorage.getItem('bloco23')||'').split(':');
        if(id===key){time.value=min;sessionStorage.removeItem('bloco23');}
    }catch{}
    if(time.selectedIndex<0)time.selectedIndex=0;
    add(box,'a','Abrir material · '+card.titulo).href=card.fonte;
    const list=add(box,'ol','');
    const note=add(add(box,'label','Anotações deste material'),'textarea','');
    const answer=add(add(box,'label','Sem consultar o texto, que decisão você tomaria e por quê?'),'textarea','');
    for(const [key,el] of [['note',note],['answer',answer]]){
        el.value=row[key]||'';el.maxLength=3000;el.oninput=()=>save();
    }
    const date=add(add(box,'label','Dia para retomar'),'input','');date.type='date';date.value=row.date||'';
    date.onchange=()=>save();
    const confidence=add(add(box,'label','Como foi lembrar sem consultar? '),'select','');
    for(const [d,label] of [[1,'Não lembrei'],[3,'Com dificuldade'],[7,'Com autonomia'],[14,'Com facilidade']])
        confidence.add(new Option(label+' · revisar em '+d+(d===1?' dia':' dias'),d));
    confidence.value=String(row.days||3);
    const finish=add(box,'button','Concluir bloco');
    const repeat=add(box,'button','Repetir como nova sessão');
    const status=add(box,'small','');status.setAttribute('role','status');
    const checked=new Set(row.checked||[]);
    let started=null,spent=row.seconds||0,session=row.session||crypto.randomUUID(),busy=false;
    function tick(){
        const now=performance.now();
        if(started!==null&&!row.done)spent+=(now-started)/1000;
        started=box.open&&!document.hidden?now:null;
    }
    document.addEventListener('visibilitychange',tick);
    box.addEventListener('toggle',tick);
    function ready(){
        const words=answer.value.toLowerCase().match(/\p{L}+/gu)||[];
        finish.disabled=failed||busy||row.done===true||new Set(words).size<4||!steps.slice(0,time.selectedIndex+1).every(([m])=>checked.has(m));
        finish.textContent=row.done?'Bloco concluído':'Concluir bloco';
        date.disabled=!!row.done||busy;repeat.hidden=!row.done;repeat.disabled=busy||failed;
        for(const n of [time,answer,confidence,...list.querySelectorAll('input')])n.disabled=!!row.done||busy;
        if(!failed&&!busy)status.textContent=row.done?'Concluído · revisão em '+row.date?.split('-').reverse().join('/')+'. Editar notas preserva o registro.':'Marque as etapas e explique sua decisão em pelo menos quatro palavras diferentes.';
    }
    const lock=fn=>navigator.locks?navigator.locks.request(storage,fn):Promise.resolve().then(fn);
    const pending=new Set();
    window.addEventListener('pagehide',()=>{
        if(!row.done&&!busy&&!failed&&box.open)save();
        for(const flush of pending)try{flush();}catch{break;}
    });
    window.addEventListener('pageshow',tick);
    function save(action='edit'){
        if(failed||busy)return;
        tick();
        const done=action==='finish'||(row.done&&action!=='repeat')||false;
        if(action==='finish'&&finish.disabled)return;
        if(action==='repeat'){
            checked.clear();for(const input of list.querySelectorAll('input'))input.checked=false;answer.value='';date.value='';spent=0;session=crypto.randomUUID();
        }
        if(action==='finish'){
            const due=new Date();due.setDate(due.getDate()+Number(confidence.value));date.value=due.toLocaleDateString('sv-SE');
        }
        const draft={session,seconds:Math.floor(spent),days:+confidence.value,note:note.value,answer:answer.value,date:date.value,checked:[...checked],time:+time.value,done};
        if(action!=='edit'){busy=true;note.disabled=date.disabled=true;ready();}
        const write=()=>{
            if(!pending.delete(write)||failed)return;
            const all=read();
            if(all[id]?.rev!==row.rev)throw Error();
            const at=Date.now(),history=[...(row.history||[])];
            if(action==='finish'&&!history.some(h=>h.session===draft.session))
                history.push({at,time:draft.time,session:draft.session,seconds:draft.seconds,days:draft.days,answer:draft.answer});
            const next={...draft,history,at,rev:crypto.randomUUID()};
            all[id]=next;localStorage.setItem(storage,JSON.stringify(all));row=next;
        };
        pending.add(write);
        lock(write).catch(()=>{failed=true;status.textContent='Alteração em outra aba ou armazenamento indisponível. Copie suas notas antes de sair.';})
        .finally(()=>{
            if(action!=='edit'){busy=false;note.disabled=date.disabled=false;if(action==='repeat')answer.focus();}
            ready();
        });
    }
    function draw(){
        list.replaceChildren();
        for(const [m,task] of steps.slice(0,time.selectedIndex+1)){
            const label=add(add(list,'li',''),'label',task);
            const check=add(label,'input','');check.type='checkbox';label.prepend(check);check.checked=checked.has(m);
            check.onchange=()=>{if(check.checked)checked.add(m);else checked.delete(m);ready();save();};
        }
        ready();
    }
    const recall=add(box,'details','');
    add(recall,'summary','Revisar de memória · '+node.topic);
    add(recall,'p',node.outcome+'. Que exemplo você usaria e qual erro evitaria?');
    const answers=add(recall,'details','');add(answers,'summary','Conferir respostas anteriores');
    answers.ontoggle=()=>{
        answers.replaceChildren(answers.firstChild);
        for(const h of row.history||[])add(answers,'p',new Date(h.at).toLocaleDateString('pt-BR')+' · '+(h.answer||'Sessão antiga sem resposta salva')+' · '+(h.days||'—')+' dia(s) até revisar');
    };
    finish.onclick=()=>save('finish');
    repeat.onclick=()=>save('repeat');
    confidence.onchange=()=>save();
    time.onchange=()=>{draw();save();};
    if(row.done)time.value=row.time;
    draw();
    if(row.time!==+time.value)save();
    add(box,'a','Ver agenda e progresso').href='aprendizado.html#hoje';
    if(card.alternativa)add(box,'a','Fonte alternativa · confira o idioma no destino').href=card.alternativa;
    const extra=add(box,'details','');
    add(extra,'summary','Outros idiomas e fontes do tema');
    extra.ontoggle=async()=>{
        if(!extra.open||extra.children.length>1)return;
        const info=add(extra,'p','Consultando…');
        try{
            const options=await (await fetch('dados/apoios.json')).json();
            info.textContent='Leituras públicas. Ferramentas e exercícios em nuvem podem exigir conta ou pagamento.';
            for(const lang of ['Português','Inglês','Espanhol']){
                const candidate=cards.find(c=>c.id!==id&&c.idiomas.includes(lang)&&c.nivel===card.nivel&&graph.some(g=>g.id===c.id&&g.topic===node.topic));
                if(candidate)add(extra,'a',lang+' · '+candidate.nivel+' · '+candidate.titulo).href='catalogo.html#'+candidate.id;
                for(const item of options.filter(x=>x.topic===node.topic&&x.lang===lang))
                    add(extra,'a',lang+' · '+item.title+' · '+item.level+' · '+item.checked).href=item.url;
            }
        }catch{info.textContent='Não foi possível consultar as alternativas.';}
    };
    add(box,'p','Confira se outra pessoa consegue localizar o trecho e explicar sua decisão. Depois, teste a habilidade na prática.');
    add(box,'a','Praticar · '+node.topic+' →').href='praticar.html#'+node.practice;
    start.replaceWith(box);box.open=true;summary.focus();
}
