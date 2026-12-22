// A apresentação inclui somente as versões mais recentes selecionadas explicitamente.
const technologies=new WeakMap();
window.renderPortfolioShowcase=(projects,skill,labels,locale)=>{
    const body=document.getElementById('showcase-body');
    const es=locale==='es';
    const tr=(pt,spanish)=>es?spanish:pt;
    const oldName=body.querySelector('#author')?.value||'';

    body.lang=locale;
    body.replaceChildren();
    function add(parent,tag,text) {
        const element=document.createElement(tag);
        element.textContent=text;
        parent.append(element);
        return element;
    }
    if (!projects.length) {
        add(body,'p',tr('Salve um projeto na coleção para montar sua apresentação.','Guarda un proyecto en la colección para crear tu presentación.'));
        return;
    }
    add(body,'p',tr('Selecione as últimas versões salvas. Confira os dados antes de compartilhar. Nome, tecnologias e campos complementares ficam apenas nesta página. Revise a prévia antes de exportar.','Selecciona las últimas versiones guardadas. Revisa los datos antes de compartir. El nombre, las tecnologías y los campos complementarios solo se conservan en esta página.'));
    const author=add(add(body,'label',tr('Nome opcional','Nombre opcional')),'input','');
    author.id='author';
    author.value=oldName;
    author.maxLength=100;
    const choices=projects.map((item,i)=>{
        const box=add(body,'div','');
        const row=add(box,'label','');
        const check=add(row,'input','');
        check.type='checkbox';
        row.append(' '+item.name+' · v'+item.history.length);
        const tools=add(add(box,'label',tr('Tecnologias utilizadas','Tecnologías utilizadas')),'input','');
        tools.maxLength=250;
        tools.className='tech';
        tools.value=technologies.get(item)||'';
        tools.oninput=()=>technologies.set(item,tools.value);
        const timeline=add(box,'details','');
        const filled=item.history.at(-1).draft.values.filter(v=>v.trim()).length;
        add(timeline,'summary',tr('Histórico e completude','Historial y progreso')+' · '+filled+'/6');
        item.history.forEach((h,k)=>add(timeline,'p','v'+(k+1)+' · '+new Date(h.at).toLocaleString(locale)+' · '+h.draft.values.filter(v=>v.trim()).length+'/6'));
        if(item.history.length>1){
            const first=item.history[0].draft.values;
            item.history.at(-1).draft.values.forEach((v,j)=>{
                if(first[j]!==v) add(timeline,'p',labels[locale][j]+' · '+(first[j]||'—')+' → '+(v||'—'));
            });
        }
        const details=add(box,'details','');
        add(details,'summary',tr('Personalizar apresentação','Personalizar presentación'));
        const extra=(es?['Contexto','Limitaciones','Aprendizajes']:['Contexto','Limitações','Aprendizados']).map(title=>{
            const input=add(add(details,'label',title),'textarea','');
            input.maxLength=1500;
            return input;
        });
        return {item,check,tools,extra};
    });
    const status=add(body,'p','');
    status.setAttribute('role','status');
    const language=add(add(body,'label','Idioma dos títulos · seu texto permanece no idioma original'),'select','');
    for(const [id,name] of [['pt-BR','Português'],['es','Español'],['en','English']]) language.add(new Option(name,id));
    language.value=locale;
    language.id='showcase-language';
    const template=add(add(body,'label',tr('Modelo','Plantilla')),'select','');
    template.id='showcase-template';
    template.add(new Option(tr('Profissional','Profesional'),'work'));
    template.add(new Option(tr('Acadêmico','Académico'),'study'));
    template.add(new Option(tr('Técnico','Técnico'),'tech'));
    const cover=add(add(body,'label','Título da capa'),'input','');
    const abstract=add(add(body,'label','Resumo executivo'),'textarea','');
    const media=add(add(body,'label','Imagem ou diagrama local · PNG/JPEG até 2 MB. Confira informações pessoais e metadados antes de exportar.'),'input','');
    media.type='file';media.accept='image/png,image/jpeg';
    const alt=add(add(body,'label','Descrição da imagem'),'input','');
    let picture='';
    media.onchange=()=>{
        picture='';
        const file=media.files[0];
        if(!file)return;
        if(file.size>2000000||!['image/png','image/jpeg'].includes(file.type)){status.textContent='Escolha PNG ou JPEG de até 2 MB.';return;}
        const reader=new FileReader();
        reader.onload=()=>{if(media.files[0]===file)picture=reader.result;};
        reader.readAsDataURL(file);
    };
    const example=add(body,'details','');
    add(example,'summary','Exemplo comentado de entrega');
    add(example,'p','Em 100 chamados simulados, reduzi encaminhamentos incorretos de 12 para 7 com uma regra de revisão. Ainda preciso testar chamados em outros idiomas.');
    add(example,'p','Compare sua entrega com a rubrica. Descreva problema e solução, quantifique a mudança, explique uma limitação e inclua passos para repetir o teste.');
    const includeVersions=add(add(body,'label',tr('Incluir datas e número das versões, sem os textos antigos','Incluir fechas y números de versiones, sin textos antiguos')),'input','');
    includeVersions.type='checkbox';
    add(body,'p',tr('Antes de compartilhar, confira os projetos selecionados, links, imagens e dados pessoais na prévia. O arquivo HTML abre sem conexão.','Antes de compartir, revisa proyectos, enlaces, imágenes y datos personales. El HTML funciona sin conexión.'));
    const preview=add(body,'div','');
    preview.id='showcase-preview';
    body.oninput=()=>{preview.replaceChildren();status.textContent='';};
    const css='body{max-width:48rem;margin:4rem auto;padding:0 6%;font:17px/1.6 system-ui;color:#102844}article{border-top:2px solid #ad8748;margin-top:2rem}p,h1,h2{white-space:pre-wrap;overflow-wrap:anywhere}h2,h3{break-after:avoid}a{color:#154576}@media print{body{margin:0}article+article{break-before:page}}';
    const escapeMd=text=>text.replace(/[\\`*_{}[\]<>#+.!|~-]/g,'\\$&');
    function generate(format) {
        const selected=choices.filter(c=>c.check.checked);
        if (!selected.length) {status.textContent=tr('Selecione um projeto.','Selecciona un proyecto.');return;}
        status.textContent='';
        const lang=language.value;
        const title=cover.value.trim()||(template.value==='tech'?{'pt-BR':'Relatório técnico',es:'Informe técnico',en:'Technical report'}[lang]:template.value==='study'?{'pt-BR':'Relato acadêmico',es:'Informe académico',en:'Academic report'}[lang]:{'pt-BR':'Portfólio de projetos',es:'Portafolio de proyectos',en:'Project portfolio'}[lang]);
        const doc=document.implementation.createHTMLDocument(title);
        doc.documentElement.lang=lang;
        const charset=add(doc.head,'meta','');
        charset.setAttribute('charset','utf-8');
        const viewport=add(doc.head,'meta','');
        viewport.name='viewport';
        viewport.content='width=device-width,initial-scale=1';
        add(doc.head,'style',css);
        add(doc.body,'h1',title);
        add(doc.body,'p',author.value);
        const md=['# '+escapeMd(title),escapeMd(author.value),escapeMd(abstract.value)];
        add(doc.body,'p',abstract.value);
        if(media.files.length&&!picture){status.textContent='Confira o arquivo ou aguarde a leitura da imagem.';return;}
        if(picture){
            const img=add(doc.body,'img','');
            img.src=picture;img.alt=alt.value;img.style.maxWidth='100%';
            md.push('!['+escapeMd(alt.value)+']('+picture+')');
        }
        const summaryTitle={'pt-BR':'Competências em destaque',en:'Skills represented',es:'Competencias destacadas'}[lang];
        const localized={'pt-BR':['Uso cotidiano','Engenharia de prompts','Pensamento crítico','Programação','Automação','Fundamentos técnicos'],
            en:['Daily use','Prompt engineering','Critical thinking','Programming','Automation','Technical foundations'],
            es:['Uso cotidiano','Ingeniería de prompts','Pensamiento crítico','Programación','Automatización','Fundamentos técnicos']}[lang];
        const names=[...new Set(selected.map(c=>localized[c.item.skill]))].join(' · ');
        add(doc.body,'h2',summaryTitle);add(doc.body,'p',names);
        md.push('## '+summaryTitle,names);
        for (const {item,tools,extra} of selected) {
            const entry=item.history.at(-1);
            const article=add(doc.body,'article','');
            add(article,'h2',item.name);
            md.push('## '+escapeMd(item.name));
            const skillLabel=lang==='en'?['Daily use','Prompt engineering','Critical thinking','Programming','Automation','Technical foundations'][item.skill]:
                (lang==='es'?skill.options[item.skill].dataset.es:['Uso cotidiano','Engenharia de prompts','Pensamento crítico','Programação','Automação','Fundamentos técnicos'][item.skill]);
            const meta=skillLabel+' · '+new Date(entry.at).toLocaleDateString(lang);
            add(article,'p',meta);
            md.push(escapeMd(meta));
            if(includeVersions.checked){
                const line=item.history.map((v,i)=>'v'+(i+1)+' · '+new Date(v.at).toLocaleDateString(lang)).join(' / ');
                add(article,'p',line);md.push(escapeMd(line));
            }
            const values=[...entry.draft.values,tools.value,...extra.map(e=>e.value)];
            const headings=lang==='en'?['Problem','Hypothesis','Experiment','Result','Decision and rationale','Evidence or links','Technologies']:[...labels[lang],lang==='es'?'Tecnologías':'Tecnologias'];
            headings.push(...{'pt-BR':['Contexto','Limitações','Aprendizados'],es:['Contexto','Limitaciones','Aprendizajes'],en:['Context','Limitations','Lessons learned']}[lang]);
            const order=template.value==='tech'?[7,0,6,1,2,5,3,8,4,9]:template.value==='study'?[7,0,1,2,6,3,8,4,5,9]:[7,0,3,4,1,2,6,8,5,9];
            order.forEach(i=>{
                const value=values[i];
                if (!value.trim()) return;
                add(article,'h3',headings[i]);
                const parts=value.split(/(https?:\/\/[^\s<>"]+)/gi);
                md.push('### '+headings[i],parts.map((part,n)=>n%2 ? '<'+part+'>' : escapeMd(part)).join(''));
                const paragraph=add(article,'p','');
                for (const part of parts) {
                    if (/^https?:\/\//i.test(part)) {
                        const a=add(paragraph,'a',part);
                        a.href=part;
                        a.rel='noreferrer';
                    } else paragraph.append(part);
                }
            });
        }
        const sensitive=!!picture||/[\w.+-]+@[\w.-]+\.\w+|\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b|\b\d{2}[ -]?\d{4,5}-?\d{4}\b/.test(doc.body.textContent);
        const alertText=tr('Possível e-mail, telefone ou CPF. Revise antes de compartilhar.','Posible correo, teléfono o CPF. Revisa antes de compartir.');
        if(sensitive) status.textContent=alertText;
        if(format==='preview'){
            preview.replaceChildren(...Array.from(doc.body.childNodes));
            preview.querySelector('h1').replaceWith(Object.assign(document.createElement('h3'),{textContent:title}));
            return;
        }
        if(sensitive&&!confirm(alertText+' '+tr('Exportar mesmo assim?','¿Exportar de todos modos?'))) return;
        if (format==='pdf') {
            document.getElementById('portfolio-print')?.remove();
            const paper=document.createElement('article');
            paper.id='portfolio-print';
            paper.lang=lang;
            paper.replaceChildren(...Array.from(doc.body.childNodes));
            document.body.append(paper);
            window.addEventListener('afterprint',()=>paper.remove(),{once:true});
            window.print();
            return;
        }
        const link=document.createElement('a');
        const html=format==='html';
        link.href=URL.createObjectURL(new Blob([html?'<!doctype html>'+doc.documentElement.outerHTML:md.join('\n\n')],
            {type:html?'text/html;charset=utf-8':'text/markdown;charset=utf-8'}));
        link.download='universal-ai-portfolio.'+format;
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }
    for (const [type,label] of [['preview',tr('Pré-visualizar','Vista previa')],['html','HTML'],['md','Markdown'],['pdf',tr('Imprimir / PDF','Imprimir / PDF')]]) {
        const button=add(body,'button',label);
        button.id=type==='preview'?'showcase-preview-button':'showcase-'+type;
        button.onclick=()=>generate(type);
    }
};
