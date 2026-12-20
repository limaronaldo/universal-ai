// Preserva as oito variantes originais e gera novos lotes com valores válidos.
window.scenarios=(i,n)=>{
    const x=n+2;
    const extra=Math.floor(n/8);
    if(extra && i===0) return ['De '+(4*x+10)+' inscrições, '+x+' foram canceladas e '+(3*x)+' pessoas compareceram. Quantas presenças divulgar?',3*x];
    if(extra && i===2) return ['A cobra R$ '+(100+x)+' e frete de R$ 20. B cobra R$ '+(130+2*x)+' com entrega. Qual a economia da opção A?',10+x];
    if(extra && i===8) return ['Em uma amostra de '+(100*x)+' acessos, o uso de celular passou de '+(x%25)+'% para '+(50+x%40)+'%. Qual o aumento em pontos percentuais?',50+x%40-x%25];
    return [
        ['De '+(60+x)+' inscrições, '+x+' foram canceladas e '+(3*x)+' pessoas compareceram. Quantas presenças divulgar?',3*x],
        ['Uma planilha tem '+x+' nomes e '+(x+2)+' números de telefone, todos diferentes. Quantos valores pessoais remover?',2*x+2],
        ['A cobra R$ '+(100+x)+' e frete de R$ 20. B cobra R$ 150 com entrega. Qual a economia da opção A?',30-x],
        ['O sistema exige quantidade maior que '+x+', mas aceita também a igualdade. Que valor revela o erro?',x],
        ['Há '+(25*x+7)+' registros. A API aceita 25 por chamada. Quantas chamadas fazer?',x+1],
        ['São aceitos valores inteiros de 1 a '+x+'. Quantos valores da sequência de 0 a '+(2*x)+' inclusive devem ser recusados?',x+1],
        ['De '+(6*x)+' casos de teste, '+x+' também estão no treino. Quantos casos independentes restam?',5*x],
        ['Cada falso alarme custa 4 e cada falha perdida custa 7. Quanto custam '+x+' alarmes falsos e duas falhas perdidas?',4*x+14],
        ['O uso passou de '+x+'% para '+(3*x)+'%. Qual a diferença em pontos percentuais?',2*x],
        ['Quantas horas são liberadas automatizando '+(x*12)+' tarefas de 5 minutos?',x],
        ['Plano A cobra R$ 50 mais R$ 5 por uso. Plano B cobra R$ '+(50+5*x)+' fixos. Em quantos usos empatam?',x],
        ['Cada pedido acima de R$ 100 exige revisão. Há um pedido para cada valor inteiro de R$ 100 até R$ '+(100+x)+'. Quantos revisar?',x]
    ][i];
};
window.challengeMode=(group,i,examples,refresh)=>{
    const label=document.createElement('label');
    label.textContent='Modo de estudo';
    const mode=document.createElement('select');
    ['Aprender','Praticar','Demonstrar'].forEach((t,j)=>mode.add(new Option(t,j)));
    mode.value='1';
    label.append(mode);
    const hint=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent='Dica';
    const worked=document.createElement('details');
    const next=document.createElement('summary');
    next.textContent='Ver um exemplo resolvido';
    worked.append(next,examples[1][0]+' Resposta · '+examples[1][1]+'.');
    hint.append(summary,examples[2],worked);
    const explanation=document.createElement('p');
    group.append(label,explanation,hint);
    mode.onchange=()=>{
        hint.hidden=mode.value==='2';
        hint.open=worked.open=mode.value==='0';
        explanation.textContent=['Veja o exemplo e teste sem pontuação.','Tente primeiro. Abra as dicas se precisar.','Novo cenário, sem dicas. Use uma variante inédita. Vale a primeira resposta, com intervalo de 24 horas entre demonstrações desta missão.'][mode.selectedIndex];
        refresh(mode.selectedIndex);
    };
    explanation.textContent='Tente primeiro. Abra as dicas se precisar.';
    return mode;
};

