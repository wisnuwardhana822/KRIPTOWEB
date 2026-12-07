
/* =====================================================
   KRIPTO-WEB
   VISIBLE WATERMARK EDITOR
   Features:
   - Text watermark
   - Emboss / 3D effect
   - Opacity control
   - Position X and Y
   - Drag and drop positioning
   - Font size and color
   - Text rotation
   - PNG export
   ===================================================== */

"use strict";

/* ==========================================
   1. DOM ELEMENTS
========================================== */

const vwImageInput = document.getElementById("vwImageInput");
const vwCanvas = document.getElementById("vwCanvas");
const vwCtx = vwCanvas.getContext("2d");

const vwPlaceholder = document.getElementById("vwPlaceholder");
const vwImageInfo = document.getElementById("vwImageInfo");

const vwText = document.getElementById("vwText");
const vwFont = document.getElementById("vwFont");
const vwSize = document.getElementById("vwSize");
const vwSizeValue = document.getElementById("vwSizeValue");

const vwOpacity = document.getElementById("vwOpacity");
const vwOpacityValue = document.getElementById("vwOpacityValue");

const vwColor = document.getElementById("vwColor");

const vwRotation = document.getElementById("vwRotation");
const vwRotationValue = document.getElementById("vwRotationValue");

const vwX = document.getElementById("vwX");
const vwXValue = document.getElementById("vwXValue");

const vwY = document.getElementById("vwY");
const vwYValue = document.getElementById("vwYValue");

const vwEmboss = document.getElementById("vwEmboss");

const vwReset = document.getElementById("vwReset");
const vwDownload = document.getElementById("vwDownload");

const vwStatus = document.getElementById("vwStatus");


/* ==========================================
   2. GLOBAL VARIABLES
========================================== */

let vwOriginalImage = null;

let vwImageURL = null;

let vwIsDragging = false;

let vwPointerMoved = false;

let vwPointerStartX = 0;
let vwPointerStartY = 0;


/* ==========================================
   3. UTILITY FUNCTIONS
========================================== */

function vwClamp(value, min, max) {

    return Math.max(
        min,
        Math.min(max, value)
    );

}


function vwSetStatus(message, type = "") {

    vwStatus.textContent = message;

    vwStatus.className = "vw-status";

    if (type) {

        vwStatus.classList.add(type);

    }

}


/* ==========================================
   4. UPDATE CONTROL LABELS
========================================== */

function vwUpdateLabels() {

    vwSizeValue.textContent =
        vwSize.value + " px";

    vwOpacityValue.textContent =
        vwOpacity.value + "%";

    vwRotationValue.textContent =
        vwRotation.value + "°";

    vwXValue.textContent =
        vwX.value + "%";

    vwYValue.textContent =
        vwY.value + "%";

}


/* ==========================================
   5. DRAW IMAGE
========================================== */

function vwDrawImage() {

    if (!vwOriginalImage) {

        return;

    }

    vwCanvas.width = vwOriginalImage.naturalWidth;

    vwCanvas.height = vwOriginalImage.naturalHeight;

    vwCtx.clearRect(
        0,
        0,
        vwCanvas.width,
        vwCanvas.height
    );

    vwCtx.drawImage(
        vwOriginalImage,
        0,
        0,
        vwCanvas.width,
        vwCanvas.height
    );

}


/* ==========================================
   6. DRAW EMBOSSED WATERMARK
========================================== */

