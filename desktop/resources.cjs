const path = require('node:path');

function resourcePath(root, requestUrl) {
    const url = new URL(requestUrl);
    if (url.protocol !== 'buabui:' || url.host !== 'app') throw new Error('Invalid resource origin');
    const name = decodeURIComponent(url.pathname);
    if (name.includes('\\') || name.includes('\0') || name.includes(':')) throw new Error('Invalid resource path');
    const file = path.resolve(root, '.' + (name === '/' ? '/index.html' : name));
    const relative = path.relative(root, file);
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Resource outside bundle');
    return file;
}

module.exports = { resourcePath };
