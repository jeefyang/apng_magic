import pako from "pako";


enum DecodeBufferTypeEnum {
    uint32,
    uint8,
    ascii
}

type DecodeBufferType<K> = {
    len: number,
    key: K,
    type?: DecodeBufferTypeEnum;
    name?: string;
    desc?: string;
    fn?: (v: any) => any;
};

const decodeIHDRList: DecodeBufferType<keyof IHDR_type>[] = [
    { len: 4, key: 'width', type: DecodeBufferTypeEnum.uint32, name: '图像宽度' },
    { len: 4, key: 'height', type: DecodeBufferTypeEnum.uint32, name: '图像高度' },
    { len: 1, key: "bitDepth", type: DecodeBufferTypeEnum.uint8, name: '位深', desc: "1,2,4,8,16（依赖 color_type）" },
    {
        len: 1, key: "colorType", type: DecodeBufferTypeEnum.uint8, name: "颜色类型", fn: (v) => {
            if (v == 0) {
                return "Greyscale  灰度";
            } else if (v == 2) {
                return "Truecolour  真彩";
            } else if (v == 3) {
                return "Indexed-color  索引色";
            } else if (v == 4) {
                return "Greyscale with alpha  带透明度的灰度图";
            } else if (v == 6) {
                return "Truecolour with alpha  真彩色带透明度";
            }
        }
    },
    { len: 1, key: "compressionMethod", type: DecodeBufferTypeEnum.uint8, name: "压缩方法", desc: "必须为 0（zlib deflate）",fn: (v) => {
            return 'zlib deflate';
        } },
    {
        len: 1, key: "filterMethod", type: DecodeBufferTypeEnum.uint8, name: "滤波方法", desc: '必须为 0（adaptive filtering）', fn: (v) => {
            return 'adaptive filtering';
        }
    },
    {
        len: 1, key: "interlaceMethod", type: DecodeBufferTypeEnum.uint8, name: "扫描方式", desc: "0=none, 1=Adam7", fn: (v) => {
            if (v == 0) {
                return "None";
            } else if (v == 1) {
                return "Adam7";
            }

        }
    },
];




export type DecodeChunkAttrType = {
    len: number,
    key: string;
    name: string;
    desc: string;
    tip: string;
    value: any;
    originValue: any;
};

export type ChunkType = {
    len?: number; type?: string; crc?: string; start: number;
};




export class DecodePngData {

    imgBufferArr: Uint8Array<ArrayBuffer> | null = null;
    isPng: boolean = false;
    chunkList: ChunkType[] = [];
    chunkLen: number = 0;
    constructor() {

    }

    async decode(data: {
        url?: string,
        bufferArr?: Uint8Array<ArrayBuffer>;

    }) {
        if (data.url) {
            const res = await (await fetch(data.url)).arrayBuffer();
            this.imgBufferArr = new Uint8Array(res);
        }
        else if (data.bufferArr) {
            this.imgBufferArr = data.bufferArr;
        }
        const bufferArr = this.imgBufferArr;
        if (!bufferArr) {
            this.isPng = false;
            return;
        }
        const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
        this.isPng = pngSignature.every((byte, i) => bufferArr[i] === byte);
        if (!this.isPng) {
            return;
        }

        const start = pngSignature.length;
        this.chunkList = [];
        await this._loopBuffer(bufferArr, start);
        this.chunkLen = this.chunkList.length;

    }

    protected async _loopBuffer(arr: Uint8Array<ArrayBuffer>, start: number): Promise<void> {
        const res = await this._decodeBuffer(arr, start);
        if (!res.isEnd) {
            return await this._loopBuffer(arr, start + res.len);
        }
        return;
    };

    protected _getView(oldArr: Uint8Array<ArrayBuffer>, start: number | Uint8Array<ArrayBuffer>, len: number, offset: number = 0) {
        const newStart = typeof start == "number" ? start + offset : start.byteOffset + start.byteLength + offset;
        const arr = new Uint8Array(oldArr.buffer, newStart, len);
        const view = new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
        return {
            arr,
            view,
            end: newStart + len
        };
    };

