import * as T from 'three';

export function cupGeometry() {
    // A crescent with one planar face and one rounded face; no third-party model assets.
    const n = 44, m = 12, verts: number[] = [], idx: number[] = [];
    for (let side = 0; side < 2; side++)
        for (let j = 0; j <= n; j++)
            for (let k = 0; k <= m; k++) {
                const a = Math.PI * j / n, u = k / m;
                const inner = .10 * Math.sin(a), outer = .60 * Math.sin(a);
                verts.push(inner + (outer - inner) * u - .22, side === 0 ? .08 : -.02 - .27 * Math.sin(Math.PI * u) * Math.sin(a), .98 * Math.cos(a));
            }
    const count = (n + 1) * (m + 1);
    for (let side = 0; side < 2; side++)
        for (let j = 0; j < n; j++)
            for (let k = 0; k < m; k++) {
                const a = side * count + j * (m + 1) + k, b = a + 1, c = a + m + 1, d = c + 1;
                if (side === 0)
                    idx.push(a, b, c, b, d, c);
                else
                    idx.push(a, c, b, b, c, d);
            }
    // Side walls must face outward, otherwise back-face culling exposes the courtyard through them.
    for (let j = 0; j < n; j++)
        for (const k of [0, m]) {
            const a = j * (m + 1) + k, b = (j + 1) * (m + 1) + k;
            if (k === 0)
                idx.push(a, b, a + count, b, b + count, a + count);
            else
                idx.push(a, a + count, b, b, a + count, b + count);
        }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.setIndex(idx);
    g.setAttribute('uv', new T.Float32BufferAttribute(verts.flatMap((_,i)=>i%3===0?[verts[i]/.6+.5,verts[i+2]/2+.5]:[]),2));
    g.computeVertexNormals();
    return g;
}
