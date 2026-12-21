// Resumo de Hoje. As contagens vêm dos registros locais, sem inferir domínio por leitura.
export function today(root,profile){
    const add=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;root.append(n);return n;};
    const read=name=>{try{return JSON.parse(localStorage.getItem('universal-ai.'+name+'.v1'))||{};}catch{return {};}};
    const {tasks,records,day}=practice.snapshot();
    const monday=new Date();monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
    const week=progress21.timeline().filter(x=>x.at>=+monday);
    const due=Object.values(records).filter(x=>x.due&&x.due<=day).length;
    const skills=[[0,1,2],[3],[5],[4]][profile];
    const blocks=Object.entries(read('blocos')).filter(([id,b])=>guideSequence[id]&&!b.done)
        .sort((a,b)=>(a[1].date||'9999').localeCompare(b[1].date||'9999')||b[1].at-a[1].at);
    if(blocks.length){
        add('strong','Continuar de onde parei');
        const more=add('details',''),summary=document.createElement('summary');
        summary.textContent='Outros blocos · '+(blocks.length-1);more.append(summary);
        more.hidden=blocks.length<2;
        blocks.forEach(([id,b],i)=>{
            const link=add('a',(b.date?b.date.split('-').reverse().join('/')+' · ':'')+guideSequence[id].name+' · '+b.time+' min');
            link.href='catalogo.html#'+id;
            if(i)more.append(link);else root.insertBefore(link,more);
        });
    }
    add('p','Esta semana · '+week.length+' registros · '+week.reduce((v,x)=>v+x.minutes,0)+' min estimados');
    add('a',due+' revisões até hoje →').href='#revisoes';
    const detail=add('details',''),summary=document.createElement('summary');
    summary.textContent='Competências do percurso';detail.append(summary);
    for(const skill of skills){
        const entries=[...tasks].filter(([,t])=>t.skill===skill);
        const count=entries.filter(([id])=>records[id]?.attempts?.some(a=>a.ok&&a.mode!=='assistido')).length;
        detail.append(add('p',learningSkills[skill][0]+' · '+count+'/'+entries.length+' atividades com acerto independente nas tentativas recentes'));
    }
    const cases=[0,1,2,3,4,5,6,7,...Object.values(guideSequence).filter(x=>x.slug).map(x=>x.slug)].map(id=>read('case-'+id));
    const count=cases.filter(c=>c.published||c.history?.length).length;
    const drafts=cases.filter(c=>c.rev&&!c.published).length;
    add('a','Estudos de caso · '+count+' registrados · '+drafts+' rascunhos →').href='portfolio.html#estudos-de-caso';
    if(cases.slice(0,8).some(c=>c.rev&&!c.published))add('a','Retomar simulação →').href='praticar.html?retomar=1#career-lab';
}
