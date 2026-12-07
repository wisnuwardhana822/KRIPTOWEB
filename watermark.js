
/* =====================================================
   KRIPTO-WEB
   INVISIBLE DIGITAL WATERMARK
   FINAL VERSION
   Method: Haar DWT + Block DCT + QIM
   ===================================================== */

"use strict";

/* =====================================================
   1. CONFIGURATION
   ===================================================== */

const WM_CONFIG = {
    magic: "KWDM",
    maxMessageLength: 160,
    maxImageSize: 1024,
    blockSize: 4,

    coefficientPairs: [
        [[1, 2], [2, 1]],
        [[1, 3], [3, 1]]
    ]
};

let originalImage = null;
let watermarkedBlob = null;
let detectorImage = null;


/* =====================================================
   2. DOM ELEMENTS
   ===================================================== */

const imageInput = document.getElementById("imageInput");
const detectInput = document.getElementById("detectInput");

const preview = document.getElementById("preview");
const previewWrap = document.getElementById("previewWrap");
const imageInfo = document.getElementById("imageInfo");

const ownerInput = document.getElementById("owner");
const charCount = document.getElementById("charCount");

const strengthInput = document.getElementById("strength");
const strengthValue = document.getElementById("strengthValue");

const embedBtn = document.getElementById("embedBtn");
const downloadBtn = document.getElementById("downloadBtn");

const resultWrap = document.getElementById("resultWrap");
const resultPreview = document.getElementById("resultPreview");

const embedStatus = document.getElementById("embedStatus");

const detectBtn = document.getElementById("detectBtn");
const detectStatus = document.getElementById("detectStatus");

const detectedResult = document.getElementById("detectedResult");
const detectedText = document.getElementById("detectedText");
const detectBadge = document.getElementById("detectBadge");
const detectDetails = document.getElementById("detectDetails");


/* =====================================================
   3. GENERAL UTILITIES
   ===================================================== */

function setStatus(element, message, type = "") {
    if (!element) {
        console.error(message);
        return;
    }

    element.textContent = message;
    element.className = "status " + type;
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function nextEven(value) {
    return value % 2 === 0 ? value : value - 1;
}

function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";

    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(1) + " KB";
    }

    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}


/* =====================================================
   4. IMAGE LOADER
   ===================================================== */

function loadImage(file) {
    return new Promise((resolve, reject) => {

        if (!file || !file.type.startsWith("image/")) {
            reject(new Error("File bukan gambar yang valid."));
            return;
        }

        const url = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            URL.revokeObjectURL(url);

            const scale = Math.min(
                1,
                WM_CONFIG.maxImageSize /
                Math.max(img.naturalWidth, img.naturalHeight)
            );

            const width = nextEven(
                Math.max(2, Math.round(img.naturalWidth * scale))
            );

            const height = nextEven(
                Math.max(2, Math.round(img.naturalHeight * scale))
            );

            const canvas = document.createElement("canvas");

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d", {
                willReadFrequently: true
            });

            if (!ctx) {
                reject(new Error("Canvas tidak dapat digunakan."));
                return;
            }

            ctx.drawImage(img, 0, 0, width, height);

            const imageData = ctx.getImageData(
                0, 0, width, height
            );

            resolve({
                imageData,
                width,
                height
            });
        };

        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Gagal membaca gambar."));
        };

        img.src = url;
    });
}


/* =====================================================
   5. RGB TO LUMINANCE
   ===================================================== */

function extractLuminance(imageData) {

    const { data, width, height } = imageData;

    const Y = new Float64Array(width * height);

    for (let i = 0; i < width * height; i++) {

        const p = i * 4;

        Y[i] =
            0.299 * data[p] +
            0.587 * data[p + 1] +
            0.114 * data[p + 2];
    }

    return Y;
}


/* =====================================================
   6. HAAR DWT
   ===================================================== */

