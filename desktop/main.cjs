const { app, BrowserWindow, dialog, net, protocol, session, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { resourcePath } = require('./resources.cjs');

const smoke = process.argv.includes('--smoke-test');
app.setName('BuaBui');
app.setAppUserModelId('org.buabui.desktop');
if (smoke) {
    const { mkdtempSync } = require('node:fs');
    app.setPath('userData', mkdtempSync(path.join(require('node:os').tmpdir(), 'buabui-smoke-')));
}
protocol.registerSchemesAsPrivileged([{ scheme: 'buabui', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let window;
if (!smoke && !app.requestSingleInstanceLock()) {
    app.quit();
} else {
    app.on('second-instance', () => {
        if (!window) return;
        if (window.isMinimized()) window.restore();
        window.show();
        window.focus();
    });
    app.whenReady().then(async () => {
        protocol.handle('buabui', async request => {
            if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
            try {
                return await net.fetch(pathToFileURL(resourcePath(path.join(app.getAppPath(), 'dist'), request.url)).href);
            } catch {
                return new Response('Resource unavailable', { status: 404 });
            }
        });
        session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
        session.defaultSession.setPermissionCheckHandler(() => false);
        window = new BrowserWindow({
            width: 1440, height: 960, minWidth: 900, minHeight: 650,
            title: '跋桮 BuaBui', backgroundColor: '#26352b', show: !smoke,
            webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
        });
        window.removeMenu();
        window.webContents.setWindowOpenHandler(({ url }) => {
            if (url.startsWith('https://')) void shell.openExternal(url);
            return { action: 'deny' };
        });
        window.webContents.on('will-navigate', (event, url) => {
            if (!url.startsWith('buabui://app/')) event.preventDefault();
        });
        await window.loadURL('buabui://app/');
        if (smoke) await require('./smoke.cjs')(window);
    }).catch(error => {
        console.error(error);
        if (!smoke) dialog.showErrorBox('BuaBui 启动失败', error.message);
        app.exit(1);
    });
}
app.on('window-all-closed', () => app.quit());
