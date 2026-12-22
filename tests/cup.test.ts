import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { cupGeometry } from '../src/cupGeometry.ts';

test('cup inner and outer side walls are visible from outside in both resting orientations', () => {
    const geometry=cupGeometry(),material=new T.MeshBasicMaterial({side:T.FrontSide});
    const cup=new T.Mesh(geometry,material),ray=new T.Raycaster();
    for(const rotation of [0,Math.PI]) {
        cup.rotation.x=rotation;cup.updateMatrixWorld(true);
        for(const j of [8,16,22,30,36]) for(const radius of [.10,.60]) {
            const a=Math.PI*j/44,sign=radius===.60?1:-1;
            const point=new T.Vector3(radius*Math.sin(a)-.22,.03,.98*Math.cos(a));
            const normal=new T.Vector3(.98*Math.sin(a)*sign,0,radius*Math.cos(a)*sign).normalize();
            const origin=point.clone().addScaledVector(normal,.4).applyMatrix4(cup.matrixWorld);
            const direction=normal.clone().negate().transformDirection(cup.matrixWorld);
            ray.set(origin,direction);
            const hit=ray.intersectObject(cup)[0];
            assert.ok(hit,`side visible at ${j}, radius ${radius}, rotation ${rotation}`);
            assert.ok(Math.abs(hit.distance-.4)<.01,'nearest surface is the side wall, not the opposite wall behind a hole');
        }
    }
    geometry.dispose();material.dispose();
});
