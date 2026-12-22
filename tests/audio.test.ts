import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AudioManager } from '../src/audio.ts';

test('courtyard sounds stop, respect mute and suppress repeated strikes', async () => {
    const sources: FakeNode[] = [];
    const param = () => ({value:0, setValueAtTime(value:number){this.value=value;}, setTargetAtTime(){}, linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){}});
    class FakeNode {
        gain=param(); frequency=param(); Q=param(); onended?:()=>void; stopTime?:number;
        connect(node:FakeNode){return node;} disconnect(){} start(){}
        stop(time?:number){this.stopTime=time;}
    }
    class FakeContext {
        sampleRate=100; currentTime=1; state='running'; destination=new FakeNode();
        createGain(){return new FakeNode();} createBiquadFilter(){return new FakeNode();}
        createBuffer(_channels:number,length:number){return {getChannelData:()=>new Float32Array(length)};}
        createBufferSource(){const node=new FakeNode();sources.push(node);return node;}
        createOscillator(){const node=new FakeNode();sources.push(node);return node;}
    }
    const previous=globalThis.AudioContext;
    globalThis.AudioContext=FakeContext as unknown as typeof AudioContext;
    try {
        const audio=new AudioManager(); await audio.unlock();
        audio.bell(); assert.equal(sources.length,5); audio.bell();assert.equal(sources.length,5);
        audio.drum();assert.equal(sources.length,7);audio.drum();assert.equal(sources.length,7);
        assert.ok(sources.slice(1).filter(s=>s.stopTime!==undefined).every(s=>s.stopTime!<=4.02));
        sources.slice(1).forEach(s=>s.onended?.());
        audio.configure(false,.45);audio.bell();audio.drum();assert.equal(sources.length,7);
        audio.cancelImpacts();assert.equal(sources[0].stopTime,undefined,'ambient source unaffected');
    } finally {globalThis.AudioContext=previous;}
});
