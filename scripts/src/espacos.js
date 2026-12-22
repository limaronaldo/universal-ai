// A URL antiga com fragmento continua abrindo o guia integral no mesmo documento.
(() => {
    const space=document.body.dataset.space||'inicio';
    function route(){
        const id=decodeURIComponentSafe(location.hash.slice(1));
        if(space==='inicio'){
            document.body.dataset.view=id&&id!=='conteudo'?'guia':'inicio';
            return;
        }
        if(space==='praticar'&&id!=='portfolio'&&document.body.dataset.editing){
            document.body.dataset.view='praticar';
            document.querySelector('.space-title h1').textContent='Praticar com IA';
        }
        if(!id||document.readyState==='loading') return;
        if(/^(?:integrador-[0-3]|pratica-(?:limit|review|manual-total)-[0-2])$/.test(id)&&space!=='praticar'){
            location.replace('praticar.html#'+id);
            return;
        }
        const target=document.getElementById(id);
        if(!target) return;
        const block=target.closest('.study-guide > *');
        const to=block?.matches('#aprendizado,#sessao,#revisoes,#meu-progresso,#percursos')?'aprendizado':
            block?.matches('#portfolio')?'portfolio':block?'praticar':space;
        // A importação preenche o editor em memória. Mantenha-o vivo sem gravação automática.
        if(to==='portfolio'&&space==='praticar'&&document.body.dataset.editing){
            document.body.dataset.view='portfolio';
            document.querySelector('.space-title h1').textContent='Registrar a prática';
            target.scrollIntoView();
            return;
        }
        if(to!==space){
            const url=new URL(to+'.html',location.href);
            url.hash=id;
            location.replace(url);
            return;
        }
        for(let node=target;node;node=node.parentElement) if(node.matches('details')) node.open=true;
        if(id.startsWith('quiz-')) target.querySelector('details').open=true;
        target.scrollIntoView({block:'start'});
    }
    function decodeURIComponentSafe(value){
        try{return decodeURIComponent(value);}catch{return '';}
    }
    window.addEventListener('hashchange',route);
    document.addEventListener('click',event=>{
        const anchor=event.target.closest('a[href^="#"]');
        if(!anchor||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey) return;
        if(anchor.matches('[data-import],#demo-record')) document.body.dataset.editing='true';
        if(space==='inicio') document.body.dataset.view='guia';
        if(anchor.hash===location.hash) route();
    });
    if(space==='praticar'&&new URLSearchParams(location.search).get('origem')==='revisoes'){
        const back=document.createElement('a');
        back.href='aprendizado.html#revisoes';
        back.textContent='← Voltar às revisões';
        document.querySelector('.space-title').append(back);
    }
    if(space==='aprendizado') document.getElementById('painel-titulo').textContent='Progresso e próximos passos';
    document.addEventListener('DOMContentLoaded',()=>{
        for(const link of document.querySelectorAll('.routes30 [data-panel]'))link.hash=link.dataset.panel;
        route();
        if(space==='inicio'&&!location.hash){
            const resume=document.getElementById('study-today');
            if(!resume.hidden) document.querySelector('.study-guide').prepend(resume);
        }
    });
})();