function haarDWT(input, width, height) {

    if (width % 2 !== 0 || height % 2 !== 0) {
        throw new Error("Dimensi DWT harus genap.");
    }

    const halfW = width / 2;
    const halfH = height / 2;

    const LL = new Float64Array(halfW * halfH);
    const LH = new Float64Array(halfW * halfH);
    const HL = new Float64Array(halfW * halfH);
    const HH = new Float64Array(halfW * halfH);

    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < halfW; x++) {

            const i = (y * 2) * width + x * 2;

            const a = input[i];
            const b = input[i + 1];
            const c = input[i + width];
            const d = input[i + width + 1];

            const j = y * halfW + x;

            LL[j] = (a + b + c + d) / 2;
            LH[j] = (a - b + c - d) / 2;
            HL[j] = (a + b - c - d) / 2;
            HH[j] = (a - b - c + d) / 2;
        }
    }

    return {
        LL, LH, HL, HH,
        width: halfW,
        height: halfH
    };
}


/* =====================================================
   7. INVERSE HAAR DWT
   ===================================================== */

function inverseHaarDWT(coefficients) {

    const {
        LL, LH, HL, HH,
        width: halfW,
        height: halfH
    } = coefficients;

    const width = halfW * 2;
    const height = halfH * 2;

    const output = new Float64Array(width * height);

    for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < halfW; x++) {

            const j = y * halfW + x;
            const i = (y * 2) * width + x * 2;

            const ll = LL[j];
            const lh = LH[j];
            const hl = HL[j];
            const hh = HH[j];

            output[i] =
                (ll + lh + hl + hh) / 2;

            output[i + 1] =
                (ll - lh + hl - hh) / 2;

            output[i + width] =
                (ll + lh - hl - hh) / 2;

            output[i + width + 1] =
                (ll - lh - hl + hh) / 2;
        }
    }

    return output;
}


/* =====================================================
   8. DCT MATRIX
   ===================================================== */

function createDCTMatrix(size) {

    const matrix = [];

    for (let u = 0; u < size; u++) {

        const row = [];

        const alpha = u === 0
            ? Math.sqrt(1 / size)
            : Math.sqrt(2 / size);

        for (let x = 0; x < size; x++) {

            row.push(
                alpha *
                Math.cos(
                    ((2 * x + 1) * u * Math.PI) /
                    (2 * size)
                )
            );
        }

        matrix.push(row);
    }

    return matrix;
}

const DCT_MATRIX = createDCTMatrix(4);


/* =====================================================
   9. FORWARD 2D DCT
   ===================================================== */

function forwardDCT(block) {

    const N = 4;

    const temp = Array.from(
        { length: N },
        () => new Float64Array(N)
    );

    const output = Array.from(
        { length: N },
        () => new Float64Array(N)
    );

    for (let y = 0; y < N; y++) {
        for (let u = 0; u < N; u++) {

            let sum = 0;

            for (let x = 0; x < N; x++) {
                sum += block[y * N + x] * DCT_MATRIX[u][x];
            }

            temp[y][u] = sum;
        }
    }

    for (let v = 0; v < N; v++) {
        for (let u = 0; u < N; u++) {

            let sum = 0;

            for (let y = 0; y < N; y++) {
                sum += DCT_MATRIX[v][y] * temp[y][u];
            }

            output[v][u] = sum;
        }
    }

    return output;
}


/* =====================================================
   10. INVERSE 2D DCT
   ===================================================== */

function inverseDCT(coefficients) {

    const N = 4;

    const output = new Float64Array(N * N);

    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {

            let sum = 0;

            for (let v = 0; v < N; v++) {
                for (let u = 0; u < N; u++) {

                    sum +=
                        DCT_MATRIX[v][y] *
                        coefficients[v][u] *
                        DCT_MATRIX[u][x];
                }
            }

            output[y * N + x] = sum;
        }
    }

    return output;
}


/* =====================================================
   11. BLOCK DCT HELPERS
   ===================================================== */

function readBlock(LL, width, x, y) {

    const block = new Float64Array(16);

    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {

            block[row * 4 + col] =
                LL[(y + row) * width + x + col];
        }
    }

    return block;
}

function writeBlock(LL, width, x, y, block) {

    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {

            LL[(y + row) * width + x + col] =
                block[row * 4 + col];
        }
    }
}


/* =====================================================
   12. BLOCK ITERATOR
   ===================================================== */

function forEachBlock(width, height, callback) {

    let index = 0;

    for (let y = 0; y + 4 <= height; y += 4) {
        for (let x = 0; x + 4 <= width; x += 4) {

            callback(x, y, index);

            index++;
        }
    }

    return index;
}