function vwDrawWatermark() {

    if (!vwOriginalImage) {

        return;

    }

    // Menggambar foto asli terlebih dahulu

    vwDrawImage();


    const text = vwText.value.trim();

    if (!text) {

        vwSetStatus(
            "Masukkan tulisan watermark terlebih dahulu.",
            "error"
        );

        return;

    }


    // Pengaturan watermark

    const opacity =
        Number(vwOpacity.value) / 100;

    const fontSize =
        Number(vwSize.value);

    const color =
        vwColor.value;

    const font =
        vwFont.value;

    const rotation =
        Number(vwRotation.value) * Math.PI / 180;


    // Menghitung posisi berdasarkan persentase

    const positionX =
        vwCanvas.width *
        Number(vwX.value) / 100;

    const positionY =
        vwCanvas.height *
        Number(vwY.value) / 100;


    vwCtx.save();

    // Memindahkan titik koordinat ke posisi watermark

    vwCtx.translate(
        positionX,
        positionY
    );

    // Memutar tulisan

    vwCtx.rotate(rotation);


    vwCtx.font =
        "bold " +
        fontSize +
        "px \"" +
        font +
        "\"";

    vwCtx.textAlign = "center";

    vwCtx.textBaseline = "middle";


    // Mengatur kualitas tulisan

    vwCtx.lineJoin = "round";


    /* ======================================
       EMBOSS / 3D EFFECT
    ====================================== */

    if (vwEmboss.checked) {

        // BAYANGAN GELAP DI BAWAH KANAN

        vwCtx.save();

        vwCtx.globalAlpha =
            opacity * 0.85;

        vwCtx.fillStyle =
            "#000000";

        vwCtx.shadowColor =
            "rgba(0,0,0,0.7)";

        vwCtx.shadowBlur =
            Math.max(2, fontSize * 0.08);

        vwCtx.shadowOffsetX =
            Math.max(2, fontSize * 0.045);

        vwCtx.shadowOffsetY =
            Math.max(2, fontSize * 0.045);

        vwCtx.fillText(
            text,
            0,
            0
        );

        vwCtx.restore();


        // HIGHLIGHT PUTIH DI ATAS KIRI

        vwCtx.save();

        vwCtx.globalAlpha =
            opacity * 0.65;

        vwCtx.fillStyle =
            "#ffffff";

        vwCtx.fillText(
            text,
            -Math.max(1, fontSize * 0.025),
            -Math.max(1, fontSize * 0.025)
        );

        vwCtx.restore();


        // GARIS TIPIS UNTUK MEMPERTEGAS KONTUR

        vwCtx.save();

        vwCtx.globalAlpha =
            opacity * 0.35;

        vwCtx.strokeStyle =
            "#000000";

        vwCtx.lineWidth =
            Math.max(0.5, fontSize * 0.012);

        vwCtx.strokeText(
            text,
            0,
            0
        );

        vwCtx.restore();

    }


    /* ======================================
       MAIN WATERMARK TEXT
    ====================================== */

    vwCtx.save();

    vwCtx.globalAlpha =
        opacity;

    vwCtx.fillStyle =
        color;

    vwCtx.shadowColor =
        "rgba(0,0,0,0.25)";

    vwCtx.shadowBlur =
        Math.max(1, fontSize * 0.025);

    vwCtx.shadowOffsetX = 0;

    vwCtx.shadowOffsetY = 0;

    vwCtx.fillText(
        text,
        0,
        0
    );

    vwCtx.restore();


    vwCtx.restore();

}


/* ==========================================
   7. LOAD IMAGE
========================================== */

vwImageInput.addEventListener(
    "change",
    event => {

        const file =
            event.target.files[0];

        if (!file) {

            return;

        }


        const allowedTypes = [
            "image/png",
            "image/jpeg",
            "image/webp"
        ];


        if (!allowedTypes.includes(file.type)) {

            vwSetStatus(
                "Format gambar tidak didukung. Gunakan PNG, JPG, atau WEBP.",
                "error"
            );

            vwImageInput.value = "";

            return;

        }


        if (vwImageURL) {

            URL.revokeObjectURL(vwImageURL);

        }


        vwImageURL =
            URL.createObjectURL(file);


        const image =
            new Image();


        image.onload = () => {

            vwOriginalImage = image;


            // Menampilkan canvas

            vwCanvas.style.display =
                "block";

            vwPlaceholder.style.display =
                "none";


            // Informasi foto

            vwImageInfo.textContent =
                "Nama: " + file.name +
                " | Resolusi: " +
                image.naturalWidth +
                " × " +
                image.naturalHeight +
                " px";


            // Posisi awal watermark

            vwX.value = 50;

            vwY.value = 50;


            vwUpdateLabels();

            vwDrawWatermark();


            vwDownload.disabled =
                false;


            vwSetStatus(
                "Foto berhasil dimuat. Silakan atur watermark pada gambar.",
                "success"
            );

        };


        image.onerror = () => {

            vwOriginalImage = null;

            vwDownload.disabled = true;

            vwSetStatus(
                "Gagal membaca gambar. Silakan gunakan foto lain.",
                "error"
            );

        };


        image.src =
            vwImageURL;

    }
);


/* ==========================================
   8. TEXT INPUT
========================================== */

vwText.addEventListener(
    "input",
    () => {

        vwDrawWatermark();

    }
);


/* ==========================================
   9. FONT SELECTION
========================================== */

vwFont.addEventListener(
    "change",
    () => {

        vwDrawWatermark();

    }
);


/* ==========================================
   10. FONT SIZE
========================================== */

vwSize.addEventListener(
    "input",
    () => {

        vwUpdateLabels();

        vwDrawWatermark();

    }
);


/* ==========================================
   11. OPACITY CONTROL
========================================== */

vwOpacity.addEventListener(
    "input",
    () => {

        vwUpdateLabels();

        vwDrawWatermark();

    }
);


/* ==========================================
   12. TEXT COLOR
========================================== */

vwColor.addEventListener(
    "input",
    () => {

        vwDrawWatermark();

    }
);


