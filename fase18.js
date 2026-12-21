// Transferência é prática formativa. Repetir a mesma pergunta não certifica domínio.
window.phase18=(()=>{
    const add=(root,tag,text='')=>{
        const el=document.createElement(tag);el.textContent=text;root.append(el);return el;
    };
    const get=id=>document.getElementById(id);
    const profiles=['Usuário de IA','Desenvolvedor com IA','Expert em IA','IA for Business'];
    function transfer(){
        const root=get('transferencia');
        window.transferExercises.forEach(([skill,title,q,a,b,correct,hint,why],i)=>{
            if(i%3===0)add(root,'h3',profiles[i/3]);
            const box=add(root,'details');box.id='transferir-'+i;
            add(box,'summary',title);
            add(box,'p',q);
            const help=add(box,'details');add(help,'summary','Dica');add(help,'p',hint);
            let assisted=false;
            help.ontoggle=()=>{if(help.open)assisted=true;};
            const choices=add(box,'div'),feedback=add(box,'p');
            feedback.setAttribute('role','status');
            const retry=add(box,'button','Praticar novamente');retry.hidden=true;
            const previous=add(box,'small');
            const update=()=>{
                const last=practice.snapshot().records[box.id]?.attempts?.at(-1);
                previous.textContent=last?'Última tentativa · '+(last.ok?'acerto':'erro')+' · '+(last.mode==='assistido'?'com dica':'independente'):'';
            };
            update();
            window.addEventListener('evidencechange',update);
            [a,b].forEach((text,j)=>{
                add(choices,'button',text).onclick=()=>{
                    const helped=assisted||help.open;
                    practice.record(box.id,j===correct,true,helped?'assistido':'praticar',null,0,'Transferência');
                    feedback.textContent=(j===correct?'Correto. ':'Reveja a decisão. ')+why+' · '+learningSkills[skill][0];
                    for(const button of choices.children)button.disabled=true;
                    retry.hidden=false;
                };
            });
            retry.onclick=()=>{
                for(const button of choices.children)button.disabled=false;
                feedback.textContent='';retry.hidden=true;assisted=false;help.open=false;choices.firstChild.focus();
            };
        });
    }
    let minutes,order=[],lastProfile;
    function schedule(root,profile,free){
        const pool=sessions.plan(60);
        if(lastProfile!==profile){minutes=null;order=[];lastProfile=profile;}
        minutes??=[60,30,15,10,5].find(m=>m<=free)||5;
        const size=add(add(root,'label','Quanto tempo você tem agora? '),'select');
        for(const m of [5,10,15,30,60])size.add(new Option(m+' min',m));
        size.value=minutes;
        const list=add(root,'div');
        const priority=[...pool.filter(t=>Math.floor(+t.id.slice(7)/3)===profile),...pool.filter(t=>Math.floor(+t.id.slice(7)/3)!==profile)];
        const draw=()=>{
            list.replaceChildren();
            const count=minutes/5;
            const ids=[...new Set([...order,...priority.map(t=>t.id)])];
            order=ids.slice(0,count);
            const tasks=order.map(id=>pool.find(t=>t.id===id));
            add(list,'small',profiles[profile]+(count>3?' · inclui outros percursos':'')+(minutes>free?' · prática extra fora do plano':''));
            tasks.forEach((t,i)=>{
                const row=add(list,'article');
                add(row,'strong',(i+1)+' · '+t.title+' · 5 min');
                add(row,'p',t.why);
                const swap=add(row,'button',count===12?'Mudar ordem':'Trocar atividade');
                swap.setAttribute('aria-label',swap.textContent+' · '+t.title);
                swap.onclick=()=>{
                    const j=count===12?(i+1)%count:count;
                    [ids[i],ids[j]]=[ids[j],ids[i]];
                    order=ids.slice(0,count);draw();list.querySelectorAll('button')[i].focus();
                };
            });
            sessions.startLink(list,tasks,'Iniciar prática · '+minutes+' min →');
        };
        size.onchange=()=>{minutes=+size.value;draw();};draw();
    }
    function domain(tile,i,entries,projects,consolidated){
        let studied=false;
        try{studied=learningSkills[i][4].some(id=>JSON.parse(localStorage.getItem('universal-ai.estudo.v1'))?.done?.includes(id));}catch{}
        const independent=entries.filter(([,r])=>r.ok&&r.attempts?.some(a=>a.ok&&a.mode!=='assistido'));
        const applied=independent.some(([id])=>/^(missao|transferir|caso|sim)-/.test(id));
        const level=!independent.length?Number(studied):!applied?2:!projects.length?3:consolidated?5:4;
        const steps=['A iniciar','Conhecer','Compreender','Aplicar','Demonstrar','Consolidar'];
        const requirements=['Marque uma leitura como estudada.','Acerte sem dica.','Resolva uma situação prática sem dica.','Documente uma entrega com evidências.','Demonstre e acerte uma revisão posterior sem dica.','Mantenha a prática espaçada.'];
        const box=add(tile,'details');
        add(box,'summary','Domínio · '+steps[level]+' · '+level+'/5');
        add(box,'p','Leitura declarada · '+(studied?'sim':'não')+'. Acertos independentes em '+independent.length+' atividades. Projetos validados pelos critérios locais · '+projects.length+'.');
        const attempts=entries.flatMap(([,r])=>r.attempts||[]).filter(a=>a.ok&&a.mode==='demonstrar');
        if(attempts.length)add(box,'p','Última demonstração correta · '+new Date(Math.max(...attempts.map(a=>a.at))).toLocaleDateString('pt-BR'));
        add(box,'p',requirements[level]);
        const next=add(box,'a','Próxima atividade →');
        next.href=level===0?'catalogo.html#'+learningSkills[i][4][0]:level===3?'projetos/'+learningSkills[i][3]+'/':level===4?'#revisoes':'praticar.html#transferir-'+window.transferExercises.findIndex(x=>x[0]===i);
    }
    const reflectionKey='universal-ai.reflexoes.v1';
    const valid=data=>Object.entries(data).every(([id,v])=>/^[a-z0-9-]{1,100}$/.test(id)&&v&&typeof v.rev==='string'&&Number.isFinite(v.at)&&Number.isInteger(v.skill)&&v.skill>=0&&v.skill<6&&
        Array.isArray(v.notes)&&v.notes.length===4&&v.notes.every(x=>typeof x==='string'&&x.length<=1200));
    function journal(){
        const root=get('reflexao'),params=new URLSearchParams(location.search);
        const source=add(add(root,'label','Origem da reflexão'),'select');
        source.add(new Option('Prática pessoal','pessoal'));
        paths().forEach(([id,title])=>source.add(new Option(title,id)));
        const origin=params.get('origem')||(params.has('sim')?'sim-'+params.get('sim'):'pessoal');
        if([...source.options].some(o=>o.value===origin))source.value=origin;
        const skill=add(add(root,'label','Competência'),'select');
        learningSkills.forEach(([name],i)=>skill.add(new Option(name,i)));
        const prompts=['Descrever · O que você fez?','Interpretar · O que aprendeu?','Avaliar · O que funcionou e quais foram os limites?','Planejar · Onde aplicaria o aprendizado?'];
        const notes=prompts.map(text=>{const field=add(add(root,'label',text),'textarea');field.maxLength=1200;return field;});
        const msg=add(root,'p');msg.setAttribute('role','status');
        const read=()=>JSON.parse(localStorage.getItem(reflectionKey))||{};
        let revision,active;
        function load(){
            try{
                const row=read()[source.value];
                revision=row?.rev;active=source.value;
                skill.value=row?.skill??({'sim-0':2,'sim-1':3,'sim-2':5,'sim-3':4}[active]??0);
                notes.forEach((f,i)=>f.value=row?.notes[i]||'');
                msg.textContent=row?'Recuperado · '+new Date(row.at).toLocaleString('pt-BR'):'Salvamento local automático. Não inclua dados pessoais.';
            }catch{msg.textContent='Armazenamento indisponível.';}
        }
        function save(){
            try{
                const data=read();
                if(data[active]?.rev!==revision){msg.textContent='Outra aba alterou esta reflexão. Copie seu texto antes de recarregar.';return false;}
                data[active]={skill:+skill.value,notes:notes.map(f=>f.value),rev:crypto.randomUUID(),at:Date.now()};
                if(!valid(data))throw Error();
                localStorage.setItem(reflectionKey,JSON.stringify(data));revision=data[active].rev;
                msg.textContent='Salvo às '+new Date().toLocaleTimeString('pt-BR');return true;
            }catch{msg.textContent='Falha ao salvar. Copie o texto antes de sair.';return false;}
        }
        let dirty=false;
        for(const f of [...notes,skill])f.oninput=()=>{dirty=!save();};
        source.onchange=()=>{if(dirty){source.value=active;return;}load();};load();
        const format=add(add(root,'label','Formato do relato'),'select');
        ['Relato profissional','Estudo de caso','README'].forEach((s,i)=>format.add(new Option(s,i)));
        function report(){
            const text=notes.map(f=>f.value.trim());
            if(text.some(t=>!t)){msg.textContent='Complete as quatro respostas antes de exportar.';return;}
            if(/\S+@\S+\.\S+|(?:\d[ .()+-]*){9,}/.test(text.join(' '))){
                msg.textContent='Possível e-mail, telefone ou documento. Remova o dado antes de continuar.';return;
            }
            if(!confirm('Confira se o texto está livre de dados pessoais e confidenciais. Continuar?'))return;
            const name=source.selectedOptions[0].textContent;
            const title=(source.value.startsWith('sim-')?'Dados simulados · ':'')+name;
            const headings=[['Minha atuação','Aprendizado','Resultados e limites','Próximos passos'],['Contexto e ação','Interpretação','Análise crítica','Aplicação futura'],['O que fiz','Como funciona','Validação e limites','Plano de evolução']][+format.value];
            const body=text.map((t,i)=>'## '+headings[i]+'\n\n'+t.replaceAll('<','&lt;')).join('\n\n');
            return {title,text,body:'# '+title+'\n\nCompetência · '+skill.selectedOptions[0].textContent+'\n\n'+body};
        }
        add(root,'button','Baixar reflexão em Markdown').onclick=()=>{
            const r=report();if(!r)return;
            const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([r.body],{type:'text/markdown'}));a.download=+format.value===2?'README.md':'reflexao.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        };
        add(root,'button','Imprimir relato').onclick=()=>{
            const r=report();if(!r)return;
            const sheet=add(document.body,'article',r.body.replace(/^#+ /gm,''));sheet.id='study-report';sheet.style.whiteSpace='pre-wrap';
            document.body.classList.add('print-study');
            try{window.print();}finally{sheet.remove();document.body.classList.remove('print-study');}
        };
        add(root,'button','Usar como rascunho de evidência').onclick=()=>{
            const r=report();if(!r)return;
            if(window.importDemo([r.title,r.text[1],r.text[0],r.text[2],r.text[3],skill.selectedOptions[0].textContent])){
                get('work-skill').selectedIndex=+skill.value;
                get('work-skill').dispatchEvent(new Event('input',{bubbles:true}));
                get('evidence-0').focus();msg.textContent='Revise a evidência e salve na coleção.';
            }
        };
        function paths(){
            const projects=new Map();
            for(const a of document.querySelectorAll('a[href^="projetos/"]')){
                const slug=a.getAttribute('href').split('/')[1];
                if(slug)projects.set(slug,slug.replaceAll('-',' '));
            }
            return [...profiles.map((p,i)=>['sim-'+i,'Simulação · '+p]),...projects];
        }
    }
    function init(){transfer();journal();}
    return {schedule,domain,valid,init};
})();
