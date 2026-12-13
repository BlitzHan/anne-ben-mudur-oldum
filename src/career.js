// Bir tarayıcıda tek devam yuvası. Kart nesneleri yerine kimlikleri saklarız;
// böylece bir kayıt oyun kurallarını veya seçenek metinlerini değiştiremez.
import { events } from './events.js';
import { shopUpgrades } from './shop.js';
import { RULES, STATS, STORE_TYPES, DIFFICULTIES, weeksServed, getAvailableOptions } from './engine.js';

export const CAREER_KEY = 'aura_career_v1';
const cards = new Map(events.map(e => [e.id, e]));
const upgrades = new Map(shopUpgrades.map(u => [u.id, u]));
const speakers = new Map(events.filter(e => e.character).map(e => [e.character.name, e.character]));

export function encodeCareer(state, rng, playerName, { reaction = null, report = null, shopOffers = [] } = {}) {
    if (state.ending) return null;
    return JSON.stringify({
        version: 1,
        playerName,
        rngState: rng.getState(),
        state: {
            ...state,
            upgrades: [...state.upgrades],
            seenOnce: [...state.seenOnce],
            deck: state.deck.map(card => card.id),
            currentEvent: state.currentEvent.id
        },
        speaker: state.currentEvent.character?.name ?? null,
        reaction,
        report,
        offers: report ? shopOffers.map(u => u.id) : []
    });
}

const int = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const money = n => int(n, 0, Number.MAX_SAFE_INTEGER);
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const stats = v => object(v) && STATS.every(k => int(v[k], 1, 99));
const deltas = v => object(v) && STATS.every(k => int(v[k], -100, 100));
const goal = g => STATS.includes(g.type) && int(g.minVal, 1, 100) && typeof g.desc === 'string';
const ids = (arr, map) => Array.isArray(arr) && arr.every(id => map.has(id)) && new Set(arr).size === arr.length;
const integers = dict => object(dict) && Object.values(dict).every(Number.isSafeInteger);

function validState(s) {
    return object(s) && s.ending === null && STORE_TYPES.includes(s.storeType)
        && DIFFICULTIES.includes(s.difficulty) && stats(s.stats) && money(s.budgetTl)
        && int(s.month, 1, RULES.monthsPerCareer) && int(s.week, 1, RULES.weeksPerMonth + 1)
        && Array.isArray(s.goals) && s.goals.length > 0 && s.goals.every(goal)
        && Array.isArray(s.history) && s.history.length === weeksServed(s) + 1
        && s.history.every((row, i) => stats(row) && row.week === i)
        && Array.isArray(s.talents) && s.talents.every(t => typeof t === 'string')
        && ids(s.upgrades, upgrades) && int(s.upgradesBoughtThisMonth, 0, RULES.upgradesPerMonth)
        && ids(s.seenOnce, cards) && ids(s.deck, cards) && cards.has(s.currentEvent)
        && (s.nextChainCardId === null || cards.has(s.nextChainCardId))
        && Array.isArray(s.queuedEvents) && s.queuedEvents.every(q => cards.has(q.eventId) && Number.isInteger(q.delayWeeks))
        && [null, 'black_friday', 'new_year', 'audit'].includes(s.activeCampaign)
        && int(s.campaignWeeksLeft, 0, 3) && typeof s.blackFridayWarning === 'boolean'
        && integers(s.flags) && integers(s.situationalSeen) && Number.isInteger(s.lastSituationalWeek)
        && typeof s.initiativeUsedThisMonth === 'boolean'
        && Array.isArray(s.journal) && s.journal.every(entry => int(entry.week, 1, 48)
            && typeof entry.title === 'string' && typeof entry.who === 'string' && typeof entry.summary === 'string'
            && (entry.deltas === null || deltas(entry.deltas)));
}

function validReport(report, s) {
    return object(report) && report.month === s.month && report.ending === null
        && Array.isArray(report.goals) && report.goals.length === s.goals.length
        && report.goals.every(g => goal(g) && int(g.currentVal, 0, 100) && typeof g.isMet === 'boolean')
        && typeof report.allMet === 'boolean' && integers(report.effects)
        && [report.incomeTl, report.goalBonusTl, report.upkeepTl, report.unpaidTl, report.budgetTl].every(money);
}

// Bozuk veya uyumsuz kayıtları kullanma; depodaki aslına da dokunma.
export function decodeCareer(raw) {
    try {
        const { version, playerName, rngState, state: s, speaker, reaction, report, offers } = JSON.parse(raw);
        if (version !== 1 || typeof playerName !== 'string' || !playerName.trim() || playerName.length > 20
            || !int(rngState, 0, 0xffffffff) || !validState(s) || !ids(offers, upgrades)) return null;
        if (s.week > RULES.weeksPerMonth) {
            if (reaction !== null || !validReport(report, s)) return null;
        } else if (report !== null || offers.length) return null;

        s.seenOnce = new Set(s.seenOnce);
        s.upgrades = new Set(s.upgrades);
        s.deck = s.deck.map(id => cards.get(id));
        s.currentEvent = cards.get(s.currentEvent);
        // Seçimin kendisi Gizem'in ayrılmasına neden olabilir. Kararı veren
        // kartın konuşmacısını, seçimden sonraki bayraklardan türetme.
        if (speaker !== (s.currentEvent.character?.name ?? null)) {
            if (speaker !== 'Can' || s.currentEvent.character?.name !== 'Gizem') return null;
            s.currentEvent = { ...s.currentEvent, character: speakers.get(speaker) };
        }

        if (reaction !== null && (!object(reaction) || !deltas(reaction.deltas)
            || typeof reaction.queued !== 'boolean'
            || !int(reaction.optionIdx, 0, getAvailableOptions(s, s.currentEvent).length - 1))) return null;
        return { playerName, rngState, state: s, reaction, report, shopOffers: offers.map(id => upgrades.get(id)) };
    } catch { return null; }
}
