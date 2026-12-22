import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createTemple } from '../src/temple.ts';
import { createDragonRelief } from '../src/dragonColumn.ts';

test('dragon jaws have a visible opening between solid upper and lower silhouettes',()=>{
    const material=new T.MeshStandardMaterial(),dragon=createDragonRelief(material,material,material);
    dragon.updateMatrixWorld(true);
    const head=dragon.getObjectByName('Dragon_Head_Group')!,ray=new T.Raycaster();
    const hits=(y:number)=>{ray.set(new T.Vector3(.24,y,1).applyMatrix4(head.matrixWorld),new T.Vector3(0,0,-1));return ray.intersectObject(head,true).length;};
    assert.ok(hits(.10)>0,'upper snout visible');assert.equal(hits(-.065),0,'mouth is open');assert.ok(hits(-.14)>0,'lower jaw visible');
    dragon.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});material.dispose();
});

test('remodelled courtyard has valid geometry, instance transforms and architectural bounds', () => {
    const model=createTemple();let roofs=0,meshes=0;
    model.traverse(object=>{
        if(object.name==='Curved_Terracotta_Roof') roofs++;
        if(!(object instanceof T.Mesh)) return;
        meshes++;
        for(const attribute of Object.values(object.geometry.attributes)) {
            assert.ok(Array.from(attribute.array).every(Number.isFinite), `${object.name}: finite vertices`);
        }
        const vertices=object.geometry.attributes.position.count;
        if(object.geometry.index) assert.ok(Array.from(object.geometry.index.array).every(i=>i>=0&&i<vertices));
        if(object instanceof T.InstancedMesh) {
            assert.ok(Array.from(object.instanceMatrix.array).every(Number.isFinite));
            const matrix=new T.Matrix4();
            for(let i=0;i<object.count;i++) {object.getMatrixAt(i,matrix);assert.ok(Math.abs(matrix.determinant())>1e-8,'no uninitialised or collapsed instance');}
        }
    });
    assert.equal(roofs,5);
    const count=(name:string)=>{let n=0;model.traverse(o=>{if(o.name===name)n++;});return n;};
    assert.equal(count('Dragon_Head'),4);
    assert.equal(count('Coiled_Dragon_Body'),4);
    assert.equal(count('Morning_Bell_Pavilion'),1);
    assert.equal(count('Evening_Drum_Pavilion'),1);
    assert.equal(count('Courtyard_Tree_Canopy'),7);
    assert.equal(count('Courtyard_Flowers'),4);
    assert.equal(count('Green_Ceramic_Eave_Pendants'),5);
    assert.equal(count('Curved_Under_Eave_Rafters'),5);
    assert.equal(count('Painted_Porch_Lantern'),2);
    assert.equal(count('Dragon_Scale_Plates'),4);
    const mazu=model.getObjectByName('Mazu_Seated_Statue')!;
    assert.equal(mazu.userData.identity,'媽祖');
    const statueBounds=new T.Box3().setFromObject(mazu);
    assert.ok(statueBounds.max.y<3.5&&statueBounds.min.y>1,'statue stays inside the doorway');
    const sightline=new T.Raycaster(new T.Vector3(0,2.73,-5),new T.Vector3(0,0,-1));
    const visible=sightline.intersectObject(model,true)[0];
    assert.ok(visible&&visible.object.parent===mazu,'statue face visible through the doorway');
    const plaque=model.getObjectByName('Sincere_Heart_Plaque')!;
    assert.equal(plaque.userData.inscription,'心誠則靈');
    const letters=plaque.children.filter(o=>o.name==='Plaque_Character') as T.Mesh[];
    assert.equal(letters.map(o=>o.userData.character).join(''),'心誠則靈');
    letters.forEach((letter,i)=>{
        letter.geometry.computeBoundingBox();const size=letter.geometry.boundingBox!.getSize(new T.Vector3());
        assert.ok(size.x>.20&&size.x<.60&&size.y>.20&&size.y<.60,'readable glyph dimensions');
        if(i>0)assert.ok(letter.position.x<letters[i-1].position.x,'right-to-left inscription');
    });
    assert.ok(meshes>100&&meshes<800,`draw objects: ${meshes}`);
    const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());
    assert.ok(size.x>=40&&size.x<50);assert.ok(size.y>8&&size.y<12);
    model.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
});

test('all five roofs have closed shells and tiles stay inside their eave boundaries', () => {
    const model=createTemple();let checked=0;
    model.traverse(object=>{
        if(!(object instanceof T.Mesh)||object.name!=='Roof_Closed_Shell') return;
        checked++;
        const geometry=object.geometry,indices=geometry.index!;
        const edges=new Map<string,{count:number,direction:number}>();
        for(let i=0;i<indices.count;i+=3) {
            const triangle=[indices.getX(i),indices.getX(i+1),indices.getX(i+2)];
            for(let j=0;j<3;j++) {
                const a=triangle[j],b=triangle[(j+1)%3],key=`${Math.min(a,b)},${Math.max(a,b)}`;
                const edge=edges.get(key)??{count:0,direction:0};edge.count++;edge.direction+=a<b?1:-1;edges.set(key,edge);
            }
        }
        assert.ok([...edges.values()].every(e=>e.count===2&&e.direction===0),'each shell edge is sealed by two outward-facing triangles');
        const tiles=object.parent!.getObjectByName('Individual_Roof_Tiles') as T.Mesh;
        const positions=tiles.geometry.attributes.position;
        const {halfWidth,halfDepth}=object.userData;
        for(let i=0;i<positions.count;i++) {
            assert.ok(Math.abs(positions.getX(i))<halfWidth,'tile stays inside gable edge');
            assert.ok(Math.abs(positions.getZ(i))<halfDepth,'tile stays inside eave edge');
        }
        const material=new T.MeshBasicMaterial({side:T.FrontSide}),shell=new T.Mesh(geometry,material),ray=new T.Raycaster();
        shell.updateMatrixWorld(true);
        geometry.computeBoundingBox();const bounds=geometry.boundingBox!;
        ray.set(new T.Vector3(0,bounds.max.y+1,halfDepth*.5),new T.Vector3(0,-1,0));
        const top=ray.intersectObject(shell)[0];assert.ok(top,'roof visible from above');
        ray.set(new T.Vector3(0,bounds.min.y-1,halfDepth*.5),new T.Vector3(0,1,0));
        const bottom=ray.intersectObject(shell)[0];assert.ok(bottom,'roof underside visible from below');
        assert.ok(Math.abs(top.point.y-bottom.point.y-.16)<.001,'roof has solid thickness');
        material.dispose();
    });
    assert.equal(checked,5);
    model.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
});
