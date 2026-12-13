// node --test tools/career.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    STATS, STORE_TYPES, DIFFICULTIES, createRng, newGame, assignGoals, drawEvent, modifiedEffect,
    applyInitiative, getAvailableOptions, applyChoice, endWeek, closeMonth, rollShopOffers,
    canBuy, buyUpgrade, startNextMonth, calculateScore
} from '../src/engine.js';
import { encodeCareer, decodeCareer } from '../src/career.js';
import { events } from '../src/events.js';

function safeChoice(state, event) {
    const margins = getAvailableOptions(state, event).map(option => {
        const edges = STATS.map(stat => {
            const after = state.stats[stat] + modifiedEffect(state, stat, option.effect[stat] || 0, event.id);
            return Math.min(after, 100 - after);
        });
        return 1000 * Math.min(...edges) + edges.reduce((a, b) => a + b, 0);
    });
    return margins.indexOf(Math.max(...margins));
}

function run(seed, reload) {
    let rng = createRng(seed);
    let state = newGame({
        storeType: STORE_TYPES[seed % 3], difficulty: DIFFICULTIES[Math.floor(seed / 3) % 3],
        talents: ['negotiation', 'quick_start']
    });
    assignGoals(state, rng);
    function checkpoint(ui = {}) {
        if (!reload) return;
        const raw = encodeCareer(state, rng, 'Özlem', ui);
        const saved = decodeCareer(raw);
        assert.ok(saved, 'Kayıt açılamadı: ' + state.currentEvent.id);
        assert.deepEqual(saved.state, state);
        assert.deepEqual(saved.reaction, ui.reaction ?? null);
        assert.deepEqual(saved.report, ui.report ?? null);
        assert.deepEqual(saved.shopOffers, ui.shopOffers ?? []);
        state = saved.state;
        rng = createRng(saved.rngState);
    }
    while (!state.ending) {
        const event = drawEvent(state, rng);
        checkpoint();
        if (state.week === 1 && state.stats.staff < 45 && state.stats.finance > 20) {
            applyInitiative(state, 'ekip_molasi');
            checkpoint();
            assert.equal(applyInitiative(state, 'ekip_molasi'), null);
        }
        const optionIdx = safeChoice(state, event);
        const { deltas, queued, ending } = applyChoice(state, optionIdx);
        if (ending) break;
        checkpoint({ reaction: { optionIdx, deltas, queued } });
        if (endWeek(state, rng).monthEnded) {
            const report = closeMonth(state);
            if (report.ending) break;
            const shopOffers = rollShopOffers(state, rng);
            checkpoint({ report, shopOffers });
            const purchase = shopOffers.find(u => canBuy(state, u));
            if (purchase) {
                buyUpgrade(state, purchase);
                checkpoint({ report, shopOffers });
                assert.equal(shopOffers.some(u => canBuy(state, u)), false);
            }
            startNextMonth(state, rng);
        }
    }
    assert.equal(encodeCareer(state, rng, 'Özlem'), null);
    return { state, rng: rng.getState(), score: calculateScore(state) };
}

test('Şube ve zorluklar: her kararda ve ay sonunda açılan kayıt, kesintisiz oyunla birebir aynı', () => {
    for (let seed = 0; seed < 36; seed++) assert.deepEqual(run(seed, true), run(seed, false));
});

test('Ayrılan Gizem yerine konuşan Can ve takvimde ertelenen olaylar korunur', () => {
    const rng = createRng(0);
    const state = newGame();
    state.flags.gizem_left = 1;
    assignGoals(state, rng);
    const card = events.find(e => e.id === 'influencer_hype');
    state.currentEvent = { ...card, character: { name: 'Can', title: 'Müdür yardımcısı' } };
    state.queuedEvents.push({ eventId: 'wrong_tag_hakem', delayWeeks: -1 });
    assert.deepEqual(decodeCareer(encodeCareer(state, rng, 'Müdür')).state, state);
});

test('Geçersiz, eski, eksik ve bitmiş kayıtlar yok sayılır', () => {
    const rng = createRng(1);
    const state = newGame();
    assignGoals(state, rng);
    drawEvent(state, rng);
    const raw = encodeCareer(state, rng, 'Müdür');
    for (const value of [null, '', 'bozuk', '{}', '[]', raw.slice(0, -1)]) assert.equal(decodeCareer(value), null);
    for (const change of [
        s => s.version++, s => s.rngState = -1, s => s.state.week = 5,
        s => s.state.deck = ['eksik'], s => s.state.upgrades = ['yok'],
        s => s.state.stats.staff = 0, s => s.state.ending = { type: 'year_complete' },
        s => s.reaction = { optionIdx: 9, queued: false, deltas: {} }
    ]) {
        const copy = JSON.parse(raw);
        change(copy);
        assert.equal(decodeCareer(JSON.stringify(copy)), null);
    }
});
