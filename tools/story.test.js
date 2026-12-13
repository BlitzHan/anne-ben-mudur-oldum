// node --test tools/story.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { events } from '../src/events.js';
import { getOptionReply } from '../src/replies.js';
import {
    newGame, createRng, assignGoals, drawEvent, applyChoice, endWeek, closeMonth, startNextMonth,
    getStoryReminder, getActiveStoryTags, getAvailableOptions, modifiedEffect, RULES, DIFFICULTIES, STORE_TYPES
} from '../src/engine.js';

const cards = new Map(events.map(e => [e.id, e]));
const card = id => cards.get(id);
const pay = 'salary_raise_request';
const mom = 'anne_magazada';
const offer = 'gizem_brand_deal';

test('Her bağlantı oynanabilir bir devam kartına gidiyor; yanıt ve seçenekler eksiksiz', () => {
    assert.equal(cards.size, events.length);
    for (const e of events) {
        for (const [i, option] of e.options.entries()) {
            const target = option.queueEvent?.eventId || option.nextChainCardId;
            if (target) assert.ok(card(target)?.isChainCard, target);
            if (e.reminder) {
                assert.ok(e.options.length >= 2 && e.options.length <= 3);
                assert.ok(option.text && getOptionReply(e, option, i).length > 20, e.id);
                assert.ok(Object.entries(option.effect).every(([k, v]) => k in RULES.startStats && Number.isInteger(v)));
            }
        }
    }
});

// Sağkalımı burada sabit tutuyoruz, zorluk ve şube etkilerini tools/sim.js ölçüyor.
// Asıl motorla 48 kez kart çek, karar ver, ayı ve yılı tamamla.
function calendar(seed, choices = {}, targetHit = true) {
    const rng = createRng(seed);
    const state = newGame({ storeType: STORE_TYPES[seed % 3], difficulty: DIFFICULTIES[Math.floor(seed / 3) % 3] });
    const log = [null];
    assignGoals(state, rng);
    for (let week = 1; week <= 48; week++) {
        state.stats = { ...RULES.startStats };
        const e = drawEvent(state, rng);
        if (state.flags.gizem_left) assert.notEqual(e.character.name, 'Gizem');
        const index = choices[e.id] ?? Math.floor(rng() * getAvailableOptions(state, e).length);
        // Eski kartlarda kampanya çarpanıyla tek hamlede +50 üzeri çıkabiliyor.
        // Ölüm testten önce gelmesin; karar sonrasını orta bölgede tut.
        const opt = getAvailableOptions(state, e)[index];
        for (const [stat, value] of Object.entries(opt.effect)) {
            const change = modifiedEffect(state, stat, value, e.id);
            state.stats[stat] = 50 - Math.trunc(change / 2);
        }
        const result = applyChoice(state, index);
        assert.equal(result.ending, null);
        log.push({ id: e.id, who: e.character.name, campaign: state.activeCampaign, index });
        if (week === 3) {
            const text = getStoryReminder(state);
            assert.ok(text);
            assert.equal(getActiveStoryTags(state).find(t => t.tone === 'info').label, text);
        }
        if (endWeek(state, rng).monthEnded) {
            if (state.month === 2 || state.month === 3) {
                // Her iki sonuçta da bir sonraki ay tam tersi: yanlış ay etkileyemez.
                for (const g of state.goals) state.stats[g.type] = g.minVal - Number((state.month === 2) !== targetHit);
            }
            assert.equal(closeMonth(state).ending, null);
            startNextMonth(state, rng);
        }
    }
    assert.equal(state.ending.type, 'year_complete');
    assert.equal(drawEvent(state, rng), null);
    return { log, state };
}

test('Zam: üç ilk karar, yedi devam seçimi ve iki ayrı gerçek ay hedefi sonucu', () => {
    for (const [first, second, mid, tail] of [
        [0, 0, 'salary_reply', 'salary_goal_paid'], [0, 1, 'salary_reply', 'salary_cash'],
        [0, 2, 'salary_reply', 'salary_shifts'], [1, 0, 'salary_rejected', 'salary_cash'],
        [1, 1, 'salary_rejected', 'salary_shifts'], [2, 0, 'salary_pool', 'salary_cash'],
        [2, 1, 'salary_pool', 'salary_till']
    ]) {
        for (const hit of [true, false]) {
            const { log } = calendar(127, { [pay]: first, [mid]: second }, hit);
            assert.equal(log[3].id, pay);
            assert.equal(log[5].id, mid);
            assert.equal(log[13].campaign, 'black_friday');
            assert.equal(log[13].id, tail === 'salary_goal_paid' && !hit ? 'salary_goal_missed' : tail);
        }
    }
});

