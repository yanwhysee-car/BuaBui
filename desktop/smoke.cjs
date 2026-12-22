const assert = require('node:assert/strict');
const { app } = require('electron');

module.exports = async window => {
    const contents = window.webContents;
    const evaluate = code => contents.executeJavaScript(code);
    const waitFor = async code => {
        for (let attempt = 0; attempt < 100; attempt++) {
            if (await evaluate(code)) return;
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        throw new Error('Desktop check timed out: ' + code);
    };
    await waitFor("document.querySelector('.home-copy .primary')?.disabled === false");
    assert.equal(await evaluate('window.isSecureContext'), true);
    assert.equal(await evaluate('typeof window.require'), 'undefined');
    await evaluate("document.querySelector('.home-copy .primary').click()");
    await waitFor("!!document.querySelector('.ritual-controls')");
    await waitFor("!!document.querySelector('canvas')");
    const key = (type, keyCode) => contents.sendInputEvent({ type, keyCode });
    key('keyDown', '1'); key('keyUp', '1');
    await waitFor("document.querySelector('.tools button')?.getAttribute('aria-pressed') === 'true'");
    key('keyDown', '2'); key('keyDown', '3');
    await waitFor("document.querySelectorAll('.hold.held').length === 2");
    key('keyUp', '2'); key('keyUp', '3');
    await waitFor("!!document.querySelector('.result-card')");
    await waitFor(`new Promise((resolve, reject) => {
        const request = indexedDB.open('buabui-private-notebook', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            const read = db.transaction('sessions').objectStore('sessions').getAll();
            read.onsuccess = () => { db.close(); resolve(read.result.some(s => s.casts.length === 1)); };
            read.onerror = () => { db.close(); reject(read.error); };
        };
    })`);
    contents.reload();
    await waitFor("document.querySelector('.home-copy .primary')?.disabled === false");
    await evaluate("document.querySelector('.home-copy .primary').click()");
    await waitFor("document.body.innerText.includes('杯记 1')");
    console.log('DESKTOP_SMOKE_PASS: secure origin, sandbox, 3D canvas, KEY1 candle, KEY2/3 cast, IndexedDB persistence');
    app.exit(0);
};
