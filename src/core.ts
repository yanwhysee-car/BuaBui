export type Face = 'flat' | 'convex';
export const defaultKeymap = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8'];
export const keyNames = ['点蜡烛', '持左筊', '持右筊', '上三炷香', '静心', '杯记', '添油', '返回首页'];
export const validCode = (code: string) => /^(Key[A-Z]|Digit[0-9]|Numpad[0-9])$/.test(code);
export function migrateKeymap(value: unknown): {
    keymap: string[];
    review: boolean;
} {
    if (!Array.isArray(value) || ![6, 7, 8].includes(value.length) || !value.every(c => typeof c === 'string' && validCode(c)) || new Set(value).size !== value.length)
        return { keymap: [...defaultKeymap], review: false };
    if (value.length === 8)
        return { keymap: [...value], review: false };
    if (value.every((c, i) => c === defaultKeymap[i]))
        return { keymap: [...defaultKeymap], review: false };
    if (value.length === 7) {
        const extra = ['Digit8', ...defaultKeymap].find(k => !value.includes(k))!;
        return {keymap:[...value,extra], review:extra !== 'Digit8'};
    }
    // Preserve each old function's custom key; choose an unused key for candles.
    const free = [...defaultKeymap, 'Digit8', 'Digit9', 'Digit0'].find(c => !value.includes(c))!;
    return { keymap: [free, value[1], value[2], value[0], value[3], value[4], value[5], ['Digit8', ...defaultKeymap].find(k => k !== free && !value.includes(k))!], review: true };
}
export type Ceremony = {
    candles: boolean;
    incense: boolean;
    lamp: boolean;
};
export const emptyCeremony = (): Ceremony => ({ candles: false, incense: false, lamp: false });
export function activateCeremony(state: Ceremony, key: number): Ceremony {
    const field = key === 1 ? 'candles' : key === 4 ? 'incense' : key === 7 ? 'lamp' : null;
    return field && !state[field] ? { ...state, [field]: true } : state;
}
export type Result = '圣筊' | '笑筊' | '阴筊';
export type Cast = {
    choice?: Choice;
    id: string;
    sessionId: string;
    sequenceNumber: number;
    timestamp: string;
    leftFace: Face;
    rightFace: Face;
    result: Result;
};
export type Session = {
    decision?: Decision;
    id: string;
    startedAt: string;
    endedAt?: string;
    question: string;
    feeling: string;
    note: string;
    saved: boolean;
    casts: Cast[];
};
export type Ritual = {
    left: boolean;
    right: boolean;
    armed: boolean;
    busy: boolean;
};
export const emptyRitual = (): Ritual => ({ left: false, right: false, armed: false, busy: false });
export const newSession = (): Session => ({ id: crypto.randomUUID(), startedAt: new Date().toISOString(), question: '', feeling: '', note: '', saved: false, casts: [] });
export const resultOf = (left: Face, right: Face): Result => left !== right ? '圣筊' : left === 'flat' ? '笑筊' : '阴筊';
export function randomFaces(): [
    Face,
    Face
] {
    const bytes = crypto.getRandomValues(new Uint8Array(2));
    return [bytes[0] & 1 ? 'flat' : 'convex', bytes[1] & 1 ? 'flat' : 'convex'];
}
export function inputStep(state: Ritual, side: 'left' | 'right', pressed: boolean): {
    state: Ritual;
    cast: boolean;
} {
    if (state.busy || state[side] === pressed)
        return { state, cast: false };
    const next = { ...state, [side]: pressed };
    next.armed ||= next.left && next.right;
    const cast = next.armed && !next.left && !next.right;
    if (cast)
        next.busy = true;
    return { state: next, cast };
}
export function addCast(session: Session, faces: [
    Face,
    Face
]): Session {
    if (session.endedAt)
        throw new Error('问事已经结束');
    return { ...session, casts: [...session.casts, { id: crypto.randomUUID(), sessionId: session.id, sequenceNumber: session.casts.length + 1, timestamp: new Date().toISOString(), leftFace: faces[0], rightFace: faces[1], result: resultOf(...faces) }] };
}
export const meaning: Record<Result, {
    face: string;
    text: string;
}> = {
    '圣筊': { face: '一平一凸', text: '常见传统释义为肯定或允准。留意自己看到结果时的第一感受。' },
    '笑筊': { face: '两平', text: '常见传统释义为未得明确回应，可以重新整理所问之事。' },
    '阴筊': { face: '两凸', text: '常见传统释义为否定或不允准。可以留一点时间，再回看心里的期待。' },
};
export type Decision = { template: '做不做' | '二选一' | '先后顺序'; A: string; B: string };
export type Choice = 'A' | 'B' | '待定';
export function lockDecision(d: Decision): Decision | undefined {
    const A = d.A.trim(), B = d.B.trim();
    if (A && B && A !== B) return { ...d, A, B };
}
export function lean(result: Result) {
    return result === '圣筊' ? 'A' : result === '阴筊' ? 'B' : undefined;
}
export function describe(d: Decision, side?: Choice) {
    if (!side || side === '待定') return side ?? '未记录';
    return side + ' · ' + (d.template === '先后顺序' ? '先' : '') + d[side];
}
export function choose(s: Session, id: string, choice: Choice): Session {
    return { ...s, casts: s.casts.map(c => c.id === id ? {...c, choice} : c) };
}
