window.drawRadar=(()=>{
    const root=document.getElementById('radar-panel');
    const period=document.getElementById('radar-days');
    const key='universal-ai.evolucao.v1';
    const labels=['A começar','Explorando','Praticando','Demonstrando','Aplicando','Consolidando'];
    const advice=['Faça sua primeira atividade','Pratique até acertar','Demonstre em uma questão inédita','Documente um projeto','Acerte uma revisão agendada','Mantenha as revisões em dia'];
    function add(parent,tag,text){
        const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
    }
    function graph(items){
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','-130 -130 260 260');svg.setAttribute('aria-hidden','true');
        root.append(svg);
        function shape(tag,props){
            const node=document.createElementNS(svg.namespaceURI,tag);
            for(const [k,v] of Object.entries(props))node.setAttribute(k,v);
            svg.append(node);return node;
        }
        function point(i,r){return [Math.sin(i*Math.PI/3)*r,-Math.cos(i*Math.PI/3)*r];}
        for(let r=1;r<=5;r++)shape('polygon',{points:items.map((_,i)=>point(i,r*20)).join(' '),stroke:'currentColor',opacity:0.25,fill:'none'});
        items.forEach((_,i)=>{
            const [x,y]=point(i,116);
            shape('text',{x,y:y+5,'text-anchor':'middle',fill:'currentColor'}).textContent=i+1;
        });
        shape('polygon',{points:items.map(({level},i)=>point(i,level*20)).join(' '),fill:'#c69643','fill-opacity':0.4,stroke:'currentColor','stroke-width':2});
        items.forEach(({level},i)=>{
            const [cx,cy]=point(i,level*20);shape('circle',{cx,cy,r:3,fill:'currentColor'});
        });
    }
    return function draw(items){
        let state={};
        try{state=JSON.parse(localStorage.getItem(key))||{};}catch{}
        const log=state.log||[],confidence=state.confidence||{};
        const now=Date.now(),levels=items.map(v=>v.level);
        function save(){
            try{localStorage.setItem(key,JSON.stringify({log:log.slice(-365),confidence}));}
            catch{add(root,'p','Sem espaço para salvar a evolução.');}
        }
        root.replaceChildren();
        if((log.length||levels.some(Boolean))&&String(log.at(-1)?.levels)!==String(levels)){
            log.push({at:now,levels});save();
        }
        const since=now-Number(period.value)*86400000;
        const prior=log.filter(v=>v.at<=since).at(-1)||log[0];
        add(root,'p','Níveis atuais de 0 a 5. As taxas usam as tentativas disponíveis no período, até 30 por desafio. A confiança é sua estimativa atual.');
        graph(items);
        items.forEach(({name,status,history,level},i)=>{
            const rows=history.filter(a=>a.at>=since);
            const correct=rows.filter(a=>a.ok).length;
            const box=add(root,'article','');
            add(box,'strong',(i+1)+'. '+name+' · '+status+' ('+level+'/5)');
            if(prior)add(box,'p','Em '+new Date(prior.at).toLocaleDateString('pt-BR')+' · '+labels[prior.levels[i]]+' → '+status);
            const label=add(box,'label','Confiança em acertar');
            const input=add(label,'select','');
            input.add(new Option('Não informada',''));
            for(let n=0;n<=100;n+=10)input.add(new Option(n+'%',n));
            input.value=confidence[i]??'';
            const summary=add(box,'p','');
            function compare(){
                const rate=Math.round(100*correct/rows.length);
                summary.textContent=rows.length?correct+' de '+rows.length+' respostas corretas ('+rate+'%)'+(input.value!==''?' · diferença absoluta de '+Math.abs(+input.value-rate)+' pontos percentuais.':''):'Sem tentativas no período.';
            }
            input.onchange=()=>{confidence[i]=input.value;save();compare();};compare();
            const declared=rows.filter(a=>a.confidence>0);
            if(declared.length){
                const high=declared.filter(a=>a.confidence===3&&!a.ok).length;
                const low=declared.filter(a=>a.confidence===1&&a.ok).length;
                add(box,'p','Antes de responder · '+declared.length+' registros. Erros com confiança alta · '+high+'. Acertos com confiança baixa · '+low+'.');
            }
            const errors=new Map();
            for(const row of rows)if(!row.ok){const key=row.title+(row.format?' · '+row.format:'');errors.set(key,(errors.get(key)||0)+1);}
            for(const [title,n] of [...errors].sort((a,b)=>b[1]-a[1]).slice(0,2))add(box,'p','Rever · '+title+' ('+n+'×)');
            const mission=practice.missions.findIndex(m=>m[1]===i);
            add(box,'a',advice[level]+' →').href=level===3?'portfolio.html':level>=4?'#revisoes':'praticar.html#missao-'+mission;
        });
        period.onchange=()=>draw(items);
    };
})();
