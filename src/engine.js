// Oyun kuralları. DOM'a, localStorage'a ve Math.random'a dokunmaz: tüm
// rastgelelik dışarıdan verilen rng() ile gelir. Böylece aynı kurallar hem
// tarayıcıda (main.js) hem de denge simülasyonunda (tools/sim.js) çalışır.
import { events } from './events.js';
import { shopUpgrades } from './shop.js';

export const STATS = ['staff', 'customer', 'hq', 'finance'];

export const RULES = {
    weeksPerMonth: 4,
    monthsPerCareer: 12,
    startStats: { staff: 55, customer: 55, hq: 50, finance: 50 },

    // Kart verisindeki ham etkiler bu oranla ölçeklenir; tools/sim.js ile ayarlandı
    // (durum kartları uçtaki oyuncuyu kurtardığı için 1.1).
    effectScale: 1.1,
    // Ölçeklenmiş |etki| bu değer ve üstündeyse "büyük nokta" gösterilir.
    bigEffect: 12,

    weeklyFinanceCost: 1,
    weeklyFinanceChance: 0.35, // kira/maaş baskısı: her hafta %35 ihtimalle -1 Kasa
    weeklyWearChance: 0.4,

    // Ay sonu pasif geliştirme bonusları barı bu değerin üstüne itemez;
    // oyuncu kendi kararı olmadan tavandan ölmesin.
    passiveBonusCeiling: 92,

    goalReward: { hq: 4 },
    goalPenalty: { hq: -6 },
    goalBonusTl: 4000,
    budgetPerKasaPoint: 200,
    upkeepToKasaTl: 1000, // karşılanamayan her ₺1.000 bakım = -1 Kasa
    upgradeTlPerPoint: 1000,
    upgradesPerMonth: 1,

    // Bölge 100'e ulaşınca terfi; ama erken ya da mağaza dağınıkken olursa
    // terfi değil merkez ofise tayin edilir (oyun biter, bonus yok).
    promotionMinWeek: 24,
    promotionMinOtherStat: 40,

    // Durum kartları: bir bar uca yaklaşınca dünya buna tepki verir.
    situationalLow: 22,
    situationalHigh: 78,
    situationalChance: 0.5,
    situationalGapWeeks: 2,   // iki durum kartı arasında en az bu kadar hafta
    situationalCooldown: 10   // aynı durum kartı en erken bu kadar hafta sonra
};

export const STORE_TYPES = ['new_store', 'old_store', 'near_hq'];
export const DIFFICULTIES = ['easy', 'normal', 'hard'];

// Ayda bir kullanılabilen proaktif "Müdür İnisiyatifi" hamleleri.
export const INITIATIVES = [
    {
        id: 'ekip_molasi',
        name: 'Ekip Kahve & Teşekkür Molası',
        desc: 'Vardiya arasında ekibe kısa nefes ve ikram ver. Moral yükselir, kasadan küçük gider çıkar.',
        effect: { staff: 12, finance: -6 }
    },
    {
        id: 'disiplin_kontrol',
        name: 'Vardiya & Sayım Disiplini',
        desc: 'Gevşeyen reyon düzenini sıkılaştır. Ekip hafif gerilir ama Bölge ve Kasa toparlanır.',
        effect: { staff: -10, hq: 8, finance: 6 }
    },
    {
        id: 'flas_teshir',
        name: 'Teşhir & Karşılama Hamlesi',
        desc: 'Girişte canlı demo ve karşılama ekibi kur. Müşteri canlanır, küçük bütçe ve efor ister.',
        effect: { customer: 12, staff: -4, finance: -8 }
    },
    {
        id: 'prosedur_denge',
        name: 'İade & Prosedür Standardı',
        desc: 'Aşırı tavizleri frenleyip kurala dön. Müşteri biraz soğur ama Bölge ve Kasa dengelenir.',
        effect: { customer: -10, hq: 10, finance: 6 }
    }
];

