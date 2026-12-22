import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createTemple } from './temple';
import { cupGeometry } from './cupGeometry';
import type { Face } from './core';
export type SceneState = {
    view: 'home' | 'ritual';
    left: boolean;
    right: boolean;
    cast?: {
        start: number;
        faces: [
            Face,
            Face
        ];
    };
    faces: [
        Face,
        Face
    ];
    quiet: boolean;
    candles: boolean;
    incense: boolean;
    lamp: boolean;
    reduced: boolean;
    low: boolean;
};
export const castDuration = 2800;
export const impactTimes = (i: number) => [0.46 + i * 0.05, 0.65 + i * 0.05, 0.80 + i * 0.05];
export function cupPose(t: number, i: number, face: Face) {
    const hits = impactTimes(i), ground = face === 'flat' ? .32 : .12;
    let lift = 0;
    if (t < hits[0]) {
        const u = Math.max(0, t / hits[0]);
        lift = 1.1 * (1 - u) + 2.8 * 4 * u * (1 - u);
    }
    else if (t < hits[1]) {
        const u = (t - hits[0]) / (hits[1] - hits[0]);
        lift = .58 * 4 * u * (1 - u);
    }
    else if (t < hits[2]) {
        const u = (t - hits[1]) / (hits[2] - hits[1]);
        lift = .16 * 4 * u * (1 - u);
    }
    const orientation = face === 'flat' ? 0 : Math.PI;
    const spin = t < hits[0] ? Math.PI * 4 * (1 - t / hits[0]) : Math.sin((t - hits[0]) * 35) * .24 * Math.max(0, 1 - (t - hits[0]) / .45);
    return { y: ground + lift, rx: orientation + spin, rz: Math.sin(Math.min(t, .95) * 12 + i) * .13 * Math.max(0, 1 - t), x: (i === 0 ? -1 : 1) * (.45 + .42 * Math.min(1, t / .8)), z: 1.25 + Math.min(1, t / .8) * .8 };
}
function woodTexture() {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
    const ctx=canvas.getContext('2d')!;ctx.fillStyle='#8e4b31';ctx.fillRect(0,0,1024,1024);
    for(let row=0;row<480;row++) {
        const y=row*1024/480;
        ctx.strokeStyle=`rgba(46,24,12,${.04+(row%7)*.016})`;ctx.lineWidth=.6+(row%3)*.35;ctx.beginPath();
        for(let x=0;x<=1024;x+=8) ctx.lineTo(x,y+Math.sin(x/130+row*.033)*5+Math.sin(x/40+row)*.6);
        ctx.stroke();
    }
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;return texture;
}
function smokeTexture() {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d')!,gradient=ctx.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,'rgba(255,255,255,.7)');gradient.addColorStop(.4,'rgba(255,255,255,.25)');gradient.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);return new T.CanvasTexture(canvas);
}
export default function Scene({ state }: {
    state: SceneState;
}) {
    const mount = useRef<HTMLDivElement>(null), live = useRef(state);
    live.current = state;
    const [fallback, setFallback] = useState(false);
    useEffect(() => {
        const host = mount.current!;
        let renderer: T.WebGLRenderer;
        try {
            renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        }
        catch {
            setFallback(true);
            return;
        }
        host.appendChild(renderer.domElement);
        renderer.setPixelRatio(Math.min(devicePixelRatio, live.current.low ? 1 : 2));
        renderer.shadowMap.enabled = !live.current.low;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        const scene = new T.Scene();
        scene.background = new T.Color('#c9c9bb');
        scene.fog = new T.Fog('#c9c9bb', 28, 65);
        const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
        const environment=pmrem.fromScene(room,.025);scene.environment=environment.texture;scene.environmentIntensity=.35;
        room.dispose();pmrem.dispose();
        const camera = new T.PerspectiveCamera(39, 1, .1, 100), look = new T.Vector3();
        scene.add(new T.HemisphereLight('#fff2da', '#667664', 1.4));
        const sun = new T.DirectionalLight('#ffe5be', 3);
        sun.position.set(-10, 18, 8);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 55 });
        sun.shadow.bias = -.0002;sun.shadow.normalBias=.025;
        scene.add(sun);
        scene.add(createTemple());
        const woodTex=woodTexture(),smokeTex=smokeTexture();
        const wood=new T.MeshStandardMaterial({color:'#65482f',roughness:.8});
        const gold=new T.MeshPhysicalMaterial({color:'#766443',metalness:.8,roughness:.34,clearcoat:.15});
        const patina=new T.MeshStandardMaterial({color:'#627266',metalness:.65,roughness:.57});
        const cylinder=(r:number,h:number,x:number,y:number,z:number,material:T.Material,parent:T.Object3D=scene)=>{
            const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,40),material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
        };
        const turned=(points:number[][],material:T.Material,parent:T.Object3D)=>{
            const curve=new T.SplineCurve(points.map(([r,y])=>new T.Vector2(r,y)));
            const mesh=new T.Mesh(new T.LatheGeometry(curve.getPoints(80),64),material);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
        };
        const burner = new T.Group();
        burner.position.set(-2.8, 0, -.7);
        scene.add(burner);
        const vessel=turned([[.19,.18],[.35,.22],[.53,.38],[.60,.60],[.57,.81],[.55,.89],[.50,.89],[.48,.73],[.32,.66]],gold,burner);
        vessel.castShadow = vessel.receiveShadow = true;
        burner.add(vessel);
        cylinder(.48, .025, 0, .825, 0, new T.MeshStandardMaterial({ color: '#716452', roughness: 1 }), burner);
        for (const angle of [0, 2 * Math.PI / 3, 4 * Math.PI / 3])
            cylinder(.075, .22, Math.cos(angle) * .30, .12, Math.sin(angle) * .30, gold, burner);
        for (const side of [-1, 1]) {
            const handle = new T.Mesh(new T.TorusGeometry(.18, .035, 10, 28, Math.PI * 1.6), gold);
            handle.position.set(side * .61, .65, 0);
            handle.rotation.z = side * Math.PI / 2;
            handle.castShadow = true;
            burner.add(handle);
        }
        for(const [y,r] of [[.25,.34],[.76,.585],[.88,.545]]) {
            const rim=new T.Mesh(new T.TorusGeometry(r,.025,8,64),gold);rim.rotation.x=Math.PI/2;rim.position.y=y;burner.add(rim);
        }
        for(let i=0;i<32;i++) {
            const angle=i/32*Math.PI*2;
            const flute=new T.Mesh(new T.SphereGeometry(.025,8,8),i%4===0?patina:gold);
            flute.scale.set(1,4,1);flute.position.set(Math.sin(angle)*.581,.59,Math.cos(angle)*.581);burner.add(flute);
        }
        const incenseHeads: T.Mesh[] = [];
        for (const [i, x] of [-.21, 0, .21].entries()) {
            const height = [1.30, 1.4, 1.34][i];
            cylinder(.025, height, x, .85 + height / 2, 0, wood, burner);
            const head = new T.Mesh(new T.SphereGeometry(.033, 8, 8), new T.MeshBasicMaterial({ color: '#ff5936', toneMapped: false }));
            head.position.set(x, .85 + height, 0);
            burner.add(head);
            incenseHeads.push(head);
        }
        const particlesPerStick = 36, smokePositions = new Float32Array(particlesPerStick * 3 * 3);
        const smokeGeo = new T.BufferGeometry();
        smokeGeo.setAttribute('position', new T.BufferAttribute(smokePositions, 3));
        const smokeMaterial = new T.PointsMaterial({ color: '#e5e9da',map:smokeTex,size:.22, transparent: true, opacity: .16, depthWrite: false });
        const smoke = new T.Points(smokeGeo, smokeMaterial);
        burner.add(smoke);
        const candleWax = new T.MeshStandardMaterial({ color: '#8e2e25', roughness: .46 });
        const wickMaterial = new T.MeshStandardMaterial({ color: '#33271c' });
        const candleFlames: T.Mesh[] = [], candleLights: T.PointLight[] = [];
        for (const x of [-3.85, -1.75]) {
            const stand = new T.Group();
            stand.position.set(x, 0, -.7);
            scene.add(stand);
            turned([[0,.035],[.22,.035],[.27,.08],[.25,.14],[.12,.2],[.07,.28],[.07,.54],[.12,.59],[.095,.68],[.20,.72],[.23,.76],[.20,.81],[0,.81]],gold,stand);
            cylinder(.095, .85, 0, 1.23, 0, candleWax, stand);
            const waxLip=new T.Mesh(new T.TorusGeometry(.075,.02,8,32),candleWax);waxLip.rotation.x=Math.PI/2;waxLip.position.y=1.64;stand.add(waxLip);
            for(let i=0;i<3;i++){const drip=new T.Mesh(new T.SphereGeometry(.024,10,10),candleWax);drip.scale.y=2+i*.7;drip.position.set(Math.sin(i*2)*.085,1.54-i*.05,Math.cos(i*2)*.085);stand.add(drip);}
            cylinder(.012, .07, 0, 1.69, 0, wickMaterial, stand);
            const flame = new T.Mesh(new T.LatheGeometry([[0, -.08], [.04, -.07], [.065, -.025], [.05, .04], [0, .095]].map(([r, y]) => new T.Vector2(r, y)), 20), new T.MeshBasicMaterial({ color: '#ffb653', toneMapped: false }));
            flame.position.set(0, 1.87, 0);
            flame.scale.set(.75, 2.6, .75);
            stand.add(flame);
            candleFlames.push(flame);
            const light = new T.PointLight('#ffa95c', 0, 3.5);
            light.position.set(x, 1.8, -.7);
            scene.add(light);
            candleLights.push(light);
        }
        const lampGroup = new T.Group();
        lampGroup.position.set(2.8, 0, -.7);
        scene.add(lampGroup);
        turned([[0,.02],[.25,.02],[.27,.1],[.15,.18],[.07,.3],[.07,.62],[.13,.7],[.23,.74],[.38,.86],[.39,.96],[.35,.99],[.29,.89],[.07,.85]],gold,lampGroup);
        cylinder(.29,.02,0,.91,0,new T.MeshPhysicalMaterial({color:'#3e3019',roughness:.16,metalness:.15}),lampGroup);
        const flame = new T.Mesh(new T.SphereGeometry(.09, 12, 12), new T.MeshBasicMaterial({ color: '#ffbd68' }));
        flame.scale.y = 2;
        flame.position.y = 1.12;
        lampGroup.add(flame);
        const lampLight = new T.PointLight('#ffbf6b', 0, 5);
        lampLight.position.set(2.8, 1.5, -.7);
        scene.add(lampLight);
        const cupMat = new T.MeshPhysicalMaterial({ map: woodTex,bumpMap:woodTex,bumpScale:.012,color:'#ead2b0',roughness:.4,metalness:0,clearcoat:.28,clearcoatRoughness:.42 });
        const geo = cupGeometry();
        const cups = [new T.Mesh(geo, cupMat), new T.Mesh(geo, cupMat)];
        cups.forEach(c => { c.castShadow = c.receiveShadow = true; scene.add(c); });
        const composer=state.low?undefined:new EffectComposer(renderer);
        const ao=composer?new SSAOPass(scene,camera,512,512,16):undefined;
        const renderPass=composer?new RenderPass(scene,camera):undefined;
        const output=composer?new OutputPass():undefined;
        if(composer&&ao&&output&&renderPass){ao.kernelRadius=.65;ao.minDistance=.001;ao.maxDistance=.08;composer.addPass(renderPass);composer.addPass(ao);composer.addPass(output);}
        let raf = 0;
        const position = new T.Vector3(), target = new T.Vector3();
        const resize = () => { const w=host.clientWidth,h=host.clientHeight; renderer.setSize(w,h);camera.aspect=w/h; camera.fov=w<700?Math.min(90,2*Math.atan(Math.tan(20*Math.PI/180)/camera.aspect)*180/Math.PI):39; camera.updateProjectionMatrix();composer?.setSize(w,h); };
        const observer = new ResizeObserver(resize);
        observer.observe(host);
        resize();
        const tick = () => {
            const s = live.current, now = performance.now(), mobile = host.clientWidth < 700;
            position.set(s.view === 'home' ? (mobile ? 7 : 11.5) : 0, s.view === 'home' ? 7.5 : 5.8, s.view === 'home' ? 20 : 12.5);
            target.set(s.view === 'home' ? (mobile ? 0 : -3) : 0, s.view === 'home' ? 2.7 : 1.5, s.view === 'home' ? -6 : -2.5);
            camera.position.lerp(position, s.reduced ? 1 : .045);
            look.lerp(target, s.reduced ? 1 : .045);
            camera.lookAt(look);
            sun.intensity = s.quiet ? 1.4 : 3;
            const t = s.cast ? Math.min(1, (now - s.cast.start) / castDuration) : 1;
            cups.forEach((cup, i) => {
                const face = s.cast ? s.cast.faces[i] : s.faces[i], held = i === 0 ? s.left : s.right;
                const p = s.cast && !s.reduced ? cupPose(t, i, face) : cupPose(1, i, face);
                cup.position.set(p.x, held ? 1.65 : p.y, p.z);
                cup.rotation.set(held ? -.25 : p.rx, i === 0 ? -.30 : Math.PI + .3, p.rz);
            });
            incenseHeads.forEach(head => { head.visible = s.incense; });
            smoke.visible = s.incense;
            smokeMaterial.opacity = s.reduced ? .10 : .18;
            if (s.incense) {
                for (let i = 0; i < particlesPerStick * 3; i++) {
                    const stickIndex = Math.floor(i / particlesPerStick), step = i % particlesPerStick;
                    const y = s.reduced ? .15 + step / particlesPerStick * .8 : ((now / 3000 + step / particlesPerStick + stickIndex * .12) % 1) * 1.2;
                    smokePositions[i * 3] = [-.21, 0, .21][stickIndex] + (s.reduced ? 0 : Math.sin(y * 4 + now / 2200 + stickIndex) * y * .045);
                    smokePositions[i * 3 + 1] = incenseHeads[stickIndex].position.y + y;
                    smokePositions[i * 3 + 2] = s.reduced ? 0 : Math.cos(y * 3 + stickIndex) * .025;
                }
                smokeGeo.attributes.position.needsUpdate = true;
            }
            candleFlames.forEach((flame, i) => {
                flame.visible = s.candles;
                flame.scale.y = s.reduced ? 2.6 : 2.6 + Math.sin(now / 320 + i) * .12;
                flame.rotation.z = s.reduced ? 0 : Math.sin(now / 470 + i) * .045;
                candleLights[i].intensity = s.candles ? 4 : 0;
            });
            flame.visible = s.lamp;
            lampLight.intensity = s.lamp ? 3 : 0;
            flame.scale.y = s.reduced ? 2 : 2 + Math.sin(now / 170) * .15;
            if(composer&&!mobile) composer.render();else renderer.render(scene, camera);
            raf = requestAnimationFrame(tick);
        };
        camera.position.set(11.5, 7.5, 20);
        look.set(-3, 2.7, -6);
        tick();
        const lost = (e: Event) => { e.preventDefault(); setFallback(true); };
        renderer.domElement.addEventListener('webglcontextlost', lost);
        return () => {
            cancelAnimationFrame(raf);
            observer.disconnect();
            renderer.domElement.removeEventListener('webglcontextlost', lost);
            scene.traverse(o => {
                if (o instanceof T.Mesh || o instanceof T.Points) {
                    o.geometry.dispose();
                    const ms = Array.isArray(o.material) ? o.material : [o.material];
                    ms.forEach(m => m.dispose());
                }
            });
            [woodTex,smokeTex].forEach(t=>t.dispose());environment.dispose();
            renderPass?.dispose();ao?.dispose();output?.dispose();composer?.dispose();
            renderer.dispose();
            renderer.domElement.remove();
        };
    }, [state.low]);
    return <div ref={mount} className={`scene ${fallback ? 'no-webgl' : ''}`} aria-hidden="true">{fallback && <div className="fallback-cups"><span>{state.faces[0] === 'flat' ? '平' : '凸'}</span><span>{state.faces[1] === 'flat' ? '平' : '凸'}</span></div>}</div>;
}

