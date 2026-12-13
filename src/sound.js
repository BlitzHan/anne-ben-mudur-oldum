// Yalnızca saha kayıtları. Kaynaklar, kesimler ve lisanslar: audio/README.md.
import { storage } from './storage.js';
import counter from './audio/tezgah.mp3';
import shop from './audio/magaza.mp3';

// Tek dosyadaki bağımsız kesitler: başlangıç, süre (sn) ve göreli seviye.
const CUTS = {
    register: [.045, 2.21, .87],
    paperA: [2.4, .447, .66],
    paperB: [3.05, .687, .82],
    coins: [3.95, 1.31, .75],
    warning: [5.48, .493, 1],
    close: [6.19, 1.16, .73],
    notes: [7.53, 1.734, .66],
    key: [9.46, .228, .48]
};

async function recording(ctx, url) {
    // Tek dosyalık denemede gömülü, normal sürümde aynı siteden.
    const bytes = url.startsWith('data:')
        ? Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer
        : await fetch(url).then(r => {
            if (!r.ok) throw new Error('Ses kaydı yüklenemedi.');
            return r.arrayBuffer();
        });
    return new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject));
}

class SoundEngine {
    constructor() {
        this.ctx = null;
        this.samples = new Map();
        this.playing = new Set();
        this.generation = 0;
        this.muted = storage.getItem('game_muted') === 'true';
        // Önceki ana sessiz düğmesi kapalıysa arka planı da sessiz tut.
        const previouslySilent = this.muted && storage.getItem('game_audio_split') !== '1';
        this.ambientOn = !previouslySilent && storage.getItem('game_ambient') !== 'false';
        this.ambientState = { inGame: false };
        this.hidden = document.hidden;
        this.danger = false;
        this.page = false;
        document.addEventListener('visibilitychange', () => this.visibility(document.hidden));
        window.addEventListener('pagehide', () => this.visibility(true));
        window.addEventListener('pageshow', () => this.visibility(document.hidden));
    }

    ready() {
        if (this.hidden || (this.muted && !this.ambientOn)) return false;
        if (!this.ctx) {
            const Context = window.AudioContext || window.webkitAudioContext;
            if (!Context || navigator.userActivation?.hasBeenActive === false) return false;
            try {
                const ctx = new Context();
                this.fx = ctx.createGain();
                this.room = ctx.createGain();
                this.fx.gain.value = this.muted ? 0 : 1;
                this.room.gain.value = 0;
                this.fx.connect(ctx.destination);
                this.room.connect(ctx.destination);
                this.ctx = ctx;
            } catch { return false; }
        }
        if (['suspended', 'interrupted'].includes(this.ctx.state)) this.ctx.resume().catch(() => {});
        return true;
    }

    load(url) {
        if (!this.samples.has(url)) {
            this.samples.set(url, recording(this.ctx, url).catch(() => {
                // Kayıt yüklenemezse oyun sessiz devam eder. Sonraki harekette tekrar dene.
                this.samples.delete(url);
                return null;
            }));
        }
        return this.samples.get(url);
    }

    level(bus, target, speed = .008) {
        const p = bus.gain, t = this.ctx.currentTime;
        p.cancelScheduledValues(t);
        p.setTargetAtTime(target, t, speed);
    }

    quiet() {
        this.generation++;
        if (!this.ctx) return;
        this.level(this.fx, 0);
        for (const voice of this.playing) voice.stop(this.ctx.currentTime + .055);
    }

    visibility(hidden) {
        if (hidden === this.hidden) return;
        this.hidden = hidden;
        if (!this.ctx) return;
        if (hidden) this.quiet();
        else if (!this.muted) this.level(this.fx, 1);
        this.syncAmbient();
    }

    rememberMix() {
        storage.setItem('game_muted', this.muted);
        storage.setItem('game_ambient', this.ambientOn);
        storage.setItem('game_audio_split', '1');
    }

    toggleMute() {
        this.muted = !this.muted;
        this.rememberMix();
        if (this.muted) this.quiet();
        else if (this.ready()) this.level(this.fx, 1);
    }

    isMuted() { return this.muted; }

    toggleAmbient() {
        this.ambientOn = !this.ambientOn;
        this.rememberMix();
        this.syncAmbient();
    }

    isAmbientOn() { return this.ambientOn; }

    setAmbientState(partial) {
        Object.assign(this.ambientState, partial);
        if (!this.ambientState.inGame) this.danger = false;
        this.syncAmbient();
    }

    async syncAmbient() {
        const { inGame, eventId, hasAmbientUpgrade } = this.ambientState;
        if (!inGame || !this.ambientOn || this.hidden) {
            if (this.ctx) this.level(this.room, 0);
            this.loop?.stop(this.ctx.currentTime + .055);
            this.loop = null;
            return;
        }
        if (!this.ready()) return;
        this.level(this.room, eventId === 'mall_blackout' ? .09 : hasAmbientUpgrade ? .67 : .52, .24);
        if (this.loop) return;
        const sample = await this.load(shop);
        if (!sample || this.loop || !this.ambientState.inGame || !this.ambientOn || this.hidden) return;
        this.loop = this.ctx.createBufferSource();
        this.loop.buffer = sample;
        this.loop.loop = true;
        this.loop.connect(this.room);
        this.loop.start();
    }

    async cue(name, gap = .13) {
        if (this.muted || !this.ready()) return;
        const now = this.ctx.currentTime;
        if (now < this.busyUntil && name !== 'register' && name !== 'warning') return;
        if (name === this.previous && now - this.last < gap) return;
        this.previous = name;
        this.last = now;
        this.busyUntil = now + gap;
        const marker = ++this.generation;
        const buffer = await this.load(counter);
        if (!buffer || marker !== this.generation || this.hidden || this.muted || this.ctx.currentTime - now > .6) return;
        const [offset, duration, volume] = CUTS[name];
        const voice = this.ctx.createBufferSource();
        voice.buffer = buffer;
        const gain = this.ctx.createGain();
        gain.gain.value = volume;
        voice.connect(gain).connect(this.fx);
        this.playing.add(voice);
        voice.onended = () => this.playing.delete(voice);
        voice.start(0, offset, duration);
    }

    setDanger(active, silent = false) {
        if (active && !this.danger && !silent) this.playWarning();
        this.danger = active;
    }

    playDecision() {
        // Karar ve eşik uyarısı üst üste binmesin.
        if (this.danger) return;
        this.page = !this.page;
        this.cue(this.page ? 'paperA' : 'paperB', .25);
    }

    playClick() { this.cue('key', .11); }
    playWarning() { this.cue('warning', .58); }
    playCashRegister() { this.cue('register', 1.43); }
    playReport(success) {
        if (!this.danger) this.cue(success ? 'coins' : 'close', .84);
    }
    playInitiative() { if (!this.danger) this.cue('paperB', .32); }
    playVictory() { this.playCashRegister(); }
    playGameOver() { this.cue('close', .89); }
    playOpening() { this.cue('notes', .22); }
}

export const sound = new SoundEngine();
