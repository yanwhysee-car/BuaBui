import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activateCeremony, emptyCeremony, migrateKeymap, defaultKeymap, resultOf, inputStep, emptyRitual, newSession, addCast } from '../src/core.ts';
import { parseDeviceLine } from '../src/device.ts';
test('four combinations and independent Session records', () => {
    assert.deepEqual([resultOf('flat', 'flat'), resultOf('flat', 'convex'), resultOf('convex', 'flat'), resultOf('convex', 'convex')], ['笑筊', '圣筊', '圣筊', '阴筊']);
    let session = addCast(newSession(), ['flat', 'convex']);
    session = addCast(session, ['convex', 'convex']);
    assert.deepEqual(session.casts.map(c => [c.sequenceNumber, c.result]), [[1, '圣筊'], [2, '阴筊']]);
    assert.ok(session.casts.every(c => c.sessionId === session.id));
});
test('device input rejects untrusted or unsupported events', () => {
    assert.deepEqual(parseDeviceLine('{"key":2,"pressed":true}'), { key: 2, pressed: true });
    assert.deepEqual(parseDeviceLine('{"rotary":-1}'), { rotary: -1 });
    for (const line of ['garbage', 'null', '{"key":9,"pressed":true}', '{"key":2,"pressed":"true"}', '{"rotary":100}'])
        assert.equal(parseDeviceLine(line), null);
});
test('both keys must be held; staggered releases trigger once; busy rejects input', () => {
    let step = inputStep(emptyRitual(), 'left', true);
    assert.equal(inputStep(step.state, 'left', false).cast, false);
    step = inputStep(step.state, 'right', true);
    step = inputStep(step.state, 'left', false);
    assert.equal(step.cast, false);
    step = inputStep(step.state, 'right', false);
    assert.equal(step.cast, true);
    assert.equal(inputStep(step.state, 'left', true).cast, false);
    assert.equal(inputStep(step.state, 'right', false).cast, false);
    assert.equal(inputStep(emptyRitual(), 'right', false).cast, false);
});
test('ritual activation is idempotent and independent of cups and oil lamp', () => {
    let state = emptyCeremony();
    const originalSession = newSession();
    for (const key of [1, 4, 7]) {
        const previous = state;
        state = activateCeremony(state, key);
        assert.notEqual(state, previous);
        for (let i = 0; i < 20; i++)
            assert.equal(activateCeremony(state, key), state);
    }
    assert.deepEqual(state, { candles: true, incense: true, lamp: true });
    assert.deepEqual(activateCeremony(emptyCeremony(), 1), { candles: true, incense: false, lamp: false });
    assert.deepEqual(activateCeremony(emptyCeremony(), 7), { candles: false, incense: false, lamp: true });
    assert.equal(activateCeremony(state, 8), state);
    assert.deepEqual(originalSession.casts, []);
});
test('default and custom keyboard settings migrate without losing function bindings', () => {
    assert.deepEqual(migrateKeymap(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6']), { keymap: defaultKeymap, review: false });
    const old = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY'];
    const migrated = migrateKeymap(old);
    assert.equal(migrated.review, true);
    assert.deepEqual(migrated.keymap.slice(1,7), ['KeyW', 'KeyE', 'KeyQ', 'KeyR', 'KeyT', 'KeyY']);
    assert.equal(new Set(migrated.keymap).size, 8);
    assert.deepEqual(migrateKeymap(migrated.keymap), { keymap: migrated.keymap, review: false });
    const collision = migrateKeymap(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'KeyA']);
    assert.equal(collision.keymap[0], 'Digit6');
    for (const invalid of [['Tab', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'], Array(6).fill('Digit1'), null])
        assert.deepEqual(migrateKeymap(invalid).keymap, defaultKeymap);
});
import {lightFrame} from '../src/lights.ts';
test('K8 migration preserves an existing Digit8 binding',()=>{
 const old=['Digit8',...defaultKeymap.slice(1,7)];
 const result=migrateKeymap(old);
 assert.deepEqual(result.keymap,[...old,'Digit1']);
 assert.equal(result.review,true);
 assert.deepEqual(migrateKeymap(defaultKeymap.slice(0,7)).keymap,defaultKeymap);
});
test('status report is temporary and idle clears the timer',()=>{
 const amber=lightFrame(2), idle=lightFrame(0);
 assert.equal(amber.length,16);
 assert.deepEqual([...amber.slice(0,4)],[1,2,0,0]);
 assert.equal(new DataView(amber.buffer).getUint32(8,true),4500);
 assert.equal(new DataView(idle.buffer).getUint32(8,true),0);
});
import {lockDecision, lean, choose, describe} from '../src/core.ts';
test('trim options, reject blanks and duplicate options, map all results',()=>{
 const d={template:'先后顺序' as const,A:' 运动 ',B:'阅读'};
 assert.equal(lockDecision({...d,A:' '}),undefined);
 assert.equal(lockDecision({...d,B:'运动'}),undefined);
 assert.equal(describe(lockDecision(d)!,'A'),'A · 先运动');
 assert.deepEqual([lean('圣筊'),lean('阴筊'),lean('笑筊')],['A','B',undefined]);
});
test('old records need no migration and choices belong to individual casts',()=>{
 const old=addCast(newSession(),['flat','flat']);
 assert.equal(old.decision,undefined);
 const s=addCast(addCast({...newSession(),decision:{template:'做不做',A:'做',B:'暂不做'}},['flat','convex']),['convex','convex']);
 const changed=choose(choose(s,s.casts[0].id,'B'),s.casts[1].id,'待定');
 assert.deepEqual(changed.casts.map(c=>c.choice),['B','待定']);
 assert.equal(s.casts[0].choice,undefined);
 assert.equal(lean(changed.casts[0].result),'A');
});
