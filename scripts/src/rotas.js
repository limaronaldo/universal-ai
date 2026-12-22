// Grafo compartilhado por histórico, recomendações e objetivos.
window.routes22=(()=>{
    const keys=Object.keys(guideSequence);
    const groups=curriculum.groups.map(g=>({...g,ids:g.ids.map(i=>keys[i])}));
    const byId=new Map(groups.flatMap(g=>g.ids.map(id=>[id,g])));
    const add=(root,tag,label)=>{const n=document.createElement(tag);n.textContent=label||'';root.append(n);return n;};
    const qty=(n,one,many)=>n+' '+(n===1?one:many);
    function prefs(profile){
        const key='universal-ai.tutor-'+profile+'.v1';
        let data={};
        try{data=JSON.parse(localStorage.getItem(key))||{};}catch{}
        if(!data||typeof data!=='object'||Array.isArray(data))data={};
        if(!Array.isArray(data.skip))data.skip=[];
        return {data,save(){
            try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{return false;}
        }};
    }
    let translations;
    function goalPanel(host,profile,settings,library,changed){
        const box=add(host,'details');box.id='objetivos22';
        add(box,'summary','Objetivo profissional');
        const field=add(add(box,'label','Quero aprender a…'),'select');
        field.add(new Option('Explorar livremente',''));
        curriculum.paths.forEach((p,i)=>{if(Math.floor(i/4)===profile)field.add(new Option(p.name,String(i)));});
        field.value=settings.data.goal||'';
        if(field.selectedIndex<0)field.selectedIndex=0;
        const view=add(box,'div');
        function draw(){
            view.replaceChildren();
            if(!field.value)return;
            const goal=curriculum.paths[field.value];
            const steps=add(view,'ol');
            for(const id of goal.resources){
                const item=add(steps,'li');
                add(item,'a',guideSequence[id].name+(library.done?.includes(id)?' · concluído':'')).href='catalogo.html#'+id;
                add(item,'small',byId.get(id).outcome);
                const choices=add(item,'details');
                add(choices,'summary','Idiomas e alternativas por tema');
                choices.ontoggle=async()=>{
                    if(!choices.open||choices.childElementCount>1)return;
                    const state=add(choices,'small','Consultando…');
                    try{
                        translations??=fetch('dados/catalogo.json').then(r=>r.json());
                        const rows=await translations;
                        state.textContent='Opções do mesmo tema. Compare os requisitos antes de trocar.';
                        for(const lang of ['Português','Inglês','Espanhol']){
                            const eligible=rows.filter(r=>byId.get(r.id)===byId.get(id)&&r.idiomas.includes(lang));
                            const source=rows.find(c=>c.id===id);
                            const alt=eligible.find(r=>r.id===id)||eligible.find(r=>r.nivel===source.nivel)||eligible[0];
                            if(alt)add(choices,'a',lang+' · '+(alt.id===id?'original':alt.nivel)+' · '+alt.titulo).href='catalogo.html#'+alt.id;
                            else {
                                const extra=(await fetch('dados/apoios.json').then(r=>r.json())).filter(x=>x.topic===byId.get(id).name&&x.lang===lang);
                                for(const x of extra)add(choices,'a',lang+' · leitura complementar · '+x.title+' · '+x.level).href=x.url;
                                if(!extra.length)add(choices,'small',lang+' · sem opção neste tema');
                            }
                        }
                    }catch{translations=null;state.remove();choices.open=false;}
                };
            }
            const p=guideSequence[goal.project];
            add(view,'strong',goal.deliver);
            add(view,'a',p.projectTitle+' →').href='projetos/'+p.slug+'/#roteiro';
        }
        field.onchange=()=>{settings.data.goal=field.value;draw();changed();};
        draw();
        return ()=>field.value?curriculum.paths[field.value]:null;
    }
    function map(root,library){
        const holder=add(root,'details');holder.id='mapa-curricular';
        add(holder,'summary','Mapa curricular · 219 recursos');
        add(holder,'p','A leitura conta como estudo. Para demonstrar domínio, aplique o conhecimento e registre a entrega.');
        let data;
        holder.ontoggle=()=>{
            if(!holder.open||holder.querySelector('details'))return;
            for(const [skill,[name]] of learningSkills.entries()){
                const box=add(holder,'details');
                const topics=groups.filter(g=>g.skill===skill),ids=topics.flatMap(g=>g.ids);
                add(box,'summary',name+' · '+ids.filter(id=>library.done?.includes(id)).length+'/'+ids.length+' leituras');
                box.ontoggle=()=>{
                    if(!box.open||box.querySelector('section'))return;
                    data??=fetch('dados/catalogo.json').then(r=>r.json()).then(rows=>new Map(rows.map(r=>[r.id,r]))).catch(()=>null);
                    for(const g of topics){
                        const section=add(box,'section');
                        add(section,'strong',g.name);
                        add(section,'p',g.outcome+'. Também trabalha '+learningSkills[g.secondary][0].toLowerCase()+'.');
                        for(const id of g.ids){
                            const item=guideSequence[id];
                            add(section,'a',item.name+(library.done?.includes(id)?' · concluído':'')).href='catalogo.html#'+id;
                            const meta=add(section,'small','');
                            data.then(rows=>{const c=rows?.get(id);meta.textContent=c?[c.nivel,c.requisitos||'Sem pré-requisito informado'].join(' · '):'Consulte os requisitos na ficha.';});
                            if(item.slug)add(section,'a','Projeto · '+item.projectTitle).href='projetos/'+item.slug+'/';
                        }
                        const {tasks,records}=practice.snapshot();
                        add(section,'strong','Treine '+name);
                        for(const id of [...g.practices].sort((a,b)=>!!records[a]-!!records[b])){
                            const task=tasks.get(id);
                            add(section,'a',(records[id]?'Revisar':'Experimentar')+' · '+task.title).href=task.href.startsWith('#')?'praticar.html'+task.href:task.href;
                        }
                        const i=topics.indexOf(g);
                        for(const [label,topic] of [['Base sugerida',topics[i-1]],['Avançar',topics[i+1]]])
                            if(topic)add(section,'a',label+' · '+topic.name).href='catalogo.html#'+topic.ids[0];
                    }
                };
            }
        };
    }
    function minutes(c){
        const match=/^(?:(\d+) h)?(?: ?(\d+) min)?$/.exec(c.duracao);
        const total=match?Number(match[1]||0)*60+Number(match[2]||0):0;
        return c.pratica_15_min==='sim'&&(!total||total>15)?15:total;
    }
    function archive(root,events){
        const {records,tasks}=practice.snapshot(),months=[],firsts=[];
        let bytes=0;
        try{
            for(const k of Object.keys(localStorage).filter(k=>k.startsWith('universal-ai.')))
                bytes+=new Blob([k,localStorage.getItem(k)]).size;
            add(root,'p','Dados locais do guia · cerca de '+(bytes/1024).toFixed(1)+' KB em UTF-8.');
        }catch{add(root,'p','Armazenamento indisponível.');}
        for(const [id,row] of Object.entries(records)){
            const task=tasks.get(id);
            for(const [month,counts] of Object.entries(row.archive?.months||{}))
                months.push({month,id,title:task.title,...counts});
            const first=row.firstIndependent||row.attempts?.find(a=>a.ok&&a.mode!=='assistido')?.at;
            const demo=row.firstDemo||row.attempts?.find(a=>a.ok&&a.mode==='demonstrar')?.at;
            if(first||demo)firsts.push({id,title:task.title,first,demo});
        }
        add(root,'p','Até 30 tentativas detalhadas por atividade. As anteriores entram no resumo mensal a partir desta versão.');
        if(months.length){
            const details=add(root,'details');add(details,'summary','Meses anteriores · '+months.reduce((n,m)=>n+m.total,0)+' tentativas consolidadas');
            for(const m of months.sort((a,b)=>b.month.localeCompare(a.month)))
                add(details,'p',m.month+' · '+m.title+' · '+m.correct+'/'+m.total+' acertos · '+m.assisted+' com ajuda');
        }
        if(firsts.length){
            const details=add(root,'details');add(details,'summary','Primeiros acertos independentes');
            for(const f of firsts)add(details,'p',f.title+' · '+new Date(f.first||f.demo).toLocaleDateString('pt-BR')+(f.demo?' · Demonstração em '+new Date(f.demo).toLocaleDateString('pt-BR'):''));
        }
        add(root,'p','O arquivo inclui títulos de projetos pessoais. Confira antes de compartilhar.');
        for(const format of ['JSON','CSV'])add(root,'button','Exportar histórico · '+format).onclick=()=>{
            let contents;
            if(format==='JSON')contents=JSON.stringify({version:1,events,months,firsts},null,2);
            else{
                const rows=[['tipo','data','id','atividade','total','acertos','com ajuda'],
                    ...events.map(a=>[a.type,a.at?new Date(a.at).toISOString():'',a.id,a.title,1,a.ok==null?'':+a.ok,+!!a.assisted]),
                    ...months.map(m=>['Resumo mensal',m.month,m.id,m.title,m.total,m.correct,m.assisted]),
                    ...firsts.flatMap(f=>[[f.first,'Primeiro acerto'],[f.demo,'Primeira demonstração']].filter(x=>x[0]).map(([at,label])=>[label,new Date(at).toISOString(),f.id,f.title,'','','']))];
                const cell=v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"';
                contents='\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n');
            }
            const a=document.createElement('a'),ext=format.toLowerCase();
            a.href=URL.createObjectURL(new Blob([contents],{type:format==='CSV'?'text/csv;charset=utf-8':'application/json'}));
            a.download='historico-universal-ai.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        };
    }
    return {archive,byId,qty,prefs,goalPanel,map,minutes};
})();