// Quatro oficinas de decisão com devolutiva independente do passaporte.
(()=>{
    const root=document.getElementById('oficinas');
    root.hidden=false;
    function add(p,t,s){
        const el=document.createElement(t);
        el.textContent=s;p.append(el);return el;
    }
    function select(p,title,options){
        const field=add(add(p,'label',title),'select','');
        field.add(new Option('Escolha…',''));
        options.forEach((v,i)=>field.add(new Option(v,i)));
        field.required=true;
        return field;
    }
    function workshop(title,task,build){
        const d=add(root,'details','');
        add(d,'summary',title);
        const f=add(d,'form','');
        add(f,'p',task);
        const check=build(f);
        add(f,'button','Conferir decisão');
        const result=add(f,'p','');result.setAttribute('role','status');
        f.onsubmit=e=>{e.preventDefault();result.textContent=check();};
    }
    workshop('Escolher e justificar','A fonte diz que 40 de 50 pessoas responderam. Qual frase publicar?',f=>{
        const choice=select(f,'Afirmação',['80% aprovaram','80% responderam','Todos responderam']);
        const why=add(add(f,'label','Justifique com os dados da fonte'),'textarea','');
        why.required=true;
        return ()=>choice.value!=='1'?'A pesquisa não informa aprovação. Confira o verbo.':
            /40/.test(why.value)&&/50/.test(why.value)?'Correto. A taxa de resposta foi 40 ÷ 50.':'Cite a quantidade de respostas e o total consultado.';
    });
    workshop('Ordenar etapas','Ordene uma correção de código orientada por testes.',f=>{
        const picks=['Primeiro','Depois','Por último'].map(t=>select(f,t,['Corrigir o código','Rodar a suíte completa','Reproduzir o erro em teste']));
        return ()=>picks.map(p=>p.value).join('')==='201'?'Correto. O teste reproduz a falha antes da correção.':'Comece reproduzindo a falha e termine verificando regressões.';
    });
    workshop('Classificar resultados','O modelo prevê fraude. Classifique as decisões.',f=>{
        const picks=['Bloqueou uma compra legítima','Liberou uma fraude','Bloqueou uma fraude'].map(t=>select(f,t,['Verdadeiro positivo','Falso positivo','Falso negativo']));
        return ()=>picks.map(p=>p.value).join('')==='120'?'Correto. O bloqueio é a previsão positiva.':'Compare o bloqueio previsto com a fraude observada.';
    });
    workshop('Simular custo','Encontre o menor volume mensal que cubra R$ 300 de custo fixo com economia de R$ 4 por tarefa.',f=>{
        const input=add(add(f,'label','Tarefas mensais'),'input','');
        input.type='range';input.max=150;input.value=50;
        const out=add(f,'output','');
        input.oninput=()=>out.textContent=input.value+' tarefas · saldo de R$ '+(4*input.value-300);
        input.oninput();
        return ()=>+input.value===75?'Correto. O saldo é zero.':+input.value>75?'Reduza o volume até o ponto de equilíbrio.':'A economia ainda não cobre o custo.';
    });
})();

// Problemas reservados à demonstração. Os dados dependem do número da exposição.
window.independentProblem=(i,n)=>{
    const x=n+4;
    return [
        [`A lista tem ${x+21} inscrições, 7 ausências e 3 inscrições canceladas, sem sobreposição. Quantas presenças confirmar?`,x+11],
        [`Cada uma das ${x} fichas traz telefone e nome. Três telefones já foram apagados. Quantos campos pessoais restam para remover?`,2*x-3],
        [`O orçamento é de R$ ${x+110}. Um serviço custa R$ 90 e a entrega R$ 12. Quanto sobra?`,x+8],
        [`O limite é de ${x} pedidos inclusive. Um teste permite um pedido extra. Qual o menor inteiro aceito indevidamente?`,x+1],
        [`A primeira chamada já trouxe 20 dos ${20*x+3} itens. Cada chamada traz até 20. Quantas chamadas adicionais faltam?`,x],
        [`De 0 a ${3*x}, inclusive, só são válidos os inteiros de ${x} a ${2*x}. Quantos são válidos?`,x+1],
        [`Um teste tem ${4*x} registros. Há ${x} duplicatas do treino e mais 2 registros inválidos distintos. Quantos usar?`,3*x-2],
        [`Cada falha perdida custa 9 e cada falso alerta, 2. Com três perdas e ${x} alertas falsos, qual o custo?`,27+2*x],
        [`Em ${100*x} previsões, o erro caiu de ${40+x%45}% para 10%. Qual a queda em pontos percentuais?`,30+x%45],
        [`A equipe automatizou ${20*x} tarefas de 3 minutos e gastou 60 minutos revisando os resultados. Quantas horas líquidas poupou?`,x-1],
        [`O custo fixo mensal é R$ ${6*x}. Cada execução poupa R$ 8 e custa R$ 2. Quantas execuções cobrem o custo fixo?`,x],
        [`Em ${x+10} pedidos, 7 estão abaixo do limite e 2 exatamente no limite. Só os que excedem exigem revisão. Quantos revisar?`,x+1]
    ][i];
};