/* ==========================================
   13. TEXT ROTATION
========================================== */

vwRotation.addEventListener(
    "input",
    () => {

        vwUpdateLabels();

        vwDrawWatermark();

    }
);


/* ==========================================
   14. HORIZONTAL POSITION
========================================== */

vwX.addEventListener(
    "input",
    () => {

        vwUpdateLabels();

        vwDrawWatermark();

    }
);


/* ==========================================
   15. VERTICAL POSITION
========================================== */

vwY.addEventListener(
    "input",
    () => {

        vwUpdateLabels();

        vwDrawWatermark();

    }
);


/* ==========================================
   16. EMBOSS EFFECT
========================================== */

vwEmboss.addEventListener(
    "change",
    () => {

        vwDrawWatermark();

    }
);


/* ==========================================
   17. DRAG WATERMARK POSITION
========================================== */

vwCanvas.addEventListener(
    "pointerdown",
    event => {

        if (!vwOriginalImage) {

            return;

        }

        vwIsDragging = true;

        vwPointerMoved = false;

        vwPointerStartX = event.clientX;

        vwPointerStartY = event.clientY;

        vwCanvas.setPointerCapture(
            event.pointerId
        );

    }
);


vwCanvas.addEventListener(
    "pointermove",
    event => {

        if (
            !vwIsDragging ||
            !vwOriginalImage
        ) {

            return;

        }


        const rect =
            vwCanvas.getBoundingClientRect();


        const scaleX =
            vwCanvas.width / rect.width;

        const scaleY =
            vwCanvas.height / rect.height;


        const pointerX =
            (event.clientX - rect.left) * scaleX;

        const pointerY =
            (event.clientY - rect.top) * scaleY;


        // Mengubah koordinat menjadi persentase

        const percentageX =
            (pointerX / vwCanvas.width) * 100;

        const percentageY =
            (pointerY / vwCanvas.height) * 100;


        vwX.value =
            vwClamp(
                Math.round(percentageX),
                0,
                100
            );

        vwY.value =
            vwClamp(
                Math.round(percentageY),
                0,
                100
            );


        vwPointerMoved = true;

        vwUpdateLabels();

        vwDrawWatermark();

    }
);


function vwStopDragging() {

    vwIsDragging = false;

}


vwCanvas.addEventListener(
    "pointerup",
    vwStopDragging
);


vwCanvas.addEventListener(
    "pointercancel",
    vwStopDragging
);


/* ==========================================
   18. RESET POSITION
========================================== */

vwReset.addEventListener(
    "click",
    () => {

        if (!vwOriginalImage) {

            vwSetStatus(
                "Upload foto terlebih dahulu.",
                "error"
            );

            return;

        }


        vwX.value = 50;

        vwY.value = 50;

        vwRotation.value = 0;


        vwUpdateLabels();

        vwDrawWatermark();


        vwSetStatus(
            "Posisi watermark berhasil dikembalikan ke tengah.",
            "success"
        );

    }
);


/* ==========================================
   19. DOWNLOAD WATERMARKED IMAGE
========================================== */

vwDownload.addEventListener(
    "click",
    () => {

        if (!vwOriginalImage) {

            vwSetStatus(
                "Belum ada foto yang diproses.",
                "error"
            );

            return;

        }


        if (!vwText.value.trim()) {

            vwSetStatus(
                "Masukkan tulisan watermark terlebih dahulu.",
                "error"
            );

            return;

        }


        // Pastikan hasil canvas terbaru

        vwDrawWatermark();


        vwCanvas.toBlob(
            blob => {

                if (!blob) {

                    vwSetStatus(
                        "Gagal membuat file PNG.",
                        "error"
                    );

                    return;

                }


                const downloadURL =
                    URL.createObjectURL(blob);


                const link =
                    document.createElement("a");


                link.href =
                    downloadURL;

                link.download =
                    "KRIPTO-WEB-VISIBLE-WATERMARK.png";


                document.body.appendChild(link);

                link.click();

                link.remove();


                setTimeout(
                    () => {

                        URL.revokeObjectURL(
                            downloadURL
                        );

                    },
                    1500
                );


                vwSetStatus(
                    "Berhasil! Foto dengan visible watermark sudah siap diunduh.",
                    "success"
                );

            },
            "image/png"
        );

    }
);


/* ==========================================
   20. INITIALIZATION
========================================== */

function vwInitialize() {

    vwUpdateLabels();

    vwDownload.disabled = true;


    vwSetStatus(
        "Sistem Visible Watermark siap digunakan."
    );


    console.log(
        "KRIPTO-WEB Visible Watermark initialized."
    );

    console.log(
        "Features: Emboss, Opacity, Position, Rotation, Drag, PNG Export."
    );

}


vwInitialize();
