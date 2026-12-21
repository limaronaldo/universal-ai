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
    try{
        const [key,min]=(sessionStorage.getItem('bloco23')||'').split(':');
        if(id===key){time.value=min;sessionStorage.removeItem('bloco23');}
    }catch{}
    if(time.selectedIndex<0)time.selectedIndex=0;
    add(box,'a','Abrir material · '+card.titulo).href=card.fonte;
    const list=add(box,'ol','');
    time.onchange=()=>{list.replaceChildren();for(const [,task] of steps.slice(0,time.selectedIndex+1))add(list,'li',task);};
    time.onchange();
    add(box,'p','Confira se outra pessoa consegue localizar o trecho e explicar sua decisão. Depois, teste a habilidade na prática.');
    add(box,'a','Praticar · '+node.topic+' →').href='praticar.html#'+node.practice;
    start.replaceWith(box);box.open=true;summary.focus();
}
