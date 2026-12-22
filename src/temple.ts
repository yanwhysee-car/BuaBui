import * as T from 'three';
import { createDragonRelief } from './dragonColumn.ts';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { plaqueGlyphs } from './plaqueGlyphs.ts';
import { createMazu } from './mazu.ts';

/** Original Minnan-inspired courtyard, constructed in metres. No external model assets. */
export function createTemple() {
    const root = new T.Group();
    root.name = 'BuaBui_Minnan_Courtyard';
    const mat = (color: string, roughness = .85, metalness = 0) => new T.MeshStandardMaterial({color, roughness, metalness});
    const limestone = mat('#b6b09e'), stone = mat('#8f948a'), darkStone = mat('#626e65');
    const cedar = mat('#56372b'), carvedWood = mat('#76513a'), paleWood = mat('#b5905b');
    const terracotta = mat('#ab6750'), ridgeStone = mat('#d2c3a5');
    const bronze = mat('#83734d', .45, .65), jade = mat('#5c8276', .52), recess = mat('#272923');
    let seed=86;
    const rand = () => {seed=(seed*1664525+1013904223)>>>0; return seed/4294967296;};
    const add = (geo: T.BufferGeometry, material: T.Material, x=0,y=0,z=0,parent: T.Object3D=root) => {
        geo.normalizeNormals();
        const mesh=new T.Mesh(geo,material); mesh.position.set(x,y,z); mesh.castShadow=mesh.receiveShadow=true; parent.add(mesh); return mesh;
    };
    const box = (w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material,parent:T.Object3D=root) => add(new RoundedBoxGeometry(w,h,d,1,Math.min(.035,w/4,h/4,d/4)),m,x,y,z,parent);
    const lathe = (points:number[][],m:T.Material,x:number,y:number,z:number,parent:T.Object3D=root) => add(new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),48),m,x,y,z,parent);
    const tube = (points:number[][],r:number,m:T.Material,parent:T.Object3D=root) => add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(16,points.length*5),r,8,false),m,0,0,0,parent);

    // Real joints and bevels give the paving depth; all slabs share a single draw call.
    box(44,.15,40,0,-.17,-4,darkStone);
    const paving=new T.InstancedMesh(new RoundedBoxGeometry(.985,.07,.69,1,.02),mat('#a1a69a'),38*42);
    const pose=new T.Object3D(); let index=0;
    for(let row=0;row<42;row++) for(let col=0;col<38;col++) {
        pose.position.set((col-18.5)*1.005+(row%2)*.5,-.048,(row-21)*.71);
        pose.rotation.set(0,0,0);pose.updateMatrix();paving.setMatrixAt(index,pose.matrix);
        const v=.46+rand()*.09;paving.setColorAt(index++,new T.Color().setHSL(.14,.055,v));
    }
    paving.name='Courtyard_Stone_Slabs';paving.receiveShadow=true;root.add(paving);
    for(const x of [-6.7,6.7]) box(.17,.06,18,x,.002,0,limestone);
    box(14.1,.55,7.4,0,.24,-8.8,darkStone);
    box(14.4,.13,7.65,0,.565,-8.8,limestone);
    for(let i=0;i<5;i++) box(6.5,.13,2.5-i*.42,0,.07+i*.13,-4.9-i*.21,limestone);

    // The facade has solid masonry wings and a recessed, open central entrance.
    box(14,4.25,.46,0,2.75,-12.4,cedar);
    for(const x of [-4.85,4.85]) {
        box(4.25,3.7,.45,x,2.55,-8.8,recess);
        box(4.25,.62,.62,x,.96,-8.65,stone);
        const bricks=new T.InstancedMesh(new RoundedBoxGeometry(.375,.145,.12,1,.012),mat('#b77963'),11*20);
        let k=0;
        for(let r=0;r<20;r++) for(let c=0;c<11;c++) {
            pose.position.set(x+(c-5)*.386+(r%2? .095:0),1.34+r*.154,-8.52);
            pose.rotation.set(0,0,0);pose.updateMatrix();bricks.setMatrixAt(k,pose.matrix);
            bricks.setColorAt(k++,new T.Color().setHSL(.025+rand()*.018,.24,.40+rand()*.10));
        }
        bricks.name='Red_Brick_Facade';bricks.castShadow=bricks.receiveShadow=true;root.add(bricks);
        // Irregular light stones interrupt the brick courses at the plinth.
        for(let i=0;i<12;i++) {
            const w=.22+rand()*.33;
            box(w,.14+rand()*.16,.14,x-1.93+rand()*3.86,1.3+rand()*.42,-8.43,limestone);
        }
        box(1.36,1.65,.18,x,2.7,-8.35,recess);
        for(const dx of [-.78,.78]) box(.12,1.98,.27,x+dx,2.7,-8.28,limestone);
        for(const y of [1.72,3.68]) box(1.68,.12,.27,x,y,-8.28,limestone);
        for(let i=-3;i<=3;i++) {
            box(.038,1.7,.08,x+i*.19,2.7,-8.14,carvedWood);
            box(1.38,.038,.08,x,2.7+i*.24,-8.14,carvedWood);
        }
        const medallion=add(new T.TorusGeometry(.40,.04,8,40),jade,x,2.7,-8.07);
        medallion.name='Window_Stone_Medallion';
    }
    for(const side of [-1,1]) {
        box(.4,3.85,4.1,side*6.85,2.55,-10.4,carvedWood);
        box(.55,.22,4.1,side*6.85,4.35,-10.4,limestone);
    }
    // Deep central doorway, independent door leaves and small gilded panels.
    box(4.15,3.7,.16,0,2.47,-11.9,recess);
    for(const x of [-1.86,1.86]) box(.18,3.85,.35,x,2.51,-9.15,carvedWood);
    box(4.1,.24,.35,0,4.48,-9.15,carvedWood);
    for(const side of [-1,1]) {
        const door=new T.Group();door.position.set(side*1.82,.64,-9.17);door.rotation.y=side*.18;root.add(door);
        box(.94,3.7,.12,-side*.47,1.85,0,cedar,door);
        for(const y of [.55,1.48,2.5]) {
            box(.69,.72,.09,-side*.47,y,.095,carvedWood,door);
            for(const dx of [-.32,.32]) box(.027,.72,.018,-side*.47+dx,y,.15,paleWood,door);
            for(const dy of [-.36,.36]) box(.65,.027,.018,-side*.47,y+dy,.15,paleWood,door);
            if(y>2) for(let i=-2;i<=2;i++) box(.019,.65,.02,-side*.47+i*.11,y,.16,paleWood,door);
        }
        add(new T.TorusGeometry(.065,.013,10,24),bronze,-side*.8,1.6,.18,door);
    }
    box(2.8,.12,.9,0,1.50,-9.94,carvedWood);
    box(2.4,.76,.55,0,1.06,-9.94,cedar);
    const mazu=createMazu();mazu.position.set(0,1.03,-11.10);root.add(mazu);
    const shrineLight=new T.PointLight('#ffcf91',4,3.5);shrineLight.position.set(0,3.35,-10.05);root.add(shrineLight);
    const interiorLight=new T.PointLight('#f5b36a',7,6);interiorLight.position.set(0,2.5,-10.4);root.add(interiorLight);
    for(const x of [-.86,.86]) {
        lathe([[.07,0],[.13,.03],[.09,.09],[.05,.22]],bronze,x,1.56,-9.90);
        add(new T.SphereGeometry(.055,12,12),new T.MeshBasicMaterial({color:'#ffd798'}),x,1.79,-9.90);
    }

    // Dragon reliefs remain fused into the stone shafts, with visible heads, horns and claws.
    for(const x of [-6,-2.25,2.25,6]) {
        lathe([[.38,0],[.38,.13],[.28,.19],[.25,.32],[.22,.4],[.22,3.3],[.27,3.42],[.36,3.5],[.36,3.65]],limestone,x,.63,-6.25);
        const dragon=createDragonRelief(stone,limestone,darkStone);
        dragon.position.set(x,.63,-6.25);root.add(dragon);
        box(.65,.16,.76,x,4.40,-6.25,carvedWood);
        for(const side of [-1,1]) {
            tube([[x,4.30,-6.25],[x+side*.24,4.57,-6.25],[x+side*.49,4.62,-6.25]],.085,carvedWood);
            box(.95,.095,.44,x,4.60,-6.25,paleWood);
        }
    }
    box(14,.28,.43,0,4.72,-6.25,carvedWood);
    box(14.35,.38,.65,0,5.06,-6.18,cedar);
    for(const x of [-6,-2.25,2.25,6]) box(.62,.35,.6,x,4.88,-6.25,carvedWood);
    for(let i=-16;i<=16;i++) {
        box(.055,.22,.15,i*.40,4.72,-5.99,paleWood);
        add(new T.SphereGeometry(.038,10,8),bronze,i*.40,4.72,-5.89);
    }
    const plaque=new T.Group();plaque.name='Sincere_Heart_Plaque';plaque.userData.inscription='心誠則靈';root.add(plaque);
    box(3.35,.80,.18,0,4.92,-5.96,cedar,plaque);
    box(3.13,.61,.055,0,4.92,-5.84,mat('#252a25'),plaque);
    const lettering=mat('#d8bb7c',.55,.25);
    for(const y of [4.56,5.28]) box(3.36,.045,.05,0,y,-5.83,lettering,plaque);
    for(const x of [-1.65,1.65]) box(.045,.72,.05,x,4.92,-5.83,lettering,plaque);
    const top=Math.min(...plaqueGlyphs.map(g=>g.bounds[1])),bottom=Math.max(...plaqueGlyphs.map(g=>g.bounds[1]+g.bounds[3]));
    plaqueGlyphs.forEach((glyph,index)=>{
        const path=new T.ShapePath(),scale=.0045;
        const point=(i:number)=>[(glyph.points[i][0]-glyph.bounds[0]-glyph.bounds[2]/2)*scale,(top+(bottom-top)/2-glyph.points[i][1])*scale];
        for(let i=0;i<glyph.points.length;i++) {
            const [x,y]=point(i),type=glyph.types[i]&7;
            if(type===0) path.moveTo(x,y);
            else if(type===1) path.lineTo(x,y);
            else if(type===3) {const a=point(i+1),b=point(i+2);path.bezierCurveTo(x,y,a[0],a[1],b[0],b[1]);i+=2;}
            if(glyph.types[i]&128) path.currentPath!.closePath();
        }
        const geometry=new T.ExtrudeGeometry(path.toShapes(false),{depth:.012,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:1,curveSegments:8});
        const mesh=add(geometry,lettering,(1.5-index)*.68,4.92,-5.80,plaque);mesh.name='Plaque_Character';mesh.userData.character=glyph.character;
    });

    // Recessed timber friezes and scroll brackets borrow the layered silhouettes in the references.
    for(const side of [-1,1]) {
        box(4.15,.29,.15,side*4.15,4.94,-5.81,recess);
        for(const y of [4.80,5.09]) box(4.2,.035,.20,side*4.15,y,-5.76,carvedWood);
        for(let i=0;i<7;i++) {
            const x=side*4.15+(i-3)*.52;
            for(const direction of [-1,1]) {
                const points:number[][]=[];
                for(let j=0;j<=20;j++) {const a=j/20*Math.PI*1.75,r=.015+j/20*.105;points.push([x+direction*(.09+Math.cos(a)*r),4.94+Math.sin(a)*r,-5.70]);}
                tube(points,.018,paleWood);
            }
        }
        for(const x of [side*2.25,side*6]) {
            const outline=new T.Shape();outline.moveTo(0,0);outline.bezierCurveTo(.10,-.39,.55,-.45,.82,-.10);outline.lineTo(.68,.02);outline.bezierCurveTo(.40,-.20,.22,-.17,.18,.08);outline.closePath();
            const bracket=add(new T.ExtrudeGeometry(outline,{depth:.13,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2}),carvedWood,x,4.65,-6.07);bracket.scale.x=side;bracket.name='Carved_Cloud_Bracket';
            tube([[x,4.65,-5.91],[x+side*.20,4.41,-5.91],[x+side*.46,4.38,-5.91],[x+side*.65,4.53,-5.91]],.025,paleWood);
        }
        const lantern=new T.Group();lantern.position.set(side*4.15,0,-6.50);lantern.name='Painted_Porch_Lantern';root.add(lantern);
        const silk=mat('#d3a250',.76),red=mat('#973d2f'),gold=mat('#b39355',.55,.25);
        tube([[0,5.12,0],[0,4.72,0]],.015,bronze,lantern);
        lathe([[.10,0],[.22,.06],[.35,.19],[.39,.36],[.35,.56],[.22,.70],[.10,.76]],silk,0,3.95,0,lantern);
        for(const y of [3.98,4.69]) {const cap=add(new T.CylinderGeometry(.17,.17,.065,24),red,0,y,0,lantern);cap.name='Lantern_End_Cap';}
        for(let i=0;i<12;i++) {
            const a=i/12*Math.PI*2,points:number[][]=[];
            for(const [radius,y] of [[.21,4.02],[.35,4.14],[.395,4.31],[.35,4.51],[.21,4.65]]) points.push([Math.cos(a)*radius,y,Math.sin(a)*radius]);
            tube(points,.008,gold,lantern);
        }
        for(let i=0;i<9;i++) tube([[(i-4)*.014,3.95,0],[(i-4)*.012,3.71,.008],[(i-4)*.009,3.48,.02]],.008,red,lantern);
        for(const y of [4.15,4.52]) {const band=add(new T.TorusGeometry(.355,.012,8,40),red,0,y,0,lantern);band.rotation.x=Math.PI/2;}
    }

    const roof = (halfWidth:number,halfDepth:number,height:number,z:number,parent:T.Object3D=root) => {
        const group=new T.Group();group.position.z=z;group.name='Curved_Terracotta_Roof';parent.add(group);
        const profile=(x:number,t:number)=>height-1.62*Math.sin(t*Math.PI/2)+.36*t**4+.95*(Math.abs(x)/halfWidth)**7;
        const rows=13,columns=Math.round(halfWidth*2/.18),nx=columns*2,nz=52,verts:number[]=[],indices:number[]=[];
        const count=(nx+1)*(nz+1);
        // A closed roof shell prevents the underside and perimeter from disappearing at grazing angles.
        for(const offset of [0,-.16]) for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++) {
            const x=-halfWidth+i/nx*halfWidth*2,d=-halfDepth+j/nz*halfDepth*2;
            verts.push(x,profile(x,Math.abs(d)/halfDepth)+offset,d);
        }
        for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) {
            const a=i*(nz+1)+j,b=a+nz+1;
            indices.push(a,a+1,b,a+1,b+1,b);
            indices.push(a+count,b+count,a+1+count,a+1+count,b+count,b+1+count);
        }
        const boundary:number[]=[];
        for(let j=0;j<=nz;j++) boundary.push(j);
        for(let i=1;i<=nx;i++) boundary.push(i*(nz+1)+nz);
        for(let j=nz-1;j>=0;j--) boundary.push(nx*(nz+1)+j);
        for(let i=nx-1;i>0;i--) boundary.push(i*(nz+1));
        for(let i=0;i<boundary.length;i++) {
            const a=boundary[i],b=boundary[(i+1)%boundary.length];indices.push(a,a+count,b,b,a+count,b+count);
        }
        const skin=new T.BufferGeometry();skin.setAttribute('position',new T.Float32BufferAttribute(verts,3));skin.setIndex(indices);skin.computeVertexNormals();
        const shell=add(skin,terracotta,0,0,0,group);shell.name='Roof_Closed_Shell';shell.userData={halfWidth,halfDepth};
        // Bend each tile to the same surface as the shell; tangent cylinders protruded at upturned corners.
        const tileVertices:number[]=[],tileIndices:number[]=[],tileColors:number[]=[];
        const radius=Math.min(.078,halfWidth/columns-.008),across=10,along=4;
        for(let c=0;c<columns;c++) for(const side of [-1,1]) for(let r=0;r<rows;r++) {
            const centre=-halfWidth+(c+.5)/columns*halfWidth*2,start=tileVertices.length/3;
            const color=new T.Color().setHSL(.035+rand()*.009,.29,.42+rand()*.05);
            for(let j=0;j<=along;j++) for(let i=0;i<=across;i++) {
                const angle=i/across*Math.PI,x=centre+Math.cos(angle)*radius;
                const t=(r+.012+j/along*.976)/rows;
                tileVertices.push(x,profile(x,t)+.035+Math.sin(angle)*radius,side*t*halfDepth);
                tileColors.push(color.r,color.g,color.b);
            }
            for(let j=0;j<along;j++) for(let i=0;i<across;i++) {
                const a=start+j*(across+1)+i,b=a+across+1;
                if(side===1) tileIndices.push(a,a+1,b,a+1,b+1,b);
                else tileIndices.push(a,b,a+1,a+1,b,b+1);
            }
        }
        const tileGeometry=new T.BufferGeometry();tileGeometry.setAttribute('position',new T.Float32BufferAttribute(tileVertices,3));tileGeometry.setAttribute('color',new T.Float32BufferAttribute(tileColors,3));tileGeometry.setIndex(tileIndices);tileGeometry.computeVertexNormals();
        const tileMaterial=terracotta.clone();tileMaterial.vertexColors=true;
        const tiles=add(tileGeometry,tileMaterial,0,0,0,group);tiles.name='Individual_Roof_Tiles';
        // Ceramic eave caps, layered ridge and an inlaid green band.
        const caps=new T.InstancedMesh(new T.CylinderGeometry(radius,radius,.03,20),jade,columns*2);let capIndex=0;
        for(const side of [-1,1]) {
            const edge:number[][]=[];
            for(let i=0;i<=40;i++) {const x=-halfWidth+i/40*halfWidth*2;edge.push([x,profile(x,1)-.04,side*halfDepth]);}
            const eave=tube(edge,.045,terracotta,group);eave.name='Continuous_Eave_Edge';
            for(let c=0;c<columns;c++) {
                const x=-halfWidth+(c+.5)/columns*halfWidth*2;
                pose.position.set(x,profile(x,1)+.029,side*(halfDepth-.006));pose.rotation.set(Math.PI/2,0,0);pose.updateMatrix();caps.setMatrixAt(capIndex++,pose.matrix);
            }
        }
        caps.castShadow=true;caps.name='Closed_Tile_End_Caps';group.add(caps);
        const pendantShape=new T.Shape();
        pendantShape.moveTo(-radius,0);pendantShape.quadraticCurveTo(-radius,-.10,0,-.16);pendantShape.quadraticCurveTo(radius,-.10,radius,0);pendantShape.closePath();
        const pendantGeometry=new T.ExtrudeGeometry(pendantShape,{depth:.018,bevelEnabled:true,bevelSize:.005,bevelThickness:.004,bevelSegments:2});
        const pendants=new T.InstancedMesh(pendantGeometry,jade,columns*2);
        const rafters:T.BufferGeometry[]=[];
        const rings=new T.InstancedMesh(new T.TorusGeometry(radius*.62,.009,6,16),ridgeStone,columns*2);let p=0;
        for(const side of [-1,1]) {
            for(let c=0;c<columns;c++) {
                const x=-halfWidth+(c+.5)/columns*halfWidth*2;
                pose.position.set(x,profile(x,1)-.03,side*(halfDepth+.015));pose.rotation.set(0,side<0?Math.PI:0,0);pose.scale.set(1,1,1);pose.updateMatrix();pendants.setMatrixAt(p,pose.matrix);
                pose.position.y=profile(x,1)+.029;pose.position.z=side*(halfDepth+.022);pose.updateMatrix();rings.setMatrixAt(p++,pose.matrix);
            }
            for(let x=-halfWidth+.20;x<halfWidth;x+=.55) {
                const points:number[][]=[];
                for(let j=0;j<=16;j++) {const t=j/16;points.push([x,profile(x,t)-.23,side*t*halfDepth]);}
                const rafter=tube(points,.043,cedar,group);rafters.push(rafter.geometry);group.remove(rafter);
            }
            const fascia:number[][]=[];
            for(let i=0;i<=40;i++){const x=-halfWidth+i/40*halfWidth*2;fascia.push([x,profile(x,1)-.21,side*(halfDepth-.08)]);}
            tube(fascia,.07,carvedWood,group);
        }
        pendants.name='Green_Ceramic_Eave_Pendants';rings.name='Eave_Cap_Rosettes';pendants.castShadow=true;group.add(pendants,rings);
        const rafterMesh=add(mergeGeometries(rafters)!,cedar,0,0,0,group);rafterMesh.name='Curved_Under_Eave_Rafters';rafters.forEach(g=>g.dispose());

        for(const [offset,radius,material] of [[0,.14,ridgeStone],[.14,.08,jade],[.24,.075,ridgeStone]] as const) {
            const points:number[][]=[];
            for(let i=0;i<=60;i++) {const x=-halfWidth*1.04+i/60*halfWidth*2.08;points.push([x,height+offset+1.24*(Math.abs(x)/halfWidth)**7,0]);}
            tube(points,radius,material,group);
        }
        for(const side of [-1,1]) {
            tube([[side*(halfWidth-.72),height+.68,0],[side*(halfWidth-.13),height+1.2,0],[side*(halfWidth+.28),height+1.9,0]],.075,ridgeStone,group);
            tube([[side*(halfWidth-.5),height+.80,0],[side*(halfWidth-.08),height+1.28,0],[side*(halfWidth+.05),height+1.98,0]],.045,jade,group);
        }
        if(halfWidth>5) {
            add(new T.TorusGeometry(.29,.075,10,40),bronze,0,height+.59,0,group);
            add(new T.SphereGeometry(.16,20,16),jade,0,height+.59,0,group);
            for(const side of [-1,1]) {
                const curl:number[][]=[];
                for(let i=0;i<=24;i++) {const t=i/24;curl.push([side*(.45+t*1.4),height+.3+Math.sin(t*Math.PI)*.45,0]);}
                tube(curl,.065,ridgeStone,group);
            }
        }
        return group;
    };
    roof(7.55,3.6,6.65,-9.0);

    // Lower side galleries frame the courtyard without tall foreground walls.
    for(const side of [-1,1]) {
        const wing=new T.Group();wing.position.set(side*10.6,0,-5.8);wing.rotation.y=Math.PI/2;root.add(wing);
        box(10,2.65,.32,0,1.9,-1.5,cedar,wing);
        box(10,.5,.4,0,.67,-1.3,stone,wing);
        for(let x=-4;x<=4;x+=2) {
            lathe([[.24,0],[.24,.16],[.15,.25],[.15,2.8],[.23,2.92]],carvedWood,x,.55,.9,wing);
            box(1.6,1.6,.08,x,2,-1.29,recess,wing);
            for(let a=-3;a<=3;a++) box(.025,1.45,.09,x+a*.21,2,-1.22,paleWood,wing);
        }
        box(10.5,.17,.28,0,3.65,.9,carvedWood,wing);
        roof(5.7,2.35,4.6,-.3,wing);
    }
    // Bell and drum pavilions sit outside the central ritual path.
    for(const side of [-1,1]) {
        const pavilion=new T.Group();pavilion.position.set(side*10.6,0,3.3);pavilion.name=side<0?'Morning_Bell_Pavilion':'Evening_Drum_Pavilion';root.add(pavilion);
        box(3.25,.25,3.05,0,.11,0,stone,pavilion);
        for(const x of [-1.22,1.22]) for(const z of [-1.07,1.07]) lathe([[.20,0],[.20,.18],[.115,.27],[.115,2.75],[.20,2.84]],carvedWood,x,.23,z,pavilion);
        for(const z of [-1.05,1.05]) box(2.8,.18,.24,0,3.03,z,cedar,pavilion);
        roof(1.8,1.65,4.05,0,pavilion);
        if(side<0) {
            const bell=lathe([[.70,0],[.70,.10],[.60,.16],[.54,.32],[.46,.98],[.29,1.25],[.11,1.35]],bronze,0,1.12,0,pavilion);bell.name='Bronze_Bell';
            tube([[0,2.49,0],[0,2.98,0]],.04,bronze,pavilion);
            for(const y of [1.27,1.54,2.02]) {const ring=add(new T.TorusGeometry(y<1.4?.61:y<1.7?.54:.45,.025,8,48),bronze,0,y,0,pavilion);ring.rotation.x=Math.PI/2;}
            const striker=add(new T.CylinderGeometry(.09,.09,1.35,16),cedar,.95,1.50,.3,pavilion);striker.rotation.z=Math.PI/2;
        } else {
            for(const x of [-.68,.68]) box(.14,1,.78,x,.72,0,carvedWood,pavilion);
            const drum=lathe([[.56,-.45],[.65,-.28],[.69,0],[.65,.28],[.56,.45]],mat('#883e2d'),0,1.65,0,pavilion);drum.rotation.x=Math.PI/2;drum.name='Ceremonial_Drum';
            for(const z of [-.46,.46]) {
                const skin=add(new T.CylinderGeometry(.55,.55,.035,48),mat('#dac6a1'),0,1.65,z,pavilion);skin.rotation.x=Math.PI/2;
                add(new T.TorusGeometry(.57,.035,10,48),bronze,0,1.65,z,pavilion);
                for(let i=0;i<16;i++) {const a=i/16*Math.PI*2;add(new T.SphereGeometry(.025,8,8),bronze,Math.cos(a)*.53,1.65+Math.sin(a)*.53,z,pavilion);}
            }
        }
    }
    // Low stone rails and planted pottery soften the architectural edges.
    for(const side of [-1,1]) {
        for(let z=1;z<=7;z+=2) {
            box(.3,.85,.3,side*8.15,.41,z,limestone);
            lathe([[.21,0],[.21,.08],[.14,.18],[0,.30]],limestone,side*8.15,.88,z);
            if(z<7) {box(.15,.13,1.75,side*8.15,.73,z+1,limestone);box(.11,.10,1.75,side*8.15,.28,z+1,limestone);}
        }
        for(const z of [-4.25,-7.3]) {
            lathe([[.31,0],[.33,.05],[.47,.18],[.53,.66],[.51,.73],[.46,.73],[.43,.60]],jade,side*7.65,0,z);
            const trunk=tube([[side*7.65,.6,z],[side*7.72,1.15,z+.02],[side*7.45,1.7,z],[side*7.63,2.05,z]],.055,cedar);
            trunk.name='Bonsai_Trunk';
            const leaves=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat('#ffffff'),320);
            for(let i=0;i<320;i++) {
                const angle=rand()*Math.PI*2,r=Math.sqrt(rand())*.64,level=i%3;
                pose.position.set(side*7.65+Math.cos(angle)*r,1.35+level*.28+rand()*.12,z+Math.sin(angle)*r*.7);
                pose.rotation.set(rand(),rand(),rand());pose.scale.set(.07+rand()*.08,.028+rand()*.03,.07+rand()*.08);pose.updateMatrix();leaves.setMatrixAt(i,pose.matrix);
                leaves.setColorAt(i,new T.Color().setHSL(.27+rand()*.055,.42,.29+rand()*.15,T.SRGBColorSpace));
            }
            pose.scale.set(1,1,1);leaves.castShadow=true;root.add(leaves);
        }
    }
    for(const [x,z] of [[-15,-9],[-10,-18],[13,-19],[-14,-1],[14,-9],[-5,-19],[5,-19]]) {
        tube([[x,0,z],[x+.15,2.6,z],[x-.32,5,z],[x+.3,7.4,z]],.19,cedar);
        for(const side of [-1,1]) tube([[x-.12,4.1,z],[x+side*1.3,5.9,z+.3],[x+side*2.2,7.5,z+.65]],.10,cedar);
        const canopy=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat('#ffffff'),900);
        for(let i=0;i<900;i++) {
            const a=rand()*Math.PI*2,r=Math.sqrt(rand())*2.8;
            pose.position.set(x+Math.cos(a)*r,6.8+rand()*1.3+Math.cos(r*.6)*.7,z+Math.sin(a)*r*.75);
            pose.rotation.set(rand()*3,rand()*3,rand()*3);pose.scale.set(.18+rand()*.13,.055+rand()*.09,.13+rand()*.13);pose.updateMatrix();canopy.setMatrixAt(i,pose.matrix);
            canopy.setColorAt(i,new T.Color().setHSL(.27+rand()*.065,.40+rand()*.12,.26+rand()*.17,T.SRGBColorSpace));
        }
        pose.scale.set(1,1,1);canopy.castShadow=canopy.receiveShadow=true;canopy.name='Courtyard_Tree_Canopy';root.add(canopy);
    }
    for(const side of [-1,1]) for(const z of [1.0,4.2]) {
        const x=side*6.65;
        box(1.5,.24,2.4,x,.1,z,stone);box(1.35,.06,2.25,x,.24,z,mat('#414c30'));
        const flowers=24,petals=new T.InstancedMesh(new T.SphereGeometry(1,10,8),mat('#ffffff'),flowers*5);
        const stems=new T.InstancedMesh(new T.CylinderGeometry(.012,.012,1,6),mat('#4d844d'),flowers);
        const centres=new T.InstancedMesh(new T.SphereGeometry(.035,10,8),mat('#e7b84f'),flowers);
        for(let i=0;i<flowers;i++) {
            const fx=x+(rand()-.5)*1.18,fz=z+(rand()-.5)*2.03,height=.18+rand()*.22;
            pose.position.set(fx,.25+height/2,fz);pose.rotation.set(0,0,0);pose.scale.set(1,height,1);pose.updateMatrix();stems.setMatrixAt(i,pose.matrix);
            pose.position.set(fx,.25+height,fz);pose.scale.set(1,1,1);pose.updateMatrix();centres.setMatrixAt(i,pose.matrix);
            const color=new T.Color(['#e5a8af','#f5e6cf','#e5ca69'][i%3]);
            for(let p=0;p<5;p++) {
                const a=p/5*Math.PI*2;pose.position.set(fx+Math.cos(a)*.06,.25+height,fz+Math.sin(a)*.06);
                pose.rotation.set(0,-a,0);pose.scale.set(.083,.026,.046);pose.updateMatrix();petals.setMatrixAt(i*5+p,pose.matrix);petals.setColorAt(i*5+p,color);
            }
        }
        pose.scale.set(1,1,1);pose.rotation.set(0,0,0);petals.name='Courtyard_Flowers';petals.castShadow=true;root.add(stems,centres,petals);
    }
    root.updateMatrixWorld(true);
    return root;
}
