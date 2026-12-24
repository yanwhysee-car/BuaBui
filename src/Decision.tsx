import {useState} from 'react';
import {choose, describe, lean, lockDecision, type Decision, type Session, type Cast, type Choice} from './core';

export function Options({previous, confirm}: {previous: Session; confirm:(d:Decision,q:string)=>void}) {
    const [draft,set] = useState<Decision>(previous.decision ?? {template:'做不做',A:'做',B:'暂不做'});
    const [question,ask] = useState(previous.decision ? previous.question : '');
    const valid = lockDecision(draft);
    const order = draft.template==='先后顺序';
    return <form className="options" onSubmit={e=>{e.preventDefault(); if(valid) confirm(valid,question.trim())}}>
        <p>只用于可反悔的日常选择。重大人生、医疗、法律和财务决定不适用。</p>
        <label>选择模板<select value={draft.template} onChange={e=>{
            const template=e.target.value as Decision['template'];
            set({template,A:template==='做不做'?'做':'',B:template==='做不做'?'暂不做':''});
        }}>{['做不做','二选一','先后顺序'].map(t=><option key={t}>{t}</option>)}</select></label>
        <label>问题（选填，仅存本地）<input value={question} maxLength={240} placeholder="例如，今晚要出去散步吗？" onChange={e=>ask(e.target.value)}/></label>
        {(['A','B'] as const).map(side=><label key={side}>{side} · {side==='A'?'圣筊':'阴筊'}倾向{order?'先做':''}
            <input required maxLength={16} value={draft[side]} placeholder={order?'填写一件事':'填写选项'} onChange={e=>set({...draft,[side]:e.target.value})}/>
        </label>)}
        <p>{valid?'笑筊表示问题还没问清，可以缩小范围再问。确认后本次映射锁定。':'请填写两个不同的选项。'}</p>
        <button className="primary" disabled={!valid}>确认映射，开始问杯</button>
    </form>
}
export function Summary({s}:{s:Session}) {
    const d=s.decision;
    if(!d)return null;
    return <div className="summary"><strong>{d.template}　{describe(d,'A')} ／ {describe(d,'B')}</strong>
        {s.casts.map(c=><p key={c.id}>第 {c.sequenceNumber} 杯 · 杯象倾向　{lean(c.result)?describe(d,lean(c.result)):'无，请缩小问题'}<br/>我的最终选择　{describe(d,c.choice)}</p>)}
    </div>
}
export function ChoicePicker({s,c,update}:{s:Session;c:Cast;update:(s:Session)=>void}) {
    const d=s.decision!;
    const side=lean(c.result);
    const choices:Choice[]=side?[side,side==='A'?'B':'A','待定']:['A','B','待定'];
    return <label>杯象倾向 · {side?describe(d,side):'无，建议缩问'}<br/>我的最终选择
        <select value={c.choice??''} onChange={e=>update(choose(s,c.id,e.target.value as Choice))}>
            <option value="" disabled>由我决定</option>
            {choices.map(x=><option key={x} value={x}>{x==='待定'?'待定':(side?(x===side?'选倾向 · ':'改选 · '):'自主选 · ')+describe(d,x)}</option>)}
        </select>
    </label>
}
