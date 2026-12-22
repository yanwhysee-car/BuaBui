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
    assert.deepEqual(migrated.keymap.slice(1), ['KeyW', 'KeyE', 'KeyQ', 'KeyR', 'KeyT', 'KeyY']);
    assert.equal(new Set(migrated.keymap).size, 7);
    assert.deepEqual(migrateKeymap(migrated.keymap), { keymap: migrated.keymap, review: false });
    const collision = migrateKeymap(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'KeyA']);
    assert.equal(collision.keymap[0], 'Digit6');
    for (const invalid of [['Tab', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'], Array(6).fill('Digit1'), null])
        assert.deepEqual(migrateKeymap(invalid).keymap, defaultKeymap);
});
