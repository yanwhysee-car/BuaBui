export type DeviceInput = {
    key: number;
    pressed: boolean;
} | {
    rotary: -1 | 1;
};
export function parseDeviceLine(line: string): DeviceInput | null {
    try {
        const data = JSON.parse(line);
        if (data && Number.isInteger(data.key) && data.key >= 1 && data.key <= 8 && typeof data.pressed === 'boolean')
            return { key: data.key, pressed: data.pressed };
        if (data && (data.rotary === -1 || data.rotary === 1))
            return { rotary: data.rotary };
    }
    catch { /* Unrecognized input is ignored at this boundary. */ }
    return null;
}
type Port = {
    readable: ReadableStream<Uint8Array> | null;
    open(options: {
        baudRate: number;
    }): Promise<void>;
    close(): Promise<void>;
};
type Serial = {
    requestPort(): Promise<Port>;
};
export function serialSupported() { return 'serial' in navigator; }
export async function connectDevice(baudRate: number, onInput: (input: DeviceInput) => void, onDisconnect: () => void): Promise<() => Promise<void>> {
    const serial = (navigator as unknown as {
        serial?: Serial;
    }).serial;
    if (!serial)
        throw new Error('这个浏览器不支持串口连接，请使用桌面 Chrome 或 Edge。');
    const port = await serial.requestPort();
    await port.open({ baudRate });
    let stopped = false;
    const reader = port.readable?.getReader();
    if (!reader) {
        await port.close();
        throw new Error('设备没有可读取的数据通道');
    }
    void (async () => {
        let buffer = '';
        const decoder = new TextDecoder();
        try {
            while (!stopped) {
                const { value, done } = await reader.read();
                if (done)
                    break;
                buffer += decoder.decode(value, { stream: true });
                if (buffer.length > 4096) {
                    buffer = '';
                    continue;
                }
                const lines = buffer.split('\n');
                buffer = lines.pop()!;
                for (const line of lines) {
                    const input = parseDeviceLine(line.trim());
                    if (input)
                        onInput(input);
                }
            }
        }
        catch { /* Lost connections reset held inputs through onDisconnect. */ }
        finally {
            stopped = true;
            reader.releaseLock();
            try {
                await port.close();
            }
            catch { }
            onDisconnect();
        }
    })();
    return async () => {
        if (!stopped) {
            stopped = true;
            await reader.cancel();
        }
    };
}