/* =====================================================
   13. BIT CONVERSION
   ===================================================== */

function bytesToBits(bytes) {

    const bits = [];

    for (const byte of bytes) {
        for (let i = 7; i >= 0; i--) {
            bits.push((byte >> i) & 1);
        }
    }

    return bits;
}

function bitsToBytes(bits) {

    if (bits.length % 8 !== 0) {
        throw new Error("Panjang bit tidak valid.");
    }

    const bytes = new Uint8Array(bits.length / 8);

    for (let i = 0; i < bytes.length; i++) {

        let value = 0;

        for (let j = 0; j < 8; j++) {
            value = (value << 1) | bits[i * 8 + j];
        }

        bytes[i] = value;
    }

    return bytes;
}


/* =====================================================
   14. CHECKSUM
   ===================================================== */

function calculateChecksum(bytes) {

    let checksum = 0;

    for (const byte of bytes) {
        checksum = (checksum + byte) & 0xFFFF;
    }

    return checksum;
}


/* =====================================================
   15. BUILD WATERMARK PAYLOAD
   ===================================================== */

function createPayload(message) {

    const encoder = new TextEncoder();

    const messageBytes = encoder.encode(message);

    if (messageBytes.length > 65535) {
        throw new Error("Pesan terlalu panjang.");
    }

    const magicBytes = encoder.encode(WM_CONFIG.magic);

    const checksum = calculateChecksum(messageBytes);

    const payload = new Uint8Array(8 + messageBytes.length);

    payload.set(magicBytes, 0);

    payload[4] = (messageBytes.length >> 8) & 255;
    payload[5] = messageBytes.length & 255;

    payload[6] = (checksum >> 8) & 255;
    payload[7] = checksum & 255;

    payload.set(messageBytes, 8);

    return payload;
}


/* =====================================================
   16. QIM EMBEDDING
   ===================================================== */

function embedQIM(coefficients, pair, bit, step) {

    const [p1, p2] = pair;

    const [u1, v1] = p1;
    const [u2, v2] = p2;

    const difference =
        coefficients[v1][u1] -
        coefficients[v2][u2];

    const quotient = difference / step;

    let k = Math.round(quotient);

    if ((k & 1) !== bit) {

        const lower = Math.floor(quotient);
        const upper = Math.ceil(quotient);

        const candidates = [lower, upper]
            .filter(n => (Math.abs(n) % 2) === bit);

        if (candidates.length === 0) {
            k += 1;
        } else {

            k = candidates.reduce(
                (best, current) =>
                    Math.abs(current - quotient) <
                    Math.abs(best - quotient)
                        ? current
                        : best
            );
        }
    }

    const target = k * step;
    const change = (target - difference) / 2;

    coefficients[v1][u1] += change;
    coefficients[v2][u2] -= change;
}


/* =====================================================
   17. QIM DETECTION
   ===================================================== */

function detectQIM(coefficients, pair, step) {

    const [p1, p2] = pair;

    const [u1, v1] = p1;
    const [u2, v2] = p2;

    const difference =
        coefficients[v1][u1] -
        coefficients[v2][u2];

    const k = Math.round(difference / step);

    return Math.abs(k) % 2;
}


/* =====================================================
   18. CAPACITY CALCULATION
   ===================================================== */

function calculateCapacity(width, height) {

    const llWidth = width / 2;
    const llHeight = height / 2;

    const blocksX = Math.floor(llWidth / 4);
    const blocksY = Math.floor(llHeight / 4);

    return blocksX * blocksY * 2;
}


/* =====================================================
   19. EMBED WATERMARK
   ===================================================== */