    protected async _decodeBuffer(arr: Uint8Array<ArrayBuffer>, start: number) {
        const obj: ChunkType = { start: start };
        // 块长度
        const lenObj = this._getView(arr, start, 4);
        obj.len = lenObj.view.getUint32(0, false);
        // 块类型
        const typeObj = this._getView(arr, lenObj.arr, 4);
        obj.type = new TextDecoder("ascii").decode(typeObj.arr);
        // crc
        const crcObj = this._getView(arr, typeObj.arr, 4, obj.len);
        obj.crc = Array.from(crcObj.arr, (byte) => byte.toString(16).padStart(2, "0").toUpperCase()).join(" ");
        this.chunkList.push(obj);
        return {
            len: obj.len + 4 + 4 + 4,
            isEnd: obj.type == "IEND"
        };
    };

    protected _tranVal(type: DecodeBufferTypeEnum | undefined, view: DataView<ArrayBuffer>) {
        if (type == DecodeBufferTypeEnum.uint32) {
            return view.getUint32(0, false);
        }
        else if (type == DecodeBufferTypeEnum.uint8) {
            return view.getUint8(0);
        }
        else if (type == DecodeBufferTypeEnum.ascii) {
            return new TextDecoder("ascii").decode(view);
        }
        return null;
    }

    decodeChunk(chunk: ChunkType, type?: "IHDR" | "IDAT" | "PLTE" | "tRNS" | "IEND" | "gAMA" | "cHRM" | "sRGB" | "iCCP" | "sBIT" | "bKGD" | "hIST" | "tIME" | "pHYs" | "sPLT" | "tEXt" | "zTX") {
        const obj: any = {};
        let start = chunk.start + 8;
        if (type == "IHDR" || chunk.type == "IHDR") {
            decodeIHDRList.forEach(item => {
                const { len, key, type, name, desc, fn } = item;
                const view = this._getView(this.imgBufferArr!, start, len);
                start += len;
                obj[key] = this._tranVal(type, view.view);
            });
            return <IHDR_type>obj;
        }
    }

    deocdeChunkToTable(chunk: ChunkType, type?: "IHDR" | "IDAT" | "PLTE" | "tRNS" | "IEND" | "gAMA" | "cHRM" | "sRGB" | "iCCP" | "sBIT" | "bKGD" | "hIST" | "tIME" | "pHYs" | "sPLT" | "tEXt" | "zTX") {
        const list: DecodeChunkAttrType[] = [];
        let start = chunk.start + 8;
        if (type == "IHDR" || chunk.type == "IHDR") {
            decodeIHDRList.forEach(item => {
                const { len, key, type, name, desc, fn } = item;
                const view = this._getView(this.imgBufferArr!, start, len);
                start += len;
                const val = this._tranVal(type, view.view);
                list.push({
                    originValue: val,
                    value: fn ? fn(val) : val,
                    len,
                    key,
                    name: name ? name : key,
                    desc: desc || "",
                    tip: "",
                });
            });
        }
        return list;
    }

    // 反向 PNG 滤波器（只支持基本类型 0～4）
    undoFilter(filterType: number, currentLine: Uint8Array<ArrayBuffer>, previousLine: Uint8Array<ArrayBuffer> | null, bytesPerPixel: number) {
        const len = currentLine.length;
        switch (filterType) {
            case 0: // None
                return;
            case 1: // Sub
                for (let i = bytesPerPixel; i < len; i++) {
                    currentLine[i] = (currentLine[i]! + currentLine[i - bytesPerPixel]!) & 0xff;
                }
                break;
            case 2: // Up
                for (let i = 0; i < len; i++) {
                    currentLine[i] = (currentLine[i]! + (previousLine ? previousLine[i]! : 0)) & 0xff;
                }
                break;
            case 3: // Average
                for (let i = 0; i < len; i++) {
                    const left = i >= bytesPerPixel ? currentLine[i - bytesPerPixel]! : 0;
                    const up = previousLine ? previousLine[i]! : 0;
                    currentLine[i] = (currentLine[i]! + Math.floor((left + up) / 2)) & 0xff;
                }
                break;
            case 4: // Paeth
                for (let i = 0; i < len; i++) {
                    const left = i >= bytesPerPixel ? currentLine[i - bytesPerPixel]! : 0;
                    const up = previousLine ? previousLine[i]! : 0;
                    const upperLeft = i >= bytesPerPixel && previousLine ? previousLine[i - bytesPerPixel]! : 0;
                    // Paeth 预测器
                    const p = left + up - upperLeft;
                    const pa = Math.abs(p - left);
                    const pb = Math.abs(p - up);
                    const pc = Math.abs(p - upperLeft);
                    let predictor;
                    if (pa <= pb && pa <= pc) predictor = left;
                    else if (pb <= pc) predictor = up;
                    else predictor = upperLeft;
                    currentLine[i] = (currentLine[i]! + predictor) & 0xff;
                }
                break;
            default:
                throw new Error(`未知滤波器类型: ${filterType}`);
        }
    }

