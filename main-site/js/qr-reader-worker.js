/*
 * The Scan tab's QR reader, off the main thread.
 *
 * OpenCV's WeChat QR module does the reading (see /vendor/opencv-wechat-qr/).
 * It finds a code with a small neural network, which looks at a shrunken copy
 * of whatever it is given, so a code that is a small part of a big photo
 * vanishes before it is seen. A still image therefore gets a second look in
 * overlapping tiles at full resolution when the whole picture finds nothing.
 *
 * In:  { id, image: ImageData, tile: number }  tile 0 means whole picture only
 * Out: { id, payloads: string[] }  or  { id, error: string }
 */
const MODELS = ['detect.prototxt', 'detect.caffemodel', 'sr.prototxt', 'sr.caffemodel'];

let readerPromise = null;

function getReader() {
    if (!readerPromise) {
        readerPromise = (async () => {
            const bundle = await import('/vendor/opencv-wechat-qr/opencv-wechat-qr.js');
            // This build exports the module as a promise of itself.
            const cv = await bundle.cv;
            for (const name of MODELS) {
                cv.FS_createDataFile('/', name, bundle[name.replace('.', '_')], true, false, false);
            }
            return { cv, detector: new cv.wechat_qrcode_WeChatQRCode(...MODELS) };
        })();
        readerPromise.catch(() => {
            readerPromise = null;
        });
    }
    return readerPromise;
}

function readMat({ cv, detector }, mat) {
    const points = new cv.MatVector();
    const found = detector.detectAndDecode(mat, points);
    const payloads = [];
    for (let i = 0; i < found.size(); i++) {
        const text = found.get(i);
        if (text) payloads.push(text);
    }
    for (let i = 0; i < points.size(); i++) points.get(i).delete();
    points.delete();
    if (found.delete) found.delete();
    return payloads;
}

/** Tile origins along one side: every `step`, plus one flush with the far edge. */
function origins(length, size, step) {
    const out = [];
    for (let p = 0; p + size < length; p += step) out.push(p);
    out.push(Math.max(0, length - size));
    return [...new Set(out)];
}

async function read(image, tile) {
    const reader = await getReader();
    const { cv } = reader;
    // RGBA on purpose: this build hangs on a single-channel image.
    const mat = cv.matFromImageData(image);
    try {
        let payloads = readMat(reader, mat);
        if (!payloads.length && tile && Math.max(image.width, image.height) > tile) {
            const step = Math.round(tile / 2);
            for (const y of origins(image.height, tile, step)) {
                for (const x of origins(image.width, tile, step)) {
                    const part = mat.roi(new cv.Rect(x, y, Math.min(tile, image.width - x), Math.min(tile, image.height - y)));
                    try {
                        payloads.push(...readMat(reader, part));
                    } finally {
                        part.delete();
                    }
                }
            }
        }
        return [...new Set(payloads)];
    } finally {
        mat.delete();
    }
}

self.onmessage = async ({ data }) => {
    const { id, image, tile } = data;
    try {
        self.postMessage({ id, payloads: await read(image, tile || 0) });
    } catch (e) {
        self.postMessage({ id, error: (e && e.message) || String(e) });
    }
};
