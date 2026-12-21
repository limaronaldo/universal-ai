// Cada caso tem uma chave própria. Exportações incluem apenas o relato escolhido.
(()=>{
    const root=document.getElementById(document.currentScript.dataset.target);
    const profiles=['Usuário','Desenvolvedor','Expert','Business'];
    const cases=[
        ['Preparar uma reunião','Entregue uma pauta para decidir se a campanha continua.','Ata · 120 contatos, 18 vendas. Assistente · conversão de 20%. Orçamento pendente.','Separe fatos, cálculo e perguntas para a direção.','18/120 = 15%. Corrija o resumo e confirme o orçamento antes da decisão.'],
        ['Conciliar documentos','Produza um relatório de inconsistências para compras.','Contrato assinado · entrega dia 12. E-mail posterior · dia 16. Ata automática · dia 14.','Compare autoria e autoridade. Indique a quem pedir confirmação.','Use dia 12 como referência contratual. Registre a divergência e solicite aditivo antes de mudar a data.'],
        ['Corrigir uma integração','Proponha correção e testes para um leitor de respostas de IA.','O cliente espera {"total":25}. Recebe {"total":"25 reais"}, null e {"total":0}.','Defina o contrato e o resultado esperado para cada entrada.','Valide objeto e número finito. Recuse texto e nulo, preserve zero. Teste os três casos e registre falhas sem dados pessoais.'],
        ['Construir um fluxo RAG','Desenhe a busca e a avaliação de respostas com fontes.','Política de 2024 · troca em 15 dias. Revisão de 2026 · 30 dias. Nenhuma menciona frete.','Defina filtro de versão, citação e duas perguntas de teste.','Recupere a versão vigente. Exija 30 dias com citação e abstenção sobre frete. Verifique ambos separadamente.'],
        ['Investigar degradação','Escreva um relatório experimental sobre queda na classificação.','Acurácia global de 92% para 80%. Tráfego móvel de 20% para 60%. Rótulos recentes incompletos.','Isole mudança de composição e desempenho por segmento.','Fixe uma janela com rótulos maduros e compare por dispositivo com pesos constantes. A correlação ainda não explica a queda.'],
        ['Otimizar inferência','Compare duas configurações e recomende um teste.','A · p95 de 240 ms, acurácia 94%. B · 145 ms, 92%. Metas · até 160 ms e pelo menos 93%.','Monte um benchmark com mesmo lote, equipamento e aquecimento.','Nenhuma atende às duas metas. Teste precisão mista e reporte dispersão em várias execuções.'],
        ['Automatizar atendimento','Desenhe um fluxo comercial com aprovação humana.','Pedido A · consulta de prazo. B · desconto de 18%. C · cancelamento. Descontos acima de 10% exigem gerente.','Indique responsável, condição de parada e registro.','Consulte o prazo na base. Suspenda B até aprovação e encaminhe C ao atendimento. Registre decisão e responsável.'],
        ['Decidir um investimento','Escreva uma recomendação de investimento para a diretoria.','Implantação de R$ 6 mil, operação de R$ 500/mês, economia estimada de R$ 1.500/mês.','Calcule ROI no primeiro ano e teste uma economia 50% menor.','Custo anual de R$ 12 mil. ROI de 50% no cenário base e −25% no adverso. Faça um piloto com limite de perda.']
    ];
    const projects=Object.values(guideSequence).filter(x=>x.slug);
    const add=(p,t,s='')=>{const n=document.createElement(t);n.textContent=s;p.append(n);return n;};
    const select=(p,label,items)=>{
        const s=add(add(p,'label',label),'select');
        items.forEach((x,i)=>s.add(new Option(x,i)));return s;
    };
    const key=i=>'universal-ai.case-'+(projects[i-8]?.slug||i)+'.v1';
    const read=i=>JSON.parse(localStorage.getItem(key(i))||'{}');
    const lab=root.id==='career-lab';
    add(root,'p','Dados locais neste navegador. Use exemplos fictícios e revise o conteúdo antes de compartilhá-lo.');
    const titles=cases.map(([name],i)=>profiles[i>>1]+' · '+name);
    if(!lab)titles.push(...projects.map(x=>'Projeto · '+x.projectTitle));
    const pick=select(root,lab?'Simulação':'Caso do portfólio',titles);
    const view=add(root,'div');
    const labels=[
        ['Contexto e objetivo','Context and goal'],['Restrições','Constraints'],['Estratégia e ferramentas','Strategy and tools'],
        ['Entrega e participação da IA','Deliverable and AI contribution'],['Revisão humana','Human review'],
        ['Resultados e limitações','Results and limitations'],['Evidência e reprodução','Evidence and reproduction'],['Aprendizados','Lessons learned']
    ];
    const criteria=[['Compreensão',15,'objetivo e restrições'],['Solução',25,'decisão e alternativa descartada'],['Validação',20,'teste e resultado observado'],['Uso responsável',15,'risco e controle humano'],['Comunicação',15,'conclusão para o público escolhido'],['Reprodução',10,'dados e passos repetíveis']];
    let pending=false,index=0;
    function draw(){
        index=pick.selectedIndex;
        const i=index,sim=cases[i],project=projects[i-8];
        view.replaceChildren();
        let record={},blocked=false;
        try{record=read(i);}catch{blocked=true;}
        const fields={...record.fields};
        const input=(p,label,k)=>{
            const n=add(add(p,'label',label),'textarea');
            n.maxLength=4000;n.rows=3;n.value=fields[k]||'';
            n.oninput=()=>{fields[k]=n.value;save(false);};return n;
        };
        add(view,'h3','1 · Briefing');
        add(view,'p',sim?sim[1]:project.projectTitle);
        if(project)add(view,'a','Consultar o roteiro e a referência').href='projetos/'+project.slug+'/#roteiro';
        add(view,'h3','2 · Dados');
        add(view,'p',sim?'Cenário simulado · '+sim[2]:'Registre a origem dos dados no contexto. Identifique explicitamente resultados simulados.');
        const origin=select(view,'Natureza do caso',sim?['Simulado']:['Simulado','Real']);
        origin.selectedIndex=sim?0:Number(fields.real==='1');
        origin.onchange=()=>{fields.real=origin.value;save(false);};
        add(view,'h3','3 · Estratégia');
        add(view,'p',sim?sim[3]:'Use o roteiro para justificar uma escolha e explicar como vai testá-la.');
        const nodes=labels.map(([name],j)=>{
            if(j===3)add(view,'h3','4 · Entrega');
            return input(view,name,j);
        });
        add(view,'h3','5 · Compare e avalie');
        const ref=add(view,'details');add(ref,'summary','Consultar referência');
        add(ref,'p',sim?sim[4]:'Compare sua entrega com os critérios do roteiro. Verifique se outra pessoa consegue repetir o resultado.');
        input(view,'O que mudou após a comparação?','comparison');
        input(view,'Feedback externo, se houver','feedback');
        add(view,'p','Autoavaliação · 0 ausente, 1 mencionado, 2 explicado, 3 demonstrado com evidência.');
        const scores=criteria.map(([name,w,desc],j)=>{
            const s=select(view,name+' · '+w+'% · '+desc,['0','1','2','3']);
            s.value=fields['s'+j]||'0';
            s.onchange=()=>{fields['s'+j]=s.value;save(false);};return s;
        });
        const score=add(view,'p');
        add(view,'h3','6 · Registre a evidência');
        const status=add(view,'p');status.setAttribute('role','status');
        const register=add(view,'button','Registrar no portfólio');
        register.onclick=()=>save(true);
        function update(){
            const filled=nodes.filter(n=>n.value.trim()).length;
            score.textContent='Autoavaliação · '+Math.round(scores.reduce((n,s,j)=>n+s.selectedIndex*criteria[j][1],0)/3)+'/100. Conferência automática de preenchimento · '+filled+'/8 campos. A qualidade depende de revisão humana.';
            register.disabled=filled!==8||blocked;
        }
        function save(published){
            pending=true;update();
            try{
                if(blocked||read(i).rev!==record.rev)throw Error();
                const next={fields,at:Date.now(),rev:crypto.randomUUID(),published,title:titles[i]};
                localStorage.setItem(key(i),JSON.stringify(next));
                record=next;pending=false;
                pick.options[i].textContent=titles[i]+(published?' · registrado':' · rascunho');
                status.textContent=published?'Registrado no portfólio local.':'Rascunho salvo. Registre novamente após editar.';
            }catch{status.textContent='Não foi possível salvar ou outra aba alterou o caso. Exporte a sua cópia antes de recarregar.';}
        }
        update();
        status.textContent=blocked?'Armazenamento indisponível. Exporte antes de sair.':record.published?'Registrado no portfólio local.':'Preencha os oito campos da entrega para registrar.';
        const lang=select(view,'Idioma dos títulos · o texto escrito é preservado',['Português','English']);
        function report(short){
            const en=lang.selectedIndex;
            const type=origin.selectedIndex?(en?'Real':'Real'):(en?'Simulation':'Simulação');
            return ['# '+type+' · '+titles[i],...labels.flatMap((pair,j)=>short&&![0,3,5,6].includes(j)?[]:['## '+pair[en],nodes[j].value.trim().slice(0,short?240:4000)])].join('\n\n');
        }
        function documentFor(short){
            const doc=document.implementation.createHTMLDocument(titles[i]);
            doc.documentElement.lang=lang.selectedIndex?'en':'pt-BR';
            const meta=add(doc.head,'meta');meta.charset='utf-8';
            add(doc.head,'style','body{font:16px/1.5 system-ui;color:#102844;max-width:46rem;margin:4% auto;padding:1rem;overflow-wrap:anywhere}h2{font-size:1.1em}p{white-space:pre-wrap}@media print{body{font-size:10pt}}');
            for(const line of report(short).split('\n\n'))add(doc.body,line.startsWith('## ')?'h2':line.startsWith('# ')?'h1':'p',line.replace(/^##? /,''));
            return '<!doctype html>'+doc.documentElement.outerHTML;
        }
        for(const [label,file,make] of [['HTML','caso.html',()=>documentFor(false)],['README GitHub','README.md',()=>report(false)],['Resumo LinkedIn','linkedin.txt',()=>report(true).replace(/^#+ /gm,'')],['Resumo executivo','resumo.html',()=>documentFor(true)]]){
            add(view,'button',label).onclick=()=>{
                const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([make()],{type:'text/plain;charset=utf-8'}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
            };
        }
        add(view,'button','Imprimir ou salvar PDF').onclick=()=>{
            const w=window.open('','_blank');
            if(w){w.document.write(documentFor(false));w.document.close();w.print();}
            else status.textContent='Permita a janela de impressão ou abra o HTML exportado.';
        };
        add(view,'a',lab?'Ver estudos de caso no perfil':'Abrir Career Lab').href=lab?'portfolio.html#estudos-de-caso':'praticar.html#career-lab';
    }
    for(const [i,opt] of [...pick.options].entries()){
        try{const r=read(i);if(r.rev){opt.textContent+=r.published?' · registrado':' · rascunho';if(r.at>(read(pick.selectedIndex).at||0))pick.selectedIndex=i;}}catch{}
    }
    const target=guideSequence[new URLSearchParams(location.search).get('caso')];
    if(!lab&&target?.slug)pick.selectedIndex=8+projects.indexOf(target);
    pick.onchange=()=>{if(pending){pick.selectedIndex=index;return;}draw();};
    window.addEventListener('beforeunload',e=>{if(pending)e.preventDefault();});
    draw();
})();