    getIDATImageData(ctx: CanvasRenderingContext2D) {

        const chunk = this.chunkList[0]!;
        const ihdr = this.decodeChunk(chunk, 'IHDR')!;
        const idatChunks: Uint8Array<ArrayBuffer>[] = [];
        let toalIdatLen = 0;
        for (let i = 0; i < this.chunkList.length; i++) {
            const chunk = this.chunkList[i]!;
            if (chunk.type != "IDAT") {
                continue;
            }
            const start = chunk.start + 8;

            idatChunks.push(this.imgBufferArr!.slice(start, start + chunk.len!));
            toalIdatLen += chunk.len!;
        }
        const idatBuffer = new Uint8Array(toalIdatLen);

        let pos = 0;
        for (let i = 0; i < idatChunks.length; i++) {
            const chunk = idatChunks[i]!;
            idatBuffer.set(chunk, pos);
            pos += chunk.byteLength;
        }
        let decompressed = pako.inflate(idatBuffer);
        console.log(decompressed);

        let bytesPerPixel = 4;

        switch (ihdr.colorType) {
            case 0:
                bytesPerPixel = 1; // 灰度
                break;
            case 2:
                bytesPerPixel = 3; // RGB
                break;
            case 3:
                bytesPerPixel = 1; // 调色板（本例不支持）
                break;
            case 4:
                bytesPerPixel = 2; // 灰度+Alpha
                break;
            case 6:
                bytesPerPixel = 4; // RGBA
                break;
        }

        /** 每行字节数 */
        const rowBytes = 1 + ihdr.width * bytesPerPixel;

        const imageData = ctx!.createImageData(ihdr.width, ihdr.height);
        const out = imageData!.data;

        let prevRow: Uint8Array<ArrayBuffer> | null = null;
        for (let y = 0; y < ihdr.height; y++) {
            const start = y * rowBytes;
            const filterType = decompressed[start]!;
            const currentRow = decompressed.slice(start + 1, start + rowBytes);

            // 反向滤波
            this.undoFilter(filterType, currentRow, prevRow, bytesPerPixel);

            // 写入 imageData
            for (let x = 0; x < ihdr.width; x++) {
                const pixelOffset = (y * ihdr.width + x) * 4;
                const byteOffset = x * bytesPerPixel;

                switch (ihdr.colorType) {
                    case 0: // 灰度
                        out[pixelOffset] = currentRow[byteOffset]!;
                        out[pixelOffset + 1] = currentRow[byteOffset]!;
                        out[pixelOffset + 2] = currentRow[byteOffset]!;
                        out[pixelOffset + 3] = 255;
                        break;
                    case 2: // RGB
                        out[pixelOffset] = currentRow[byteOffset]!;
                        out[pixelOffset + 1] = currentRow[byteOffset + 1]!;
                        out[pixelOffset + 2] = currentRow[byteOffset + 2]!;
                        out[pixelOffset + 3] = 255;
                        break;
                    case 4: // 灰度 + Alpha
                        out[pixelOffset] = currentRow[byteOffset]!;
                        out[pixelOffset + 1] = currentRow[byteOffset]!;
                        out[pixelOffset + 2] = currentRow[byteOffset]!;
                        out[pixelOffset + 3] = currentRow[byteOffset + 1]!;
                        break;
                    case 6: // RGBA
                        out[pixelOffset] = currentRow[byteOffset]!;
                        out[pixelOffset + 1] = currentRow[byteOffset + 1]!;
                        out[pixelOffset + 2] = currentRow[byteOffset + 2]!;
                        out[pixelOffset + 3] = currentRow[byteOffset + 3]!;
                        break;
                }
            }
            prevRow = currentRow;
        }
        return imageData;
    }

}