// ==========================================================================
// RNG
// ==========================================================================
export function createRng(seed = Date.now()) {
    let a = seed >>> 0;
    function mulberry32() {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    // Durumu okumak yeni sayı üretmez; aynı noktadan devam edilebilir.
    mulberry32.getState = () => a;
    return mulberry32;
}

function shuffle(array, rng) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

const clamp = (v) => Math.max(0, Math.min(100, v));

// ==========================================================================
// STATE
// ==========================================================================
// Desteye girmeyenler: kampanya girişleri, zincir devamları, hikâye anları
// (belirli haftada gelir) ve durum kartları (bar uca yaklaşınca gelir).
export function isBaseCard(event) {
    return !event.id.startsWith('campaign_') && !event.isChainCard && !event.story && !event.trigger;
}

export function newGame({ storeType = 'new_store', difficulty = 'normal', talents = [] } = {}) {
    const state = {
        storeType,
        difficulty,
        talents: [...talents],
        stats: { ...RULES.startStats },
        week: 1,
        month: 1,
        budgetTl: 0,
        upgrades: new Set(),
        upgradesBoughtThisMonth: 0,
        goals: [],
        deck: [],
        currentEvent: null,
        nextChainCardId: null,
        queuedEvents: [],
        activeCampaign: null,
        campaignWeeksLeft: 0,
        blackFridayWarning: false,
        history: [],
        flags: {},              // hikâye bayrakları (örn. anne: annenle aran)
        seenOnce: new Set(),    // once: true kartlar kariyerde bir kez gelir
        situationalSeen: {},    // durum kartı id -> son geldiği hafta
        lastSituationalWeek: -99,
        initiativeUsedThisMonth: false,
        journal: [],
        ending: null
    };
    if (state.talents.includes('quick_start')) {
        state.stats.finance = clamp(state.stats.finance + 5);
    }
    state.history.push({ week: 0, ...state.stats });
    return state;
}

export function weeksServed(state) {
    return (state.month - 1) * RULES.weeksPerMonth + state.week - 1;
}

// ==========================================================================
// DRAWING CARDS
// ==========================================================================
const CAMPAIGNS = [
    { week: 12, id: 'black_friday', weeks: 3, intro: 'campaign_black_friday_intro' },
    { week: 24, id: 'new_year', weeks: 3, intro: 'campaign_new_year_intro' },
    { week: 36, id: 'audit', weeks: 2, intro: 'campaign_audit_intro' }
];

// Maaş görüşmesi 3 → 5 → 13. haftalarda; son karar Black Friday'e denk gelir.
// Ziyaret ve teklif desteden daha erken çıkabilir. Çıkmadıysa bu son tarihlerde
// birer kez göster: üç hikâye de bir sezon içinde tamamlanabilsin.
const STORY_BEATS = [
    { week: 2, event: 'anne_ilk_arama' },
    { week: 3, event: 'salary_raise_request' },
    { week: 9, event: 'anne_magazada' },
    { week: 16, event: 'gizem_brand_deal' },
    { week: 44, event: 'anne_yil_sonu' }
];

function isSkipped(state, event) {
    if (event.once && state.seenOnce.has(event.id)) return true;
    if (event.id === 'anne_magazada' && weeksServed(state) < 2) return true;
    return event.id === 'ac_broke' && state.upgrades.has('heavy_duty_ac');
}

function drawSituational(state, rng) {
    const week = weeksServed(state);
    if (week - state.lastSituationalWeek < RULES.situationalGapWeeks) return null;

    const candidates = events.filter(e => {
        if (!e.trigger) return false;
        const v = state.stats[e.trigger.stat];
        const hit = e.trigger.side === 'low' ? v <= RULES.situationalLow : v >= RULES.situationalHigh;
        const last = state.situationalSeen[e.id];
        return hit && (last === undefined || week - last >= RULES.situationalCooldown);
    });
    if (candidates.length === 0 || rng() >= RULES.situationalChance) return null;

    // En uçtaki barın kartı öncelikli
    const edge = (e) => {
        const v = state.stats[e.trigger.stat];
        return e.trigger.side === 'low' ? v : 100 - v;
    };
    candidates.sort((a, b) => edge(a) - edge(b));
    const event = candidates[0];
    state.situationalSeen[event.id] = week;
    state.lastSituationalWeek = week;
    return event;
}

function drawFromDeck(state, rng) {
    for (let guard = 0; guard < 200; guard++) {
        if (state.deck.length === 0) {
            state.deck = shuffle(events.filter(isBaseCard), rng);
        }
        const event = state.deck.pop();
        if (!isSkipped(state, event)) return event;
    }
    throw new Error('Desteden çekilebilecek kart kalmadı');
}

export function drawEvent(state, rng) {
    if (state.ending) return null;
    const absoluteWeek = weeksServed(state) + 1;
    let event = null;

    const campaign = CAMPAIGNS.find(c => c.week === absoluteWeek);
    if (campaign) {
        state.activeCampaign = campaign.id;
        state.campaignWeeksLeft = campaign.weeks;
        state.blackFridayWarning = false;
        event = events.find(e => e.id === campaign.intro);
    }

    // Gecikmeli olayların sayacı her hafta işler, kart nereden gelirse gelsin.
    state.queuedEvents.forEach(q => q.delayWeeks--);

    // Önce sabit takvim. Bekleyen yan hikâyeleri bu hafta tüketme: sonraki
    // uygun haftada aynı seçenek ve karakterle geri gelmeleri gerekiyor.
    if (!event) {
        const beat = STORY_BEATS.find(b => b.week === absoluteWeek && !state.seenOnce.has(b.event));
        if (beat) event = events.find(e => e.id === beat.event);
    }

    if (!event) {
        const due = state.queuedEvents.findIndex(q => q.delayWeeks <= 0 && q.eventId.startsWith('salary_'));
        if (due !== -1) {
            const [appointment] = state.queuedEvents.splice(due, 1);
            event = events.find(e => e.id === appointment.eventId);
        } else if (state.nextChainCardId) {
            event = events.find(e => e.id === state.nextChainCardId);
            state.nextChainCardId = null;
        } else {
            const readyIdx = state.queuedEvents.findIndex(q => q.delayWeeks <= 0);
            if (readyIdx !== -1) {
                const [ready] = state.queuedEvents.splice(readyIdx, 1);
                event = events.find(e => e.id === ready.eventId);
            }
        }
    }

    if (!event) event = drawSituational(state, rng);

    if (!event) event = drawFromDeck(state, rng);

    if (event.once) state.seenOnce.add(event.id);

    // Gizem rakibe geçtiyse sonraki kartlarda mesajı Can devralır.
    if (state.flags.gizem_left > 0 && event.character?.name === 'Gizem' && event.id !== 'gizem_brand_deal') {
        event = { ...event, character: { name: 'Can', title: 'Müdür yardımcısı' } };
    }

    state.currentEvent = event;
    return event;
}

export function getAvailableOptions(state, event) {
    if (!event || !Array.isArray(event.options)) return [];
    return event.options.filter(opt => !opt.requiresUpgrade || state.upgrades.has(opt.requiresUpgrade));
}

// ==========================================================================
// EFFECTS
// ==========================================================================
export function modifiedEffect(state, stat, raw, eventId) {
    let v = raw * RULES.effectScale;

    // İki uç da öldürdüğü için zorluk kayıpları değil tüm oynamaları ölçekler.
    if (state.difficulty === 'easy') v *= 0.8;
    else if (state.difficulty === 'hard') v *= 1.15;

    if (state.storeType === 'new_store') {
        if (stat === 'staff' && v < 0) v *= 0.8;
        if ((stat === 'finance' || stat === 'customer') && v < 0) v *= 1.2;
    } else if (state.storeType === 'old_store') {
        if (stat === 'staff' && v < 0) v *= 0.8;
        if (stat === 'customer' && v < 0) v *= 1.2;
    } else if (state.storeType === 'near_hq') {
        if (stat === 'finance' && v > 0) v *= 1.2;
        if (stat === 'hq' && v < 0) v *= 1.2;
    }

    if (state.activeCampaign === 'black_friday') {
        if (stat === 'finance' && v > 0) v *= 1.5;
        if (stat === 'staff' && v < 0) v *= 1.5;
    } else if (state.activeCampaign === 'new_year') {
        if (stat === 'customer') v *= 1.4;
        if (stat === 'finance' && v > 0) v *= 1.2;
    } else if (state.activeCampaign === 'audit') {
        if (stat === 'hq') v *= 1.6;
    }

    if (v < 0) {
        if (state.upgrades.has('security_cams')
            && (eventId === 'stolen_headphones' || eventId === 'night_robbery')
            && (stat === 'finance' || stat === 'hq')) {
            v *= 0.5;
        }
        if (state.upgrades.has('ergonomic_chairs')
            && (eventId === 'yearly_count' || eventId === 'district_manager')
            && stat === 'staff') {
            v *= 0.7;
        }
    }

    if (stat === 'staff' && v < 0 && state.talents.includes('leadership')) v *= 0.9;
    if (stat === 'customer' && v > 0 && state.talents.includes('crm')) v *= 1.15;
    if (state.talents.includes('crisis_resilience')) {
        // Kenara yakın bar, kenara doğru iten etkiyi yarıya indirir (iki yönde de).
        const s = state.stats[stat];
        if ((v < 0 && s < 15) || (v > 0 && s > 85)) v *= 0.5;
    }

    if (v === 0) return 0;
    return Math.sign(v) * Math.max(1, Math.round(Math.abs(v)));
}

// Oyuncuya gösterilecek ipucu: her bar için 0 (dokunmaz), 1 (hafif), 2 (sert)
// ve yön. Arayüz zorluğa göre yönü ya da büyüklüğü gizler.
export function previewOption(state, option, eventId) {
    const preview = {};
    STATS.forEach(stat => {
        const v = modifiedEffect(state, stat, option.effect[stat] || 0, eventId);
        preview[stat] = {
            magnitude: v === 0 ? 0 : (Math.abs(v) >= RULES.bigEffect ? 2 : 1),
            direction: Math.sign(v)
        };
    });
    return preview;
}

function applyDelta(state, stat, delta) {
    state.stats[stat] = clamp(state.stats[stat] + delta);
}

export function checkEnding(state) {
    for (const stat of STATS) {
        if (state.stats[stat] <= 0) return { type: 'fired', stat, side: 'low' };
    }
    for (const stat of STATS) {
        if (state.stats[stat] >= 100) {
            if (stat === 'hq') {
                const storeHealthy = STATS.every(s => s === 'hq' || state.stats[s] >= RULES.promotionMinOtherStat);
                return weeksServed(state) >= RULES.promotionMinWeek && storeHealthy
                    ? { type: 'promoted', stat }
                    : { type: 'transferred', stat };
            }
            return { type: 'fired', stat, side: 'high' };
        }
    }
    return null;
}

// Oyun hafta ortasında biterse grafiğin son noktası da görünsün.
function recordFinalWeek(state) {
    state.history.push({ week: weeksServed(state) + 1, ...state.stats });
}

// Seçimi uygular. Dönüş: { deltas, hadLowStat, ending, option, queued }
export function applyChoice(state, optionIdx) {
    const event = state.currentEvent;
    const options = getAvailableOptions(state, event);
    const option = options[optionIdx] || options[0];

    // Takvim araya girdiyse henüz gösterilmeyen devam kartını silme.
    if (option.nextChainCardId) {
        if (state.nextChainCardId) {
            state.queuedEvents.unshift({ eventId: state.nextChainCardId, delayWeeks: 1 });
        }
        state.nextChainCardId = option.nextChainCardId;
    }
    Object.entries(option.flags || {}).forEach(([k, v]) => {
        state.flags[k] = (state.flags[k] || 0) + v;
    });

    const hadLowStat = STATS.some(s => state.stats[s] < 10);
    const deltas = {};
    STATS.forEach(stat => {
        const v = modifiedEffect(state, stat, option.effect[stat] || 0, event.id);
        deltas[stat] = v;
        applyDelta(state, stat, v);
    });

    pushJournal(state, {
        week: weeksServed(state) + 1,
        type: 'choice',
        title: event.title,
        who: event.character?.name || 'Mağaza',
        summary: option.text,
        deltas
    });

    if (state.activeCampaign === 'black_friday' && STATS.some(s => state.stats[s] < 20)) {
        state.blackFridayWarning = true;
    }

    state.ending = checkEnding(state);
    if (state.ending) recordFinalWeek(state);
    else if (option.queueEvent) state.queuedEvents.push({ ...option.queueEvent });
    return {
        deltas,
        hadLowStat,
        ending: state.ending,
        option,
        queued: !state.ending && Boolean(option.nextChainCardId || option.queueEvent)
    };
}

function pushJournal(state, entry) {
    if (!Array.isArray(state.journal)) state.journal = [];
    state.journal.unshift(entry);
    if (state.journal.length > 24) state.journal.length = 24;
}

export function canUseInitiative(state) {
    return Boolean(state && !state.ending && !state.initiativeUsedThisMonth);
}

export function applyInitiative(state, initiativeId) {
    if (!canUseInitiative(state)) return null;
    const initiative = INITIATIVES.find(i => i.id === initiativeId);
    if (!initiative) return null;

    const deltas = {};
    STATS.forEach(stat => {
        const d = initiative.effect[stat] || 0;
        deltas[stat] = d;
        if (d !== 0) applyDelta(state, stat, d);
    });

    state.initiativeUsedThisMonth = true;
    pushJournal(state, {
        week: weeksServed(state) + 1,
        type: 'initiative',
        title: initiative.name,
        who: 'Müdür İnisiyatifi',
        summary: initiative.desc,
        deltas
    });

    state.ending = checkEnding(state);
    if (state.ending) recordFinalWeek(state);
    return { initiative, deltas, ending: state.ending };
}

// Kartın sonunu ele vermeyen tek cümle: ana menüde ve günlükte aynı iz.
export function getStoryReminder(state) {
    if (!state || state.ending) return '';
    let nearest = Infinity;
    let reminder = '';
    for (const q of state.queuedEvents || []) {
        if (q.delayWeeks >= nearest) continue;
        const text = q.eventId === 'salary_goal_paid' && state.flags.prim_hedef === 1
            ? 'Hedef tuttu. Black Friday öncesi ekip primi hak etti.'
            : events.find(e => e.id === q.eventId)?.reminder;
        if (text) {
            nearest = q.delayWeeks;
            reminder = text;
        }
    }
    return reminder;
}

export function getActiveStoryTags(state) {
    if (!state) return [];
    const tags = [];
    const f = state.flags || {};
    if ((f.anne || 0) >= 2) tags.push({ label: 'Annenle aran sıcak', tone: 'good' });
    else if ((f.anne || 0) <= -2) tags.push({ label: 'Annen sitemli', tone: 'warn' });
    if ((f.huseyin || 0) > 0) tags.push({ label: 'Hüseyin Abi ile dostluk', tone: 'good' });
    else if ((f.huseyin || 0) < 0) tags.push({ label: 'Hüseyin Abi gergin', tone: 'warn' });
    if ((f.gizem_left || 0) > 0) tags.push({ label: 'Gizem rakibe geçti', tone: 'danger' });
    if ((f.stajyer || 0) > 0) tags.push({ label: 'Stajyer ekipte yetişiyor', tone: 'good' });
    const reminder = getStoryReminder(state);
    if (reminder) tags.push({ label: reminder, tone: 'info' });
    if (state.queuedEvents && state.queuedEvents.length > 0) {
        tags.push({ label: `${state.queuedEvents.length} bekleyen gelişme`, tone: 'info' });
    }
    return tags;
}

// Haftayı kapatır: sabit giderler, yıpranma, kampanya sayacı, takvim.
// Dönüş: { ending, monthEnded, campaignEnded }
export function endWeek(state, rng) {
    if (rng() < RULES.weeklyFinanceChance) applyDelta(state, 'finance', -RULES.weeklyFinanceCost);
    if (rng() < RULES.weeklyWearChance) {
        applyDelta(state, rng() < 0.5 ? 'staff' : 'customer', -1);
    }

    state.ending = checkEnding(state);
    if (state.ending) {
        recordFinalWeek(state);
        return { ending: state.ending, monthEnded: false, campaignEnded: null };
    }

    let campaignEnded = null;
    if (state.activeCampaign && state.campaignWeeksLeft > 0) {
        state.campaignWeeksLeft -= 1;
        if (state.campaignWeeksLeft === 0) {
            campaignEnded = { id: state.activeCampaign, clean: !state.blackFridayWarning };
            state.activeCampaign = null;
        }
    }

    state.week += 1;
    state.history.push({ week: weeksServed(state), ...state.stats });

    return { ending: null, monthEnded: state.week > RULES.weeksPerMonth, campaignEnded };
}

// ==========================================================================
// MONTHLY GOALS, BUDGET & SHOP
// ==========================================================================
const GOAL_TEXT = {
    customer: (v) => `Müşteri deneyimi en az %${v}`,
    staff: (v) => `Personel morali en az %${v}`,
    finance: (v) => `Kasa en az %${v}`,
    hq: (v) => `Bölge memnuniyeti en az %${v}`
};

export function assignGoals(state, rng) {
    const m = state.month;
    const count = m > 8 ? 3 : (m > 3 ? 2 : 1);
    // Tavan ölümcül olduğu için hedefler 70'i geçmez.
    const targets = [
        Math.min(70, 50 + m * 2),
        Math.min(60, 40 + m * 2),
        Math.min(55, 35 + m * 2)
    ];
    const types = shuffle(STATS, rng);
    state.goals = [];
    for (let i = 0; i < count; i++) {
        let minVal = targets[i];
        if (state.talents.includes('aura_vision')) minVal = Math.max(20, minVal - 5);
        state.goals.push({ type: types[i], minVal, desc: GOAL_TEXT[types[i]](minVal) });
    }
    return state.goals;
}

export function upgradeCostTl(state, upgrade) {
    let cost = upgrade.cost * RULES.upgradeTlPerPoint;
    if (state.talents.includes('negotiation')) cost = Math.round(cost * 0.8 / 1000) * 1000;
    return cost;
}

export function upgradeUpkeepTl(upgrade) {
    return (upgrade.monthlyUpkeep || 0) * RULES.upkeepToKasaTl;
}

// Ay sonu değerlendirmesi. Barları ve bütçeyi günceller, rapor döner.
export function closeMonth(state) {
    const goals = state.goals.map(g => ({
        ...g,
        currentVal: state.stats[g.type],
        isMet: state.stats[g.type] >= g.minVal
    }));
    const metCount = goals.filter(g => g.isMet).length;
    const allMet = metCount === goals.length;

    // Hedefe bağlı primde, söz verilen ayın gerçek karnesini bir kez kilitle.
    // Sonraki ayın karnesi veya alışveriş, kazanılmış primi değiştirmesin.
    const bonus = state.queuedEvents.find(q => q.eventId === 'salary_goal_paid');
    if (bonus && !state.flags.prim_hedef) {
        state.flags.prim_hedef = allMet ? 1 : -1;
        if (!allMet) bonus.eventId = 'salary_goal_missed';
    }

    const effects = allMet ? RULES.goalReward : RULES.goalPenalty;
    Object.entries(effects).forEach(([stat, v]) => applyDelta(state, stat, v));

    const incomeTl = state.stats.finance * RULES.budgetPerKasaPoint;
    const goalBonusTl = metCount * RULES.goalBonusTl;

    let upkeepTl = 0;
    shopUpgrades.forEach(upg => {
        if (!state.upgrades.has(upg.id)) return;
        Object.entries(upg.monthlyBonus || {}).forEach(([stat, v]) => {
            if (!v) return;
            const cur = state.stats[stat];
            const next = v > 0 ? Math.min(Math.max(cur, RULES.passiveBonusCeiling), cur + v) : cur + v;
            state.stats[stat] = clamp(next);
        });
        upkeepTl += upgradeUpkeepTl(upg);
    });

    state.budgetTl += incomeTl + goalBonusTl;
    let unpaidTl = 0;
    if (upkeepTl > state.budgetTl) {
        unpaidTl = upkeepTl - state.budgetTl;
        state.budgetTl = 0;
        applyDelta(state, 'finance', -Math.ceil(unpaidTl / RULES.upkeepToKasaTl));
    } else {
        state.budgetTl -= upkeepTl;
    }

    state.upgradesBoughtThisMonth = 0;
    state.ending = checkEnding(state);
    if (state.ending) recordFinalWeek(state);

    return {
        month: state.month,
        goals,
        allMet,
        effects,
        incomeTl,
        goalBonusTl,
        upkeepTl,
        unpaidTl,
        budgetTl: state.budgetTl,
        ending: state.ending
    };
}

export function rollShopOffers(state, rng, count = 3) {
    const available = shopUpgrades.filter(u => !state.upgrades.has(u.id));
    return shuffle(available, rng).slice(0, count);
}

export function canBuy(state, upgrade) {
    return !state.upgrades.has(upgrade.id)
        && state.upgradesBoughtThisMonth < RULES.upgradesPerMonth
        && state.budgetTl >= upgradeCostTl(state, upgrade);
}

export function buyUpgrade(state, upgrade) {
    if (!canBuy(state, upgrade)) return false;
    state.budgetTl -= upgradeCostTl(state, upgrade);
    state.upgrades.add(upgrade.id);
    state.upgradesBoughtThisMonth += 1;
    pushJournal(state, {
        week: weeksServed(state),
        type: 'upgrade',
        title: upgrade.name,
        who: 'AVM Geliştirmesi',
        summary: upgrade.effectDesc,
        deltas: null
    });
    return true;
}

// Yeni aya geçer. Kariyer (1 yıl) bittiyse ending döner.
export function startNextMonth(state, rng) {
    state.week = 1;
    state.month += 1;
    state.initiativeUsedThisMonth = false;
    if (state.month > RULES.monthsPerCareer) {
        state.month = RULES.monthsPerCareer + 1;
        state.ending = { type: 'year_complete' };
        return state.ending;
    }
    assignGoals(state, rng);
    return null;
}

// ==========================================================================
// SCORE
// ==========================================================================
export const CAREER_WEEKS = RULES.weeksPerMonth * RULES.monthsPerCareer;

export function calculateScore(state) {
    const ending = state.ending || {};
    const promoted = ending.type === 'promoted';
    // Terfi eden müdür yılın kalanını da "görevde" sayılır.
    const weeks = promoted ? CAREER_WEEKS : Math.min(CAREER_WEEKS, weeksServed(state));

    // Barların ortası sağlıklı: 50'ye yakınlık ödüllendirilir (0-100 arası puan).
    let balance = 0;
    if (state.history.length > 0) {
        const sum = state.history.reduce((acc, h) =>
            acc + STATS.reduce((a, s) => a + (50 - Math.abs(h[s] - 50)) * 2, 0) / STATS.length, 0);
        balance = sum / state.history.length;
    }

    let endingBonus = 0;
    if (ending.type === 'year_complete') endingBonus = 3000;
    if (promoted) endingBonus = 3500;

    return weeks * 100 + Math.round(balance * 30) + endingBonus;
}

// Skor tablosunun kabul edeceği üst sınır (src/main.js ve SQL ile aynı).
export const SCORE_MAX = CAREER_WEEKS * 100 + 100 * 30 + 3500;