test('Anne ve Gizem: her seçim rotası oynanabilir ve ayrılan Gizem yeniden kadroya dönmüyor', () => {
    for (const [start, first, mid, ends] of [
        [mom, 0, 'anne_tarif', ['anne_sofra', 'anne_masa']],
        [mom, 1, 'anne_kapida', ['anne_sofra', 'anne_masa']],
        [offer, 0, 'gizem_bizim_yayin', ['gizem_canli', 'gizem_masa']],
        [offer, 1, 'gizem_rakip_video', ['gizem_servis_kuyruk', 'gizem_vitrin']]
    ]) {
        for (const [second, end] of ends.entries()) {
            const { log } = calendar(64, { [start]: first, [mid]: second });
            const ids = log.map(e => e?.id);
            assert.ok(ids.indexOf(mid) > ids.indexOf(start));
            assert.ok(ids.indexOf(end) > ids.indexOf(mid));
            assert.equal(log[24].who, log[ids.indexOf(offer)].index ? 'Can' : 'Gizem');
        }
    }
});

test('Takvim çakışmaları: kampanyalar ve anne aramaları sabit, üç akış da tek seferlik', () => {
    for (let seed = 0; seed < 360; seed++) {
        const { log } = calendar(seed);
        const ids = log.map(e => e?.id);
        for (const [week, id] of [[2, 'anne_ilk_arama'], [3, pay], [12, 'campaign_black_friday_intro'],
            [24, 'campaign_new_year_intro'], [36, 'campaign_audit_intro'], [44, 'anne_yil_sonu']]) {
            assert.equal(ids[week], id);
        }
        for (const [id, deadline] of [[mom, 9], [offer, 16], [pay, 3]]) {
            assert.ok(ids.indexOf(id) >= 1 && ids.indexOf(id) <= deadline);
            assert.equal(ids.filter(x => x === id).length, 1);
            const opener = log[ids.indexOf(id)];
            const next = card(id).options[opener.index].queueEvent;
            const step = ids.indexOf(next.eventId);
            assert.ok(step >= ids.indexOf(id) + next.delayWeeks);
            const last = card(next.eventId).options[log[step].index].queueEvent;
            const allowed = last.eventId === 'salary_goal_paid' ? [last.eventId, 'salary_goal_missed'] : [last.eventId];
            assert.equal(ids.filter(x => allowed.includes(x)).length, 1);
            assert.ok(ids.findIndex(x => allowed.includes(x)) >= step + last.delayWeeks);
        }
    }
});

test('Bekleyen anlık ve gecikmeli kart, yeni hikâyelerle çakışınca kaybolmaz', () => {
    const state = newGame();
    const rng = createRng(100);
    state.deck = [card('theft_epidemic_1')];
    state.queuedEvents = [{ eventId: 'wrong_tag_hakem', delayWeeks: 2 }];
    const played = [];
    for (let i = 1; i <= 7; i++) {
        state.stats = { ...RULES.startStats };
        played.push(drawEvent(state, rng).id);
        applyChoice(state, 0);
        if (endWeek(state, rng).monthEnded) startNextMonth(state, rng);
    }
    assert.deepEqual(played, ['theft_epidemic_1', 'anne_ilk_arama', pay, 'theft_epidemic_2a', 'salary_reply', 'theft_epidemic_3_bad', 'wrong_tag_hakem']);
});

test('Kariyer bittiyse devam kartı ve hatırlatıcı oluşmaz', () => {
    const state = newGame();
    state.stats.staff = 98;
    state.currentEvent = card(pay);
    const result = applyChoice(state, 0);
    assert.ok(result.ending && !result.queued);
    assert.deepEqual(state.queuedEvents, []);
    assert.equal(getStoryReminder(state), '');
    assert.equal(drawEvent(state, createRng(1)), null);
});
