type Board = {
    collections: {usagePage:number; featureReports?: {reportId:number; items?: {reportSize:number;reportCount:number}[]}[]}[];
    open():Promise<void>;
    close():Promise<void>;
    sendFeatureReport(id:number, bytes:Uint8Array):Promise<void>;
};
let sequence = Date.now() >>> 0;
export function lightFrame(state:number) {
    const bytes = new Uint8Array(16), data = new DataView(bytes.buffer);
    bytes[0] = 1;
    bytes[1] = state;
    data.setUint32(4, ++sequence, true);
    data.setUint32(8, state ? 4500 : 0, true);
    data.setUint32(12, 0x42554142, true);
    return bytes;
}
export async function chooseLights() {
    const hid = (navigator as unknown as {hid?:{requestDevice(options:object):Promise<Board[]>}}).hid;
    if (!hid) throw Error('请用桌面 Chrome 或 Edge 打开独立版。');
    const [board] = await hid.requestDevice({filters:[{vendorId:0x303a,productId:0x1006,usagePage:0xff00}]});
    if (!board) return;
    if (!board.collections.some(c=>c.usagePage===0xff00 && c.featureReports?.some(r=>
        r.reportId===18 && r.items?.reduce((n,i)=>n+i.reportSize*i.reportCount,0)===128)))
        throw Error('设备缺少兼容的状态灯报告，已停止连接。');
    await board.open();
    return board;
}
