import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Original stylised seated wooden icon, with ceremonial crown and wide-sleeved robe. */
export function createMazu() {
    const statue=new T.Group();statue.name='Mazu_Seated_Statue';statue.userData.identity='媽祖';
    const red=new T.MeshStandardMaterial({color:'#873327',roughness:.72});
    const gold=new T.MeshStandardMaterial({color:'#c2a064',metalness:.38,roughness:.52});
    const skin=new T.MeshStandardMaterial({color:'#986348',roughness:.76});
    const dark=new T.MeshStandardMaterial({color:'#392c24',roughness:.85});
    const wood=new T.MeshStandardMaterial({color:'#512f24',roughness:.80});
    const add=(geometry:T.BufferGeometry,material:T.Material,x=0,y=0,z=0)=>{
        const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);statue.add(mesh);return mesh;
    };
    const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material)=>add(new RoundedBoxGeometry(w,h,d,2,.02),m,x,y,z);
    const oval=(x:number,y:number,z:number,sx:number,sy:number,sz:number,m:T.Material)=>{
        const mesh=add(new T.SphereGeometry(1,24,16),m,x,y,z);mesh.scale.set(sx,sy,sz);return mesh;
    };
    const curve=(points:number[][],radius:number,m:T.Material)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),32,radius,8,false),m);
    const turned=(profile:number[][],m:T.Material,x:number,y:number,z:number)=>add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),48),m,x,y,z);
    box(1.50,.18,1.02,0,.09,0,wood);box(1.42,.045,.96,0,.20,0,gold);
    box(1.20,.18,.72,0,.62,-.09,wood);
    box(1.08,1.65,.13,0,1.28,-.36,wood);
    for(const side of [-1,1]) {
        box(.12,1.42,.15,side*.61,1.22,-.31,gold);
        box(.12,.11,.68,side*.63,.91,-.02,wood);
        oval(side*.61,1.99,-.31,.095,.095,.095,gold);
    }
    // Broad knees, draped skirt and a narrower upright chest establish the seated silhouette.
    const skirt=turned([[0,0],[.56,0],[.62,.10],[.58,.38],[.46,.64],[.38,.79]],red,0,.24,.04);skirt.scale.z=.65;
    oval(0,.94,.10,.46,.40,.25,red);
    oval(0,.66,.22,.55,.22,.34,red);
    for(let i=-3;i<=3;i++) {
        const x=i*.13;
        curve([[x*.65,.82,.37],[x*.88,.61,.49],[x,.35,.43]],.014,gold);
    }
    for(const side of [-1,1]) {
        const sleeve=turned([[0,0],[.16,0],[.24,.08],[.25,.27],[.19,.47],[0,.49]],red,side*.50,.75,.01);
        sleeve.rotation.z=side*-.37;sleeve.scale.z=.9;
        curve([[side*.28,1.19,.23],[side*.47,1.13,.22],[side*.59,.91,.26],[side*.40,.79,.37]],.045,gold);
        oval(side*.32,.79,.39,.13,.05,.075,skin);
        for(let finger=0;finger<4;finger++) curve([[side*.34,.80,.35+finger*.025],[side*.22,.79,.35+finger*.025],[side*.19,.77,.35+finger*.025]],.013,skin);
        oval(side*.30,.83,.39,.065,.02,.023,skin);
        oval(side*.22,.31,.43,.14,.07,.18,dark);
        curve([[side*.18,1.28,.26],[side*.11,1.07,.36],[side*.12,.91,.37]],.026,gold);
    }
    // Small carved facial features, rather than painted eyeballs or a cartoon smile.
    oval(0,1.41,.08,.09,.15,.085,skin);
    oval(0,1.70,.10,.215,.27,.175,dark);
    const face=turned([[0,0],[.09,.025],[.16,.09],[.185,.22],[.17,.37],[.10,.46],[0,.48]],skin,0,1.43,.17);face.scale.z=.82;
    oval(0,1.66,.335,.026,.068,.035,skin);
    oval(0,1.615,.35,.037,.018,.018,skin);
    for(const side of [-1,1]) {
        oval(side*.183,1.68,.17,.031,.073,.037,skin);
        curve([[side*.035,1.765,.295],[side*.078,1.787,.300],[side*.123,1.767,.278]],.009,dark);
        curve([[side*.036,1.721,.315],[side*.079,1.713,.322],[side*.119,1.719,.290]],.006,dark);
    }
    curve([[-.041,1.55,.298],[0,1.545,.312],[.041,1.55,.298]],.005,dark);
    oval(0,1.88,.08,.20,.11,.17,dark);
    // Flat-topped crown, central ornament and nine restrained bead strands.
    turned([[0,0],[.20,0],[.22,.07],[.18,.17],[.17,.24]],gold,0,1.87,.08);
    box(.64,.045,.42,0,2.125,.08,gold);
    box(.58,.025,.38,0,2.158,.08,red);
    oval(0,2.04,.27,.041,.052,.019,red);
    for(let i=-4;i<=4;i++) {
        const x=i*.062;
        curve([[x,2.12,.30],[x,1.94,.31]],.004,gold);
        for(let b=0;b<3;b++) oval(x,2.06-b*.052,.31,.009,.013,.009,gold);
    }
    for(const side of [-1,1]) {
        curve([[side*.21,2.05,.05],[side*.26,1.83,.01],[side*.29,1.52,.02]],.025,gold);
        oval(side*.22,1.91,.23,.04,.023,.022,gold);
    }
    const medallion=add(new T.TorusGeometry(.10,.017,8,32),gold,0,1.07,.355);
    medallion.scale.y=1.12;
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;oval(Math.cos(a)*.067,1.07+Math.sin(a)*.073,.365,.022,.028,.008,gold);}
    // Merge by material so crown beads and robe trim do not add many draw calls.
    const buckets=new Map<T.Material,T.BufferGeometry[]>();
    for(const child of [...statue.children]) {
        const mesh=child as T.Mesh;mesh.updateMatrix();const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
        geometry.applyMatrix4(mesh.matrix);geometry.deleteAttribute('uv');const material=mesh.material as T.Material;
        const parts=buckets.get(material)??[];parts.push(geometry);buckets.set(material,parts);mesh.geometry.dispose();statue.remove(mesh);
    }
    for(const [material,parts] of buckets){const mesh=add(mergeGeometries(parts)!,material);mesh.castShadow=mesh.receiveShadow=true;parts.forEach(g=>g.dispose());}
    return statue;
}
