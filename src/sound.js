// Procedural Web Audio sound engine for Anne Ben Müdür Oldum.
// Zero external audio assets: layered synthesis, DynamicsCompressor master bus,
// contextual character/event cues, and toggleable soft lo-fi store ambience.

import { storage } from './storage.js';

const LOFI_PROGRESSION = [
    // Cmaj9, Am9, Fmaj9, G6 (warm low-mid voicing)
    [130.81, 261.63, 329.63, 392.00, 493.88, 587.33],
    [110.00, 220.00, 261.63, 329.63, 392.00, 493.88],
    [87.31,  220.00, 261.63, 329.63, 349.23, 440.00],
    [98.00,  246.94, 293.66, 329.63, 392.00, 493.88]
];

class SoundEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sfxGain = null;
        this.ambientGain = null;
        this.noiseBuffer = null;

        this.muted = storage.getItem('game_muted') === 'true';
        const savedAmbient = storage.getItem('game_ambient');
        this.ambientOn = savedAmbient === null ? true : savedAmbient === 'true';

        this.lastHoverAt = 0;
        this.ambientTimer = null;
        this.ambientStep = 0;
        this.ambientState = {
            inGame: false,
            activeCampaign: null,
            eventId: null,
            hasAmbientUpgrade: false
        };
    }

    init() {
        if (this.ctx) return;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return;
            this.ctx = new AudioContextClass();

            const compressor = this.ctx.createDynamicsCompressor();
            compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
            compressor.knee.setValueAtTime(18, this.ctx.currentTime);
            compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
            compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
            compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime);

            this.sfxGain = this.ctx.createGain();
            this.sfxGain.gain.setValueAtTime(0.9, this.ctx.currentTime);

            this.ambientGain = this.ctx.createGain();
            this.ambientGain.gain.setValueAtTime(0, this.ctx.currentTime);

            this.sfxGain.connect(compressor);
            this.ambientGain.connect(compressor);
            compressor.connect(this.masterGain);
            this.masterGain.connect(this.ctx.destination);

            // Cache 1-second white noise buffer once
            const len = this.ctx.sampleRate;
            this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const ch = this.noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) {
                ch[i] = Math.random() * 2 - 1;
            }
        } catch (e) {
            this.ctx = null;
        }
    }

    ensureReady() {
        if (this.muted) return false;
        this.init();
        if (!this.ctx) return false;
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return true;
    }

    toggleMute() {
        this.muted = !this.muted;
        storage.setItem('game_muted', String(this.muted));
        if (this.ctx && this.masterGain) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.04);
        }
        this.syncAmbient();
        return this.muted;
    }

    isMuted() {
        return this.muted;
    }

    toggleAmbient() {
        this.ambientOn = !this.ambientOn;
        storage.setItem('game_ambient', String(this.ambientOn));
        if (this.ambientOn && !this.muted) this.ensureReady();
        this.syncAmbient();
        return this.ambientOn;
    }

    isAmbientOn() {
        return this.ambientOn;
    }

    setAmbientState(partial = {}) {
        Object.assign(this.ambientState, partial);
        this.syncAmbient();
    }

    syncAmbient() {
        const shouldPlay = this.ambientState.inGame && !this.muted && this.ambientOn;
        if (this.ctx && this.ambientGain) {
            const target = !shouldPlay
                ? 0
                : this.ambientState.eventId === 'mall_blackout'
                    ? 0.03
                    : this.ambientState.hasAmbientUpgrade
                        ? 0.24
                        : 0.17;
            this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
        }

        if (shouldPlay && this.ctx && !this.ambientTimer) {
            this.startAmbientLoop();
        } else if (!shouldPlay && this.ambientTimer) {
            clearInterval(this.ambientTimer);
            this.ambientTimer = null;
        }
    }

    startAmbientLoop() {
        if (this.ambientTimer || !this.ctx) return;
        const scheduleChord = () => {
            if (!this.ctx || this.muted || !this.ambientOn || !this.ambientState.inGame) return;
            if (this.ctx.state === 'suspended') return;

            const chord = LOFI_PROGRESSION[this.ambientStep % LOFI_PROGRESSION.length];
            const isRush = this.ambientState.activeCampaign === 'black_friday';
            const dur = isRush ? 2.1 : 2.8;
            const now = this.ctx.currentTime + 0.05;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(this.ambientState.hasAmbientUpgrade ? 1280 : 960, now);
            filter.connect(this.ambientGain);

            chord.forEach((freq, idx) => {
                // Skip highest shimmer voice unless store has ambient_system upgrade
                if (idx === chord.length - 1 && !this.ambientState.hasAmbientUpgrade) return;

                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = idx === 0 ? 'sine' : 'triangle';
                osc.frequency.setValueAtTime(freq, now + idx * 0.045);

                const peak = idx === 0 ? 0.16 : 0.065;
                g.gain.setValueAtTime(0.0001, now + idx * 0.045);
                g.gain.linearRampToValueAtTime(peak, now + idx * 0.045 + 0.18);
                g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

                osc.connect(g);
                g.connect(filter);
                osc.start(now + idx * 0.045);
                osc.stop(now + dur + 0.05);
            });

            this.ambientStep = (this.ambientStep + 1) % LOFI_PROGRESSION.length;
        };

        scheduleChord();
        this.ambientTimer = setInterval(scheduleChord, 2600);
    }

    // ------------------------------------------------------------------
    // Core Synth Helpers
    // ------------------------------------------------------------------
    playTone(frequency, type, duration, gainStart, gainEnd = 0.0008, delay = 0, freqEnd = null) {
        if (!this.ensureReady()) return;
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(frequency, now);
        if (freqEnd !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
        }

        gain.gain.setValueAtTime(0.0005, now);
        gain.gain.linearRampToValueAtTime(gainStart, now + Math.min(0.012, duration * 0.2));
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, gainEnd), now + duration);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    playNoise(duration, filterType, freqStart, freqEnd, gainStart, q = 1.8, delay = 0) {
        if (!this.ensureReady() || !this.noiseBuffer) return;
        const now = this.ctx.currentTime + delay;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(freqStart, now);
        if (freqEnd && freqEnd !== freqStart) {
            filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), now + duration);
        }
        filter.Q.setValueAtTime(q, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(gainStart, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        src.start(now);
        src.stop(now + duration + 0.02);
    }

    // ------------------------------------------------------------------
    // UI & Gameplay SFX
    // ------------------------------------------------------------------
    playHover() {
        const nowMs = performance.now();
        if (nowMs - this.lastHoverAt < 65) return;
        this.lastHoverAt = nowMs;
        if (!this.ensureReady()) return;
        this.playTone(1250, 'sine', 0.025, 0.02, 0.0008, 0, 980);
    }

    playClick() {
        if (!this.ensureReady()) return;
        this.playTone(540, 'triangle', 0.048, 0.09, 0.0008, 0, 260);
        this.playNoise(0.018, 'highpass', 2200, 2200, 0.035, 1.2);
    }

    playSwipe() {
        if (!this.ensureReady()) return;
        this.playNoise(0.13, 'bandpass', 650, 1750, 0.065, 1.6);
        this.playTone(170, 'sine', 0.09, 0.055, 0.0008, 0, 95);
    }

    playChoiceOutcome(netDelta = 0, triggeredDanger = false) {
        if (!this.ensureReady()) return;
        if (triggeredDanger || netDelta <= -10) {
            this.playTone(196.00, 'triangle', 0.11, 0.075, 0.001, 0.03, 174.61);
            this.playTone(146.83, 'triangle', 0.16, 0.075, 0.001, 0.11, 130.81);
        } else if (netDelta >= 5) {
            this.playTone(349.23, 'sine', 0.11, 0.065, 0.001, 0.03);
            this.playTone(440.00, 'sine', 0.15, 0.07, 0.001, 0.1);
        } else {
            this.playTone(329.63, 'sine', 0.09, 0.05, 0.001, 0.03);
        }
    }

    playWarning() {
        if (!this.ensureReady()) return;
        // Clean modern retail alert double-pulse (no harsh sawtooth buzz)
        [0, 0.2].forEach((d) => {
            this.playTone(260, 'triangle', 0.14, 0.065, 0.0008, d, 215);
            this.playTone(130, 'sine', 0.14, 0.04, 0.0008, d, 110);
        });
    }

    playCashRegister() {
        if (!this.ensureReady()) return;
        this.playNoise(0.075, 'bandpass', 1100, 1800, 0.09, 2.2, 0);
        this.playTone(1567.98, 'sine', 0.34, 0.09, 0.0008, 0.045);
        this.playTone(3135.96, 'sine', 0.24, 0.045, 0.0008, 0.045);
        this.playTone(4700.00, 'sine', 0.14, 0.018, 0.0008, 0.05);
    }

    playSuccess() {
        if (!this.ensureReady()) return;
        // Warm Maj9 Rhodes-style arpeggio
        [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, idx) => {
            this.playTone(freq, 'sine', 0.16, 0.065, 0.0008, idx * 0.065);
            this.playTone(freq * 2, 'triangle', 0.1, 0.015, 0.0008, idx * 0.065);
        });
    }

    playInitiative() {
        if (!this.ensureReady()) return;
        [392.00, 493.88, 587.33, 783.99].forEach((freq, idx) => {
            this.playTone(freq, 'triangle', 0.18, 0.06, 0.0008, idx * 0.055);
        });
    }

    playVictory() {
        if (!this.ensureReady()) return;
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
            this.playTone(freq, 'triangle', 0.28, 0.08, 0.0008, idx * 0.08);
            this.playTone(freq * 1.5, 'sine', 0.2, 0.025, 0.0008, idx * 0.08);
        });
    }

    playGameOver() {
        if (!this.ensureReady()) return;
        const notes = [440.00, 392.00, 349.23, 329.63];
        notes.forEach((freq, idx) => {
            const drop = idx === notes.length - 1 ? 164.81 : null;
            this.playTone(freq, 'triangle', 0.36, 0.09, 0.0008, idx * 0.21, drop);
        });
    }

    // ------------------------------------------------------------------
    // Contextual Character & Event Stingers
    // ------------------------------------------------------------------
    playEventCue(event) {
        if (!event || !this.ensureReady()) return;
        const charName = event.character ? event.character.name : 'Mağaza';

        if (event.id === 'mall_blackout') {
            this.playTone(190, 'triangle', 0.32, 0.08, 0.0008, 0, 44);
            return;
        }
        if (event.id === 'ac_broke') {
            this.playTone(220, 'triangle', 0.26, 0.065, 0.0008, 0, 78);
            this.playNoise(0.22, 'lowpass', 600, 180, 0.04, 1.0);
            return;
        }
        if (event.id && event.id.startsWith('campaign_')) {
            [587.33, 739.99, 880.00].forEach((f, i) => {
                this.playTone(f, 'sine', 0.18, 0.065, 0.0008, i * 0.075);
            });
            return;
        }

        if (charName === 'Annen') {
            // Warm smartphone chime + low vibrate buzz
            this.playTone(880, 'sine', 0.12, 0.065, 0.0008, 0);
            this.playTone(1108.73, 'sine', 0.16, 0.06, 0.0008, 0.09);
            this.playTone(95, 'triangle', 0.18, 0.035, 0.0008, 0.02);
            return;
        }
        if (charName === 'Ramazan' || event.category === 'GÜVENLİK') {
            // Walkie-talkie chirp + static burst
            this.playTone(1680, 'sine', 0.045, 0.055, 0.0008, 0);
            this.playNoise(0.06, 'bandpass', 2400, 1800, 0.05, 2.5, 0.03);
            return;
        }
        if (charName === 'Batıkan Dikyar' || event.category === 'BÖLGE') {
            // Corporate executive chime
            this.playTone(659.25, 'sine', 0.1, 0.055, 0.0008, 0);
            this.playTone(987.77, 'sine', 0.16, 0.055, 0.0008, 0.08);
            return;
        }
        if (charName === 'Hüseyin') {
            // Porcelain cup clink
            this.playTone(2550, 'sine', 0.14, 0.045, 0.0008, 0);
            this.playTone(3820, 'sine', 0.1, 0.025, 0.0008, 0.01);
            return;
        }
        if (charName === 'Kemal Bey') {
            // AVM PA chime
            this.playTone(523.25, 'sine', 0.11, 0.05, 0.0008, 0);
            this.playTone(659.25, 'sine', 0.11, 0.05, 0.0008, 0.09);
            this.playTone(783.99, 'sine', 0.16, 0.05, 0.0008, 0.18);
            return;
        }

        // Team / store message pop with subtle character pitch
        const pitchMap = {
            'Can': 520,
            'Semih': 580,
            'Fırat': 460,
            'Gizem': 680,
            'Gökhan': 540,
            'Enes': 630
        };
        const base = pitchMap[charName] || 560;
        this.playTone(base, 'sine', 0.065, 0.05, 0.0008, 0, base * 1.25);
    }
}

export const sound = new SoundEngine();
