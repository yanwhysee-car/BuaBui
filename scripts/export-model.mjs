import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createTemple } from '../src/temple.ts';

// GLTFExporter reads its output Blob through FileReader, which Node does not provide.
globalThis.FileReader=class {
    result=null;
    readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});}
    readAsDataURL(blob){blob.arrayBuffer().then(result=>{this.result=`data:${blob.type};base64,${Buffer.from(result).toString('base64')}`;this.onloadend?.();});}
};
const model=createTemple();
const binary=await new GLTFExporter().parseAsync(model,{binary:true});
assert.equal(new DataView(binary).getUint32(0,true),0x46546c67);
const loaded=await new GLTFLoader().parseAsync(binary,'');
assert.ok(loaded.scene.children.length>0,'export can be imported again');
await fs.mkdir('public/models',{recursive:true});
await fs.writeFile('public/models/buabui-temple.glb',Buffer.from(binary));
console.log(`Validated temple model: ${(binary.byteLength/1024/1024).toFixed(2)} MB`);
