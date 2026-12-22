// Exemplo resolvido, etapa guiada, tentativa independente e transferência.
(()=>{
    const examples=[
        ['De 12 notícias, 9 têm fonte. Faltam 3.','Subtraia as referências conferidas do total.','De 17 notícias, 11 têm fonte. Complete 17 − 11.',6,'citações têm origem rastreável em um total de','Quantas faltam conferir?',0],
        ['Em 20 nomes, 14 foram ocultados. Restam 6.','Verifique o que ainda permite identificar pessoas.','De 18 nomes, 13 foram ocultados. Restam quantos?',5,'nomes foram ocultados de um total de','Quantos ainda estão visíveis?',2],
        ['Uma fila recebe 50 pedidos e processa 38. Acumula 12.','Compare entrada e saída no mesmo intervalo.','Em um minuto chegaram 26 pedidos e saíram 19. Qual o saldo?',7,'tarefas foram processadas de um total de','Quantas ficaram na fila?',5],
        ['De 100 chamadas, 8 falharam. A taxa é 8%.','Divida as falhas pelo total e multiplique por 100.','Em 200 chamadas, 18 falharam. Qual a taxa em %?',9,'requisições falharam de um total de','Qual a taxa de erro em %?',6],
        ['Previsão de 80% e frequência de 70% dão 10 pontos de diferença.','Compare taxas em pontos percentuais.','Previsão de 75%, frequência de 68%. Qual a distância em pontos?',7,'eventos a cada 100 foram observados. O modelo previa, por 100,','Qual a distância em pontos percentuais?',8],
        ['Uma falha custa 3. Cinco falhas custam 15.','Multiplique cada contagem pelo custo unitário.','Se cada falha custa 4, quanto custam 6?',24,'falhas ocorreram. O custo de cada uma é','Qual o custo total?',10],
        ['Mensalidade de 20 mais implantação de 50 custam 290 no primeiro ano.','Some a taxa única a doze mensalidades.','Mensalidade de 10 e instalação de 20. Qual o total anual?',140,'reais por mês mais uma taxa única em reais de','Quanto custa o primeiro ano?',12],
        ['De 30 casos, 8 precisam de revisão. Sobram 22 para automação.','Remova da fila automática toda revisão obrigatória.','Em 40 pedidos, 14 são exceções. Quantos automatizar?',26,'casos exigem revisão em um total de','Quantos podem seguir automaticamente?',13]
    ];
    const add=(p,t,s='')=>{const e=document.createElement(t);e.textContent=s;p.append(e);return e;};
    examples.forEach(([example,rule,q,a,context,question,target],i)=>{
        const id='oficina-'+i,root=document.getElementById(id);
        const draft=progress21.draft(id,root);
        let second=false,round=draft.saved?.round??((practice.snapshot().records[id]?.attempts?.at(-1)?.variant??-1)+1);
        function ask(label,answer,then){
            const field=add(add(root,'label',label),'input');
            field.type='number';field.inputMode='numeric';
            if(draft.saved?.second===second&&draft.saved.round===round)field.value=draft.saved.value;
            field.oninput=()=>draft.save({second,round,value:field.value});
            const btn=add(root,'button','Conferir resposta');
            const feedback=add(root,'p');feedback.setAttribute('role','status');
            btn.onclick=()=>{
                if(field.value===''){field.focus();return;}
                const ok=field.valueAsNumber===answer;
                feedback.textContent=ok?'Correto. Continue.':'Reveja o cálculo. '+rule;
                if(then(ok,feedback)){btn.disabled=field.disabled=true;}
            };
            return field;
        }
        add(root,'p','1 · Observe — '+example);
        add(root,'p','2 · Entenda — '+rule);
        const first=ask('3 · Complete — '+q,a,ok=>{
            if(!ok)return false;
            second=true;
            if(!draft.saved?.second&&!draft.save({second,round,value:''}))return false;
            function attempt(){
                const r=round;
                const n=3+(r*7+i)%15;
                const x=i===3?2*n:n,y=i===3?200:35+r%9;
                const expected=[y-x,y-x,y-x,n,y-x,x*y,12*x+y,y-x][i];
                const applied=ask('4 · Aplique — '+x+' '+context+' '+y+'. '+question,expected,(right,feedback)=>{
                    if(!draft.save(null))return false;
                    practice.record(id,right,true,'assistido',r,0,'Oficina guiada',right?'':'Cálculo');
                    if(!right){
                        feedback.textContent+=' Resultado esperado · '+expected+'.';
                        const retry=add(root,'button','Praticar outro exemplo');
                        retry.onclick=()=>{retry.remove();round++;draft.save({second,round,value:''});attempt();};
                    }else{
                        add(root,'p','Prática guiada com exemplo. Para demonstrar autonomia, resolva o próximo cenário sem consultar a dica.');
                        const link=add(root,'a','5 · Transferir para outro cenário →');
                        link.href='#avancado-'+target;link.focus();
                        add(root,'p','6 · Consolide — volte à fila de revisões na data indicada.');
                        add(root,'a','Consultar revisões').href='aprendizado.html#revisoes';
                    }
                    return true;
                });
                if(root.open&&!draft.saved?.second)applied.focus();
            }
            attempt();return true;
        });
        if(draft.saved?.second){
            first.value=a;
            root.querySelector('button').click();
        }
    });
})();
