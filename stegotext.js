
/* ============================================
   KRIPTO-WEB
   PROFESSIONAL STEGOTEXT ENGINE v2.1
   AUTOMATIC ENCODER & DECODER
============================================ */

"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const $ = id => document.getElementById(id);

    const secretInput = $("secretInput");
    const encodeMethod = $("encodeMethod");
    const encodeBtn = $("encodeBtn");
    const regenerateBtn = $("regenerateBtn");

    const encodeResult = $("encodeResult");
    const encodeStatus = $("encodeStatus");
    const stegotextOutput = $("stegotextOutput");
    const encodedMessage = $("encodedMessage");
    const generatedMethod = $("generatedMethod");
    const encodeMessage = $("encodeMessage");

    const decodeInput = $("decodeInput");
    const decodeMethod = $("decodeMethod");
    const decodeBtn = $("decodeBtn");
    const decodeResult = $("decodeResult");
    const decodedOutput = $("decodedOutput");
    const decodedCount = $("decodedCount");
    const decodeMessage = $("decodeMessage");

    const groupPattern = $("groupPattern");
    const stepSize = $("stepSize");
    const decodeStep = $("decodeStep");
    const stepField = $("stepField");

    let latestStegotext = "";
    let latestDecoded = "";

    // Menyimpan hasil terakhir berdasarkan pesan dan metode.
    const previousResults = Object.create(null);

    /* ========================================
       METHOD INFORMATION
    ======================================== */

    const methodNames = {
        first: "Huruf Awal Setiap Kata",
        last: "Huruf Akhir Setiap Kata",
        middle: "Huruf Tengah Setiap Kata",
        sentenceFirst: "Huruf Awal Setiap Kalimat",
        sentenceLast: "Huruf Akhir Setiap Kalimat",
        lineFirst: "Huruf Awal Setiap Baris",
        lineLast: "Huruf Akhir Setiap Baris",
        nth: "Karakter pada Posisi ke-N"
    };

    const methodDescriptions = {
        first: "Karakter pertama setiap kata membentuk pesan rahasia.",
        last: "Karakter terakhir setiap kata membentuk pesan rahasia.",
        middle: "Karakter tengah setiap kata membentuk pesan rahasia.",
        sentenceFirst: "Karakter pertama setiap kalimat membentuk pesan rahasia.",
        sentenceLast: "Karakter terakhir setiap kalimat membentuk pesan rahasia.",
        lineFirst: "Karakter pertama setiap baris membentuk pesan rahasia.",
        lineLast: "Karakter terakhir setiap baris membentuk pesan rahasia.",
        nth: "Pesan disisipkan pada posisi karakter dengan interval N."
    };

    /* ========================================
       CHARACTER UTILITIES
    ======================================== */

    function normalize(text) {

        return Array.from(
            text.normalize("NFD")
        )
        .filter(char => /[\p{L}\p{N}]/u.test(char))
        .map(char => char.toLocaleUpperCase("id-ID"));

    }

    function getWords(text) {

        return text.match(/[\p{L}\p{N}]+/gu) || [];

    }

    function getStep() {

        const value = Number(stepSize.value);

        if (!Number.isInteger(value) || value < 2 || value > 20) {
            throw new Error("Interval harus berupa angka 2 sampai 20.");
        }

        return value;

    }

    function getDecodeStep() {

        const value = Number(decodeStep.value);

        if (!Number.isInteger(value) || value < 2 || value > 20) {
            throw new Error("Interval decoder harus berupa angka 2 sampai 20.");
        }

        return value;

    }

    function randomItem(array) {

        return array[Math.floor(Math.random() * array.length)];

    }

    function randomSyllable() {

        const syllables = [
            "ba", "ca", "da", "fa", "ga",
            "ha", "ja", "ka", "la", "ma",
            "na", "pa", "ra", "sa", "ta",
            "wa", "ya", "bi", "di", "ri",
            "ku", "lu", "mu", "nu", "su"
        ];

        return randomItem(syllables);

    }

    /* ========================================
       AUTOMATIC WORD GENERATOR
    ======================================== */

    function randomWordFor(character, position) {

        const words = {

            A: ["alam", "aman", "anak", "arah", "awal"],
            B: ["baik", "baca", "bawa", "benar", "bunga"],
            C: ["cerita", "cahaya", "cinta", "cerdas"],
            D: ["damai", "dunia", "dasar", "dapat"],
            E: ["energi", "edukasi", "efektif", "era"],
            F: ["fakta", "fokus", "fase", "fungsi"],
            G: ["guru", "guna", "gagasan", "gemilang"],
            H: ["harapan", "hidup", "hati", "hasil"],
            I: ["indah", "ilmu", "ide", "inspirasi"],
            J: ["jalan", "jujur", "jelas", "jaga"],
            K: ["karya", "kabar", "kita", "keluarga"],
            L: ["langkah", "luas", "lingkungan", "lembut"],
            M: ["masa", "mimpi", "manusia", "makna"],
            N: ["nasihat", "nilai", "nyata", "nalar"],
            O: ["optimis", "olah", "organisasi", "objek"],
            P: ["pelajar", "pagi", "pikir", "perhatian"],
            Q: ["qurban", "qiraah", "qadar"],
            R: ["remaja", "rajin", "rencana", "rumah"],
            S: ["semangat", "sukses", "sahabat", "sekolah"],
            T: ["teman", "tujuan", "tulus", "tekun"],
            U: ["usaha", "untuk", "utama", "udara"],
            V: ["variasi", "video", "visual", "volume"],
            W: ["waktu", "warna", "warga", "wawasan"],
            X: ["xenon", "xilofon"],
            Y: ["yakin", "yatim", "yoga"],
            Z: ["zaman", "zona", "zat"]

        };

        const candidates = words[character] || [];

        if (position === "first") {

            if (candidates.length) {
                return randomItem(candidates);
            }

            return character + randomSyllable();

        }

        if (position === "last") {

            const valid = candidates.filter(word =>
                normalize(word).at(-1) === character
            );

            if (valid.length) {
                return randomItem(valid);
            }

            return randomSyllable() + character.toLowerCase();

        }

        if (position === "middle") {

            const valid = candidates.filter(word => {

                const chars = normalize(word);

                return chars[Math.floor(chars.length / 2)] === character;

            });

            if (valid.length) {
                return randomItem(valid);
            }

            return randomSyllable() +
                character.toLowerCase() +
                randomSyllable();

        }

        return character + randomSyllable();

    }

    function getTargetCharacter(word, method) {

        const chars = normalize(word);

        if (!chars.length) return "";

        if (method === "first") return chars[0];

        if (method === "last") return chars[chars.length - 1];

        if (method === "middle") {
            return chars[Math.floor(chars.length / 2)];
        }

        return "";

    }

    /* ========================================
       SENTENCE GENERATOR
    ======================================== */

    function randomBody() {

        const bodies = [

            "menjadi bagian penting dalam kehidupan sehari-hari",
            "memberikan manfaat bagi lingkungan dan masyarakat",
            "membantu manusia memahami berbagai pengalaman",
            "menjadi perhatian dalam proses pembelajaran",
            "membuka kesempatan untuk berkembang lebih baik",
            "memberikan pemahaman tentang kehidupan bersama",
            "menjadi salah satu langkah menuju masa depan",
            "mengajarkan pentingnya pengetahuan dan kerja sama"

        ];

        return randomItem(bodies);

    }

    function randomSentenceEnding(character) {

        const endings = [

            "baik", "bijak", "cantik", "cerdik", "damai",
            "efektif", "fokus", "gemilang", "hangat", "indah",
            "jelas", "kreatif", "luas", "manis", "nyaman",
            "optimis", "positif", "rajin", "sukses", "tepat",
            "unik", "valid", "wajar", "yakin", "zaman"

        ];

        const candidates = endings.filter(word =>
            normalize(word).at(-1) === character
        );

        if (candidates.length) {
            return randomItem(candidates);
        }

        return randomSyllable() + character.toLowerCase();

    }

    function randomSentenceStart(character) {

        return randomWordFor(character, "first");

    }

    /* ========================================
       MESSAGE FORMATTING
    ======================================== */

    function getSecretGroups(secret) {

        return secret.trim().split(/\s+/).filter(Boolean);

    }

    function makePattern(secret) {

        return getSecretGroups(secret)
            .map(word => normalize(word).length)
            .join("-");

    }

    function groupMessage(characters, pattern) {

        if (!pattern) {
            return characters.join("");
        }

        const lengths = pattern.split("-").map(Number);

        if (
            lengths.some(n => !Number.isInteger(n) || n < 1) ||
            lengths.reduce((a, b) => a + b, 0) !== characters.length
        ) {

            throw new Error(
                "Pola spasi tidak sesuai dengan jumlah karakter."
            );

        }

        let index = 0;

        return lengths.map(length => {

            const group = characters
                .slice(index, index + length)
                .join("");

            index += length;

            return group;

        }).join(" ");

    }

    /* ========================================
       RANDOM WORD GENERATOR
    ======================================== */

    function generateWordText(characters, method) {

        const position = {

            first: "first",
            last: "last",
            middle: "middle"

        }[method];

        return characters.map(character =>
            randomWordFor(character, position)
        ).join(" ");

    }

    /* ========================================
       SENTENCE GENERATOR
    ======================================== */

    function generateSentenceText(characters, method) {

        return characters.map(character => {

            const body = randomBody();

            if (method === "sentenceFirst") {

                const first = randomSentenceStart(character);

                return first + " " + body + ".";

            }

            const ending = randomSentenceEnding(character);

            return "Dalam kehidupan sehari-hari, " +
                body + " " + ending + ".";

        }).join(" ");

    }

    /* ========================================
       LINE GENERATOR
    ======================================== */

    function generateLineText(characters, method) {

        return characters.map(character => {

            const body = randomBody();

            if (method === "lineFirst") {

                return randomWordFor(character, "first") +
                    " " + body;

            }

            return body + " " +
                randomWordFor(character, "last");

        }).join("\n");

    }

    /* ========================================
       NTH CHARACTER GENERATOR
    ======================================== */

    function generateNthText(characters, step) {

        const alphabet = "abcdefghijklmnopqrstuvwxyz";

        const output = [];

        const totalLength =
            (characters.length - 1) * step + 1;

        for (let i = 0; i < totalLength; i++) {

            if (i % step === 0) {

                output.push(
                    characters[i / step].toLowerCase()
                );

            } else {

                output.push(
                    randomItem(alphabet.split(""))
                );

            }

        }

        return output.join("");

    }

    /* ========================================
       ENCODER ENGINE
    ======================================== */

    function generateStegotext(secret, method) {

        const characters = normalize(secret);

        if (!characters.length) {

            throw new Error(
                "Pesan rahasia harus berisi huruf atau angka."
            );

        }

        if (
            method === "first" ||
            method === "last" ||
            method === "middle"
        ) {

            return generateWordText(characters, method);

        }

        if (
            method === "sentenceFirst" ||
            method === "sentenceLast"
        ) {

            return generateSentenceText(characters, method);

        }

        if (
            method === "lineFirst" ||
            method === "lineLast"
        ) {

            return generateLineText(characters, method);

        }

        if (method === "nth") {

            return generateNthText(
                characters,
                getStep()
            );

        }

        throw new Error(
            "Metode penyembunyian tidak dikenali."
        );

    }

    /* ========================================
       DECODER ENGINE
    ======================================== */

    function decodeStegotext(text, method, step) {

        let characters = [];

        if (
            method === "first" ||
            method === "last" ||
            method === "middle"
        ) {

            const words = getWords(text);

            if (!words.length) {

                throw new Error(
                    "Tidak ditemukan kata untuk diekstrak."
                );

            }

            characters = words.map(word =>
                getTargetCharacter(word, method)
            );

        }

        else if (
            method === "sentenceFirst" ||
            method === "sentenceLast"
        ) {

            const sentences = text.match(/[^.!?]+[.!?]?/g) || [];

            const validSentences = sentences
                .map(sentence => sentence.trim())
                .filter(Boolean);

            characters = validSentences.map(sentence => {

                const words = getWords(sentence);

                if (!words.length) return "";

                if (method === "sentenceFirst") {

                    return normalize(words[0])[0];

                }

                const lastWord = words[words.length - 1];

                const chars = normalize(lastWord);

                return chars[chars.length - 1];

            });

        }

        else if (
            method === "lineFirst" ||
            method === "lineLast"
        ) {

            const lines = text
                .split(/\r?\n/)
                .map(line => line.trim())
                .filter(Boolean);

            characters = lines.map(line => {

                const words = getWords(line);

                if (!words.length) return "";

                if (method === "lineFirst") {

                    return normalize(words[0])[0];

                }

                const lastWord = words[words.length - 1];

                const chars = normalize(lastWord);

                return chars[chars.length - 1];

            });

        }

        else if (method === "nth") {

            if (!Number.isInteger(step) || step < 2 || step > 20) {

                throw new Error(
                    "Interval decoder harus berupa angka 2 sampai 20."
                );

            }

            const compact = normalize(text);

            if (!compact.length) {

                throw new Error(
                    "Tidak ada karakter yang bisa diekstrak."
                );

            }

            for (let i = 0; i < compact.length; i += step) {

                characters.push(compact[i]);

            }

        }

        else {

            throw new Error(
                "Metode ekstraksi tidak dikenali."
            );

        }

        if (
            !characters.length ||
            characters.some(char => !char)
        ) {

            throw new Error(
                "Teks tidak memiliki karakter yang dapat diekstrak."
            );

        }

        return characters;

    }

    /* ========================================
       MESSAGE DISPLAY
    ======================================== */

    function showMessage(element, message, type) {

        element.textContent = message;

        element.className = "message " + type;

    }

    function hideMessage(element) {

        element.classList.add("hidden");

    }

    function updateMethodInfo() {

        const method = encodeMethod.value;

        $("encodeMethodInfo").textContent =
            methodDescriptions[method];

        const needsStep = method === "nth";

        stepField.classList.toggle(
            "disabled-field",
            !needsStep
        );

        stepSize.disabled = !needsStep;

    }

    /* ========================================
       ENCODER ACTION
       VARIATION SYSTEM FIXED
    ======================================== */

    function encodeProcess() {

        hideMessage(encodeMessage);

        encodeResult.classList.add("hidden");

        try {

            const secret = secretInput.value.trim();

            const method = encodeMethod.value;

            if (!secret) {

                throw new Error(
                    "Masukkan pesan rahasia terlebih dahulu."
                );

            }

            const characters = normalize(secret);

            if (characters.length > 120) {

                throw new Error(
                    "Pesan terlalu panjang."
                );

            }

            // Baca interval sebelum proses generator.
            const step = method === "nth" ? getStep() : null;

            // Bentuk pesan asli tanpa spasi.
            const expected = characters.join("");

            // Identitas proses berdasarkan pesan, metode, dan interval.
            const signature = JSON.stringify([
                method,
                step,
                expected
            ]);

            let result = "";

            let extracted = [];

            let attempts = 0;

            const maxAttempts = 100;

            // Generate ulang jika hasil sama dengan hasil sebelumnya.
            do {

                result = generateStegotext(
                    secret,
                    method
                );

                // Uji ekstraksi otomatis.
                extracted = decodeStegotext(
                    result,
                    method,
                    step
                );

                // Pastikan hasil ekstraksi sama dengan pesan asli.
                if (extracted.join("") !== expected) {

                    throw new Error(
                        "Validasi otomatis gagal. Silakan coba kembali."
                    );

                }

                attempts++;

            } while (

                previousResults[signature] === result &&
                attempts < maxAttempts

            );

            // Jangan tampilkan hasil yang sama jika seluruh percobaan gagal.
            if (previousResults[signature] === result) {

                throw new Error(
                    "Sistem belum berhasil membuat variasi baru. " +
                    "Silakan tekan Generate Again."
                );

            }

            // Simpan hasil terakhir.
            previousResults[signature] = result;

            latestStegotext = result;

            stegotextOutput.textContent = result;

            encodedMessage.textContent = groupMessage(
                extracted,
                makePattern(secret)
            );

            generatedMethod.textContent =
                methodNames[method];

            encodeStatus.textContent =
                "SUCCESS / VERIFIED";

            encodeStatus.className =
                "result-status success-text";

            encodeResult.classList.remove("hidden");

            // Hubungkan langsung dengan decoder.
            decodeInput.value = result;

            decodeMethod.value = method;

            decodeStep.value = step || 4;

            groupPattern.value = makePattern(secret);

            showMessage(
                encodeMessage,
                "Berhasil! Teks penyamaran dibuat otomatis dan pesan rahasia telah diverifikasi.",
                "success"
            );

        } catch (error) {

            showMessage(
                encodeMessage,
                error.message,
                "error"
            );

        }

    }

    /* ========================================
       DECODER ACTION
    ======================================== */

    function decodeProcess() {

        hideMessage(decodeMessage);

        decodeResult.classList.add("hidden");

        try {

            const text = decodeInput.value.trim();

            const method = decodeMethod.value;

            if (!text) {

                throw new Error(
                    "Masukkan teks stegotext terlebih dahulu."
                );

            }

            const step = method === "nth"
                ? getDecodeStep()
                : null;

            const characters = decodeStegotext(
                text,
                method,
                step
            );

            const pattern = groupPattern.value.trim();

            const result = groupMessage(
                characters,
                pattern
            );

            latestDecoded = result;

            decodedOutput.textContent = result;

            decodedCount.textContent =
                characters.length + " karakter";

            decodeResult.classList.remove("hidden");

            showMessage(
                decodeMessage,
                "Ekstraksi selesai. " +
                characters.length +
                " karakter berhasil diambil.",
                "success"
            );

        } catch (error) {

            showMessage(
                decodeMessage,
                error.message,
                "error"
            );

        }

    }

    /* ========================================
       COPY FUNCTION
    ======================================== */

    async function copyText(text, element) {

        if (!text) return;

        try {

            if (
                navigator.clipboard &&
                window.isSecureContext
            ) {

                await navigator.clipboard.writeText(text);

            } else {

                const temporary =
                    document.createElement("textarea");

                temporary.value = text;

                temporary.style.position = "fixed";

                temporary.style.opacity = "0";

                document.body.appendChild(temporary);

                temporary.select();

                const success =
                    document.execCommand("copy");

                temporary.remove();

                if (!success) {

                    throw new Error(
                        "Clipboard tidak tersedia."
                    );

                }

            }

            showMessage(
                element,
                "Berhasil disalin ke clipboard.",
                "success"
            );

        } catch (error) {

            showMessage(
                element,
                "Gagal menyalin teks. Silakan salin secara manual.",
                "error"
            );

        }

    }

    /* ========================================
       DOWNLOAD FUNCTION
    ======================================== */

    function downloadText(text, filename) {

        if (!text) return;

        const blob = new Blob(
            [text],
            {
                type: "text/plain;charset=utf-8"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = filename;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(
            () => URL.revokeObjectURL(url),
            1000
        );

    }

    /* ========================================
       EVENT LISTENERS
    ======================================== */

    secretInput.addEventListener("input", () => {

        $("secretCount").textContent =
            normalize(secretInput.value).length +
            " karakter rahasia";

    });

    encodeMethod.addEventListener(
        "change",
        updateMethodInfo
    );

    encodeBtn.addEventListener(
        "click",
        encodeProcess
    );

    regenerateBtn.addEventListener(
        "click",
        encodeProcess
    );

    decodeBtn.addEventListener(
        "click",
        decodeProcess
    );

    $("copyStegotext").addEventListener("click", () => {

        copyText(
            latestStegotext,
            encodeMessage
        );

    });

    $("copyDecoded").addEventListener("click", () => {

        copyText(
            latestDecoded,
            decodeMessage
        );

    });

    $("downloadStegotext").addEventListener("click", () => {

        downloadText(
            latestStegotext,
            "KRIPTO-WEB-STEGOTEXT.txt"
        );

    });

    /* ========================================
       INITIALIZATION
    ======================================== */

    updateMethodInfo();

    console.log(
        "%c KRIPTO-WEB STEGOTEXT ENGINE v2.1 READY ",
        "background:#1264ce;color:white;font-weight:bold;padding:8px"
    );

});
