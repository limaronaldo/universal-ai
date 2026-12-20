// A mesma regra vale para a ficha, para versões antigas e para o passaporte.
window.evidenceRules=(()=>{
    const normalize=text=>text.normalize('NFD').toLowerCase().replace(/[^\p{L}]/gu,'');
    function scores(rows){
        const seen=new Set();
        return rows.map(([level,raw])=>{
            const text=raw.trim(),key=normalize(text);
            const words=text.toLowerCase().match(/\p{L}+/gu)||[];
            if(!level||text.length<24||new Set(words).size<4||seen.has(key)||/^https?:/i.test(text)) return 0;
            seen.add(key);
            return level;
        });
    }
    function assess(items){
        const seen=new Set();
        return items.map((item,index)=>{
            const latest=item.history.at(-1);
            const fields=latest.draft.values.slice(0,5);
            const values=scores(fields.map((v,i)=>[latest.ratings?.[i]??2,v]));
            const fingerprint=fields.map(normalize).filter(Boolean).sort().join('|');
            const count=values.filter(Boolean).length;
            const valid=count>=3&&values.reduce((a,b)=>a+b,0)>=6;
            const duplicate=valid&&seen.has(fingerprint);
            if(valid) seen.add(fingerprint);
            const revised=valid&&item.history.slice(0,-1).some(h=>h.draft.values.slice(0,5).map(normalize).filter(Boolean).sort().join('|')!==fingerprint);
            return {item,index,counts:valid&&!duplicate,status:duplicate?'Cópia':!valid?'Iniciado':revised?'Revisado':'Documentado'};
        });
    }
    return {scores,assess};
})();

// A rubrica de qualidade complementa a verificação de preenchimento das evidências.
window.qualityReview=(root,id,targets,version=()=>null)=>{
    const key='universal-ai.rubricas.v1';
    const read=()=>JSON.parse(localStorage.getItem(key)||'{}');
    function add(parent,tag,text){
        const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
    }
    const box=add(root,'details','');box.className='quality-review';
    add(box,'summary','Avaliar qualidade · 0 a 100');
    add(box,'p','Autoavaliação pessoal. Inicial · falta evidência. Em desenvolvimento · evidência parcial. Proficiente · demonstra o critério. Avançado · também apresenta uma verificação independente.');
    const weights=[15,20,20,20,15,10];
    const names=['Problema','Dados','Método','Validação','Limitações','Comunicação'];
    const levels=['Inicial','Em desenvolvimento','Proficiente','Avançado'];
    const fields=names.map((title,i)=>{
        const group=add(box,'fieldset','');
        add(group,'legend',title+' · '+weights[i]+'%');
        add(group,'p',targets[i]);
        return levels.map((name,j)=>{
            const label=add(group,'label','');
            const input=add(label,'input','');
            input.type='radio';input.name='qualidade-'+id+'-'+i;input.value=j;
            label.append(' '+name);return input;
        });
    });
    const result=add(box,'p','');result.setAttribute('role','status');
    const save=add(box,'button','Guardar avaliação de qualidade');save.type='button';
    const history=add(box,'div','');
    add(box,'p','A nota registra sua própria análise. Para uma revisão por outra pessoa, compartilhe a versão salva e peça que confira os dados, repita o teste e descreva uma divergência.');
    root.addEventListener('input',e=>{
        if(!box.contains(e.target))history.querySelectorAll('p').forEach(row=>{
            row.textContent=row.textContent.replace('Entrega vinculada','Confira o vínculo após editar');
        });
    });
    const values=()=>fields.map(row=>row.findIndex(v=>v.checked));
    const total=v=>Math.round(v.reduce((sum,n,i)=>sum+weights[i]*n/3,0));
    function update(){
        const v=values(),missing=v.filter(n=>n<0).length;
        save.disabled=!!missing;
        const weak=v.findIndex(n=>n<2);
        result.textContent=missing?'Critérios pendentes · '+missing:total(v)+'/100 · '+(weak<0?'Documente como reproduzir sua entrega.':'Melhore '+names[weak].toLowerCase()+' · '+targets[weak]);
    }
    function render(){
        history.replaceChildren();
        const rows=read()[id]||[];
        if(rows.length)rows.at(-1).v.forEach((n,i)=>fields[i][n].checked=true);
        update();
        rows.forEach(({at,v,delivery},i)=>{
            const prior=rows[i-1]?.v;
            const changed=prior?names.filter((_,j)=>prior[j]!==v[j]).map(name=>{
                const j=names.indexOf(name);return name+' · '+levels[prior[j]]+' → '+levels[v[j]];
            }):[];
            const evidence=delivery?(delivery===version()?'Entrega vinculada':'Versão anterior ou alterada')+' · '+delivery:'Sem entrega vinculada';
            add(history,'p','Autoavaliação · '+evidence+' · v'+(i+1)+' · '+new Date(at).toLocaleString('pt-BR')+' · '+total(v)+'/100 '+changed.join(' / '));
        });
    }
    box.onchange=update;
    save.onclick=()=>{
        try{
            const data=read();
            data[id]=[...(data[id]||[]),{at:Date.now(),v:values(),delivery:version(),type:'autoavaliação'}].slice(-30);
            localStorage.setItem(key,JSON.stringify(data));render();
        }catch{result.textContent='Não foi possível gravar a avaliação.';}
    };
    try{render();}catch{update();}
};
