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
    const finish=add(box,'button','Concluir bloco');
    const status=add(box,'small','');status.setAttribute('role','status');
    const checked=new Set(row.checked||[]);
    function ready(){
        finish.disabled=failed||!!row.done||!answer.value.trim()||!steps.slice(0,time.selectedIndex+1).every(([m])=>checked.has(m));
        finish.textContent=row.done?'Bloco concluído':'Concluir bloco';
    }
    function save(done=false){
        try{
            const all=read();
            if(all[id]?.rev!==row.rev)throw Error();
            const at=Date.now(),history=[...(row.history||[])];
            if(done)history.push({at,time:+time.value});
            const next={note:note.value,answer:answer.value,date:date.value,checked:[...checked],time:+time.value,done,history,at,rev:crypto.randomUUID()};
            all[id]=next;localStorage.setItem(storage,JSON.stringify(all));row=next;
            status.textContent=done?'Bloco registrado em Hoje.':'Salvo neste navegador.';
        }catch{failed=true;status.textContent='Alteração em outra aba ou armazenamento indisponível. Copie suas notas antes de sair.';}
        ready();
    }
    function draw(){
        list.replaceChildren();
        for(const [m,task] of steps.slice(0,time.selectedIndex+1)){
            const label=add(add(list,'li',''),'label',task);
            const check=add(label,'input','');check.type='checkbox';label.prepend(check);check.checked=checked.has(m);
            check.onchange=()=>{if(check.checked)checked.add(m);else checked.delete(m);save();};
        }
        ready();
    }
    finish.onclick=()=>save(true);
    time.onchange=()=>{draw();save();};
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
