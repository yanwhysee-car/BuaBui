import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Carved stone relief: broad coiled torso and a side-facing, open-jawed head. */
export function createDragonRelief(stone:T.Material, highlight:T.Material, recess:T.Material) {
    const relief=new T.Group(); relief.name='Carved_Dragon_Relief';
    const body=new T.Group(),head=new T.Group();relief.add(body,head);
    head.position.set(0,2.85,.36);
    const part=(geometry:T.BufferGeometry,parent:T.Group,material=stone)=>{
        const mesh=new T.Mesh(geometry,material);parent.add(mesh);return mesh;
    };
    const ellipsoid=(x:number,y:number,z:number,sx:number,sy:number,sz:number,parent:T.Group,material=stone)=>{
        const mesh=part(new T.SphereGeometry(1,16,12),parent,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);return mesh;
    };
    const curve=(points:number[][],radius:number,parent:T.Group,material=stone)=>{
        const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
        return part(new T.TubeGeometry(path,Math.max(24,points.length*6),radius,10,false),parent,material);
    };
    const silhouette=(points:number[][],depth:number,parent:T.Group,material=stone)=>{
        const shape=new T.Shape(points.map(p=>new T.Vector2(...p)));
        const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:3,steps:1});
        geometry.translate(0,0,-depth/2);return part(geometry,parent,material);
    };
    const path=new T.CatmullRomCurve3(Array.from({length:65},(_,i)=>{
        const t=i/64,a=-Math.PI/2+t*Math.PI*3.6;
        return new T.Vector3(Math.cos(a)*.31,.37+t*2.38,Math.sin(a)*.31);
    }));
    const torso=new T.TubeGeometry(path,128,.135,16,false),positions=torso.attributes.position;
    for(let ring=0;ring<=128;ring++) {
        const t=ring/128,center=path.getPointAt(t),thickness=.30+.70*Math.sin(Math.PI*t/2);
        for(let j=0;j<=16;j++) {const i=ring*17+j,v=new T.Vector3().fromBufferAttribute(positions,i);v.sub(center).multiplyScalar(thickness).add(center);positions.setXYZ(i,v.x,v.y,v.z);}
    }
    torso.computeVertexNormals();part(torso,body);
    curve([[.10,2.62,.23],[-.10,2.76,.34],[-.12,2.94,.36]],.14,body);
    // Overlapping scale plates follow the outer radius, rather than dots along a rope.
    const scales=new T.InstancedMesh(new T.SphereGeometry(1,10,8),highlight,72*3),pose=new T.Object3D();let n=0;
    for(let i=0;i<72;i++) {
        const t=.10+i/72*.85,p=path.getPointAt(t),radial=new T.Vector3(p.x,0,p.z).normalize();
        for(let row=-1;row<=1;row++) {
            const normal=radial.clone().applyAxisAngle(new T.Vector3(0,1,0),row*.23);
            pose.position.copy(p).addScaledVector(normal,.118).add(new T.Vector3(0,row*.033,0));
            pose.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);pose.scale.set(.050,.033,.017);pose.updateMatrix();scales.setMatrixAt(n++,pose.matrix);
        }
        if(i%4===0) {
            const fin=silhouette([[0,0],[.03,.11],[.09,.035],[.055,-.025]],.028,body,highlight);
            fin.position.copy(p).addScaledVector(radial,.12);fin.rotation.y=Math.atan2(radial.x,radial.z);
        }
    }
    scales.name='Dragon_Scale_Plates';scales.castShadow=scales.receiveShadow=true;relief.add(scales);
    for(const t of [.29,.65]) for(const side of [-1,1]) {
        const p=path.getPointAt(t);
        curve([[p.x,p.y,p.z],[side*.36,p.y+.12,.28],[side*.48,p.y-.07,.32],[side*.39,p.y-.19,.34]],.062,body);
        ellipsoid(side*.39,p.y-.19,.34,.095,.075,.06,body);
        for(let digit=0;digit<3;digit++) {
            curve([[side*.39,p.y-.19,.34],[side*(.34+digit*.065),p.y-.27,.40],[side*(.30+digit*.075),p.y-.31,.31]],.026,body,highlight);
        }
    }
    // Angular brow and narrow snout; the gap between the jaws stays visibly open.
    silhouette([[-.21,-.06],[-.24,.10],[-.13,.23],[.03,.24],[.14,.15],[.32,.13],[.40,.075],[.39,.005],[.19,-.015],[.08,-.07]],.24,head);
    silhouette([[-.14,-.07],[-.04,-.20],[.14,-.21],[.33,-.12],[.37,-.09],[.20,-.095],[.07,-.12],[0,-.03]],.18,head);
    ellipsoid(-.04,.12,0,.18,.17,.17,head);
    ellipsoid(.32,.105,0,.105,.055,.13,head);
    for(const side of [-1,1]) {
        ellipsoid(.32,.115,side*.114,.025,.019,.012,head,recess);
        ellipsoid(.05,.13,side*.154,.047,.028,.014,head,recess);
        curve([[-.025,.155,side*.166],[.025,.20,side*.173],[.11,.17,side*.147]],.036,head,highlight);
        curve([[-.12,.21,side*.10],[-.23,.36,side*.12],[-.20,.55,side*.15],[-.12,.64,side*.17]],.034,head,highlight);
        curve([[-.23,.36,side*.12],[-.32,.44,side*.15],[-.36,.53,side*.17]],.023,head,highlight);
        curve([[.30,.035,side*.11],[.33,-.04,side*.24],[.19,-.16,side*.29],[.07,-.14,side*.31]],.018,head,highlight);
        for(let i=0;i<4;i++) {
            const mane=silhouette([[0,0],[-.11,.025],[-.21,.16],[-.065,.09],[.02,.06]],.04,head,highlight);
            mane.position.set(-.16-i*.025,.09-i*.08,side*.13);mane.rotation.x=side*.25;
        }
        for(const x of [.16,.29]) {
            const fang=part(new T.ConeGeometry(.023,.085,10),head,highlight);fang.position.set(x,-.052,side*.078);fang.rotation.z=Math.PI;
        }
    }
    curve([[-.04,-.18,0],[-.17,-.32,.04],[-.10,-.40,.08],[.02,-.38,.09]],.04,head,highlight);
    // Merge carvings by material to keep the four pillars inexpensive to draw.
    function mergeParts(group:T.Group,name:string) {
        group.updateMatrix();const buckets=new Map<T.Material,T.BufferGeometry[]>();
        for(const child of [...group.children]) {
            const mesh=child as T.Mesh;mesh.updateMatrix();const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();geometry.applyMatrix4(mesh.matrix);geometry.deleteAttribute('uv');
            const material=mesh.material as T.Material;const bucket=buckets.get(material)??[];bucket.push(geometry);buckets.set(material,bucket);mesh.geometry.dispose();group.remove(mesh);
        }
        let first=true;
        for(const [material,geometries] of buckets) {const geometry=mergeGeometries(geometries)!;const mesh=part(geometry,group,material);mesh.name=first?name:name+'_Details';first=false;mesh.castShadow=mesh.receiveShadow=true;geometries.forEach(g=>g.dispose());}
    }
    mergeParts(body,'Coiled_Dragon_Body');mergeParts(head,'Dragon_Head');
    // Names on groups remain stable for exported-model inspection.
    body.name='Dragon_Carved_Torso';head.name='Dragon_Head_Group';
    return relief;
}
