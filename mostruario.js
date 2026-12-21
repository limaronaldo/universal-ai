(()=>{
    const root=document.getElementById('vitrine-publica');
    function add(p,tag,text=''){const n=document.createElement(tag);n.textContent=text;p.append(n);return n;}
    add(root,'p','Escolha projetos da coleção. Apenas a versão mais recente de cada seleção será incluída. Confira a prévia e remova dados pessoais antes de compartilhar.');
    const input=(p,label)=>{const el=add(add(p,'label',label),'textarea');el.maxLength=900;return el;};
    const bio=input(root,'Apresentação profissional');
    const tools=input(root,'Ferramentas de IA e participação humana na validação');
    const options=add(root,'div'),preview=add(root,'article');
    const consent=add(root,'label','Revisei o texto, as fontes e a privacidade dos dados ');
    const approved=add(consent,'input');approved.type='checkbox';
    const status=add(root,'p');status.setAttribute('role','status');
    let rows=[];
    function render(){
        approved.checked=false;preview.replaceChildren();
        add(preview,'h2','Portfólio de inteligência artificial');
        add(preview,'p',bio.value);add(preview,'p',tools.value);
        for(const {p,check,kind} of rows){
            if(!check.checked)continue;
            const entry=p.history.at(-1);
            add(preview,'h3',p.name);
            add(preview,'p',learningSkills[p.skill][0]+' · '+kind.value+' · '+new Date(entry.at).toLocaleDateString('pt-BR'));
            entry.draft.values.forEach((value,i)=>{
                if(value.trim())add(preview,'p',['Problema','Hipótese','Experimento','Resultado','Decisão e justificativa','Evidências ou links'][i]+' — '+value);
            });
        }
        status.textContent=rows.some(r=>r.check.checked)?'Confira os itens selecionados.':'Selecione ao menos um projeto.';
    }
    function refresh(){
        options.replaceChildren();
        try{
            const raw=localStorage.getItem('universal-ai.colecao.v1');
            const items=raw?portfolioChecks.validateArchive(raw):[];
            if(!items.length)add(options,'p','Salve um projeto na coleção abaixo para montar a vitrine.');
            rows=items.map(p=>{
                const check=add(add(options,'label',p.name+' '),'input');check.type='checkbox';
                const kind=add(add(options,'label','Origem · '+p.name),'select');
                for(const type of ['Dados simulados','Projeto real','Projeto misto'])kind.add(new Option(type));
                if(p.source||/simulaç|dados simulados/i.test(p.history.at(-1).draft.values.join(' ')))kind.disabled=true;
                return {p,check,kind};
            });
            render();
        }catch{rows=[];render();status.textContent='Não foi possível ler a coleção.';}
    }
    root.addEventListener('input',e=>{if(e.target!==approved)render();});
    window.addEventListener('collectionchange',refresh);
    window.addEventListener('storage',e=>{if(!e.key||e.key==='universal-ai.colecao.v1')refresh();});
    refresh();
    function exportWork(type){
        if(!approved.checked||!rows.some(r=>r.check.checked)){status.textContent='Selecione os projetos e confirme a revisão da prévia.';return;}
        if(/\S+@\S+\.\S+|(?:\d[ .()+-]*){9,}/.test(preview.innerText)){
            status.textContent='Revise possíveis telefones, documentos ou e-mails nos projetos antes de exportar.';return;
        }
        if(type==='PDF'){
            const sheet=preview.cloneNode(true);sheet.id='study-report';document.body.append(sheet);
            document.body.classList.add('print-study');
            try{window.print();}finally{sheet.remove();document.body.classList.remove('print-study');}
            return;
        }
        const md=[...preview.children].map(el=>(el.tagName==='H2'?'# ':el.tagName==='H3'?'## ':'')+el.textContent.replaceAll('<','&lt;')).join('\n\n');
        const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Portfólio de IA</title><style>body{max-width:46rem;margin:4rem auto;padding:0 6%;color:#112943;background:#faf9f6;font:1.1rem/1.65 system-ui;overflow-wrap:anywhere}h1,h2{line-height:1.2}h2{border-top:2px solid #b39859;padding-top:1rem}p{white-space:pre-wrap}</style><main>'+preview.innerHTML.replaceAll('h2>','h1>').replaceAll('h3>','h2>')+'</main></html>';
        const short=[bio.value,tools.value,...rows.filter(r=>r.check.checked).map(({p,kind})=>p.name+' · '+kind.value+' — '+p.history.at(-1).draft.values[3])].join('\n\n');
        const [name,content]=({HTML:['portfolio.html',html],README:['README.md',md],Markdown:['portfolio.md',md],LinkedIn:['linkedin.txt',short.slice(0,3000)]})[type];
        const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([content],{type:type==='HTML'?'text/html':'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
    for(const type of ['HTML','PDF','README','Markdown','LinkedIn'])add(root,'button',type==='LinkedIn'?'Resumo para LinkedIn':'Exportar '+type).onclick=()=>exportWork(type);
})();
