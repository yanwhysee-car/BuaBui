import { packager } from '@electron/packager';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const outputs = await packager({
    dir: root, out: fileURLToPath(new URL('../release/', import.meta.url)),
    name: 'BuaBui', platform: 'win32', arch: 'x64', asar: true, prune: false, overwrite: true,
    ignore: /^\/(?!dist(?:\/|$)|desktop(?:\/|$)|package\.json$)/,
    win32metadata: { CompanyName: 'BuaBui', FileDescription: '跋桮 BuaBui', ProductName: 'BuaBui' }
});
console.log(outputs.join('\n'));
