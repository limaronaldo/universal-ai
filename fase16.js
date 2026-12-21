// As questões são reconstruídas a partir da reserva original. Dados antigos não incluem a resposta digitada.
(()=>{
    const add=(parent,tag,text='')=>{
        const node=document.createElement(tag);
        node.textContent=text;parent.append(node);return node;
    };
    const profiles=['Usuário de IA','Desenvolvedor com IA','Expert em IA','IA for Business'];
    const profile=n=>Math.floor(n/3);
    const skill=n=>learningSkills[practice.missions[n][1]];
    const day=t=>new Date(t).toLocaleDateString('sv-SE');
    const time=t=>new Date(t).toLocaleString('pt-BR');
    const confidence=['não informada','baixa','média','alta'];
    function select(root,label,values){
        const field=add(add(root,'label',label),'select');
        values.forEach((v,i)=>field.add(new Option(v,i)));
        return field;
    }
    function section(root,title){
        const box=add(root,'details');add(box,'summary',title);return box;
    }
    function detail(root,x,a){
        const [prompt,expected,why]=sessions.question(x);
        add(root,'strong',skill(x.n)[0]+' · '+(a.ok?'Acerto':'Rever'));
        add(root,'p',prompt);
        add(root,'p','Resposta '+(a.value??'indisponível')+' · Esperado '+expected+' · Confiança '+confidence[a.confidence||0]);
        add(root,'p',why);
    }
    function setup(root){
        const history=section(root,'Central de sessões');
        const who=select(history,'Percurso',['Todos',...profiles]);
        const date=add(add(history,'label','Data de encerramento'),'input');date.type='date';
        const result=select(history,'Resultado',['Todos','Concluídas','Interrompidas','Com erros','Só acertos']);
        const list=add(history,'div');
        const notebook=section(root,'Caderno de erros');
        const type=select(notebook,'Revisar',['Todos','Recorrentes','Confiança alta','A recuperar','Recuperados']);
        const topic=select(notebook,'Competência',['Todas',...learningSkills.map(x=>x[0])]);
        const errors=add(notebook,'div');
        const metrics=section(root,'Evolução nas sessões');
        const period=select(metrics,'Período',['7 dias','30 dias','90 dias']);
        const chart=add(metrics,'div');
        return {who,date,result,list,type,topic,errors,period,chart};
    }
    function paginate(parent,rows,render){
        parent.replaceChildren();
        add(parent,'p',rows.length+(rows.length===1?' registro':' registros'));
        let i=0;
        function more(){
            for(const row of rows.slice(i,i+10))render(row);
            i+=10;
            if(i<rows.length){
                const button=add(parent,'button','Ver mais');
                button.onclick=()=>{button.remove();more();};
            }
        }
        more();
    }
    function graph(root,days,answers){
        root.replaceChildren();
        const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-days+1);
        const rows=answers.filter(a=>a.at>=+start);
        const activeDays=new Set(rows.map(a=>day(a.at))).size;
        add(root,'p',activeDays+(activeDays===1?' dia':' dias')+' de prática · '+rows.length+(rows.length===1?' resposta':' respostas')+' no histórico local (até 365 sessões encerradas e a atual).');
        if(rows.length<10)add(root,'strong','Amostra pequena. Evite concluir que houve progresso ou queda.');
        function bar(label,set,test){
            const count=set.filter(test).length;
            const field=add(root,'label',label+' · '+(set.length?count+'/'+set.length+' ('+Math.round(100*count/set.length)+'%)':'sem dados'));
            if(set.length){
                const meter=add(field,'progress');meter.max=set.length;meter.value=count;
                meter.setAttribute('aria-label',label);
            }
        }
        bar('Acertos',rows,a=>a.ok);
        bar('Retenção · revisões no prazo ou depois, sem dica',rows.filter(a=>a.review&&!a.assisted&&a.previous?.ok),a=>a.ok);
        bar('Recuperação · após erro na missão',rows.filter(a=>a.previous&&!a.previous.ok),a=>a.ok&&!a.assisted);
        for(const level of [1,2,3])bar('Acertos com confiança '+confidence[level],rows.filter(a=>a.confidence===level),a=>a.ok);
        try{
            const projects=JSON.parse(localStorage.getItem('universal-ai.colecao.v1'))?.projects||[];
            const count=projects.filter(p=>p.history.some(v=>new Date(v.at)>=start)).length;
            add(root,'p',count+(count===1?' projeto':' projetos')+' com versão salva no período.');
        }catch{add(root,'p','Coleção indisponível.');}
    }
    let ui;
    window.sessionCenter=(data,start)=>{
        const root=document.getElementById('central');
        if(!root)return;
        ui??=setup(root);
        const {who,date,result,list,type,topic,errors,period,chart}=ui;
        const history=data.history.filter(s=>s.answers.length);
        const answers=[...history,...(data.active?[data.active]:[])].flatMap(s=>s.answers.map((a,i)=>({...a,x:s.plan[i]}))).sort((a,b)=>a.at-b.at);
        const last=new Map(),misses=new Map();
        for(const a of answers){
            const n=a.x.n;
            a.previous=last.get(n);last.set(n,a);
            if(!a.ok)misses.set(n,(misses.get(n)||0)+1);
        }
        const recovered=new Set();
        for(const a of answers.reverse()){
            if(a.ok&&!a.assisted&&a.value!==undefined)recovered.add(a.x.n);
            a.fixed=recovered.has(a.x.n);
        }
        function repeat(box,plan){
            if(!data.active)start(box,plan.map(x=>({id:'missao-'+x.n,advanced:x.hard})),'Praticar com novas questões →');
            else add(box,'p','Encerre a sessão em andamento para começar outra.');
        }
        function sessionsList(){
            paginate(list,history.filter(s=>{
                const done=s.plan.length===s.answers.length,wrong=s.answers.some(a=>!a.ok);
                return (!+who.value||s.plan.some(x=>profile(x.n)===+who.value-1))&&(!date.value||day(s.end)===date.value)&&[true,done,!done,wrong,!wrong][result.value];
            }),s=>{
                const box=section(list,time(s.end)+' · '+(s.answers.length===s.plan.length?'Concluída':'Interrompida')+' · '+s.answers.filter(a=>a.ok).length+'/'+s.answers.length+' acertos');
                add(box,'p',s.plan.length*5+' min previstos · '+({recover:'Recuperar',retain:'Consolidar',explore:'Explorar'}[s.mode]||'Objetivo anterior indisponível'));
                s.answers.forEach((a,i)=>detail(box,s.plan[i],a));
                repeat(box,s.plan);
            });
        }
        function mistakes(){
            paginate(errors,answers.filter(a=>!a.ok&&(!+topic.value||practice.missions[a.x.n][1]===+topic.value-1)&&
                [true,misses.get(a.x.n)>1,a.confidence===3,!a.fixed,a.fixed][type.value]),a=>{
                const box=section(errors,practice.missions[a.x.n][0]+' · '+(a.fixed?'Recuperado':'A recuperar')+' · '+time(a.at));
                detail(box,a.x,a);
                add(box,'a','Rever fundamento →').href='catalogo.html#'+skill(a.x.n)[4][0];
                repeat(box,[a.x]);
            });
        }
        who.onchange=date.onchange=result.onchange=sessionsList;
        topic.onchange=type.onchange=mistakes;
        period.onchange=()=>graph(chart,parseInt(period.selectedOptions[0].text),answers);
        sessionsList();mistakes();period.onchange();
    };
    const cases=[
        ['Revisar um comunicado','O relatório registra 80 inscritos e 52 presenças. A IA escreveu “80 participantes”. A lista contém telefones.',
            [2,'Qual número publicar?','80 participantes','52 presentes',1,'Inscrição não comprova presença. Cite a folha de presença.'],
            [0,'Como documentar o número escolhido?','Publicar só o total e a referência','Anexar a lista com telefones',0,'O total e a origem bastam para conferir o dado.']],
        ['Corrigir o limite de pedidos','O contrato aceita de 1 a 10 itens. A IA sugeriu n > 0 && n < 10.',
            [3,'Qual condição usar?','n > 0 && n <= 10','n >= 0 && n <= 10',0,'Zero está fora do intervalo.'],
            [3,'Como testar a correção?','Validar 2 e 8','Rejeitar 0 e 11, aceitar 1 e 10',1,'Teste os dois extremos e os vizinhos inválidos.']],
        ['Selecionar um classificador','Na validação, A teve 8 falsos positivos e 1 falso negativo. B teve 2 e 3. Cada erro custa respectivamente 1 e 5 pontos.',
            [5,'Qual modelo minimiza o custo?','Modelo B','Modelo A',1,'A custa 13 pontos e B custa 17.'],
            [5,'O mesmo cliente aparece no treino e na validação. Como confirmar a escolha para clientes novos?','Separar por cliente e recalcular','Publicar a pontuação original',0,'A sobreposição pode inflar o desempenho. Reavalie ambos sem vazamento.']],
        ['Automatizar reembolsos','O piloto economiza R$ 900 por mês e custa R$ 600 no mesmo período. A política exige aprovação humana acima de R$ 500.',
            [4,'Qual é o ROI mensal?','50%','150%',0,'Divida o benefício líquido de R$ 300 pelo custo de R$ 600.'],
            [4,'Como tratar um pedido de R$ 550 no piloto?','Liberar automaticamente','Encaminhar para aprovação humana',1,'O retorno positivo não altera o limite de autonomia.']]
    ];
    cases.forEach(([title,context,...steps],i)=>{
        const box=section(document.getElementById('decisoes'),profiles[i]+' · '+title);
        add(box,'p',context);
        const area=add(box,'div');
        function show(index,notes){
            area.replaceChildren();
            if(index===steps.length){
                add(area,'p',notes.join(' · '));
                const link=add(area,'a','Levar ao portfólio →');
                link.href='#portfolio';link.dataset.import='decisao';
                link.onclick=e=>{
                    if(!window.importDemo([title,'',context,notes.join('\n'),'Simulação · justifique cada decisão','Universal AI · '+profiles[i]]))e.preventDefault();
                };
                add(area,'button','Refazer').onclick=()=>show(0,[]);
                return;
            }
            const [k,q,a,b,correct,why]=steps[index];
            if(index)add(area,'p',notes[0]);
            add(area,'strong',(index+1)+'/2 · '+q);
            const controls=add(area,'div');
            const feedback=add(area,'p');feedback.setAttribute('role','status');
            [a,b].forEach((option,j)=>{
                add(controls,'button',option).onclick=()=>{
                    const verdict=j===correct?'Correto':'Rever';
                    feedback.textContent=learningSkills[k][0]+' · '+verdict+'. '+why;
                    for(const button of controls.children)button.disabled=true;
                    const next=add(area,'button',index?'Ver síntese':'Próxima decisão');
                    next.onclick=()=>show(index+1,[...notes,q+' '+option+' — '+feedback.textContent]);
                    next.focus();
                };
            });
        }
        show(0,[]);
    });
})();
