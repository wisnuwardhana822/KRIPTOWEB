
/* =========================================
   KRIPTO-WEB v3.0
   PROFESSIONAL DASHBOARD ENGINE
========================================= */

(() => {
    "use strict";

    const TOTAL_CIPHER = 6;

    const VALID_CIPHERS = [
        "ROT13",
        "Caesar",
        "Atbash",
        "Transposisi",
        "Vertikal",
        "Vigenere"
    ];

    const STORAGE_KEY = "kriptoWeb.completedCipher";
    const LEGACY_KEY = "completedCipher";

    const $ = id => document.getElementById(id);

    const terminal = $("globalTerminal");

    // =====================================
    // LOAD PROGRESS
    // =====================================

    function readProgress() {
        try {
            let raw = localStorage.getItem(STORAGE_KEY);

            if (raw === null) {
                raw = localStorage.getItem(LEGACY_KEY);
            }

            const parsed = raw ? JSON.parse(raw) : [];

            if (!Array.isArray(parsed)) return [];

            return [...new Set(
                parsed.filter(name => VALID_CIPHERS.includes(name))
            )];

        } catch (error) {
            console.warn("Progress loading error:", error);
            return [];
        }
    }

    let completedCipher = readProgress();

    // =====================================
    // TERMINAL
    // =====================================

    function addTerminalLine(message) {
        if (!terminal) return;

        const line = document.createElement("div");

        line.textContent = "> " + String(message);

        terminal.appendChild(line);

        // Limit terminal to 10 lines.
        while (terminal.children.length > 10) {
            terminal.removeChild(terminal.firstElementChild);
        }

        terminal.scrollTop = terminal.scrollHeight;
    }

    function bootTerminal() {
        if (!terminal) return;

        terminal.replaceChildren();

        const messages = [
            "INITIALIZING KRIPTO-WEB ENGINE...",
            "LOADING CIPHER DATABASE...",
            "CHECKING SECURITY MODULE...",
            "RESTORING LEARNING PROGRESS...",
            "SYSTEM READY"
        ];

        messages.forEach((message, index) => {
            window.setTimeout(() => {
                addTerminalLine(message);
            }, index * 300);
        });
    }

    // =====================================
    // SAVE PROGRESS
    // =====================================

    function saveProgress(name) {

        if (!VALID_CIPHERS.includes(name)) {
            console.warn("Unknown cipher:", name);
            return false;
        }

        if (completedCipher.includes(name)) {
            updateDashboard();
            return true;
        }

        const updated = [...completedCipher, name];

        try {
            const value = JSON.stringify(updated);

            // Save first, update memory only after storage succeeds.
            localStorage.setItem(STORAGE_KEY, value);
            localStorage.setItem(LEGACY_KEY, value);

        } catch (error) {
            console.error("Progress save error:", error);
            addTerminalLine("ERROR: PROGRESS COULD NOT BE SAVED");
            return false;
        }

        completedCipher = updated;

        addTerminalLine("MODULE COMPLETED: " + name.toUpperCase());

        updateDashboard();

        return true;
    }

    // =====================================
    // ACHIEVEMENTS
    // =====================================

    function updateAchievements() {

        const achievements = {
            achievementFirst: completedCipher.length >= 1,
            achievementExplorer: completedCipher.length >= 5,
            achievementMaster: completedCipher.includes("Vigenere")
        };

        Object.entries(achievements).forEach(([id, unlocked]) => {

            const element = $(id);

            if (!element) return;

            element.classList.toggle("unlocked", unlocked);

            const state = element.querySelector(".achievement-state");

            if (state) {
                state.textContent = unlocked ? "UNLOCKED" : "LOCKED";
            }
        });
    }

    // =====================================
    // UPDATE DASHBOARD
    // =====================================

    function updateDashboard() {

        const count = Math.min(
            completedCipher.length,
            TOTAL_CIPHER
        );

        const percentage = Math.round(
            (count / TOTAL_CIPHER) * 100
        );

        if ($("completedStat")) {
            $("completedStat").textContent = count;
        }

        if ($("progressNumber")) {
            $("progressNumber").textContent = percentage + "%";
        }

        if ($("progressText")) {
            $("progressText").textContent =
                `${count} / ${TOTAL_CIPHER} Cipher Completed`;
        }

        if ($("progressFill")) {
            $("progressFill").style.width = percentage + "%";
        }

        if ($("progressBar")) {
            $("progressBar").setAttribute(
                "aria-valuenow",
                String(percentage)
            );
        }

        if ($("progressStatus")) {

            const complete = count === TOTAL_CIPHER;

            $("progressStatus").innerHTML = complete
                ? "<span></span> Completed"
                : "<span></span> In Progress";
        }

        updateAchievements();
    }

    // =====================================
    // SEARCH
    // =====================================

    function setupSearch() {

        const input = $("search");

        const cards = document.querySelectorAll(".cipher-card");

        const noResults = $("noResults");

        if (!input) return;

        input.addEventListener("input", () => {

            const query = input.value
                .trim()
                .toLocaleLowerCase("id");

            let visible = 0;

            cards.forEach(card => {

                const content = card.textContent
                    .toLocaleLowerCase("id");

                const match = content.includes(query);

                card.classList.toggle("hidden", !match);

                if (match) visible++;
            });

            if (noResults) {
                noResults.style.display =
                    visible === 0 ? "block" : "none";
            }
        });
    }

    // =====================================
    // SIDEBAR NAVIGATION
    // =====================================

    function setupNavigation() {

        const links = [
            ...document.querySelectorAll(".nav-link")
        ];

        const sections = links
            .map(link => $(link.getAttribute("href").slice(1)))
            .filter(Boolean);

        if (!("IntersectionObserver" in window)) return;

        const observer = new IntersectionObserver(entries => {

            const visible = entries
                .filter(entry => entry.isIntersecting)
                .sort((a, b) =>
                    b.intersectionRatio - a.intersectionRatio
                )[0];

            if (!visible) return;

            links.forEach(link => {

                const active =
                    link.getAttribute("href") ===
                    "#" + visible.target.id;

                link.classList.toggle("active", active);

                if (active && $("breadcrumbCurrent")) {
                    $("breadcrumbCurrent").textContent =
                        link.textContent.trim();
                }
            });

        }, {
            rootMargin: "-20% 0px -65% 0px",
            threshold: [0, 0.15, 0.4]
        });

        sections.forEach(section => observer.observe(section));
    }

    // =====================================
    // DATE
    // =====================================

    function setupDate() {

        const now = new Date();

        if ($("currentDate")) {

            $("currentDate").textContent =
                now.toLocaleDateString("id-ID", {
                    weekday: "short",
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                });
        }

        if ($("currentYear")) {
            $("currentYear").textContent = now.getFullYear();
        }
    }

    // =====================================
    // SERVICE WORKER
    // =====================================

    function setupServiceWorker() {

        if (!("serviceWorker" in navigator)) return;

        window.addEventListener("load", () => {

            navigator.serviceWorker
                .register("./service-worker.js")
                .then(() => {
                    addTerminalLine("OFFLINE CACHE SERVICE REGISTERED");
                })
                .catch(error => {
                    console.warn("Service Worker error:", error);
                    addTerminalLine("OFFLINE CACHE NOT AVAILABLE");
                });
        });
    }

    // =====================================
    // PUBLIC API
    // =====================================

    window.KriptoProgress = Object.freeze({

        complete: saveProgress,

        getCompleted: () => [...completedCipher],

        reset: () => {

            try {
                localStorage.removeItem(STORAGE_KEY);
                localStorage.removeItem(LEGACY_KEY);

                completedCipher = [];

                updateDashboard();

                addTerminalLine("LEARNING PROGRESS RESET");

                return true;

            } catch (error) {

                console.error("Progress reset error:", error);

                return false;
            }
        }
    });

    // Compatibility with existing cipher pages.
    window.saveProgress = saveProgress;

    // =====================================
    // INITIALIZE
    // =====================================

    setupSearch();
    setupNavigation();
    setupDate();

    updateDashboard();

    bootTerminal();

    setupServiceWorker();

    console.log(
        "%c KRIPTO-WEB v3.0 ONLINE ",
        "background:#1264ce;color:white;font-weight:bold;padding:8px"
    );

})();
