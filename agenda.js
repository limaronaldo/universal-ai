// Sessões em horário local flutuante para calendários que importam iCalendar.
window.studyAgenda=(()=>{
    const el=id=>document.getElementById(id);
    const ids=['start-date','start-time','pause-from','pause-to'];
    const pad=n=>String(n).padStart(2,'0');
    const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
    el('start-date').value=iso(new Date());
    const days=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map((name,i)=>{
        const label=document.createElement('label');
        const box=document.createElement('input');
        box.type='checkbox';
        box.value=String((i+1)%7);
        box.checked=true;
        label.append(box,' '+name);
        el('weekdays').append(label);
        return box;
    });
    function read() {
        return {dates:ids.map(id=>el(id).value),days:days.filter(d=>d.checked).map(d=>d.value)};
    }
    function restore(data) {
        if (!Array.isArray(data.days)||!Array.isArray(data.dates)||data.dates.length!==4) throw Error();
        ids.forEach((id,i)=>el(id).value=data.dates[i]);
        days.forEach(d=>d.checked=data.days.includes(d.value));
        validate();
    }
    function validate() {
        const {dates:[start,time,from,to],days:available}=read();
        if (!start||!time||start.slice(0,4)>'9900') throw Error('Confira a data de início e o horário.');
        if (!available.length) throw Error('Escolha ao menos um dia disponível.');
        if (el('pace').value==='120'&&!available.some(d=>['6','0'].includes(d))) throw Error('Selecione sábado ou domingo para estudar no fim de semana.');
        if (!!from!==!!to || from>to || to.slice(0,4)>'9900') throw Error('Informe início e fim da pausa em ordem cronológica.');
    }
    function split(stages,pace) {
        const {dates:[start,time,from,to],days:available}=read();
        const day=new Date([start,iso(new Date())].sort()[1]+'T'+time);
        const sessions=[];
        for (const stage of stages) {
            let left=stage.mins;
            while (left>0) {
                let session=sessions.at(-1);
                if (!session||session.used===pace) {
                    while (true) {
                        if (from && iso(day)>=from && iso(day)<=to) {
                            day.setTime(new Date(to+'T'+time).getTime());
                        } else if (available.includes(String(day.getDay())) && (pace!==120 || [0,6].includes(day.getDay()))) break;
                        day.setDate(day.getDate()+1);
                    }
                    session={date:new Date(day),parts:[],used:0};
                    sessions.push(session);
                    day.setDate(day.getDate()+(pace===120&&day.getDay()===6?2:1));
                }
                const mins=Math.min(left,pace-session.used);
                session.parts.push({stage,mins,continuation:left<stage.mins});
                session.used+=mins;
                left-=mins;
            }
        }
        return sessions;
    }
    // Não separar caracteres UTF-8 ao dobrar linhas com mais de 75 octetos.
    function fold(line) {
        const encoder=new TextEncoder();
        let result='',size=0;
        for (const c of line) {
            const bytes=encoder.encode(c).length;
            if (size+bytes>75) {result+='\r\n ';size=1;}
            result+=c;
            size+=bytes;
        }
        return result;
    }
    const escapeText=s=>s.replace(/[\\,;]/g,'\\$&').replace(/\n/g,'\\n');
    function download(sessions) {
        const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
        const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Universal AI//Plano PT//PT','CALSCALE:GREGORIAN'];
        for (const {date,parts,used} of sessions) {
            const start=iso(date).replaceAll('-','')+'T'+pad(date.getHours())+pad(date.getMinutes())+'00';
            const text=parts.map(({stage,mins})=>stage.title+' · '+mins+' min\n'+new URL(stage.href,location.href).href).join('\n');
            lines.push('BEGIN:VEVENT','UID:'+parts[0].stage.slug+'-'+start+'@limaronaldo.github.io',
                'DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT'+used+'M',
                'SUMMARY:Universal AI · '+escapeText(parts[0].stage.title),'DESCRIPTION:'+escapeText(text),'END:VEVENT');
        }
        lines.push('END:VCALENDAR','');
        const a=document.createElement('a');
        a.download='universal-ai.ics';
        a.href=URL.createObjectURL(new Blob([lines.map(fold).join('\r\n')],{type:'text/calendar;charset=utf-8'}));
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
    function accepts(data,pace) {
        if (!Array.isArray(data.days)||!data.days.length||!data.days.every(d=>days.some(el=>el.value===d))||
            !Array.isArray(data.dates)||data.dates.length!==4) return false;
        const [start,time,from,to]=data.dates;
        return data.dates.every((v,i)=>{
            const input=document.createElement('input');
            input.type=i===1?'time':'date';
            input.value=v;
            return input.value===v&&(i===1||v.slice(0,4)<='9900');
        })&&!!start&&!!time&&!!from===!!to&&from<=to&&
           (pace!=='120'||data.days.some(d=>['6','0'].includes(d)));
    }
    return {read,restore,validate,split,accepts,export:download};
})();
