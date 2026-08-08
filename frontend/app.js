document.addEventListener("DOMContentLoaded", () => {
    // Set default date input to today
    const dateInput = document.getElementById("journal-date");
    const today = new Date().toISOString().split("T")[0];
    dateInput.value = today;

    // ----------------------------------------------------
    // Web Audio API Synthesizers
    // ----------------------------------------------------
    let audioCtx = null;
    const synthNodes = {
        rain: { playing: false, source: null, gainNode: null },
        binaural: { playing: false, osc1: null, osc2: null, splitter: null, merger: null, pannerL: null, pannerR: null, gainNode: null },
        ocean: { playing: false, source: null, gainNode: null, lfo: null }
    };

    function initAudioContext() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    // 1. Rain Synthesizer (White Noise filtered through a LowPass)
    function startRain(volume) {
        initAudioContext();
        
        // Create noise buffer
        const bufferSize = 2 * audioCtx.sampleRate;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = audioCtx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        // Create lowpass filter
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450, audioCtx.currentTime);

        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);

        // Chain
        whiteNoise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        whiteNoise.start();

        synthNodes.rain.source = whiteNoise;
        synthNodes.rain.gainNode = gainNode;
        synthNodes.rain.playing = true;
    }

    function stopRain() {
        if (synthNodes.rain.source) {
            synthNodes.rain.source.stop();
            synthNodes.rain.source.disconnect();
            synthNodes.rain.source = null;
        }
        synthNodes.rain.playing = false;
    }

    // 2. Binaural Beats (Left: 200Hz, Right: 206Hz - creates 6Hz Theta frequency)
    function startBinaural(volume) {
        initAudioContext();

        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        
        osc1.frequency.value = 200; // Left ear
        osc2.frequency.value = 206; // Right ear (6Hz differential)

        const pannerL = audioCtx.createStereoPanner();
        const pannerR = audioCtx.createStereoPanner();
        
        pannerL.pan.value = -1; // Hard left
        pannerR.pan.value = 1;  // Hard right

        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);

        // Connections
        osc1.connect(pannerL);
        pannerL.connect(gainNode);

        osc2.connect(pannerR);
        pannerR.connect(gainNode);

        gainNode.connect(audioCtx.destination);

        osc1.start();
        osc2.start();

        synthNodes.binaural.osc1 = osc1;
        synthNodes.binaural.osc2 = osc2;
        synthNodes.binaural.gainNode = gainNode;
        synthNodes.binaural.playing = true;
    }

    function stopBinaural() {
        if (synthNodes.binaural.osc1) {
            synthNodes.binaural.osc1.stop();
            synthNodes.binaural.osc1.disconnect();
            synthNodes.binaural.osc1 = null;
        }
        if (synthNodes.binaural.osc2) {
            synthNodes.binaural.osc2.stop();
            synthNodes.binaural.osc2.disconnect();
            synthNodes.binaural.osc2 = null;
        }
        synthNodes.binaural.playing = false;
    }

    // 3. Ocean Waves Synthesizer (White noise modulated by a 0.12Hz LFO)
    function startOcean(volume) {
        initAudioContext();

        const bufferSize = 2 * audioCtx.sampleRate;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = audioCtx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        // Bandpass filter to make it sound like sea water
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(350, audioCtx.currentTime);
        filter.Q.setValueAtTime(1.5, audioCtx.currentTime);

        // Gain node to modulate volume dynamically (surf crashing)
        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(volume * 0.3, audioCtx.currentTime); // baseline volume

        // LFO (Low Frequency Oscillator) to modulate gain (cycles every 8 seconds)
        const lfo = audioCtx.createOscillator();
        lfo.frequency.value = 0.12; // 8.3-second wave cycle
        
        const lfoGain = audioCtx.createGain();
        lfoGain.gain.value = volume * 0.7; // modulation depth

        lfo.connect(lfoGain);
        lfoGain.connect(gainNode.gain); // Modulates target volume dynamically!

        // Chain noise
        whiteNoise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        whiteNoise.start();
        lfo.start();

        synthNodes.ocean.source = whiteNoise;
        synthNodes.ocean.gainNode = gainNode;
        synthNodes.ocean.lfo = lfo;
        synthNodes.ocean.playing = true;
    }

    function stopOcean() {
        if (synthNodes.ocean.source) {
            synthNodes.ocean.source.stop();
            synthNodes.ocean.source.disconnect();
            synthNodes.ocean.source = null;
        }
        if (synthNodes.ocean.lfo) {
            synthNodes.ocean.lfo.stop();
            synthNodes.ocean.lfo.disconnect();
            synthNodes.ocean.lfo = null;
        }
        synthNodes.ocean.playing = false;
    }

    // Bind Synthesizer Buttons & Sliders
    const playBtns = document.querySelectorAll(".sound-play-btn");
    playBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const soundType = btn.getAttribute("data-sound");
            const card = btn.closest(".sound-card");
            const volumeSlider = card.querySelector(".sound-volume");
            const volume = parseFloat(volumeSlider.value);

            if (synthNodes[soundType].playing) {
                // Stop sound
                if (soundType === 'rain') stopRain();
                if (soundType === 'binaural') stopBinaural();
                if (soundType === 'ocean') stopOcean();
                
                card.classList.remove("playing");
                btn.innerHTML = '<i class="fa-solid fa-play"></i>';
            } else {
                // Play sound
                if (soundType === 'rain') startRain(volume);
                if (soundType === 'binaural') startBinaural(volume);
                if (soundType === 'ocean') startOcean(volume);

                card.classList.add("playing");
                btn.innerHTML = '<i class="fa-solid fa-square"></i>';
            }
        });
    });

    // Volume Sliders listener
    const volumeSliders = document.querySelectorAll(".sound-volume");
    volumeSliders.forEach(slider => {
        slider.addEventListener("input", (e) => {
            const card = slider.closest(".sound-card");
            const soundType = card.querySelector(".sound-play-btn").getAttribute("data-sound");
            const volume = parseFloat(slider.value);

            if (synthNodes[soundType].playing && synthNodes[soundType].gainNode) {
                if (soundType === 'ocean') {
                    // Ocean is LFO modulated, adjust target scale rather than absolute value
                    synthNodes[soundType].gainNode.gain.setValueAtTime(volume * 0.3, audioCtx.currentTime);
                } else {
                    synthNodes[soundType].gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
                }
            }
        });
    });


    // ----------------------------------------------------
    // Chart.js Sentiment Trend Ticker
    // ----------------------------------------------------
    let trendChart = null;

    function renderTrendChart(entries) {
        const ctx = document.getElementById("moodTrendChart").getContext("2d");

        const dates = entries.map(e => e.date);
        const scores = entries.map(e => e.sentiment_score);

        if (trendChart) {
            trendChart.destroy();
        }

        // Custom background gradients
        const tealLavGrad = ctx.createLinearGradient(0, 0, 0, 200);
        tealLavGrad.addColorStop(0, "rgba(45, 212, 191, 0.2)");
        tealLavGrad.addColorStop(1, "rgba(167, 139, 250, 0.0)");

        trendChart = new Chart(ctx, {
            type: "line",
            data: {
                labels: dates,
                datasets: [{
                    label: "Sentiment Score",
                    data: scores,
                    borderColor: "#2dd4bf",
                    borderWidth: 2,
                    backgroundColor: tealLavGrad,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 4,
                    pointBackgroundColor: "#a78bfa"
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(20, 24, 43, 0.9)',
                        titleFont: { family: 'Outfit', weight: 'bold' },
                        bodyFont: { family: 'Inter' }
                    }
                },
                scales: {
                    x: {
                        grid: { color: "rgba(255, 255, 255, 0.03)" },
                        ticks: { color: "#94a3b8", font: { family: 'Inter', size: 9 } }
                    },
                    y: {
                        min: -1.0,
                        max: 1.0,
                        grid: { color: "rgba(255, 255, 255, 0.03)" },
                        ticks: { color: "#94a3b8", font: { family: 'Inter' } }
                    }
                }
            }
        });
    }

    // ----------------------------------------------------
    // Journal Entries Submit & History Sync
    // ----------------------------------------------------
    const form = document.getElementById("journal-form");
    const insightsEmpty = document.getElementById("insights-empty");
    const insightsContent = document.getElementById("insights-content");
    const historyContainer = document.getElementById("history-container");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const date = dateInput.value;
        const content = document.getElementById("journal-content").value;

        try {
            const response = await fetch("/api/entries", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ date, content })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || "Server error logging diary.");
            }

            const data = await response.json();
            
            // Show insights panel
            insightsEmpty.style.display = "none";
            insightsContent.style.display = "block";

            // Render Insights values
            const detectedMoodEl = document.getElementById("detected-mood");
            detectedMoodEl.textContent = data.mood;
            detectedMoodEl.className = "mood-badge " + data.mood.toLowerCase();

            document.getElementById("sentiment-val").textContent = data.sentiment_score.toFixed(2);
            document.getElementById("mood-advice-text").textContent = data.advice;

            // Render exercises list
            const exercisesContainer = document.getElementById("exercise-list-items");
            exercisesContainer.innerHTML = "";
            data.exercises.forEach(ex => {
                const li = document.createElement("li");
                li.textContent = ex;
                exercisesContainer.appendChild(li);
            });

            // Render keywords tags
            const tagsContainer = document.getElementById("keywords-tags");
            tagsContainer.innerHTML = "";
            if (data.keywords.length === 0) {
                tagsContainer.innerHTML = "<span class='text-muted' style='font-size:0.75rem;'>No strong emotion tags.</span>";
            } else {
                data.keywords.forEach(kw => {
                    const span = document.createElement("span");
                    span.className = "tag";
                    span.textContent = kw;
                    tagsContainer.appendChild(span);
                });
            }

            // Reset write pane (leaving date as is)
            document.getElementById("journal-content").value = "";

            // Sync entries ledger and chart trend line
            fetchHistoryEntries();

        } catch (error) {
            alert(error.message);
        }
    });

    async function fetchHistoryEntries() {
        try {
            const response = await fetch("/api/entries");
            if (!response.ok) throw new Error("History ledger disconnected.");
            
            const entries = await response.json();
            renderHistoryLedger(entries);
            renderTrendChart(entries);

        } catch (error) {
            console.error("Diary sync error:", error);
        }
    }

    function renderHistoryLedger(entries) {
        historyContainer.innerHTML = "";

        if (entries.length === 0) {
            historyContainer.innerHTML = `
                <div class="insights-empty" style="min-height:100px;">
                    <i class="fa-regular fa-folder-open"></i>
                    <p style="margin-top:0.4rem; font-size:0.85rem;">No previous logs found in database.</p>
                </div>
            `;
            return;
        }

        // Render from newest to oldest in ledger view
        const reversedEntries = [...entries].reverse();

        reversedEntries.forEach(entry => {
            const card = document.createElement("div");
            card.className = "history-card";
            card.innerHTML = `
                <div class="history-card-header">
                    <span class="history-date">${entry.date}</span>
                    <span class="mood-badge ${entry.mood.toLowerCase()}" style="font-size: 0.65rem; padding: 0.15rem 0.5rem;">
                        ${entry.mood} (${entry.sentiment_score.toFixed(1)})
                    </span>
                </div>
                <p class="history-body-text">${entry.content}</p>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div class="tag-container">
                        ${entry.keywords.map(kw => `<span class="tag" style="font-size:0.65rem;">${kw}</span>`).join("")}
                    </div>
                    <button class="btn-delete-entry" data-id="${entry.id}"><i class="fa-solid fa-trash-can"></i> delete</button>
                </div>
            `;
            historyContainer.appendChild(card);
        });

        // Bind delete buttons
        const deleteBtns = historyContainer.querySelectorAll(".btn-delete-entry");
        deleteBtns.forEach(btn => {
            btn.addEventListener("click", async () => {
                const id = btn.getAttribute("data-id");
                if (!confirm("Are you sure you want to permanently delete this diary entry?")) return;

                try {
                    const response = await fetch(`/api/entries/${id}`, {
                        method: "DELETE"
                    });
                    if (!response.ok) throw new Error("Server failed to delete entry.");
                    
                    fetchHistoryEntries();
                } catch (error) {
                    alert(error.message);
                }
            });
        });
    }

    // Initial sync
    fetchHistoryEntries();
});
