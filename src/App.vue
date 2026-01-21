<script setup lang="ts">
import { reactive, ref } from "vue";
import XTable from "./components/XTable.vue";
import { DecodePngData, type ChunkType } from "./DecodePngData";

const baseUrl = ref("");
const canvasRef = ref(<HTMLCanvasElement | null>null);

const decodePngObj = new DecodePngData();

const imgData = reactive({
    imgW: 0,
    imgH: 0
});

const imgCloumns: { title: string; key: keyof DecodePngData; fn?: (v: any) => any }[] = [
    {
        title: "是否为png",
        key: "isPng",
        fn: (v) => {
            return v ? "是" : "否";
        }
    },
    {
        title: "块数量",
        key: "chunkLen"
    }
];

const imgTable = ref(<{ title: string; value: any; tip: any }[]>[]);

const chunkKeyList = ref(<{ type: string; index: number }[]>[]);

const chunk = reactive(<ChunkType>{});

const chunkCloumns: { title: string; key: keyof typeof chunk; fn?: (v: any) => any }[] = [
    {
        title: "起点",
        key: "start"
    },
    {
        title: "块长度",
        key: "len"
    },
    {
        title: "块类型",
        key: "type"
    },
    {
        title: "CRC循环冗余",
        key: "crc"
    }
];

const chunkTable = ref(<{ title: string; value: any; tip: any; titleDesc?: string }[]>[]);

/** 解析数据表格 */
const curDecodeTable = ref(<{ title: string; value: any; tip: any; titleDesc?: string }[]>[]);

const testPngFn = () => {
    baseUrl.value = "input.png";
    decodeImg(baseUrl.value);
    decodeData(baseUrl.value);
};

const testApngFn = () => {
    baseUrl.value = "input.apng";
    decodeImg(baseUrl.value);
    decodeData(baseUrl.value);
};

const selectChunkFn = (index: number) => {
    setChunkData(index);
    chunkTable.value = chunkCloumns.map((c) => {
        return {
            title: c.title,
            value: c.fn ? c.fn(chunk[c.key]) : chunk[c.key],
            tip: chunk[c.key]
        };
    });
};

const decodeData = async (src: string) => {
    await decodePngObj.decode({ url: src });

    chunkKeyList.value = decodePngObj.chunkList.map((chunk, index) => {
        return {
            type: chunk.type || "",
            index
        };
    });
    imgTable.value = imgCloumns.map((c) => {
        return {
            title: c.title,
            value: c.fn ? c.fn(decodePngObj[c.key]) : decodePngObj[c.key],
            tip: decodePngObj[c.key]
        };
    });
    setChunkData(0);
};

const setChunkData = (index: number) => {
    const obj = decodePngObj.chunkList[index]!;
    for (let key in obj) {
        //@ts-expect-error
        chunk[key] = obj[key];
    }
    chunkTable.value = chunkCloumns.map((c) => {
        return {
            title: c.title,
            value: c.fn ? c.fn(chunk[c.key]) : chunk[c.key],
            tip: chunk[c.key]
        };
    });
    if (chunk.type == "IHDR") {
        setIHDRTable(chunk);
    } else if (chunk.type == "IDAT") {
        // setIDATTable(chunk);
        setIDATCanvas();
    }
};

const setIHDRTable = (chunk: ChunkType) => {
    const list = decodePngObj.deocdeChunkToTable(chunk, "IHDR");
    curDecodeTable.value = list.map((c) => {
        return {
            title: c.name,
            value: c.value,
            tip: c.originValue,
            titleDesc: c.key + "\n" + c.desc
        };
    });
};

const setIDATCanvas = () => {
    if (!canvasRef.value) {
        return;
    }
    const canvas = canvasRef.value;
    canvas.width = imgData.imgW;
    canvas.height = imgData.imgH;
    const ctx = canvas.getContext("2d")!;
    const img = decodePngObj.getIDATImageData(ctx);
    ctx.putImageData(img, 0, 0);
};

const decodeImg = async (src: string) => {
    const img = new Image();
    img.src = src;
    img.onload = () => {
        imgData.imgW = img.width;
        imgData.imgH = img.height;
    };
};
</script>

<template>
    <div class="main">
        <div class="left">
            <div class="box">
                <div class="imgBox" :style="{ width: imgData.imgW + 'px', height: imgData.imgH + 'px' }">
                    <img :src="baseUrl" />
                </div>
            </div>
            <button @click="testPngFn">测试用的png</button>
            <button @click="testApngFn">测试用的apng</button>
            <XTable title="图片数据" :table="imgTable"></XTable>

            <div class="switchBox">
                <button v-for="item in chunkKeyList" :key="item.index" @click="selectChunkFn(item.index)">{{ item.type }}_{{ item.index }}</button>
            </div>
        </div>
        <div class="right">
            <div class="box">
                <div class="imgBox" :style="{ width: imgData.imgW + 'px', height: imgData.imgH + 'px' }">
                    <canvas ref="canvasRef" />
                </div>
            </div>
            <XTable title="ihdr数据" :table="curDecodeTable" v-if="chunk && chunk.type == 'IHDR'"></XTable>

            <XTable title="块数据" :table="chunkTable"></XTable>
        </div>
    </div>
</template>

<style scoped>
.main {
    display: flex;
}
.left {
    flex: 1;
    padding: 10px;
}
.right {
    flex: 1;
    padding: 10px;
}
.box {
    width: 100%;
    height: 500px;
    overflow: auto;
    border: #4caf50 1px solid;
}
.imgBox {
    background-image:
        linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%),
        linear-gradient(-45deg, transparent 75%, #ccc 75%);
    background-size: 20px 20px;
    background-position:
        0 0,
        0 10px,
        10px -10px,
        -10px 0px;
    z-index: 1;
}

.imgBox img {
    display: block;
    z-index: 2;
    position: relative;
}

.switchBox {
    height: 200px;
    overflow: auto;
}
.switchBox button {
    margin: 5px;
}
</style>