function embedWatermark(imageData, message, strength) {

    if (!Number.isFinite(strength) || strength <= 0) {
        throw new Error("Kekuatan watermark harus lebih besar dari 0.");
    }

    const width = imageData.width;
    const height = imageData.height;

    const payload = createPayload(message);
    const bits = bytesToBits(payload);

    const capacity = calculateCapacity(width, height);

    if (bits.length > capacity) {

        throw new Error(
            "Kapasitas foto tidak cukup. Dibutuhkan " +
            bits.length + " bit, tersedia " +
            capacity + " bit. Gunakan foto beresolusi lebih besar."
        );
    }

    const Y = extractLuminance(imageData);

    const coefficients = haarDWT(Y, width, height);

    const LL = coefficients.LL;

    let bitIndex = 0;

    forEachBlock(
        coefficients.width,
        coefficients.height,
        (x, y) => {

            if (bitIndex >= bits.length) return;

            const block = readBlock(
                LL,
                coefficients.width,
                x,
                y
            );

            const dct = forwardDCT(block);

            for (let p = 0; p < 2; p++) {

                if (bitIndex >= bits.length) break;

                embedQIM(
                    dct,
                    WM_CONFIG.coefficientPairs[p],
                    bits[bitIndex],
                    strength
                );

                bitIndex++;
            }

            const reconstructed = inverseDCT(dct);

            writeBlock(
                LL,
                coefficients.width,
                x,
                y,
                reconstructed
            );
        }
    );

    if (bitIndex !== bits.length) {
        throw new Error("Penyisipan watermark tidak lengkap.");
    }

    const reconstructedY = inverseHaarDWT(coefficients);

    const output = new ImageData(
        new Uint8ClampedArray(imageData.data),
        width,
        height
    );

    for (let i = 0; i < width * height; i++) {

        const p = i * 4;

        const r = imageData.data[p];
        const g = imageData.data[p + 1];
        const b = imageData.data[p + 2];

        const requestedDelta = reconstructedY[i] - Y[i];

        const minChannel = Math.min(r, g, b);
        const maxChannel = Math.max(r, g, b);

        const safeDelta = clamp(
            requestedDelta,
            -minChannel,
            255 - maxChannel
        );

        output.data[p] = Math.round(r + safeDelta);
        output.data[p + 1] = Math.round(g + safeDelta);
        output.data[p + 2] = Math.round(b + safeDelta);
    }

    return {
        imageData: output,
        capacity,
        usedBits: bits.length,
        payloadBytes: payload.length
    };
}


/* =====================================================
   20. DETECT WATERMARK
   ===================================================== */

function extractWatermark(imageData, strength) {

    if (!Number.isFinite(strength) || strength <= 0) {
        throw new Error("Nilai kekuatan watermark tidak valid.");
    }

    const width = imageData.width;
    const height = imageData.height;

    const Y = extractLuminance(imageData);

    const coefficients = haarDWT(Y, width, height);

    const LL = coefficients.LL;

    const capacity = calculateCapacity(width, height);

    const bits = [];

    forEachBlock(
        coefficients.width,
        coefficients.height,
        (x, y) => {

            const block = readBlock(
                LL,
                coefficients.width,
                x,
                y
            );

            const dct = forwardDCT(block);

            for (let p = 0; p < 2; p++) {

                bits.push(
                    detectQIM(
                        dct,
                        WM_CONFIG.coefficientPairs[p],
                        strength
                    )
                );
            }
        }
    );

    if (bits.length < 64) {
        throw new Error("Ukuran gambar terlalu kecil untuk diperiksa.");
    }

    const header = bitsToBytes(bits.slice(0, 64));

    const magic = new TextDecoder().decode(
        header.slice(0, 4)
    );

    if (magic !== WM_CONFIG.magic) {
        return {
            found: false,
            capacity
        };
    }

    const messageLength =
        (header[4] << 8) | header[5];

    const expectedChecksum =
        (header[6] << 8) | header[7];

    const requiredBits = (8 + messageLength) * 8;

    if (
        messageLength === 0 ||
        requiredBits > bits.length
    ) {
        return {
            found: false,
            reason: "Header atau panjang pesan tidak valid.",
            capacity
        };
    }

    const messageBytes = bitsToBytes(
        bits.slice(64, requiredBits)
    );

    const actualChecksum = calculateChecksum(messageBytes);

    if (actualChecksum !== expectedChecksum) {
        return {
            found: false,
            reason: "Checksum tidak cocok. Watermark mungkin rusak.",
            capacity
        };
    }

    let message;

    try {

        message = new TextDecoder(
            "utf-8",
            { fatal: true }
        ).decode(messageBytes);

    } catch (error) {

        return {
            found: false,
            reason: "Pesan tidak dapat dibaca.",
            capacity
        };
    }

    return {
        found: true,
        message,
        capacity,
        messageLength,
        strength
    };
}


