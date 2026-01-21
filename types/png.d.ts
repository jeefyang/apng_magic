type IHDR_type = {
    /** 图片宽度 */
    width: number;
    /** 图片高度 */
    height: number;
    /** 位深 */
    bitDepth: number;
    /** 颜色类型 */
    colorType: number;
    /** 压缩方式 */
    compressionMethod: number;
    /** 过滤方式 */
    filterMethod: number;
    /** 扫描方式 */
    interlaceMethod: number;
};


type ACTL_type = {
    /** 帧数 */
    fps: number,
    /** 循环次数,0为无限循环 */
    loopCount: number;
};


type FCTL_type = {
    /** 动画块的序列，从0开始 */
    sequence_number: number;
    /** 帧的宽度 */
    width: number;
    /** 帧的高度 */
    height: number;
    /** 水平偏移量 */
    x_offset: number;
    /** 垂直偏移量 */
    y_offset: number;
    /** 这帧显示时间的分子（单位为秒） */
    delay_num: number;
    /** 这帧显示时间的分母（单位为秒） */
    delay_den: number;
    /** 清除方式 */
    dipose_op: number;
    /** 混合模式 */
    blend_op: number;
};
