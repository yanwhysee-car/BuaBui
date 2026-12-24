import {Options, Summary, ChoicePicker} from './Decision';
import {lean,describe} from './core';
import {chooseLights,lightFrame} from './lights';
import { useEffect, useRef, useState } from 'react';
import Scene, { castDuration, impactTimes } from './Scene';
import { activateCeremony, emptyCeremony, migrateKeymap, defaultKeymap, keyNames, validCode, addCast, emptyRitual, inputStep, meaning, newSession, randomFaces, type Face, type Session } from './core';
import { AudioManager } from './audio';
import { download, putSession, removeSession, sessions } from './storage';
import { connectDevice, serialSupported } from './device';
type Panel = '确定选项' | '杯记' | '心念簿' | '杯落之后' | '闽南文化馆' | '设置';
export default function App() {
    const [view, setView] = useState<'home' | 'ritual'>('home'), [panel, setPanelState] = useState<Panel | null>(null), [session, setSession] = useState(newSession), [history, setHistory] = useState<Session[]>([]), [ready, setReady] = useState(false), [ritual, setRitual] = useState(emptyRitual), [faces, setFaces] = useState<[
        Face,
        Face
    ]>(['flat', 'convex']), [cast, setCast] = useState<{
        start: number;
        faces: [
            Face,
            Face
        ];
    } | undefined>(), [revealed, setRevealed] = useState(false), [quiet, setQuiet] = useState(false), [ceremony, setCeremony] = useState(emptyCeremony), [settingsLoaded, setSettingsLoaded] = useState(false), [mappingReview, setMappingReview] = useState(false), [effect, setEffect] = useState(''), [notice, setNotice] = useState(''), [sound, setSound] = useState(true), [volume, setVolume] = useState(.45), [reduced, setReduced] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches), [low, setLow] = useState(false), [device, setDevice] = useState('未连接'), [baud, setBaud] = useState(115200), [protocol, setProtocol] = useState(false), [keymap, setKeymap] = useState(defaultKeymap), [mapping, setMapping] = useState<number | null>(null);
    const current = useRef(session), held = useRef(ritual), audio = useRef(new AudioManager()), queue = useRef(Promise.resolve()), dialog = useRef<HTMLDialogElement>(null), disconnect = useRef<(() => Promise<void>) | undefined>(undefined);
    const ceremonyRef = useRef(ceremony);
    ceremonyRef.current = ceremony;
    current.current = session;
    held.current = ritual;
    function setPanel(next: Panel | null) {
        setNotice('');
        setPanelState(next);
    }
    const say = (text: string) => setNotice(text);
    async function soundCourtyard(kind: 'bell' | 'drum') {
        try {
            await audio.current.unlock(); audio.current[kind]();
            say(sound ? (kind === 'bell' ? '晨钟悠远，留一刻宁静。' : '暮鼓渐远，静听心声。') : '声音已关闭，可在设置中开启。');
        } catch { say('声音暂时无法播放，请检查浏览器声音设置。'); }
    }
    function persist(s: Session) { queue.current = queue.current.catch(() => { }).then(() => putSession(s)); void queue.current.catch(() => say('保存失败，请先导出记录，避免丢失。')); return queue.current; }
    function update(s: Session) { current.current = s; setSession(s); setHistory(h => [s, ...h.filter(x => x.id !== s.id)]); void persist(s).catch(() => { }); }
    useEffect(() => {
        void sessions().then(all => {
            setHistory(all);
            const active = all.find(s => !s.endedAt);
            if (active) {
                setSession(active);
                current.current = active;
                const last = active.decision && active.casts.at(-1);
                if (last) {
                    setFaces([last.leftFace, last.rightFace]);
                    setRevealed(true);
                }
            }
            setReady(true);
        }).catch(() => { say('本地记录不可用。仍可体验，请及时导出。'); setReady(true); });
        try {
            const p = JSON.parse(localStorage.getItem('buabui-settings') || 'null');
            if (p) {
                setSound(p.sound !== false);
                setVolume(Number.isFinite(p.volume) ? Math.max(0, Math.min(1, p.volume)) : .45);
                setReduced(!!p.reduced);
                setLow(!!p.low);
                const migrated = migrateKeymap(p.keymap);
                setKeymap(migrated.keymap);
                setMappingReview(migrated.review || p.mappingReview === true);
                if (migrated.review)
                    say("旧版自定义按键已按功能保留，请在设置中核对新增的点蜡烛按键。");
            }
        }
        catch { }
        setSettingsLoaded(true);
    }, []);
    useEffect(() => {
        audio.current.configure(sound, volume);
        audio.current.quiet(quiet);
        try {
            if (settingsLoaded)
                localStorage.setItem('buabui-settings', JSON.stringify({ version: 2, sound, volume, reduced, low, keymap, mappingReview }));
        }
        catch { }
    }, [sound, volume, quiet, reduced, low, keymap, mappingReview, settingsLoaded]);
    useEffect(() => {
        if (!notice)
            return;
        const id = setTimeout(() => setNotice(''), 5000);
        return () => clearTimeout(id);
    }, [notice]);
    useEffect(() => {
        if (!panel)
            return;
        const previous = document.activeElement as HTMLElement;
        dialog.current?.showModal();
        return () => { dialog.current?.close(); previous?.focus(); };
    }, [panel]);
    function cancel() {
        if (held.current.busy)
            return;
        held.current = emptyRitual();
        setRitual(held.current);
    }
    function open(p: Panel) {
        if (held.current.busy && p !== '杯记') {
            say('等这一杯落定，再继续。');
            return;
        }
        cancel();
        if (p === '杯记')
            audio.current.paper();
        setPanel(p);
    }
    function input(side: 'left' | 'right', pressed: boolean) {
        if (!session.decision || !ready || view !== 'ritual' || panel)
            return;
        void audio.current.unlock().catch(() => { });
        const next = inputStep(held.current, side, pressed);
        held.current = next.state;
        setRitual(next.state);
        if (next.cast) {
            const f = randomFaces();
            setFaces(f);
            setRevealed(false);
            setCast({ start: performance.now(), faces: f });
        }
    }

    const [board,setBoard] = useState<Awaited<ReturnType<typeof chooseLights>>>();
    const [wheel,setWheel] = useState(false);
    const [flash,setFlash] = useState(false);
    useEffect(()=>{
        if (!wheel || panel || view !== 'ritual') return;
        let last = -Infinity;
        function turn(e:WheelEvent) {
            if (e.ctrlKey || e.metaKey || !e.deltaY) return;
            e.preventDefault();
            if (performance.now()-last < 60) return;
            last = performance.now();
            const next=Math.max(0,Math.min(100,Math.round(volume*100)-Math.sign(e.deltaY)*5));
            setVolume(next/100);
            setEffect('音量 '+next+'%'+(sound?'':' · 静音'));
        }
        window.addEventListener('wheel',turn,{passive:false});
        return ()=>window.removeEventListener('wheel',turn);
    },[wheel,view,panel,volume,sound]);
    useEffect(()=>{
        if(!board)return;
        return ()=>{void board.sendFeatureReport(18,lightFrame(0)).catch(()=>{}).finally(()=>board.close().catch(()=>{}))};
    },[board]);
    useEffect(()=>{
        if(!board)return;
        const state=view==='home'?0:flash?3:ritual.armed?1:ceremony.candles?2:0;
        let active=true;
        function send(value:number) {
            board!.sendFeatureReport(18,lightFrame(value)).catch(()=>{
                if(active){setBoard(undefined);say('灯光连接中断，请检查 USB 或使用独立版。')}
            });
        }
        const refresh=()=>send(document.hidden?0:state);
        refresh();
        const timer=state?setInterval(refresh,2500):undefined;
        document.addEventListener('visibilitychange',refresh);
        return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)};
    },[board,view,flash,ritual.armed,ceremony.candles]);
    useEffect(()=>{if(flash){const timer=setTimeout(()=>setFlash(false),220);return ()=>clearTimeout(timer)}},[flash]);
    function action(key: number, pressed: boolean) {
        if (panel || view !== 'ritual' || !session.decision) return;
        if (key === 2 || key === 3) {
            input(key === 2 ? 'left' : 'right', pressed);
            return;
        }
        if (key === 8 && pressed && !held.current.busy && !panel && view === 'ritual') {
            cancel();
            setView('home');
            return;
        }
        if (!pressed || held.current.busy || key === 8 || panel)
            return;
        void audio.current.unlock().catch(() => { });
        const next = activateCeremony(ceremonyRef.current, key);
        if (next !== ceremonyRef.current) {
            ceremonyRef.current = next;
            setCeremony(next);
            setRevealed(false);
            if (key === 1) {
                setEffect('点亮双烛，再上三炷香。');
                audio.current.candle();
            }
            if (key === 4) {
                setEffect('三炷清香，安放此刻。');
                audio.current.incense();
            }
            if (key === 7) {
                setEffect('添一盏灯，照见心念。');
                audio.current.oil();
            }
        }
        if (key === 5)
            setQuiet(q => !q);
        if (key === 6)
            open('杯记');
    }
    const latestAction = useRef(action);
    latestAction.current = action;
    useEffect(() => {
        if (!effect)
            return;
        const id = setTimeout(() => setEffect(''), 2200);
        return () => clearTimeout(id);
    }, [effect]);
    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (mapping !== null) {
                e.preventDefault();
                if (e.code === 'Escape') {
                    setMapping(null);
                    return;
                }
                if (!validCode(e.code)) {
                    say('请使用字母键或数字键，保留 Tab、空格和 Enter 用于导航。');
                    return;
                }
                if (keymap.some((c, i) => c === e.code && i !== mapping)) {
                    say('这个按键已经被使用');
                    return;
                }
                setKeymap(k => k.map((c, i) => i === mapping ? e.code : c));
                setMapping(null);
                return;
            }
            if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))
                return;
            const i = keymap.indexOf(e.code);
            if (i >= 0 && !panel) {
                e.preventDefault();
                action(i + 1, true);
            }
        };
        const up = (e: KeyboardEvent) => {
            const i = keymap.indexOf(e.code);
            if (i === 1 || i === 2)
                action(i + 1, false);
        };
        const lost = () => cancel();
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        window.addEventListener('blur', lost);
        document.addEventListener('visibilitychange', lost);
        return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', lost); document.removeEventListener('visibilitychange', lost); };
    });
    useEffect(() => {
        if (!cast)
            return;
        let frame = 0;
        const hits = new Set<string>(), duration = reduced ? 650 : castDuration;
        function tick() {
            const t = Math.min(1, (performance.now() - cast!.start) / duration);
            if (reduced) {
                if (t === 1 && !hits.has('reduced')) {
                    hits.add('reduced');
                    setFlash(true);
                    audio.current.impact(0);
                    audio.current.impact(1);
                }
            }
            else
                for (let i = 0; i < 2; i++)
                    impactTimes(i).forEach((at, j) => {
                        const id = `${i}-${j}`;
                        if (t >= at && !hits.has(id)) {
                            hits.add(id);
                            if (j === 0 && i === 0) setFlash(true);
                            audio.current.impact(i, [1, .45, .2][j]);
                        }
                    });
            if (t === 1) {
                update(addCast(current.current, cast!.faces));
                setRevealed(true);
                setCast(undefined);
                held.current = emptyRitual();
                setRitual(held.current);
            }
            else
                frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [cast]);
    const result = session.casts.at(-1);
    const d = session.decision;
    const direction = result && lean(result.result);
    const connection = device.startsWith('串口已') ? device : board ? 'USB 状态灯已连接' : '串口未连接 · 可用 USB 键盘或鼠标';
    async function save(end = false) {
        if (!session.casts.length) {
            say('先完成一次问杯，再保存。');
            return;
        }
        const s = { ...current.current, saved: true, ...(end ? { endedAt: new Date().toISOString() } : {}) };
        update(s);
        try {
            await queue.current;
            if (end) {
                setView('home');
                const fresh = newSession();
                setSession(fresh);
                current.current = fresh;
                setRevealed(false);
                setPanel('心念簿');
            }
            say(end ? '本次问事已保存并结束' : '已保存到心念簿');
        }
        catch { }
    }
    function finish() {
        if (held.current.busy)
            return;
        if (session.casts.length && !session.saved && !confirm('结束这次问事？杯记仍会作为本地草稿保留。'))
            return;
        update({ ...current.current, endedAt: new Date().toISOString() });
        setView('home');
        const fresh = newSession();
        setSession(fresh);
        current.current = fresh;
        setRevealed(false);
        cancel();
    }
    async function erase(id?: string) {
        if (held.current.busy || !confirm(id ? '删除这次记录？' : '清除所有本地记录？此操作不能撤销。'))
            return;
        try {
            await queue.current.catch(() => { });
            await removeSession(id);
            setHistory(h => id ? h.filter(s => s.id !== id) : []);
            if (!id || id === current.current.id) {
                setView('home');
                const fresh = newSession();
                setSession(fresh);
                current.current = fresh;
                setRevealed(false);
            }
            say('记录已删除');
        }
        catch {
            say('删除失败，请重试');
        }
    }
    function share() { const c = document.createElement('canvas'); c.width = 1080; c.height = 1440; const g = c.getContext('2d')!; g.fillStyle = '#f4eddf'; g.fillRect(0, 0, 1080, 1440); g.fillStyle = '#8c322b'; g.font = '70px serif'; g.fillText('跋桮 BuaBui', 90, 150); g.font = '38px serif'; g.fillText('一念起，一杯落。', 90, 225); g.fillStyle = '#35332e'; g.font = '34px sans-serif'; g.fillText(new Date(session.startedAt).toLocaleDateString('zh-CN'), 90, 350); session.casts.slice(0, 18).forEach((x, i) => g.fillText(`第 ${x.sequenceNumber} 杯 · ${x.result}`, 90 + (i % 2) * 460, 460 + Math.floor(i / 2) * 80)); g.font = '26px sans-serif'; g.fillText(`共 ${session.casts.length} 杯${session.casts.length > 18 ? "（展示前18杯）" : ""} · 心念留在自己心中`, 90, 1320); c.toBlob(b => b && download(b, '跋桮-杯记分享.png'), 'image/png'); }
    const holds = (side: 'left' | 'right') => ({ onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); input(side, true); }, onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => { e.preventDefault(); input(side, false); }, onPointerCancel: () => cancel(), onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId))
                return;
            const r = e.currentTarget.getBoundingClientRect();
            if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
                cancel();
                e.currentTarget.releasePointerCapture(e.pointerId);
            }
        }, onKeyDown: (e: React.KeyboardEvent) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault();
                input(side, true);
            }
        }, onKeyUp: (e: React.KeyboardEvent) => {
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                input(side, false);
            }
        } });
    return <main className={`app ${view} ${quiet ? 'quiet' : ''}`}><Scene state={{ view, left: ritual.left, right: ritual.right, cast, faces, quiet, ...ceremony, reduced, low }}/><div className="scene-shade"/><header className="topbar"><button className="wordmark" onClick={() => {
            if (!ritual.busy) {
                cancel();
                setView('home');
            }
        }}>跋桮 <small>BuaBui</small></button><nav><button onClick={() => open('闽南文化馆')}>文化馆</button><button onClick={() => open('心念簿')}>心念簿</button><button onClick={() => open('设置')}>设置</button><button aria-label={sound ? '关闭声音' : '开启声音'} onClick={() => setSound(s => !s)}>{sound ? '声音开' : '声音关'}</button></nav></header>
 {view === 'home' ? <><section className="home-copy"><p className="eyebrow">在红砖与燕尾脊之间</p><h1>一念起，<br />一杯落。</h1><p>写下两个选项，杯落后由你决定。</p><button className="primary" disabled={!ready} onClick={() => { if (d) setView('ritual'); else open('确定选项'); void audio.current.unlock().catch(() => { }); }}>开始问杯 <span>↗</span></button></section><footer className="home-footer"><span>数字闽南文化 · 沉浸式问杯体验</span><span>红砖 / 燕尾脊 / 出砖入石</span></footer></> : <><section className="ritual-heading"><p className="eyebrow">问杯 · {quiet ? '静心时刻' : '心有所念，无须言说'}</p><h1>{ritual.busy ? '听，杯落。' : ritual.armed ? '准备好了，松开双筊。' : ritual.left || ritual.right ? '再持起另一枚筊。' : '请在心中默念所问之事'}</h1>{d && <div className="locked">圣筊 → {describe(d,'A')}　阴筊 → {describe(d,'B')}　笑筊 → 缩问</div>}<p className="ceremony-guide">点蜡烛 → 上三炷香 → 掷筊 · 也可直接问杯</p><p>已落 {session.casts.length} 杯 · {connection}</p></section>{revealed && result && <section className="result-card" aria-live="polite"><p>第 {result.sequenceNumber} 杯 · {meaning[result.result].face}</p><h2>{result.result}</h2><p><span>{direction && d ? '杯象倾向 '+describe(d,direction)+'，最终由你决定。':'问题还没问清。试着只问今天能做的一件事。'}</span></p><button onClick={() => open('杯落之后')}>记录感受与最终选择 →</button>{!direction && <button onClick={()=>open('确定选项')}>缩小问题，重新问杯</button>}</section>}<section className="ritual-controls"><div className="hold-row"><button className={`hold ${ritual.left ? 'held' : ''}`} disabled={ritual.busy} {...holds('left')}>持左筊 <kbd>{keymap[1].replace('Digit', '')}</kbd></button><span>双手持起<br />松手掷杯</span><button className={`hold ${ritual.right ? 'held' : ''}`} disabled={ritual.busy} {...holds('right')}>持右筊 <kbd>{keymap[2].replace('Digit', '')}</kbd></button></div><button className="single-hand" disabled={ritual.busy} onClick={() => {
                if (ritual.armed) {
                    input('left', false);
                    input('right', false);
                }
                else {
                    input('left', true);
                    input('right', true);
                }
            }}>{ritual.armed ? '松手掷杯' : '单手模式：持起双筊'}</button><div className="tools"><button disabled={ritual.busy} aria-pressed={ceremony.candles} onClick={() => action(1, true)}>{ceremony.candles ? "蜡烛已点" : "点蜡烛"}</button><button disabled={ritual.busy} aria-pressed={ceremony.incense} onClick={() => action(4, true)}>{ceremony.incense ? "三炷香已上" : "上三炷香"}</button><button disabled={ritual.busy} onClick={() => action(5, true)}>{quiet ? '离开静心' : '静心'}</button><button onClick={() => open('杯记')}>杯记 {session.casts.length}</button><button disabled={ritual.busy} aria-pressed={ceremony.lamp} onClick={() => action(7, true)}>添油</button><button disabled={ritual.busy} onClick={() => void soundCourtyard('bell')}>晨钟</button><button disabled={ritual.busy} onClick={() => void soundCourtyard('drum')}>暮鼓</button><button disabled={ritual.busy} onClick={finish}>结束问事</button></div></section></>}
 {effect && <div className="ritual-effect" aria-live="polite">{effect}</div>}{!panel && notice && <div className="toast" role="status">{notice}</div>}
 {panel && <dialog ref={dialog} className="panel" onCancel={() => { setPanel(null); setMapping(null); }}><div className="panel-top"><div><p className="eyebrow">跋桮 BuaBui</p><h2>{panel}</h2></div><button aria-label="关闭" onClick={() => { setPanel(null); setMapping(null); }}>×</button></div><div className="panel-body">{notice && <p className="panel-notice" role="status">{notice}</p>}
 {panel === '确定选项' && <Options previous={session} confirm={(decision,question)=>{
     if(session.casts.length || session.decision || history.some(x=>x.id===session.id)) update({...session,endedAt:new Date().toISOString()});
     update({...newSession(),decision,question});
     setRevealed(false);
     setPanel(null);
     setView('ritual');
 }}/>}
 {panel === '杯记' && <><Summary s={session}/><p>一件心事，可以问很多杯。这里按落杯顺序保留本次记录。</p><ol className="cast-list">{session.casts.map(x => <li key={x.id}><span>第 {x.sequenceNumber} 杯</span><strong>{x.result}</strong><span>{meaning[x.result].face}</span><time>{new Date(x.timestamp).toLocaleTimeString('zh-CN')}</time></li>)}</ol>{!session.casts.length && <p className="empty">还没有杯落。心念准备好了，再开始。</p>}<div className="actions"><button className="primary" disabled={ritual.busy} onClick={() => save()}>保存到心念簿</button><button disabled={!session.casts.length} onClick={share}>分享杯记</button><button onClick={() => download(JSON.stringify(current.current, null, 2), '跋桮-本次杯记.json')}>导出本次</button><button disabled={ritual.busy} onClick={() => save(true)}>保存并结束</button></div><p className="muted">分享卡片只含日期和杯序，不包含心事、感受与笔记。</p></>}
 {panel === '杯落之后' && <><p>看到结果的第一瞬间，你心里是什么感觉？</p><label>此刻感受<select value={session.feeling} onChange={e => update({ ...current.current, feeling: e.target.value })}><option value="">可以暂时不选</option>{['安心', '失落', '犹豫', '释然', '仍想再等等'].map(x => <option key={x}>{x}</option>)}</select></label>{d && result && <ChoicePicker s={session} c={result} update={update}/>}<label>这次所念（可选）<input readOnly={!!d} maxLength={240} value={session.question} onChange={e => update({ ...current.current, question: e.target.value })} placeholder="不必说出来，也可以留在心里"/></label><label>给自己的几句话<textarea maxLength={4000} rows={5} value={session.note} onChange={e => update({ ...current.current, note: e.target.value })}/></label><blockquote>这个结果让你更靠近自己的期待了吗？<br />眼下有什么小事，是你可以亲手做的？</blockquote><p className="muted">这是自我回顾提示。AI 尚未接入。</p><button className="primary" disabled={ritual.busy} onClick={() => save()}>保存这份心念</button></>}
 {panel === '心念簿' && <><p>记录保存在当前浏览器中。清除浏览器数据会清除记录，可以先导出备份。</p>{history.length === 0 && <p className="empty">心念簿还空着，等你留下一次问杯。</p>}{history.map(s => <article className="record" key={s.id}><div><time>{new Date(s.startedAt).toLocaleString('zh-CN')}</time><small>{s.saved ? '已保存' : '草稿'} · {s.casts.length} 杯</small></div><h3>{s.question || '心有所念，无须言说'}</h3><p>{s.casts.map(x => `${x.sequenceNumber}.${x.result}`).join(' / ') || '尚未掷杯'}</p><Summary s={s}/><p>{s.feeling} {s.note}</p><details><summary>编辑心念</summary><label>所念<input readOnly={!!s.decision} maxLength={240} defaultValue={s.question} onBlur={e => {
                        if(s.decision)return; const n = { ...s, question: e.target.value };
                        if (n.id === current.current.id)
                            update(n);
                        else {
                            setHistory(h => h.map(x => x.id === n.id ? n : x));
                            void persist(n).catch(() => { });
                        }
                    }}/></label><label>笔记<textarea maxLength={4000} defaultValue={s.note} onBlur={e => {
                        const n = { ...s, note: e.target.value };
                        if (n.id === current.current.id)
                            update(n);
                        else {
                            setHistory(h => h.map(x => x.id === n.id ? n : x));
                            void persist(n).catch(() => { });
                        }
                    }}/></label></details><button disabled={ritual.busy} onClick={() => erase(s.id)}>删除记录</button></article>)}<div className="actions"><button onClick={() => download(JSON.stringify(history, null, 2), '跋桮-心念簿备份.json')}>导出所有记录</button><button disabled={ritual.busy} onClick={() => erase()}>清除本地记录</button></div></>}
 {panel === '闽南文化馆' && <><p className="intro">一对木筊，一方红砖庭院。<br />从器物与建筑，走进闽南的日常文化。</p><article className="culture"><h3>01 / 一平一凸，杯落有形</h3><p>筊常见为一对新月形器物，每枚有平面与凸面。地域称呼与仪式习惯会有不同，本产品采用常见的三种释义。</p><div className="omens">{Object.entries(meaning).map(([k, v]) => <div key={k}><strong>{k}</strong><small>{v.face}</small><p>{v.text}</p></div>)}</div><a href="https://collections.nmth.gov.tw/CollectionContent.aspx?a=132&rno=2003.001.0580.0001" target="_blank" rel="noreferrer">资料：国立台湾历史博物馆 · 筊杯藏品 ↗</a></article><article className="culture"><h3>02 / 红砖 · 温暖的建筑底色</h3><p>晋江科任村的传统建筑展示红砖、白石与木构的组合。庭院的红砖色来自这类闽南建筑语言。</p><a href="https://www.jinjiang.gov.cn/yxjj/szjj/jsjs/202406/t20240603_3043246.htm" target="_blank" rel="noreferrer">资料：晋江市人民政府 · 科任村 ↗</a></article><article className="culture"><h3>03 / 燕尾脊 · 向天空舒展</h3><p>屋脊两端上扬，像燕子的尾翼。数字庭院用简化的曲线表现这一建筑特征。</p></article><article className="culture"><h3>04 / 出砖入石 · 墙上的节奏</h3><p>砖与石交错构成墙面。晋江布政衙的相关介绍记录了这类墙体做法。庭院以程序纹理呈现其质感，不复制具体古建筑。</p><a href="https://www.jinjiang.gov.cn/yxjj/szjj/jsjs/202201/t20220127_2692310.htm" target="_blank" rel="noreferrer">资料：晋江市人民政府 · 布政衙 ↗</a></article><article className="culture"><h3>05 / 跋桮 · 名字里的乡音</h3><p>产品沿用「跋桮 BuaBui」作为品牌名。闽南语称呼、文字写法和读音因地区而异，语音示范等待当地说话者核对。</p></article><p className="muted">本体验用于文化体验和自我回顾。数字结果采用两枚独立等概率正反面，不代表真实木筊的物理概率。</p></>}
 {panel === '设置' && <><h3>感官体验</h3><label className="check"><input type="checkbox" checked={sound} onChange={e => setSound(e.target.checked)}/>开启声音</label><label>音量<input type="range" min="0" max="1" step=".05" value={volume} onChange={e => setVolume(Number(e.target.value))}/></label><label className="check"><input type="checkbox" checked={reduced} onChange={e => setReduced(e.target.checked)}/>减少动画</label><label className="check"><input type="checkbox" checked={low} onChange={e => setLow(e.target.checked)}/>轻量场景（降低渲染负担）</label><h3>按键映射</h3>{mappingReview && <div className="mapping-review" role="status"><p>旧版自定义按键已按原功能保留。请核对下方八项映射。</p><button onClick={() => setMappingReview(false)}>已核对映射</button></div>}<p>默认数字 1 点蜡烛，2/3 持筊，4 上三炷香，5 静心，6 杯记，7 添油；8 返回首页并保留本次问事。两筊先后松开也只落一杯。</p><div className="keymap">{keyNames.map((n, i) => <button key={n} onClick={() => setMapping(i)}>{n}<kbd>{mapping === i ? '请按键…' : keymap[i]}</kbd></button>)}</div><h3>EasyInput V2.0 设备</h3><p>{connection}。USB 键盘模式直接使用，网页无法单独识别普通键盘设备。</p><label className="check"><input type="checkbox" checked={wheel} onChange={e=>setWheel(e.target.checked)}/>旋钮调音量（本次开启，也响应鼠标滚轮）</label>
<p>在问杯画面转动滚轮型旋钮，每步调整 5%。</p>
<button onClick={async()=>{if(board){setBoard(undefined);return}
try {const selected=await chooseLights(); if(selected){await selected.sendFeatureReport(18,lightFrame(2)).catch(async e=>{await selected.close();throw e});setBoard(selected)}}
catch(e){say(e instanceof Error && e.message.includes('设备缺少')?e.message:'无法连接灯光，请用 Chrome 或 Edge 打开独立版并选择 EasyInput AI。')}}}>{board?'断开状态灯':'连接 USB 状态灯'}</button>
<p>兼容 Maker 固件可显示点烛暖黄、持筊蓝色、落杯绿色。网页授权受限时请用独立版。灯光与旋钮需实板验证。</p><h3>串口桥接（可选）</h3><p>仅用于已适配下列协议的设备。</p><label>串口波特率<select value={baud} onChange={e => setBaud(Number(e.target.value))}>{[9600, 57600, 115200, 230400].map(n => <option key={n}>{n}</option>)}</select></label><label className="check"><input type="checkbox" checked={protocol} onChange={e => setProtocol(e.target.checked)}/>我的设备已输出本项目约定的换行 JSON 协议</label><code>{'{"key":2,"pressed":true} 或 {"rotary":1}'}</code><p>{device}</p><button disabled={!protocol || !serialSupported() || device === '连接中…'} onClick={async () => {
                    if (disconnect.current) {
                        await disconnect.current();
                        disconnect.current = undefined;
                        return;
                    }
                    setDevice('连接中…');
                    try {
                        disconnect.current = await connectDevice(baud, d => {
                            setDevice('串口已连接 · 已收到数据');
                            if ('rotary' in d)
                                setVolume(v => Math.max(0, Math.min(1, v + d.rotary * .05)));
                            else
                                latestAction.current(d.key, d.pressed);
                        }, () => { disconnect.current = undefined; cancel(); setDevice('已断开'); });
                        setDevice('串口已打开 · 等待按键数据');
                    }
                    catch (e) {
                        setDevice((e as Error).message);
                    }
                }}>{disconnect.current ? '断开设备' : '选择串口连接'}</button>{!serialSupported() && <p className="muted">请使用桌面 Chrome / Edge 打开本地预览以连接串口。</p>}<h3>AI 与隐私</h3><p>AI 尚未配置，核心问杯完全在本地运行。心事和记录不会上传。</p><p className="muted">当前声音为合成木质音效，等待实录素材替换；添油为象征性互动，没有支付。</p></>}
 </div></dialog>}</main>;
}