// Cada missão combina um cálculo, uma interpretação, um diagnóstico e uma decisão em contexto.
window.missionProblem=(i,n,advanced)=>{
    const kind=n%8,round=Math.floor(n/8);
    const x=round*2+4+Number(advanced);
    const [prompt,value]=independentProblem(i,x-4);
    const math=[
        (x+21)+' − 7 − 3', '2 × '+x+' − 3',(x+110)+' − 90 − 12',x+' + 1',
        'Arredonde ('+(20*x+3)+' − 20) / 20 para cima', (2*x)+' − '+x+' + 1',
        (4*x)+' − '+x+' − 2','3 × 9 + '+x+' × 2',(40+x%45)+' − 10',
        (20*x)+' × 3 / 60 − 1',(6*x)+' / (8 − 2)',(x+10)+' − 7 − 2'
    ][i]+' = '+value+'.';
    if(kind===0)return [prompt,value,math,'Cálculo'];
    // A segunda situação exige transferir o critério, sem reutilizar o enunciado.
    const alternative=[
        ['Um curso registra matrículas, mas não registra conclusões.','Relatar só matrículas','Anunciar o mesmo total de formados','O registro de matrícula não prova conclusão.'],
        ['Uma planilha sem nomes mantém endereços de e-mail pessoais.','Retirar os e-mails antes de divulgar','Divulgar após remover a coluna de nomes','O endereço pode revelar a identidade.'],
        ['Uma assinatura anual inclui suporte e outra cobra à parte pelo mesmo serviço.','Somar o suporte necessário em ambas','Comparar só a anuidade','O custo comparável inclui o mesmo serviço.'],
        ['O desconto vale a partir de 50 unidades.','Testar 49, 50 e 51 unidades','Testar apenas compras de 51 a 60','O valor 50 revela se a regra inclui a fronteira.'],
        ['Uma exportação de pedidos veio com um link para outro lote.','Seguir os links até terminar a exportação','Considerar o primeiro lote como o total','O link informa que há pedidos adicionais.'],
        ['Um campo de idade aceita somente anos inteiros e recebeu 3,5.','Rejeitar a fração','Aceitar porque está no intervalo de idades','O domínio exige um inteiro mesmo dentro do intervalo.'],
        ['Um paciente fez exames em várias datas. Queremos testar em pacientes inéditos.','Dividir os dados por paciente','Sortear os exames individualmente','Exames de uma pessoa em ambos os grupos contaminam a avaliação.'],
        ['Uma devolução indevida custa R$ 80 e uma revisão adicional custa R$ 4.','Calcular a perda financeira de cada regra','Escolher o menor número total de erros','O custo de uma devolução equivale ao de vinte revisões.'],
        ['A proporção de pedidos internacionais dobrou e o atraso médio aumentou.','Comparar atrasos por origem nos dois períodos','Atribuir o aumento à transportadora','A média varia também com a participação de cada origem.'],
        ['O relatório automático ainda exige corrigir as tabelas.','Descontar as correções da economia estimada','Usar apenas o tempo de geração','Corrigir tabelas faz parte do trabalho final.'],
        ['Uma plataforma cobra por página e outra vende pacotes mensais.','Comparar cenários de volume de páginas','Comparar só o primeiro pacote','O custo depende do consumo mensal.'],
        ['Duas faturas da mesma compra juntas ultrapassam a alçada por compra.','Pedir aprovação para a compra inteira','Aprovar cada fatura separadamente','O limite se aplica à soma da compra.']
    ][i];
    const [context,right,wrong,why]=round%2?alternative:[
        ['Uma ata menciona convites enviados, sem lista de presença.','Informar apenas convites','Tratar convites como presenças','Convites não comprovam presença.'],
        ['Uma descrição sem nome ainda inclui telefone.','Remover o telefone','Manter o texto como anônimo','O telefone ainda identifica uma pessoa.'],
        ['Duas cotações usam prazos e fretes diferentes.','Uniformizar prazo e incluir frete','Comparar apenas preços unitários','A comparação exige as mesmas condições.'],
        ['O contrato aceita o limite inclusive.','Testar o limite e seus vizinhos','Testar só valores centrais','Os valores de fronteira distinguem > de ≥.'],
        ['O servidor entregou uma página parcial com cursor para a próxima.','Seguir o cursor','Encerrar pela quantidade recebida','O cursor sinaliza outra página.'],
        ['Uma entrada de texto chegou ao validador de inteiros.','Verificar o tipo antes do intervalo','Aceitar qualquer valor não vazio','Preenchimento não garante tipo válido.'],
        ['O mesmo cliente aparece com duas contas.','Separar por cliente antes de treinar','Sortear linhas independentemente','Uma entidade nos dois grupos pode vazar informação.'],
        ['Perder uma falha custa dez vezes mais que um alarme falso.','Comparar custos ponderados','Usar apenas a acurácia','Erros têm impactos diferentes.'],
        ['A participação móvel subiu e o erro agregado mudou.','Comparar erros por dispositivo','Atribuir tudo ao modelo','A composição da amostra também afeta a média.'],
        ['A automação exige revisão humana.','Descontar o tempo de revisão','Contar todo tempo bruto como economia','A revisão consome parte do ganho.'],
        ['Há custo de implantação e cobrança por uso.','Simular volumes e custo total','Escolher a menor mensalidade','O volume pode inverter a escolha.'],
        ['Um pedido excede o limite de autonomia.','Pausar e pedir aprovação','Dividir automaticamente o valor','O controle vale para o pedido inteiro.']
    ][i];
    const type=['Cálculo','Interpretação','Diagnóstico','Decisão','Ordenação','Inconsistência','Justificativa','Informação ausente'][kind];
    const [before,after,missing]=[
        ['conferir a lista de presença','publicar o total','o registro de comparecimento'],
        ['localizar identificadores','compartilhar o texto revisado','o inventário de campos pessoais'],
        ['somar o frete','comparar o custo final','o valor da entrega'],
        ['registrar a regra de aceitação','executar o teste de fronteira','o limite contratual'],
        ['ler o cursor da resposta','montar a próxima requisição','a indicação de próxima página'],
        ['checar o tipo de dado','validar o intervalo numérico','o tipo aceito pela entrada'],
        ['agrupar os registros por entidade','dividir treino e teste','o identificador de entidade'],
        ['atribuir custos aos erros','calcular a perda ponderada','o custo de cada erro'],
        ['medir a taxa por dispositivo','comparar os segmentos','a distribuição por dispositivo'],
        ['medir o esforço de revisão','informar o ganho líquido','a duração da revisão'],
        ['estimar o volume de uso','calcular o valor mensal','a previsão de uso'],
        ['somar os pedidos vinculados','verificar a alçada','o teto de autorização']
    ][i];
    const [misconception,irrelevant]=[
        ['Uma inscrição já comprova participação efetiva','o número de convites enviados'],
        ['Basta remover o nome para anonimizar o cadastro','a quantidade de linhas do cadastro'],
        ['Os custos adicionais sempre se compensam no total','o preço anunciado sem frete'],
        ['Testar acima do limite também valida a igualdade','um valor típico aceito pelo sistema'],
        ['Um lote cheio confirma que a consulta terminou','o tamanho médio dos lotes anteriores'],
        ['Todo número positivo já satisfaz o tipo exigido','a média histórica dos valores'],
        ['Embaralhar linhas já impede repetir a mesma pessoa nos dois conjuntos','o número médio de registros por lote'],
        ['Um erro de cada tipo sempre tem o mesmo efeito no resultado','o total de previsões corretas'],
        ['Uma mudança na média prova piora em todos os grupos','apenas a taxa agregada de erros'],
        ['O tempo gasto na conferência fica fora do trabalho da equipe','o número de licenças disponíveis'],
        ['O plano com a menor tarifa fixa custa menos em qualquer volume','o gasto inicial de configuração isolado'],
        ['Fracionar a compra reduz o risco que motivou o limite','o valor médio dos pedidos aprovados']
    ][i];
    const batch=(x+1)*3;
    const scope=['Na auditoria','No teste piloto','Na revisão mensal','Na entrega ao cliente'][round%4]+' de '+batch+' registros, ';

    const flip=(round+i+kind)%2;
    let question,good,bad,explanation;
    if(kind===1){
        question=prompt+' Qual resultado está de acordo com a regra?';
        good=value;bad=value+(advanced?1:2);explanation=math;
    }else if(kind===2){
        question=scope+'encontrou-se este caso. '+context+' A equipe decidiu “'+(flip?right:wrong)+'”. Como avaliar essa escolha?';
        good=flip?'Manter a decisão':'Corrigir a decisão';bad=flip?'Corrigir a decisão':'Manter a decisão';explanation=why;
    }else if(kind===3){
        question=scope+'a equipe precisa agir. '+context+' Qual decisão tomar?';
        good=right;bad=wrong;explanation=why;
    }else if(kind===4){
        question=scope+'qual ordem respeita a dependência entre as tarefas?';
        good=before+' → '+after;bad=after+' → '+before;explanation='Primeiro, '+before+'. Depois, '+after+'.';
    }else if(kind===5){
        const stated=value+(flip?1:0);
        question=prompt+' O relatório indica '+stated+'. Como avaliar o número?';
        good=flip?'Corrigir':'Aceitar';bad=flip?'Aceitar':'Corrigir';explanation=math;
    }else if(kind===6){
        question=scope+context+' O responsável escolheu “'+right+'”. Qual justificativa é válida?';
        good=why;bad=misconception;explanation=why;
    }else{
        const [known,needed,decoy,goal]=[
            ['a lista de presenças','os nomes repetidos','as vagas oferecidas','contar participantes únicos'],
            ['os nomes removidos','os identificadores indiretos restantes','o tamanho do arquivo','verificar risco de reidentificação'],
            ['o frete','os impostos ainda não incluídos','o número de fornecedores','fechar o custo com tributos'],
            ['o limite numérico','se a igualdade é aceita','o valor médio recebido','definir o teste na fronteira'],
            ['o endereço da próxima página','o cursor exigido pela API','a quantidade histórica de linhas','requisitar o lote seguinte'],
            ['o tipo inteiro','os extremos permitidos','o formato da tela','validar a faixa'],
            ['os clientes separados','as datas de coleta','o tamanho dos arquivos','testar em meses futuros'],
            ['os custos unitários','as contagens por tipo de erro','apenas a acurácia','somar o prejuízo'],
            ['as taxas de cada grupo','os pesos dos grupos','o número de variáveis','recompor a média geral'],
            ['as horas brutas poupadas','o tempo de correção','o total de licenças','medir a economia real'],
            ['o consumo mensal','o preço por unidade','o nome do plano','calcular a parcela variável'],
            ['a alçada excedida','quem pode autorizar a exceção','o desconto médio','encaminhar para aprovação']
        ][i];
        const variant=round%3;
        const [thirdGoal,thirdData]=[
            ['medir conclusão','o registro de quem terminou o curso'],
            ['confirmar o consentimento','a autorização registrada para esse uso'],
            ['comparar entregas urgentes','a data garantida para entrega'],
            ['testar o menor valor permitido','o limite inferior da regra'],
            ['verificar duplicatas entre lotes','o identificador único de cada item'],
            ['conferir se um campo pode ficar vazio','a regra de obrigatoriedade'],
            ['separar por unidade hospitalar','o hospital de origem de cada exame'],
            ['medir o tempo de resposta','os horários de início e fim'],
            ['investigar uma alteração de versão','a data da implantação'],
            ['calcular a economia em reais','o custo por hora de trabalho'],
            ['avaliar a saída do contrato','a multa por cancelamento'],
            ['rastrear uma aprovação anterior','o histórico de autorizações']
        ][i];
        question=scope+(variant===1?'já temos '+known+'. Para '+goal:variant===2?'uma segunda equipe quer '+thirdGoal:'é preciso '+after)+'. Qual dado pedir primeiro?';
        good=variant===1?needed:variant===2?thirdData:missing;
        bad=variant===0?irrelevant:decoy;
        explanation='Para '+(variant===1?goal:variant===2?thirdGoal:before)+', confira '+good+'.';

    }
    const position=(Math.floor(round/2)+i+kind+(advanced?1:0))%2;
    const options=position?[bad,good]:[good,bad];
    return [question+' 1 — '+options[0]+'. 2 — '+options[1]+'. Digite 1 ou 2.',position+1,explanation,type];
};