/* =====================================================
   21. AUTOMATIC STRENGTH DETECTION
   ===================================================== */

function extractWatermarkAuto(imageData, preferredStrength) {

    const min = Number(strengthInput.min || 1);
    const max = Number(strengthInput.max || 100);
    const step = Math.max(
        0.1,
        Number(strengthInput.step || 1)
    );

    const candidates = [];

    function addCandidate(value) {

        if (
            Number.isFinite(value) &&
            value > 0 &&
            value >= min &&
            value <= max &&
            !candidates.some(
                v => Math.abs(v - value) < 0.000001
            )
        ) {
            candidates.push(value);
        }
    }

    addCandidate(Number(preferredStrength));

    for (
        let value = min, count = 0;
        value <= max + step / 2 && count < 500;
        value += step, count++
    ) {
        addCandidate(Number(value.toFixed(4)));
    }

    let lastResult = null;

    for (const strength of candidates) {

        const result = extractWatermark(
            imageData,
            strength
        );

        if (result.found) {

            return {
                ...result,
                detectedStrength: strength
            };
        }

        lastResult = result;
    }

    return lastResult || {
        found: false,
        reason: "Tidak ada nilai kekuatan watermark yang cocok."
    };
}


/* =====================================================
   22. CANVAS CONVERSION
   ===================================================== */

function imageDataToBlob(imageData) {

    return new Promise((resolve, reject) => {

        const canvas = document.createElement("canvas");

        canvas.width = imageData.width;
        canvas.height = imageData.height;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
            reject(new Error("Canvas tidak tersedia."));
            return;
        }

        ctx.putImageData(imageData, 0, 0);

        canvas.toBlob(
            blob => {

                if (!blob) {
                    reject(new Error("Gagal membuat file PNG."));
                    return;
                }

                resolve(blob);
            },
            "image/png"
        );
    });
}


/* =====================================================
   23. DISPLAY IMAGE
   ===================================================== */

function displayBlob(blob, imageElement) {

    if (!imageElement) return;

    const url = URL.createObjectURL(blob);

    const previous = imageElement.dataset.objectUrl;

    if (previous) {
        URL.revokeObjectURL(previous);
    }

    imageElement.dataset.objectUrl = url;
    imageElement.src = url;
}


/* =====================================================
   24. DETECTOR PREVIEW
   ===================================================== */

async function showDetectorPreview(imageData) {

    let imageElement = document.getElementById("detectPreview");

    if (!imageElement) {

        imageElement = document.createElement("img");

        imageElement.id = "detectPreview";
        imageElement.alt = "Preview foto yang akan diperiksa";

        imageElement.style.display = "block";
        imageElement.style.width = "100%";
        imageElement.style.maxHeight = "260px";
        imageElement.style.objectFit = "contain";
        imageElement.style.marginTop = "12px";
        imageElement.style.borderRadius = "10px";

        const host = detectInput.parentElement || document.body;

        host.appendChild(imageElement);
    }

    const blob = await imageDataToBlob(imageData);

    displayBlob(blob, imageElement);
}


/* =====================================================
   25. IMAGE UPLOAD EVENT
   ===================================================== */

imageInput.addEventListener("change", async event => {

    const file = event.target.files[0];

    if (!file) return;

    try {

        setStatus(
            embedStatus,
            "Membaca foto...",
            "loading"
        );

        const loaded = await loadImage(file);

        originalImage = loaded.imageData;

        displayBlob(
            await imageDataToBlob(originalImage),
            preview
        );

        previewWrap.classList.remove("hidden");

        imageInfo.textContent =
            loaded.width + " × " +
            loaded.height + " pixels | " +
            formatBytes(file.size);

        embedBtn.disabled = false;

        resultWrap.classList.add("hidden");

        watermarkedBlob = null;
        downloadBtn.disabled = true;

        setStatus(
            embedStatus,
            "Foto berhasil dimuat. Masukkan pesan watermark.",
            "success"
        );

    } catch (error) {

        originalImage = null;
        embedBtn.disabled = true;

        setStatus(
            embedStatus,
            error.message,
            "error"
        );
    }
});


