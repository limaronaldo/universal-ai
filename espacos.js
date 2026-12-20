// A URL antiga com fragmento continua abrindo o guia integral no mesmo documento.
(() => {
    const space=document.body.dataset.space||'inicio';
    function route(){
        const hash=document.getElementById(decodeURIComponentSafe(location.hash.slice(1)));
        const area=hash?.closest('.study-guide > *');
        const local=area?.matches({
            aprendizado:'#aprendizado,#revisoes,#meu-progresso,#percursos',
            praticar:'#laboratorios,#projetos,#caso,#competencias,#demonstracao',
            portfolio:'#portfolio',
            inicio:'#percursos,#demonstracao,#aprendizado'
        }[space]);
        document.body.dataset.view=location.hash&&(!local||space==='inicio')&&location.hash!=='#conteudo'?'guia':space;
    }
    function decodeURIComponentSafe(value){
        try{return decodeURIComponent(value);}catch{return '';}
    }
    route();
    window.addEventListener('hashchange',route);
    document.addEventListener('click',event=>{
        const anchor=event.target.closest('a[href^="#"]');
        if(!anchor||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey) return;
        const target=document.getElementById(decodeURIComponentSafe(anchor.hash.slice(1)));
        if(target&&!target.getClientRects().length) document.body.dataset.view='guia';
    });
    if(space==='aprendizado') document.getElementById('painel-titulo').textContent='Progresso e próximos passos';
    document.addEventListener('DOMContentLoaded',()=>{
        route();
        if(space==='inicio'&&!location.hash){
            const resume=document.getElementById('study-today');
            if(!resume.hidden) document.querySelector('.study-guide').prepend(resume);
        }
    });
})();