/* =====================================================
   26. CHARACTER COUNTER
   ===================================================== */

ownerInput.addEventListener("input", () => {

    const length = ownerInput.value.length;

    charCount.textContent =
        length + "/" + WM_CONFIG.maxMessageLength;
});


/* =====================================================
   27. STRENGTH SLIDER
   ===================================================== */

strengthInput.addEventListener("input", () => {

    strengthValue.textContent = strengthInput.value;
});


/* =====================================================
   28. EMBED BUTTON
   ===================================================== */

embedBtn.addEventListener("click", async () => {

    if (!originalImage) {

        setStatus(
            embedStatus,
            "Silakan upload foto terlebih dahulu.",
            "error"
        );

        return;
    }

    const message = ownerInput.value.trim();

    if (!message) {

        setStatus(
            embedStatus,
            "Masukkan pesan watermark terlebih dahulu.",
            "error"
        );

        return;
    }

    if (message.length > WM_CONFIG.maxMessageLength) {

        setStatus(
            embedStatus,
            "Pesan maksimal " +
            WM_CONFIG.maxMessageLength +
            " karakter.",
            "error"
        );

        return;
    }

    const strength = Number(strengthInput.value);

    if (!Number.isFinite(strength) || strength <= 0) {

        setStatus(
            embedStatus,
            "Nilai kekuatan watermark tidak valid.",
            "error"
        );

        return;
    }

    embedBtn.disabled = true;
    downloadBtn.disabled = true;

    setStatus(
        embedStatus,
        "Menyisipkan watermark menggunakan Haar DWT, Block DCT, dan QIM...",
        "loading"
    );

    try {

        await new Promise(resolve => setTimeout(resolve, 30));

        const result = embedWatermark(
            originalImage,
            message,
            strength
        );

        // Verifikasi hasil sebelum disimpan
        const verification = extractWatermark(
            result.imageData,
            strength
        );

        if (
            !verification.found ||
            verification.message !== message
        ) {
            throw new Error(
                "Verifikasi internal gagal. Coba naikkan strength, " +
                "gunakan foto lebih besar, atau kurangi panjang pesan."
            );
        }

        watermarkedBlob = await imageDataToBlob(
            result.imageData
        );

        // Periksa ulang setelah menjadi PNG
        const pngImage = await loadImage(watermarkedBlob);

        const pngVerification = extractWatermark(
            pngImage.imageData,
            strength
        );

        if (
            !pngVerification.found ||
            pngVerification.message !== message
        ) {

            watermarkedBlob = null;

            throw new Error(
                "Watermark gagal diverifikasi setelah konversi PNG. " +
                "Coba foto lain atau strength lebih tinggi."
            );
        }

        displayBlob(
            watermarkedBlob,
            resultPreview
        );

        resultWrap.classList.remove("hidden");

        downloadBtn.disabled = false;

        setStatus(
            embedStatus,
            "Berhasil! Watermark lolos verifikasi PNG. " +
            result.usedBits + " bit digunakan dari " +
            result.capacity + " bit kapasitas. Strength: " +
            strength + ".",
            "success"
        );

        resultWrap.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    } catch (error) {

        watermarkedBlob = null;
        downloadBtn.disabled = true;

        setStatus(
            embedStatus,
            error.message || "Gagal menyisipkan watermark.",
            "error"
        );

    } finally {

        embedBtn.disabled = false;
    }
});


/* =====================================================
   29. DOWNLOAD WATERMARKED PNG
   ===================================================== */

downloadBtn.addEventListener("click", () => {

    if (!watermarkedBlob) {

        setStatus(
            embedStatus,
            "Belum ada hasil watermark.",
            "error"
        );

        return;
    }

    const url = URL.createObjectURL(watermarkedBlob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        "KRIPTO-WEB-INVISIBLE-WATERMARK.png";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);

    setStatus(
        embedStatus,
        "Download PNG berhasil dimulai.",
        "success"
    );
});


/* =====================================================
   30. DETECTOR IMAGE UPLOAD
   ===================================================== */

detectInput.addEventListener("change", async event => {

    const file = event.target.files &&
        event.target.files[0];

    if (!file) return;

    detectorImage = null;

    detectBtn.disabled = true;

    detectedResult.classList.add("hidden");

    try {

        setStatus(
            detectStatus,
            "Membaca gambar untuk proses deteksi...",
            "loading"
        );

        const loaded = await loadImage(file);

        detectorImage = loaded.imageData;

        await showDetectorPreview(detectorImage);

        detectBtn.disabled = false;

        const detectorInfo = document.getElementById(
            "detectImageInfo"
        );

        if (detectorInfo) {

            detectorInfo.textContent =
                loaded.width + " × " +
                loaded.height + " pixels | " +
                formatBytes(file.size);
        }

        setStatus(
            detectStatus,
            "Foto berhasil dimuat dan siap diperiksa: " +
            loaded.width + " × " +
            loaded.height + " pixels.",
            "success"
        );

    } catch (error) {

        detectorImage = null;

        detectBtn.disabled = true;

        setStatus(
            detectStatus,
            error.message || "Gagal memuat gambar.",
            "error"
        );
    }
});


/* =====================================================
   31. DETECT BUTTON
   ===================================================== */

detectBtn.addEventListener("click", async () => {

    if (!detectorImage) {

        setStatus(
            detectStatus,
            "Upload foto yang akan diperiksa terlebih dahulu.",
            "error"
        );

        return;
    }

    detectBtn.disabled = true;

    detectedResult.classList.add("hidden");

    setStatus(
        detectStatus,
        "Menganalisis watermark dan mencoba strength secara otomatis...",
        "loading"
    );

    try {

        await new Promise(resolve => setTimeout(resolve, 30));

        const result = extractWatermarkAuto(
            detectorImage,
            Number(strengthInput.value)
        );

        detectedResult.classList.remove("hidden");

        if (result && result.found) {

            detectBadge.textContent =
                "WATERMARK TERDETEKSI";

            detectBadge.style.color =
                "var(--success)";

            detectedText.textContent =
                result.message;

            detectDetails.textContent =
                "Watermark berhasil diekstrak dan checksum valid. " +
                "Panjang pesan: " +
                result.messageLength +
                " byte. Strength terdeteksi: " +
                result.detectedStrength +
                ". Metode: Haar DWT + Block DCT + QIM.";

            setStatus(
                detectStatus,
                "Watermark ditemukan dan berhasil diverifikasi.",
                "success"
            );

        } else {

            detectBadge.textContent =
                "WATERMARK TIDAK DITEMUKAN";

            detectBadge.style.color =
                "var(--danger)";

            detectedText.textContent =
                "Tidak ditemukan watermark valid.";

            detectDetails.textContent =
                (result && result.reason) ||
                "Magic header KWDM tidak ditemukan. " +
                "Pastikan foto berasal dari PNG hasil download " +
                "encoder KRIPTO-WEB, bukan screenshot atau gambar " +
                "yang dikompres ulang.";

            setStatus(
                detectStatus,
                "Tidak ditemukan watermark yang dapat diverifikasi.",
                "error"
            );
        }

    } catch (error) {

        detectedResult.classList.remove("hidden");

        detectBadge.textContent =
            "PEMERIKSAAN GAGAL";

        detectBadge.style.color =
            "var(--danger)";

        detectedText.textContent =
            "Pemeriksaan tidak dapat diselesaikan.";

        detectDetails.textContent =
            error.message || "Terjadi kesalahan saat deteksi.";

        setStatus(
            detectStatus,
            error.message || "Terjadi kesalahan saat deteksi.",
            "error"
        );

    } finally {

        detectBtn.disabled = false;
    }
});


/* =====================================================
   32. INITIALIZATION
   ===================================================== */

function initializeWatermark() {

    embedBtn.disabled = true;

    detectBtn.disabled = true;

    downloadBtn.disabled = true;

    strengthValue.textContent =
        strengthInput.value;

    charCount.textContent =
        "0/" + WM_CONFIG.maxMessageLength;

    setStatus(
        embedStatus,
        "Sistem encoder siap digunakan.",
        ""
    );

    setStatus(
        detectStatus,
        "Sistem detector siap digunakan.",
        ""
    );

    console.log(
        "KRIPTO-WEB Invisible Watermark initialized."
    );

    console.log(
        "Algorithm: Haar DWT + 4x4 DCT + QIM"
    );
}

initializeWatermark();
