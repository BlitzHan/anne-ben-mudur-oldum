import { shopUpgrades } from './shop.js';
import { sound } from './sound.js';
import { storage } from './storage.js';
import { CAREER_KEY, encodeCareer, decodeCareer } from './career.js';
import { TALENTS } from './talents.js';
import {
    STATS, CAREER_WEEKS, SCORE_MAX, INITIATIVES, createRng, newGame, drawEvent,
    getAvailableOptions, previewOption, applyChoice, endWeek, assignGoals, closeMonth,
    rollShopOffers, canBuy, buyUpgrade as engineBuyUpgrade, upgradeCostTl,
    startNextMonth, weeksServed, calculateScore, canUseInitiative, applyInitiative,
    getActiveStoryTags
} from './engine.js';
import { iconSvg, STAT_ICONS } from './icons.js';
import { renderPortrait, resolveMood } from './portraits.js';
import { createStoreScene } from './store3d.js';
import { getOptionReply } from './replies.js';

// Supabase Database Settings (Free Tier Leaderboard Backend)
const SUPABASE_URL = 'https://iijsmwlmotdsxbzmitga.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_V381dGtC_ABLRRZzPO71Ug_wO5x_SqQ';

const NAME_MAX_LENGTH = 20;
const VALID_DIFFICULTIES = ['easy', 'normal', 'hard'];
const VALID_STORE_TYPES = ['new_store', 'old_store', 'near_hq'];

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function sanitizeName(name) {
    const cleaned = String(name || '')
        .replace(/[\u0000-\u001f\u007f<>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, NAME_MAX_LENGTH);
    return cleaned || 'Müdür';
}

function isValidScoreEntry(entry) {
    return entry
        && typeof entry.name === 'string'
        && entry.name.length > 0
        && entry.name.length <= NAME_MAX_LENGTH
        && Number.isInteger(entry.score)
        && entry.score >= 0
        && entry.score <= SCORE_MAX
        && VALID_DIFFICULTIES.includes(entry.difficulty)
        && VALID_STORE_TYPES.includes(entry.store_type);
}

const formatTl = (n) => `₺${n.toLocaleString('tr-TR')}`;

// ==========================================================================
// UI STATE
// ==========================================================================
let game = null;
let rng = createRng();
let storeScene = null;
let confirmAction = null;
let lastFocusBeforeModal = null;
let pendingReactionEnding = null;

const ui = {
    playerName: 'Müdür',
    storeType: 'new_store',
    difficulty: 'normal',
    highScore: 0,
    talentPoints: 0,
    unlockedTalents: [],
    unlockedAchievements: [],
    shopOffers: [],
    reaction: null,
    report: null,
    isOver: true,
    inReaction: false
};

const ACHIEVEMENTS = [
    { id: 'first_month', title: 'İlk Ayı Devirdik', desc: 'Müdürlükte 4 haftayı geride bırak.' },
    { id: 'clutch', title: 'Kriz Yönetmeni', desc: 'Herhangi bir barın %10\'un altına düştüğü bir haftayı atlat.' },
    { id: 'capitalist', title: 'Kasa Dolu', desc: 'Kasayı %90 ve üstüne çıkar, taşırmadan.' },
    { id: 'union', title: 'Ekip Seni Seviyor', desc: 'Personel moralini %90 ve üstüne çıkar, şımartmadan.' },
    { id: 'hq_fave', title: 'Bölge Müdürünün Sağ Kolu', desc: 'Bölge memnuniyetini %90 ve üstüne çıkar.' },
    { id: 'customer_champion', title: 'Tüketici Dostu', desc: 'Müşteri deneyimini %90 ve üstüne çıkar, şımartmadan.' },
    { id: 'black_friday_survivor', title: 'İndirim Fatihi', desc: 'Black Friday haftalarını tüm barlar %20\'nin üzerindeyken bitir.' },
    { id: 'legend', title: 'Bir Yıl Dayandım', desc: 'Bir yılı görevden alınmadan tamamla.' },
    { id: 'promoted', title: 'Anne, Bölge Müdürü Oldum', desc: 'Mağaza sağlıklıyken terfi et.' }
];

const STAT_LABELS = {
    staff: 'Personel',
    customer: 'Müşteri',
    hq: 'Bölge',
    finance: 'Kasa'
};

const STORE_LABELS = {
    new_store: 'Yeni Şube',
    old_store: 'Köklü Şube',
    near_hq: 'Merkeze Yakın'
};

const DIFFICULTY_LABELS = {
    easy: 'Kolay',
    normal: 'Normal',
    hard: 'Zor'
};

const ENDINGS = {
    fired: {
        staff: {
            low: 'Ekip topluca istifa edip karşıdaki rakip mağazaya geçti. Kapıda "Personel alınacaktır" yazısıyla kaldın.',
            high: 'Ekibi o kadar şımarttın ki kimse kimseye iş söyleyemez oldu. Sayımda yarım depo kayıp çıktı, görevden alındın.'
        },
        customer: {
            low: 'Müşteriler mağazayı boykot etti, sosyal medyada itibar sıfırlandı. Bölge seni görevden aldı.',
            high: 'Her müşteriye evet dedin: iadeler, indirimler, sıfırıyla değişimler... Kâr kalmadı, merkez seni görevden aldı.'
        },
        hq: {
            low: 'Batıkan Bey habersiz denetimde mağazayı darmadağın buldu ve işine son verdi.',
            high: 'Bölge seni çok sevdi.'
        },
        finance: {
            low: 'Kasa tamamen boşaldı. Maaşlar ödenemedi, kapıya kilit vuruldu.',
            high: 'Kasa taşıyor ama ekip ve müşteri için tek kuruş harcamamışsın. Merkez "bu kadar tasarruf olmaz" dedi, denetime aldı ve görevden uzaklaştırdı.'
        }
    },
    transferred: 'Bölge seni fazla erken sevdi ya da mağaza hazır değilken yükseldin. Terfi yerine merkez ofiste dosya işine tayin edildin.'
};

function syncBackgroundInert() {
    const shell = document.getElementById('game-shell');
    if (!shell) return;
    const anyOverlayOpen = [
        'welcome-screen', 'monthly-modal', 'retirement-screen', 'gameover-screen',
        'quick-rules-modal', 'confirm-modal', 'initiative-modal', 'journal-modal'
    ].some(id => {
        const el = document.getElementById(id);
        return el && !el.classList.contains('hidden');
    });
    shell.inert = anyOverlayOpen;
    shell.setAttribute('aria-hidden', String(anyOverlayOpen));
}

// ==========================================================================
// INITIALIZATION
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    injectStaticIcons();
    loadHighScore();
    setupSoundControl();
    bindActionButtons();
    bindKeyboardShortcuts();
    initStore3D();
    setupStartMenu();
    renderCareerSlot();
    window.addEventListener('storage', e => {
        if (e.key === CAREER_KEY || e.key === null) renderCareerSlot();
    });
    syncBackgroundInert();
});

function injectStaticIcons() {
    const map = [
        ['brand-mark-icon', 'store', 18],
        ['welcome-brand-icon', 'store', 22],
        ['journal-icon', 'book', 18],
        ['initiative-icon', 'bolt', 16],
        ['rules-quick-btn', 'help', 19],
        ['restart-btn', 'restart', 19],
        ['home-btn', 'menu', 19],
        ['quick-rules-close', 'close', 18],
        ['initiative-close', 'close', 18],
        ['journal-close', 'close', 18],
        ['kpi-icon-staff', STAT_ICONS.staff, 16],
        ['kpi-icon-customer', STAT_ICONS.customer, 16],
        ['kpi-icon-hq', STAT_ICONS.hq, 16],
        ['kpi-icon-finance', STAT_ICONS.finance, 16]
    ];
    map.forEach(([id, icon, size]) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = iconSvg(icon, size);
    });
}

function initStore3D() {
    const host = document.getElementById('store-3d-host');
    storeScene = createStoreScene(host);

    const toggleBtn = document.getElementById('toggle-3d-btn');
    const viewportCard = document.querySelector('.store-viewport-card');
    if (toggleBtn && viewportCard) {
        toggleBtn.addEventListener('click', () => {
            sound.playClick();
            const collapsed = viewportCard.classList.toggle('collapsed');
            toggleBtn.textContent = collapsed ? '3D Göster' : 'Gizle';
            toggleBtn.setAttribute('aria-expanded', String(!collapsed));
        });
    }
}

function setupStartMenu() {
    const menuMain = document.getElementById('menu-main');
    const menuSetup = document.getElementById('menu-setup');
    const menuRules = document.getElementById('menu-rules');
    const menuLeaderboard = document.getElementById('menu-leaderboard-panel');
    const welcomeScreen = document.getElementById('welcome-screen');

    const nameInputEl = document.getElementById('setup-name');
    const nameErrorEl = document.getElementById('setup-name-error');

    document.getElementById('resume-game-btn').addEventListener('click', () => {
        const saved = decodeCareer(storage.getItem(CAREER_KEY));
        if (!saved) return renderCareerSlot();
        sound.playClick();
        welcomeScreen.classList.add('hidden');
        startCareer(saved);
    });

    document.getElementById('start-game-btn').addEventListener('click', () => {
        sound.playClick();
        menuMain.classList.add('hidden');
        menuSetup.classList.remove('hidden');
        if (nameInputEl) {
            nameInputEl.classList.remove('error-glow');
            nameInputEl.focus();
        }
        if (nameErrorEl) nameErrorEl.classList.add('hidden');
    });

    if (nameInputEl) {
        nameInputEl.addEventListener('input', () => {
            if (nameInputEl.value.trim() !== '') {
                nameInputEl.classList.remove('error-glow');
                if (nameErrorEl) nameErrorEl.classList.add('hidden');
            }
        });
        nameInputEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('setup-start-btn').click();
            }
        });
    }

    const randomBtn = document.getElementById('setup-random-name-btn');
    if (randomBtn && nameInputEl) {
        randomBtn.addEventListener('click', () => {
            sound.playClick();
            const RANDOM_NAMES = [
                'Batıkan Bey', 'Semih Bey', 'Fırat Bey', 'Gizem Hanım',
                'Girişimci Müdür', 'Kriz Fatihi', 'Aura Müdürü', 'Borçlu Müdür',
                'Kampanya Canavarı', 'Müşteri Dostu Can', 'Bölge Yıldızı', 'Efsane Müdür',
                'Ciro Şampiyonu', 'Prim Avcısı', 'Süpervizör Selim', 'Perakende Fatihi'
            ];
            nameInputEl.value = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
            nameInputEl.classList.remove('error-glow');
            if (nameErrorEl) nameErrorEl.classList.add('hidden');
        });
    }

    document.getElementById('setup-back-btn').addEventListener('click', () => {
        sound.playClick();
        menuSetup.classList.add('hidden');
        menuMain.classList.remove('hidden');
    });

    document.getElementById('setup-start-btn').addEventListener('click', () => {
        const rawName = (nameInputEl ? nameInputEl.value : '').trim();
        if (!rawName) {
            if (nameInputEl) {
                nameInputEl.classList.add('error-glow');
                nameInputEl.style.animation = 'none';
                void nameInputEl.offsetWidth;
                nameInputEl.style.animation = '';
                nameInputEl.focus();
            }
            if (nameErrorEl) nameErrorEl.classList.remove('hidden');
            sound.playWarning();
            return;
        }

        sound.playClick();
        const begin = () => {
            ui.playerName = sanitizeName(rawName);
            ui.storeType = document.querySelector('input[name="store-type"]:checked').value;
            ui.difficulty = document.querySelector('input[name="difficulty"]:checked').value;
            welcomeScreen.classList.add('hidden');
            menuSetup.classList.add('hidden');
            menuMain.classList.remove('hidden');
            startCareer();
        };
        // Sadece atamayı kabul ederken sor: ayarları incelemek kaydı silmez.
        if (storage.getItem(CAREER_KEY) !== null) {
            openConfirm('Yeni kariyere başla?', 'Bu tarayıcıdaki kariyer kaydının üzerine yazılacak. Rozetlerin, yeteneklerin ve rekorun korunacak.', begin);
        } else {
            begin();
        }
    });

    const panels = [
        ['rules-btn', 'rules-back-btn', menuRules, null],
        ['leaderboard-btn', 'leaderboard-back-btn', menuLeaderboard, renderMenuLeaderboard],
        ['achievements-btn', 'achievements-back-btn', document.getElementById('menu-achievements-panel'), renderAchievements],
        ['talents-btn', 'talents-back-btn', document.getElementById('menu-talents-panel'), renderTalents]
    ];
    panels.forEach(([openId, backId, panel, render]) => {
        document.getElementById(openId).addEventListener('click', () => {
            sound.playClick();
            menuMain.classList.add('hidden');
            panel.classList.remove('hidden');
            if (render) render();
        });
        document.getElementById(backId).addEventListener('click', () => {
            sound.playClick();
            panel.classList.add('hidden');
            menuMain.classList.remove('hidden');
        });
    });

    document.getElementById('talents-reset-btn').addEventListener('click', resetTalents);
}

// ==========================================================================
// MODALS (Confirm, Rules, Initiative, Journal)
// ==========================================================================
function openOverlayModal(modalId, focusId) {
    lastFocusBeforeModal = document.activeElement;
    const modal = document.getElementById(modalId);
    modal.classList.remove('hidden');
    syncBackgroundInert();
    const target = focusId ? document.getElementById(focusId) : modal.querySelector('button');
    if (target && typeof target.focus === 'function') target.focus();
}

function closeOverlayModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
    syncBackgroundInert();
    if (lastFocusBeforeModal && typeof lastFocusBeforeModal.focus === 'function') {
        lastFocusBeforeModal.focus();
    }
    lastFocusBeforeModal = null;
}

function openConfirm(title, message, onConfirm) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    confirmAction = onConfirm;
    document.getElementById('welcome-screen').inert = true;
    openOverlayModal('confirm-modal', 'confirm-cancel-btn');
}

function closeConfirm() {
    confirmAction = null;
    document.getElementById('welcome-screen').inert = false;
    closeOverlayModal('confirm-modal');
}

function openInitiativeModal() {
    if (!game || ui.isOver) return;
    renderInitiativeList();
    openOverlayModal('initiative-modal', 'initiative-close');
}

function renderInitiativeList() {
    const list = document.getElementById('initiative-list');
    if (!list) return;
    const available = canUseInitiative(game) && !ui.inReaction;
    list.innerHTML = '';

    INITIATIVES.forEach(item => {
        const row = document.createElement('div');
        row.className = 'initiative-row';

        const badges = STATS
            .filter(s => item.effect[s])
            .map(s => {
                const v = item.effect[s];
                return `<span class="delta-pill ${v > 0 ? 'pos' : 'neg'}">${v > 0 ? '+' : ''}${v} ${STAT_LABELS[s]}</span>`;
            }).join('');

        row.innerHTML = `
            <div class="initiative-row-info">
                <strong>${escapeHtml(item.name)}</strong>
                <p>${escapeHtml(item.desc)}</p>
                <div class="initiative-effects">${badges}</div>
            </div>
            <button type="button" class="shop-buy-btn" ${available ? '' : 'disabled'}>${game.initiativeUsedThisMonth ? 'Kullanıldı' : ui.inReaction ? 'Önce haftayı bitir' : 'Uygula'}</button>
        `;

        const btn = row.querySelector('button');
        if (available) {
            btn.addEventListener('click', () => handleInitiative(item.id));
        }
        list.appendChild(row);
    });
}

function handleInitiative(initiativeId) {
    const res = applyInitiative(game, initiativeId);
    if (!res) return;

    closeOverlayModal('initiative-modal');
    sound.playInitiative();
    showAppliedDeltas(res.deltas);
    updateStatsUI();
    renderGoalsBanner();
    updateInitiativeUI();
    markJournalUpdated();
    syncStore3D();

    if (storeScene) {
        const net = STATS.reduce((s, k) => s + (res.deltas[k] || 0), 0);
        storeScene.triggerDecisionPulse(net >= 0);
    }

    if (res.ending) {
        finishGame();
        return;
    }

    checkHighStatAchievements();
    saveCareer();
    showInlineToast('İnisiyatif Uygulandı', res.initiative.name);
}

function openJournalModal() {
    if (!game) return;
    const dot = document.getElementById('journal-dot');
    if (dot) dot.classList.add('hidden');
    renderJournal();
    openOverlayModal('journal-modal', 'journal-close');
}

function markJournalUpdated() {
    const dot = document.getElementById('journal-dot');
    if (dot) dot.classList.remove('hidden');
}

function renderJournal() {
    const tagsEl = document.getElementById('journal-tags');
    const feedEl = document.getElementById('journal-feed');
    if (!tagsEl || !feedEl || !game) return;

    const tags = getActiveStoryTags(game);
    if (tags.length === 0) {
        tagsEl.innerHTML = '<span class="journal-tag">Aktif özel hikâye izi yok</span>';
    } else {
        tagsEl.innerHTML = tags.map(t => `<span class="journal-tag ${t.tone}">${escapeHtml(t.label)}</span>`).join('');
    }

    const entries = game.journal || [];
    if (entries.length === 0) {
        feedEl.innerHTML = '<div class="list-empty">Henüz kaydedilmiş karar veya gelişme yok.</div>';
        return;
    }

    feedEl.innerHTML = entries.map(entry => {
        const deltasHtml = entry.deltas
            ? STATS.filter(s => entry.deltas[s]).map(s => {
                const v = entry.deltas[s];
                return `<span class="delta-pill ${v > 0 ? 'pos' : 'neg'}">${v > 0 ? '+' : ''}${v} ${STAT_LABELS[s]}</span>`;
            }).join('')
            : '';

        return `
            <div class="journal-entry">
                <div class="journal-entry-head">
                    <strong>${escapeHtml(entry.title)}</strong>
                    <span class="mono">Hafta ${entry.week} · ${escapeHtml(entry.who)}</span>
                </div>
                <div class="journal-entry-sub">${escapeHtml(entry.summary)}</div>
                ${deltasHtml ? `<div class="reaction-deltas">${deltasHtml}</div>` : ''}
            </div>
        `;
    }).join('');
}

function bindActionButtons() {
    document.getElementById('confirm-cancel-btn').addEventListener('click', () => {
        sound.playClick();
        closeConfirm();
    });
    document.getElementById('confirm-ok-btn').addEventListener('click', () => {
        sound.playClick();
        const fn = confirmAction;
        closeConfirm();
        if (fn) fn();
    });

    document.getElementById('rules-quick-btn').addEventListener('click', () => {
        sound.playClick();
        openOverlayModal('quick-rules-modal', 'quick-rules-ok');
    });
    ['quick-rules-close', 'quick-rules-ok'].forEach(id => {
        document.getElementById(id).addEventListener('click', () => {
            sound.playClick();
            closeOverlayModal('quick-rules-modal');
        });
    });

    document.getElementById('initiative-btn').addEventListener('click', () => {
        sound.playClick();
        openInitiativeModal();
    });
    document.getElementById('initiative-close').addEventListener('click', () => {
        sound.playClick();
        closeOverlayModal('initiative-modal');
    });

    document.getElementById('journal-btn').addEventListener('click', () => {
        sound.playClick();
        openJournalModal();
    });
    document.getElementById('journal-close').addEventListener('click', () => {
        sound.playClick();
        closeOverlayModal('journal-modal');
    });

    document.getElementById('next-week-btn').addEventListener('click', () => {
        sound.playClick();
        proceedFromReaction();
    });

    document.getElementById('restart-btn').addEventListener('click', () => {
        sound.playClick();
        openConfirm(
            'Yeniden başlat?',
            'Mevcut mağaza ilerlemen sıfırlanacak ve aynı ayarlarla 1. haftadan başlayacaksın.',
            () => startCareer()
        );
    });

    document.getElementById('next-month-btn').addEventListener('click', () => {
        sound.playClick();
        closeMonthlyModal();
    });

    document.getElementById('retirement-play-again-btn').addEventListener('click', () => {
        sound.playClick();
        startCareer();
    });
    document.getElementById('play-again-btn').addEventListener('click', () => {
        sound.playClick();
        startCareer();
    });

    const returnHome = () => {
        ['menu-setup', 'menu-rules', 'menu-leaderboard-panel', 'menu-achievements-panel', 'menu-talents-panel',
            'monthly-modal', 'gameover-screen', 'retirement-screen', 'quick-rules-modal',
            'initiative-modal', 'journal-modal', 'confirm-modal'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });
        document.getElementById('welcome-screen').classList.remove('hidden');
        document.getElementById('menu-main').classList.remove('hidden');
        ui.isOver = true;
        ui.inReaction = false;
        sound.setAmbientState({ inGame: false });
        renderCareerSlot();
        syncBackgroundInert();
    };

    document.getElementById('retirement-home-btn').addEventListener('click', () => {
        sound.playClick();
        returnHome();
    });
    document.getElementById('gameover-home-btn').addEventListener('click', () => {
        sound.playClick();
        returnHome();
    });

    document.getElementById('home-btn').addEventListener('click', () => {
        sound.playClick();
        if (ui.isOver) {
            returnHome();
            return;
        }
        if (pendingReactionEnding) return finishGame();
        openConfirm(
            'Ana menüye dön?',
            storage.isTemporary(CAREER_KEY)
                ? 'Kayıt yalnızca bu sekmede. Sayfayı yenilemeden ana menüden devam edebilirsin.'
                : 'Kariyerin bu tarayıcıya kaydedildi. Ana menüden kaldığın yerden devam edebilirsin.',
            returnHome
        );
    });
}

function bindKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;

        if (e.key === 'Escape') {
            if (!document.getElementById('confirm-modal').classList.contains('hidden')) {
                closeConfirm();
                return;
            }
            if (!document.getElementById('initiative-modal').classList.contains('hidden')) {
                closeOverlayModal('initiative-modal');
                return;
            }
            if (!document.getElementById('journal-modal').classList.contains('hidden')) {
                closeOverlayModal('journal-modal');
                return;
            }
            if (!document.getElementById('quick-rules-modal').classList.contains('hidden')) {
                closeOverlayModal('quick-rules-modal');
                return;
            }
        }

        if (e.key === 'm' || e.key === 'M') {
            document.getElementById('sound-toggle').click();
            return;
        }
        if (e.key === 'b' || e.key === 'B') {
            document.getElementById('ambient-toggle').click();
            return;
        }

        const anyOverlayOpen = [
            'welcome-screen', 'monthly-modal', 'retirement-screen', 'gameover-screen',
            'quick-rules-modal', 'confirm-modal', 'initiative-modal', 'journal-modal'
        ].some(id => !document.getElementById(id).classList.contains('hidden'));
        if (anyOverlayOpen || ui.isOver) return;

        if (ui.inReaction) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                document.getElementById('next-week-btn').click();
            }
            return;
        }

        const keyMap = { '1': 0, 'a': 0, 'A': 0, '2': 1, 'b': 1, 'B': 1, '3': 2, 'c': 2, 'C': 2 };
        if (e.key in keyMap) {
            const idx = keyMap[e.key];
            const btn = document.querySelector(`#choices-container .choice-btn[data-index="${idx}"]`);
            if (btn) btn.click();
        }
    });
}

// ==========================================================================
// ACHIEVEMENTS, TALENTS & SOUND
// ==========================================================================
function showInlineToast(heading, title) {
    let toast = document.getElementById('achievement-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'achievement-toast';
        toast.className = 'achievement-toast';
        document.body.appendChild(toast);
    }

    toast.innerHTML = `
        <div class="toast-body">
            <span class="toast-heading">${escapeHtml(heading)}</span>
            <span class="toast-name">${escapeHtml(title)}</span>
        </div>
    `;

    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3600);
}

function triggerAchievementUnlock(id) {
    let unlocked = storage.list('aura_unlocked_achievements');
    if (unlocked.includes(id)) return;

    unlocked.push(id);
    storage.setItem('aura_unlocked_achievements', JSON.stringify(unlocked));
    ui.unlockedAchievements = unlocked;

    let points = parseInt(storage.getItem('aura_talent_points') || '0', 10);
    points += 1;
    storage.setItem('aura_talent_points', points);
    ui.talentPoints = points;

    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (!ach) return;

    sound.playSuccess();
    showInlineToast('Rozet Açıldı · +1 Yetenek Puanı', ach.title);
}

function renderAchievements() {
    const listElement = document.getElementById('achievements-list');
    if (!listElement) return;

    listElement.innerHTML = '';
    ui.unlockedAchievements = storage.list('aura_unlocked_achievements');

    ACHIEVEMENTS.forEach(ach => {
        const isUnlocked = ui.unlockedAchievements.includes(ach.id);
        const card = document.createElement('div');
        card.className = `achievement-card-box ${isUnlocked ? 'unlocked' : 'locked'}`;
        card.innerHTML = `
            <span class="item-icon-box">${iconSvg(isUnlocked ? 'award' : 'shield', 18)}</span>
            <div class="achievement-info">
                <span class="achievement-title">${escapeHtml(ach.title)}</span>
                <span class="achievement-desc">${escapeHtml(ach.desc)}</span>
            </div>
            <span class="achievement-state">${isUnlocked ? 'Açıldı' : 'Kilitli'}</span>
        `;
        listElement.appendChild(card);
    });
}

function renderTalents() {
    const listElement = document.getElementById('talents-list');
    const pointsCountElement = document.getElementById('talent-points-count');
    if (!listElement || !pointsCountElement) return;

    ui.talentPoints = parseInt(storage.getItem('aura_talent_points') || '0', 10);
    ui.unlockedTalents = storage.list('aura_unlocked_talents');

    pointsCountElement.textContent = ui.talentPoints;
    listElement.innerHTML = '';

    TALENTS.forEach(talent => {
        const isUnlocked = ui.unlockedTalents.includes(talent.id);
        const hasPrereq = talent.req ? ui.unlockedTalents.includes(talent.req) : true;
        const canAfford = ui.talentPoints >= talent.cost;

        let stateClass = 'locked';
        if (isUnlocked) stateClass = 'unlocked';
        else if (hasPrereq && canAfford) stateClass = 'available';

        const card = document.createElement('div');
        card.className = `talent-card-box ${stateClass}`;

        let prereqHtml = '';
        if (talent.req && !ui.unlockedTalents.includes(talent.req)) {
            const reqTalent = TALENTS.find(t => t.id === talent.req);
            prereqHtml = `<span class="talent-req-info">Önce: ${escapeHtml(reqTalent.name)}</span>`;
        }

        card.innerHTML = `
            <span class="item-icon-box">${iconSvg(talent.id, 18)}</span>
            <div class="talent-info">
                <span class="talent-title">${escapeHtml(talent.name)}</span>
                <span class="talent-desc">${escapeHtml(talent.desc)}</span>
                ${prereqHtml}
            </div>
            <div class="talent-cost-tag">
                ${isUnlocked ? 'AÇIK' : `${talent.cost} Puan`}
            </div>
        `;

        if (stateClass === 'available') {
            card.addEventListener('click', () => buyTalent(talent));
        }

        listElement.appendChild(card);
    });
}

function buyTalent(talent) {
    if (ui.talentPoints < talent.cost) return;
    sound.playCashRegister();
    ui.talentPoints -= talent.cost;
    ui.unlockedTalents.push(talent.id);
    storage.setItem('aura_talent_points', ui.talentPoints);
    storage.setItem('aura_unlocked_talents', JSON.stringify(ui.unlockedTalents));
    renderTalents();
}

function resetTalents() {
    sound.playClick();
    let spentPoints = 0;
    ui.unlockedTalents.forEach(tId => {
        const found = TALENTS.find(t => t.id === tId);
        if (found) spentPoints += found.cost;
    });
    ui.talentPoints += spentPoints;
    ui.unlockedTalents = [];
    storage.setItem('aura_talent_points', ui.talentPoints);
    storage.setItem('aura_unlocked_talents', JSON.stringify(ui.unlockedTalents));
    renderTalents();
}

function loadHighScore() {
    const savedScore = storage.getItem('high_score_points') || storage.getItem('high_score_weeks');
    ui.highScore = savedScore ? parseInt(savedScore, 10) : 0;
    updateHighScoreUI();
}

function updateHighScoreUI() {
    const scoreElement = document.getElementById('high-score');
    if (scoreElement) {
        scoreElement.textContent = `${ui.highScore.toLocaleString('tr-TR')} Puan`;
    }
}

function setupSoundControl() {
    const soundBtn = document.getElementById('sound-toggle');
    const ambientBtn = document.getElementById('ambient-toggle');

    const updateSoundIcon = () => {
        const isMuted = sound.isMuted();
        soundBtn.innerHTML = iconSvg(isMuted ? 'soundOff' : 'soundOn', 19);
        soundBtn.setAttribute('aria-label', isMuted ? 'Ses efektlerini aç' : 'Ses efektlerini kapat');
        soundBtn.classList.toggle('active-toggle', !isMuted);
    };

    const updateAmbientIcon = () => {
        const isOn = sound.isAmbientOn();
        ambientBtn.innerHTML = iconSvg(isOn ? 'musicOn' : 'musicOff', 18);
        ambientBtn.setAttribute('aria-label', isOn ? 'Mağaza müziğini kapat' : 'Mağaza müziğini aç');
        ambientBtn.classList.toggle('active-toggle', isOn && !sound.isMuted());
    };

    updateSoundIcon();
    updateAmbientIcon();

    soundBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sound.toggleMute();
        updateSoundIcon();
        updateAmbientIcon();
        if (!sound.isMuted()) sound.playClick();
    });

    ambientBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sound.toggleAmbient();
        updateAmbientIcon();
        if (sound.isAmbientOn() && !sound.isMuted()) sound.playClick();
    });
}

// ==========================================================================
// GAME FLOW
// ==========================================================================
function renderCareerSlot() {
    const raw = storage.getItem(CAREER_KEY);
    const saved = decodeCareer(raw);
    const newBtn = document.getElementById('start-game-btn');
    const notice = document.getElementById('career-notice');
    document.getElementById('career-slot').classList.toggle('hidden', !saved);
    newBtn.className = saved ? 'btn-secondary' : 'btn-primary';
    newBtn.textContent = saved ? 'Yeni Kariyer' : 'İşe Başla';
    notice.textContent = raw !== null && !saved
        ? 'Kariyer kaydı bozuk veya bu sürümle uyumsuz. Yeni bir kariyere başlayabilirsin.'
        : saved && storage.isTemporary(CAREER_KEY) ? 'Kayıt geçici. Sekmeyi kapatırsan son değişiklikler kaybolur.' : '';
    notice.classList.toggle('hidden', !notice.textContent);
    if (!saved) return;

    const { state, report, reaction, playerName } = saved;
    const week = weeksServed(state) + (report ? 0 : 1);
    const date = report ? `${state.month}. Ay Sonu` : `Ay ${state.month}, Hafta ${state.week}`;
    document.getElementById('career-name').textContent = `${playerName} · ${STORE_LABELS[state.storeType]} · ${DIFFICULTY_LABELS[state.difficulty]}`;
    document.getElementById('career-week').textContent = `${week} / ${CAREER_WEEKS}`;
    document.getElementById('career-progress').style.width = `${100 * week / CAREER_WEEKS}%`;
    const story = getActiveStoryTags(state).find(tag => tag.tone === 'info')?.label;
    const reminder = report
        ? (state.upgradesBoughtThisMonth ? 'Bu ayki yatırımın hazır.' : 'Ay sonu raporun ve teklifler hazır.')
        : reaction ? `Son kararın: ${state.journal[0]?.summary || state.currentEvent.title}`
        : `Sıradaki karar: ${state.currentEvent.title}`;
    document.getElementById('career-reminder').textContent = story || reminder;
    document.getElementById('resume-game-btn').textContent = `Devam Et · ${date}`;
}

function renderSaveStatus() {
    const temporary = storage.isTemporary(CAREER_KEY);
    document.querySelectorAll('.career-status').forEach(el => {
        el.classList.toggle('temporary', temporary);
        el.innerHTML = game.ending ? '' : temporary
            ? iconSvg('alert', 14) + 'Geçici kayıt. Sayfayı yenilersen son değişiklikler kaybolur.'
            : iconSvg('check', 14) + 'Bu tarayıcıda kaydedildi';
    });
}

function saveCareer() {
    storage.setItem(CAREER_KEY, encodeCareer(game, rng, ui.playerName, ui));
    renderSaveStatus();
}

function startCareer(saved = null) {
    ui.unlockedAchievements = storage.list('aura_unlocked_achievements');
    ui.talentPoints = parseInt(storage.getItem('aura_talent_points') || '0', 10);
    ui.unlockedTalents = storage.list('aura_unlocked_talents');
    ui.shopOffers = saved?.shopOffers ?? [];
    ui.report = saved?.report ?? null;
    ui.reaction = saved?.reaction ?? null;
    ui.isOver = false;
    ui.inReaction = false;
    pendingReactionEnding = null;

    if (saved) {
        game = saved.state;
        rng = createRng(saved.rngState);
        ui.playerName = sanitizeName(saved.playerName);
        ui.storeType = game.storeType;
        ui.difficulty = game.difficulty;
    } else {
        rng = createRng((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
        game = newGame({ storeType: ui.storeType, difficulty: ui.difficulty, talents: ui.unlockedTalents });
        assignGoals(game, rng);
    }

    document.getElementById('header-subtitle').innerHTML = `
        <strong>${escapeHtml(ui.playerName)}</strong>
        <span class="pill-sep">·</span>
        <span>${STORE_LABELS[ui.storeType]}</span>
        <span class="pill-sep">·</span>
        <span class="difficulty-tag ${ui.difficulty}">${DIFFICULTY_LABELS[ui.difficulty]}</span>
    `;

    ['gameover-screen', 'monthly-modal', 'retirement-screen', 'quick-rules-modal',
        'confirm-modal', 'initiative-modal', 'journal-modal'].forEach(id => {
        document.getElementById(id).classList.add('hidden');
    });
    syncBackgroundInert();

    document.getElementById('upgrades-widget').classList.add('hidden');
    document.getElementById('active-upgrades-list').innerHTML = '';
    const dot = document.getElementById('journal-dot');
    if (dot) dot.classList.add('hidden');

    updateActiveUpgradesWidget();
    clearStatPreview();
    showAppliedDeltas({});
    updateInitiativeUI();
    updateStatsUI();
    renderGoalsBanner();
    if (!ui.report) updateDateUI();
    if (saved) {
        // Yeniden çekmek, karar uygulamak veya ay hesabını tekrar yapmak yok.
        updateCampaignBannerUI();
        displayCard(game.currentEvent);
        syncStore3D();
        if (ui.reaction) renderReaction(ui.reaction);
        if (ui.report) renderMonthlyReview(ui.report);
        renderSaveStatus();
    } else {
        nextCard();
    }

    sound.setAmbientState({
        inGame: true,
        activeCampaign: game.activeCampaign,
        eventId: game.currentEvent?.id || null,
        hasAmbientUpgrade: game.upgrades.has('ambient_system')
    });
    sound.playSuccess();
}

function updateInitiativeUI() {
    const bar = document.getElementById('initiative-bar');
    const btn = document.getElementById('initiative-btn');
    const badge = document.getElementById('initiative-badge');
    if (!bar || !btn || !badge || !game) return;

    bar.classList.remove('hidden');
    const used = game.initiativeUsedThisMonth;
    btn.classList.toggle('used', used);
    badge.textContent = used ? 'Kullanıldı' : '1 hak';
}

function nextCard() {
    ui.reaction = null;
    ui.report = null;
    const event = drawEvent(game, rng);
    saveCareer();
    updateCampaignBannerUI();
    displayCard(event);
    syncStore3D();
    sound.setAmbientState({
        inGame: true,
        activeCampaign: game.activeCampaign,
        eventId: event.id,
        hasAmbientUpgrade: game.upgrades.has('ambient_system')
    });
    sound.playEventCue(event);
}

function syncStore3D() {
    if (!storeScene || !game) return;
    storeScene.updateState({
        stats: game.stats,
        activeCampaign: game.activeCampaign,
        eventId: game.currentEvent ? game.currentEvent.id : null,
        upgrades: game.upgrades
    });
}

function updateCampaignBannerUI() {
    const banner = document.getElementById('campaign-banner');
    const badge = document.getElementById('campaign-badge');
    const title = document.getElementById('campaign-banner-title');
    const desc = document.getElementById('campaign-banner-desc');
    if (!banner || !badge) return;

    if (game.activeCampaign && game.campaignWeeksLeft > 0) {
        banner.className = 'campaign-strip';
        badge.className = 'campaign-pill';

        if (game.activeCampaign === 'black_friday') {
            banner.classList.add('theme-black-friday');
            badge.textContent = `BLACK FRIDAY · ${game.campaignWeeksLeft}H`;
            title.textContent = 'Black Friday';
            desc.textContent = `Satış yoğun, ekip yorgun (${game.campaignWeeksLeft} hafta kaldı)`;
        } else if (game.activeCampaign === 'new_year') {
            banner.classList.add('theme-new-year');
            badge.textContent = `YILBAŞI · ${game.campaignWeeksLeft}H`;
            title.textContent = 'Yılbaşı Kampanyası';
            desc.textContent = `Müşteri tepkileri sert (${game.campaignWeeksLeft} hafta kaldı)`;
        } else if (game.activeCampaign === 'audit') {
            banner.classList.add('theme-audit');
            badge.classList.add('theme-audit');
            badge.textContent = `DENETİM · ${game.campaignWeeksLeft}H`;
            title.textContent = 'Merkez Denetimi';
            desc.textContent = `Bölge her şeyi not ediyor (${game.campaignWeeksLeft} hafta kaldı)`;
        }
    } else {
        banner.classList.add('hidden');
        badge.classList.add('hidden');
    }
}

function hintBadges(preview) {
    return STATS.filter(stat => preview[stat].magnitude > 0).map(stat => {
        const { magnitude, direction } = preview[stat];
        const size = magnitude === 2 ? 'sert' : 'hafif';
        if (ui.difficulty === 'hard') {
            return `<span class="effect-badge">${STAT_LABELS[stat]}</span>`;
        }
        if (ui.difficulty === 'easy') {
            const up = direction > 0;
            return `
                <span class="effect-badge ${up ? 'effect-pos' : 'effect-neg'}" title="${size}">
                    <span class="effect-dir" aria-label="${up ? 'artar' : 'azalır'}">${iconSvg(up ? 'arrowUp' : 'arrowDown', 12)}</span>
                    ${STAT_LABELS[stat]}
                    <span class="hint-dot mag-${magnitude}" aria-label="${size}"></span>
                </span>`;
        }
        return `
            <span class="effect-badge" title="${size}">
                ${STAT_LABELS[stat]}
                <span class="hint-dot mag-${magnitude}" aria-label="${size}"></span>
            </span>`;
    }).join('');
}

function clearStatPreview() {
    STATS.forEach(stat => {
        const indicator = document.getElementById(`ind-${stat}`);
        const card = document.getElementById(`stat-${stat}-card`);
        if (indicator) indicator.innerHTML = '';
        if (card) card.classList.remove('previewing');
    });
    if (storeScene) storeScene.setHoverStat(null);
}

function showStatPreview(preview) {
    let leadStat = null;
    let leadMag = 0;
    STATS.forEach(stat => {
        const indicator = document.getElementById(`ind-${stat}`);
        const card = document.getElementById(`stat-${stat}-card`);
        const { magnitude } = preview[stat];
        if (!indicator || magnitude === 0) return;
        const mag = ui.difficulty === 'hard' ? 1 : magnitude;
        indicator.innerHTML = `<span class="hint-dot mag-${mag}"></span>`;
        card.classList.add('previewing');
        if (magnitude > leadMag) {
            leadMag = magnitude;
            leadStat = stat;
        }
    });
    if (storeScene) storeScene.setHoverStat(leadStat);
}

function displayCard(event) {
    ui.inReaction = false;
    pendingReactionEnding = null;

    const cardElement = document.getElementById('event-card');
    cardElement.className = 'decision-card';
    void cardElement.offsetWidth;

    document.getElementById('choices-wrap').classList.remove('hidden');
    document.getElementById('reaction-view').classList.add('hidden');

    const sender = event.character || { name: 'Mağaza', title: event.category };
    const mood = resolveMood(event, game.stats);
    const portraitCanvas = document.getElementById('card-portrait');
    const portraitWrap = document.getElementById('portrait-wrap');

    renderPortrait(portraitCanvas, sender.name, mood);
    if (portraitWrap) portraitWrap.className = `portrait-wrap mood-${mood}`;

    document.getElementById('card-npc-name').textContent = sender.name;
    document.getElementById('card-npc-title').textContent = sender.title;
    document.getElementById('card-tag').textContent = event.category.toLocaleLowerCase('tr-TR');
    document.getElementById('card-title').textContent = event.title;
    document.getElementById('card-desc').textContent = event.desc;

    const replyHint = document.getElementById('reply-hint-text');
    if (replyHint) {
        if (ui.difficulty === 'easy') {
            replyHint.innerHTML = 'Kolay mod · ok yönü, <span class="hint-dot mag-1"></span> hafif <span class="hint-dot mag-2"></span> sert';
        } else if (ui.difficulty === 'hard') {
            replyHint.textContent = 'Zor mod · sadece etkilenecek barlar görünür';
        } else {
            replyHint.innerHTML = 'Cevabın · <span class="hint-dot mag-1"></span> hafif <span class="hint-dot mag-2"></span> sert, yönü hikâyeden bul';
        }
    }

    const choicesContainer = document.getElementById('choices-container');
    choicesContainer.innerHTML = '';

    const options = getAvailableOptions(game, event);
    options.forEach((option, idx) => {
        const preview = previewOption(game, option, event.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `choice-btn ${option.requiresUpgrade ? 'has-bonus' : ''}`;
        btn.setAttribute('data-index', idx);

        let bonusHtml = '';
        if (option.requiresUpgrade) {
            const upg = shopUpgrades.find(u => u.id === option.requiresUpgrade);
            const upgName = upg ? upg.name : 'Kurulu Geliştirme';
            bonusHtml = `<span class="bonus-tag">${iconSvg(option.requiresUpgrade, 13)}<span>Kurulu: ${escapeHtml(upgName)}</span></span>`;
        }

        btn.innerHTML = `
            <span class="option-label">${String.fromCharCode(65 + idx)}</span>
            <div class="option-main-col">
                ${bonusHtml}
                <span class="option-text">${escapeHtml(option.text)}</span>
            </div>
            <div class="choice-effects">${hintBadges(preview)}</div>
        `;

        btn.addEventListener('click', () => handleChoice(idx));
        btn.addEventListener('mouseenter', () => {
            if (!ui.isOver && !ui.inReaction) {
                sound.playHover();
                showStatPreview(preview);
            }
        });
        btn.addEventListener('focus', () => { if (!ui.isOver && !ui.inReaction) showStatPreview(preview); });
        btn.addEventListener('mouseleave', clearStatPreview);
        btn.addEventListener('blur', clearStatPreview);

        choicesContainer.appendChild(btn);
    });

    cardElement.classList.add('card-enter');
}

function showAppliedDeltas(deltas) {
    STATS.forEach(stat => {
        const el = document.getElementById(`delta-${stat}`);
        if (!el) return;
        const d = deltas[stat] || 0;
        if (d === 0) {
            el.className = 'kpi-delta';
            el.textContent = '';
            return;
        }
        el.textContent = `${d > 0 ? '+' : ''}${d}`;
        el.className = `kpi-delta show ${d > 0 ? 'pos' : 'neg'}`;
        clearTimeout(el._timer);
        el._timer = setTimeout(() => {
            el.classList.remove('show');
        }, 1800);
    });
}

function handleChoice(optionIdx) {
    if (ui.isOver || ui.inReaction) return;
    ui.inReaction = true;

    sound.playSwipe();
    const { deltas, hadLowStat, ending, queued } = applyChoice(game, optionIdx);
    ui.reaction = { optionIdx, deltas, queued };
    saveCareer();

    clearStatPreview();
    showAppliedDeltas(deltas);
    updateStatsUI();
    renderGoalsBanner();
    markJournalUpdated();

    const netDelta = STATS.reduce((s, k) => s + (deltas[k] || 0), 0);
    const hasDanger = STATS.some(s => game.stats[s] <= 20 || game.stats[s] >= 85);
    sound.playChoiceOutcome(netDelta, hasDanger || Boolean(ending));

    if (storeScene) {
        storeScene.triggerDecisionPulse(netDelta >= 0);
    }
    syncStore3D();

    if (!ending) {
        if (hadLowStat) triggerAchievementUnlock('clutch');
        checkHighStatAchievements();
    }

    renderReaction(ui.reaction);
}

function renderReaction({ optionIdx, deltas, queued }) {
    ui.inReaction = true;
    const event = game.currentEvent;
    const option = getAvailableOptions(game, event)[optionIdx];
    const ending = game.ending;
    const netDelta = STATS.reduce((s, k) => s + (deltas[k] || 0), 0);
    const hasDanger = STATS.some(s => game.stats[s] <= 20 || game.stats[s] >= 85);
    const sender = event.character || { name: 'Mağaza', title: event.category };
    const replyMood = ending ? 'urgent' : (netDelta < -5 || hasDanger ? 'stressed' : (sender.name === 'Annen' ? 'warm' : 'neutral'));
    renderPortrait(document.getElementById('card-portrait'), sender.name, replyMood);
    const portraitWrap = document.getElementById('portrait-wrap');
    if (portraitWrap) portraitWrap.className = `portrait-wrap mood-${replyMood}`;

    document.getElementById('reaction-player-choice').textContent = `Kararın: "${option.text}"`;
    document.getElementById('reaction-reply-text').textContent = getOptionReply(event, option, optionIdx, deltas);

    const deltasEl = document.getElementById('reaction-deltas');
    const activeDeltas = STATS.filter(s => deltas[s] !== 0);
    deltasEl.innerHTML = activeDeltas.length > 0
        ? activeDeltas.map(s => {
            const v = deltas[s];
            return `<span class="delta-pill ${v > 0 ? 'pos' : 'neg'}">${v > 0 ? '+' : ''}${v} ${STAT_LABELS[s]}</span>`;
        }).join('')
        : '<span class="delta-pill">Barlarda doğrudan değişim yok</span>';

    const chainTag = document.getElementById('reaction-chain-tag');
    if (chainTag) chainTag.classList.toggle('hidden', !queued || Boolean(ending));

    pendingReactionEnding = ending || null;
    const nextBtn = document.getElementById('next-week-btn');
    nextBtn.textContent = ending ? 'Sonucu Gör' : 'Sonraki Hafta';

    document.getElementById('choices-wrap').classList.add('hidden');
    document.getElementById('reaction-view').classList.remove('hidden');
}

function proceedFromReaction() {
    if (!ui.inReaction || ui.isOver) return;

    if (pendingReactionEnding) {
        ui.inReaction = false;
        return finishGame();
    }

    const week = endWeek(game, rng);
    updateStatsUI();
    renderGoalsBanner();

    if (week.ending) {
        ui.inReaction = false;
        return finishGame();
    }

    if (week.campaignEnded && week.campaignEnded.id === 'black_friday' && week.campaignEnded.clean) {
        triggerAchievementUnlock('black_friday_survivor');
    }
    updateCampaignBannerUI();
    if (weeksServed(game) >= 4) triggerAchievementUnlock('first_month');

    ui.inReaction = false;
    if (week.monthEnded) {
        triggerMonthlyReview();
    } else {
        updateDateUI();
        nextCard();
    }
}

function checkHighStatAchievements() {
    if (game.stats.finance >= 90) triggerAchievementUnlock('capitalist');
    if (game.stats.staff >= 90) triggerAchievementUnlock('union');
    if (game.stats.hq >= 90) triggerAchievementUnlock('hq_fave');
    if (game.stats.customer >= 90) triggerAchievementUnlock('customer_champion');
}

function updateStatsUI() {
    let playWarningSound = false;

    STATS.forEach(stat => {
        const val = game.stats[stat];
        const bar = document.getElementById(`stat-${stat}-bar`);
        const marker = document.getElementById(`stat-${stat}-marker`);
        const track = document.getElementById(`stat-${stat}-track`);
        const valueText = document.getElementById(`stat-${stat}-val`);
        const card = document.getElementById(`stat-${stat}-card`);

        if (bar && valueText) {
            bar.style.width = `${val}%`;
            valueText.textContent = val;
        }
        if (marker) marker.style.left = `${val}%`;
        if (track) track.setAttribute('aria-valuenow', String(val));

        if (card) {
            card.classList.remove('warning-active', 'caution-active');
            if (val <= 20 || val >= 85) {
                card.classList.add('warning-active');
                playWarningSound = true;
            } else if (val <= 28 || val >= 78) {
                card.classList.add('caution-active');
            }
        }
    });

    if (playWarningSound && !ui.isOver) sound.playWarning();
}

function updateDateUI() {
    const dateElement = document.getElementById('game-date');
    if (dateElement) dateElement.textContent = `Ay ${game.month}, Hafta ${game.week}`;
    const careerElement = document.getElementById('game-age');
    if (careerElement) careerElement.textContent = `${weeksServed(game) + 1} / ${CAREER_WEEKS}`;
}

// ==========================================================================
// MONTHLY GOALS, REVIEW & UPGRADES SHOP
// ==========================================================================
function renderGoalsBanner() {
    const banner = document.getElementById('target-alert-banner');
    const desc = document.getElementById('target-description');
    const monthBadge = document.getElementById('goal-month-badge');
    if (!banner || !desc || !game) return;

    if (monthBadge) monthBadge.textContent = `Ay ${game.month}`;

    desc.innerHTML = game.goals.map(g => {
        const cur = game.stats[g.type];
        const isMet = cur >= g.minVal;
        const pct = Math.min(100, Math.round((cur / Math.max(1, g.minVal)) * 100));
        return `
            <div class="goal-row ${isMet ? 'met' : ''}">
                <div class="goal-row-top">
                    <span>${escapeHtml(g.desc)}</span>
                    <span class="mono">${cur} / ${g.minVal}</span>
                </div>
                <div class="goal-mini-track">
                    <div class="goal-mini-fill" style="width: ${pct}%"></div>
                </div>
            </div>
        `;
    }).join('');
    banner.classList.remove('hidden');
}

function effectsText(effects) {
    return Object.entries(effects)
        .map(([stat, v]) => `${v > 0 ? '+' : ''}${v} ${STAT_LABELS[stat]}`)
        .join(' / ');
}

function triggerMonthlyReview() {
    const report = closeMonth(game);
    if (report.ending) return finishGame();
    ui.report = report;
    ui.reaction = null;
    ui.shopOffers = rollShopOffers(game, rng);
    saveCareer();
    renderMonthlyReview(report);
}

function renderMonthlyReview(report) {
    document.getElementById('modal-month-name').textContent = `${report.month}. Ay Sonu Raporu`;
    const branchBadge = document.getElementById('modal-branch-badge');
    if (branchBadge) {
        branchBadge.textContent = `${STORE_LABELS[game.storeType]} · ${DIFFICULTY_LABELS[game.difficulty]}`;
    }

    const goalBox = document.getElementById('goal-status-box');
    const goalTitle = document.getElementById('goal-status-title');
    const goalDesc = document.getElementById('goal-status-desc');
    const goalReward = document.getElementById('goal-reward-val');

    const goalsHTML = `
        <div class="goals-list">
            ${report.goals.map(g => `
                <div class="goal-item-status ${g.isMet ? 'met' : 'unmet'}">
                    <span>${escapeHtml(g.desc)}</span>
                    <span class="badge">${g.currentVal} · ${g.isMet ? 'TUTTU' : 'KAÇTI'}</span>
                </div>
            `).join('')}
        </div>
    `;

    if (report.allMet) {
        goalBox.className = 'goal-status-box success';
        goalTitle.textContent = 'Hedefler Tuttu';
        sound.playSuccess();
    } else {
        goalBox.className = 'goal-status-box failed';
        goalTitle.textContent = 'Hedef Kaçtı';
        sound.playWarning();
    }
    goalReward.textContent = effectsText(report.effects);

    goalDesc.innerHTML = `${goalsHTML}
        <div class="upkeep-note">
            <div class="ledger-row"><span>Kasadan gelen bütçe</span><span class="mono">+${formatTl(report.incomeTl)}</span></div>
            <div class="ledger-row"><span>Hedef primi</span><span class="mono">+${formatTl(report.goalBonusTl)}</span></div>
            ${report.upkeepTl ? `<div class="ledger-row"><span>Bakım giderleri</span><span class="mono">−${formatTl(report.upkeepTl)}</span></div>` : ''}
            ${report.unpaidTl ? `<div class="ledger-row warn"><span>Bütçe yetmedi, fark kasadan</span><span class="mono">−${Math.ceil(report.unpaidTl / 1000)} Kasa</span></div>` : ''}
        </div>`;

    updateStatsUI();
    syncStore3D();
    setupShopUI();
    document.getElementById('monthly-modal').classList.remove('hidden');
    syncBackgroundInert();
}

function updateModalStatsUI() {
    STATS.forEach(stat => {
        const bar = document.getElementById(`modal-stat-${stat}-bar`);
        const valText = document.getElementById(`modal-stat-${stat}-val`);
        const value = game.stats[stat];
        if (bar) {
            bar.style.width = `${value}%`;
            if (value <= 20 || value >= 85) bar.style.background = 'var(--danger)';
            else if (value <= 30 || value >= 78) bar.style.background = 'var(--warn)';
            else bar.style.background = '';
        }
        if (valText) valText.textContent = `${value}%`;
    });
}

function setupShopUI() {
    updateModalStatsUI();
    document.getElementById('shop-budget-val').textContent = formatTl(game.budgetTl);
    const shopList = document.getElementById('shop-items-list');
    shopList.innerHTML = '';

    const boughtThisMonth = game.upgradesBoughtThisMonth > 0;

    ui.shopOffers.forEach(upgrade => {
        const cost = upgradeCostTl(game, upgrade);
        const isPurchased = game.upgrades.has(upgrade.id);
        const buyable = canBuy(game, upgrade);

        let label = formatTl(cost);
        let note = '';
        if (isPurchased) label = 'Alındı';
        else if (boughtThisMonth) note = 'Bu ayın hakkı kullanıldı';
        else if (!buyable) note = 'Bütçe yetmiyor';

        const itemCard = document.createElement('div');
        itemCard.className = `shop-item ${isPurchased ? 'purchased' : ''} ${buyable || isPurchased ? '' : 'unavailable'}`;
        itemCard.innerHTML = `
            <span class="item-icon-box">${iconSvg(upgrade.id, 18)}</span>
            <div class="shop-item-body">
                <div class="shop-item-name">${escapeHtml(upgrade.name)}</div>
                <div class="shop-item-effect">${escapeHtml(upgrade.effectDesc)}</div>
                ${note ? `<div class="shop-item-note">${escapeHtml(note)}</div>` : ''}
            </div>
            <button type="button" class="shop-buy-btn" data-id="${upgrade.id}" ${buyable ? '' : 'disabled'}>${label}</button>
        `;

        const buyBtn = itemCard.querySelector('.shop-buy-btn');
        if (buyable) buyBtn.addEventListener('click', () => buyUpgrade(upgrade));

        shopList.appendChild(itemCard);
    });
}

function buyUpgrade(upgrade) {
    if (!engineBuyUpgrade(game, upgrade)) return;
    saveCareer();
    sound.playCashRegister();
    setupShopUI();
    updateActiveUpgradesWidget();
    syncStore3D();
    sound.setAmbientState({ hasAmbientUpgrade: game.upgrades.has('ambient_system') });
}

function updateActiveUpgradesWidget() {
    const widget = document.getElementById('upgrades-widget');
    const list = document.getElementById('active-upgrades-list');
    const countBadge = document.getElementById('upgrades-count-badge');

    if (game.upgrades.size > 0) {
        widget.classList.remove('hidden');
        if (countBadge) countBadge.textContent = String(game.upgrades.size);
        list.innerHTML = '';
        shopUpgrades.forEach(upg => {
            if (game.upgrades.has(upg.id)) {
                const tag = document.createElement('span');
                tag.className = 'active-upgrade-tag';
                tag.innerHTML = `${iconSvg(upg.id, 14)}<span>${escapeHtml(upg.name)}</span>`;
                list.appendChild(tag);
            }
        });
    } else {
        widget.classList.add('hidden');
    }
}

function closeMonthlyModal() {
    document.getElementById('monthly-modal').classList.add('hidden');
    syncBackgroundInert();
    if (startNextMonth(game, rng)) return finishGame();
    updateInitiativeUI();
    renderGoalsBanner();
    updateDateUI();
    nextCard();
}

// ==========================================================================
// ENDINGS & LEADERBOARD
// ==========================================================================
function endingText(ending) {
    let text;
    if (ending.type === 'fired') text = ENDINGS.fired[ending.stat][ending.side];
    else if (ending.type === 'transferred') text = ENDINGS.transferred;
    else if (ending.type === 'promoted') {
        text = `${weeksServed(game)} haftada mağazayı toparladın, Batıkan Dikyar seni yerine önerdi. Artık Bölge Müdürüsün.`;
    } else {
        text = 'Bir yılı görevden alınmadan bitirdin. Yıl sonu değerlendirmesinde adın "yılın mağazası" listesinde.';
    }
    const extra = storyEpilogueLine();
    return extra ? `${text} ${motherLine(ending)} ${extra}` : `${text} ${motherLine(ending)}`;
}

function storyEpilogueLine() {
    const f = game.flags || {};
    const notes = [];
    if ((f.huseyin || 0) > 0) notes.push('Yan dükkândaki Hüseyin Abi hâlâ sabah çayını kapıdan uzatıyor.');
    else if ((f.huseyin || 0) < 0) notes.push('Hüseyin Abi ile kapı önü soğukluğu yıl boyu sürdü.');
    if ((f.stajyer || 0) > 0) notes.push('Yetiştirdiğin stajyer ise şubenin en hızlı yükselen yüzü oldu.');
    if ((f.gizem_left || 0) > 0) notes.push('Gizem rakip mağazanın kampanya yüzü olarak yoluna devam etti.');
    return notes.join(' ');
}

function motherLine(ending) {
    const anne = game.flags.anne || 0;
    const good = ending.type === 'promoted' || ending.type === 'year_complete';
    if (anne >= 2) {
        return good
            ? 'Annen kupürü çerçeveletti bile; pazar sofrasında yerin hazır.'
            : 'Annen "boş ver, sen sağ ol" dedi; akşam yemeğe bekliyor.';
    }
    if (anne <= -2) {
        return good
            ? 'Annen haberi komşudan duymuş. "Bir telefon açsaydın" diye sitem ediyor.'
            : 'Annen haberi komşudan duymuş, hâlâ telefonunu bekliyor.';
    }
    return good ? 'Annene haber ver!' : 'Annene nasıl anlatacaksın, bilmiyoruz.';
}

function finishGame() {
    if (ui.isOver) return;
    storage.setItem(CAREER_KEY, null);
    ui.isOver = true;
    ui.inReaction = false;
    sound.setAmbientState({ inGame: false });

    const ending = game.ending;
    const success = ending.type === 'year_complete' || ending.type === 'promoted';
    const weeks = weeksServed(game);
    const finalScore = calculateScore(game);

    if (ending.type === 'year_complete') triggerAchievementUnlock('legend');
    if (ending.type === 'promoted') triggerAchievementUnlock('promoted');

    const earnedPoints = Math.floor(weeks / 10);
    if (earnedPoints > 0) {
        const current = parseInt(storage.getItem('aura_talent_points') || '0', 10) + earnedPoints;
        storage.setItem('aura_talent_points', current);
        ui.talentPoints = current;
    }

    if (finalScore > ui.highScore) {
        ui.highScore = finalScore;
        storage.setItem('high_score_points', finalScore.toString());
        updateHighScoreUI();
    }

    saveLeaderboard(finalScore);
    renderLeaderboard();

    const prefix = success ? 'retirement' : 'gameover';
    const reasonEl = document.getElementById(`${prefix}-reason`);
    reasonEl.textContent = endingText(ending);
    if (earnedPoints > 0) {
        const bonus = document.createElement('span');
        bonus.className = 'talent-bonus';
        bonus.textContent = `+${earnedPoints} Yetenek Puanı kazandın.`;
        reasonEl.appendChild(bonus);
    }

    document.getElementById(`${prefix}-tenure`).textContent = `${weeks} Hafta`;
    document.getElementById(`${prefix}-earned-score`).textContent = `${finalScore.toLocaleString('tr-TR')} Puan`;
    document.getElementById(`${prefix}-best`).textContent = `${ui.highScore.toLocaleString('tr-TR')} Puan`;

    if (success) {
        document.getElementById('retirement-badge').textContent =
            ending.type === 'promoted' ? 'TERFİ ONAYLANDI' : 'YIL TAMAMLANDI';
        document.getElementById('retirement-title').textContent =
            ending.type === 'promoted' ? 'Anne, Bölge Müdürü Oldum!' : 'Bir Yıl Tamam!';
        document.getElementById('retirement-age').textContent = `${game.upgrades.size} geliştirme`;
        sound.playVictory();
    } else {
        document.getElementById('gameover-badge').textContent =
            ending.type === 'transferred' ? 'MERKEZE TAYİN' : 'GÖREV SONA ERDİ';
        document.getElementById('gameover-title').textContent =
            ending.type === 'transferred' ? 'Tayin Edildin' : 'Görevden Alındın';
        document.getElementById('gameover-months').textContent = `${game.month - 1} Ay`;
        sound.playGameOver();
    }

    document.getElementById(success ? 'retirement-screen' : 'gameover-screen').classList.remove('hidden');
    syncBackgroundInert();
    renderProgressionChart(`${prefix}-chart-container`);
}

function renderMenuLeaderboard() {
    const listElement = document.getElementById('menu-leaderboard-list');
    if (!listElement) return;
    listElement.innerHTML = '<li class="list-empty">Skorlar yükleniyor…</li>';
    fetchGlobalLeaderboard().then(scores => {
        if (!scores || scores.length === 0) scores = getLocalScores();
        if (scores.length === 0) {
            listElement.innerHTML = '<li class="list-empty">Henüz kayıtlı skor yok.</li>';
            return;
        }
        renderScoreList(listElement, scores);
    });
}

function saveLeaderboard(score) {
    const dateStr = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: '2-digit' });
    let localScores = getLocalScores();
    localScores.push({
        name: sanitizeName(ui.playerName),
        score,
        difficulty: ui.difficulty,
        store_type: ui.storeType,
        date: dateStr
    });
    localScores.sort((a, b) => b.score - a.score);
    localScores = localScores.slice(0, 10);
    storage.setItem('game_leaderboard', JSON.stringify(localScores));
    saveGlobalLeaderboard(ui.playerName, score, ui.difficulty, ui.storeType);
}

function renderLeaderboard() {
    const mainList = document.getElementById('leaderboard-list');
    const retirementList = document.getElementById('retirement-leaderboard-list');
    const loading = '<li class="list-empty">Skorlar yükleniyor…</li>';
    if (mainList) mainList.innerHTML = loading;
    if (retirementList) retirementList.innerHTML = loading;

    fetchGlobalLeaderboard().then(scores => {
        if (!scores || scores.length === 0) scores = getLocalScores();
        if (scores.length === 0) {
            const noScoreHtml = '<li class="list-empty">Henüz kayıtlı skor yok.</li>';
            if (mainList) mainList.innerHTML = noScoreHtml;
            if (retirementList) retirementList.innerHTML = noScoreHtml;
            return;
        }
        if (mainList) renderScoreList(mainList, scores);
        if (retirementList) renderScoreList(retirementList, scores);
    });
}

async function fetchGlobalLeaderboard() {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const response = await fetch(`${SUPABASE_URL}/rest/v1/leaderboard?select=*&order=score.desc&limit=10`, {
            method: 'GET',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
            },
            signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (!response.ok) throw new Error('Supabase response error');
        const data = await response.json();
        return Array.isArray(data) ? data.filter(isValidScoreEntry) : null;
    } catch (error) {
        console.error('Liderlik tablosu çekilemedi, yerel skorlar kullanılacak:', error);
        return null;
    }
}

async function saveGlobalLeaderboard(name, score, difficulty, storeType) {
    const dateStr = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: '2-digit' });
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const response = await fetch(`${SUPABASE_URL}/rest/v1/leaderboard`, {
            method: 'POST',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
                name: sanitizeName(name),
                score,
                difficulty: difficulty || 'normal',
                store_type: storeType || 'new_store',
                date: dateStr
            }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);
        return response.ok;
    } catch (error) {
        console.error('Global skora gönderilemedi, yerel olarak kaydedildi:', error);
        return false;
    }
}

function getLocalScores() {
    try {
        const savedScores = storage.getItem('game_leaderboard');
        return savedScores ? JSON.parse(savedScores) : [];
    } catch (e) {
        return [];
    }
}

function renderScoreList(listElement, scores) {
    listElement.innerHTML = '';
    scores.forEach((entry, index) => {
        const item = document.createElement('li');
        item.className = `leaderboard-item ${index === 0 ? 'top-rank' : ''}`;

        const name = escapeHtml(sanitizeName(entry.name));
        const score = Number.isFinite(Number(entry.score)) ? Number(entry.score) : 0;
        const date = escapeHtml(entry.date || '');
        const storeLabel = STORE_LABELS[entry.store_type] || 'Yeni Şube';
        const diffLabel = DIFFICULTY_LABELS[entry.difficulty] || 'Normal';

        item.innerHTML = `
            <div class="leaderboard-item-main">
                <span class="leaderboard-rank">#${index + 1}</span>
                <span class="leaderboard-name">${name}</span>
                <span class="leaderboard-score">${score.toLocaleString('tr-TR')} Puan</span>
            </div>
            <div class="leaderboard-item-sub">
                <span>${storeLabel} (${diffLabel})</span>
                <span class="leaderboard-date">${date}</span>
            </div>
        `;
        listElement.appendChild(item);
    });
}

function renderProgressionChart(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const data = game.history;
    if (!data || data.length < 2) {
        container.innerHTML = '<div class="list-empty">Grafik için yeterli hafta yok.</div>';
        return;
    }

    const width = container.clientWidth || 460;
    const height = 180;
    const padding = 24;
    const maxWeeks = data.length - 1;

    const getX = (week) => padding + (week / Math.max(1, maxWeeks)) * (width - 2 * padding);
    const getY = (val) => height - padding - (val / 100) * (height - 2 * padding);

    const line = (stat) => data.map(d => `${getX(d.week)},${getY(d[stat])}`).join(' ');
    const colors = { staff: 'var(--color-staff)', customer: 'var(--color-customer)', hq: 'var(--color-hq)', finance: 'var(--color-finance)' };

    container.innerHTML = `
        <svg width="100%" height="100%" viewBox="0 0 ${width} ${height}" style="overflow: visible;">
            ${[0, 25, 50, 75, 100].map(v => `<line x1="${padding}" y1="${getY(v)}" x2="${width - padding}" y2="${getY(v)}" class="svg-grid-line" />`).join('')}
            <text x="${padding - 6}" y="${getY(0) + 3}" text-anchor="end" class="svg-grid-text">0</text>
            <text x="${padding - 6}" y="${getY(50) + 3}" text-anchor="end" class="svg-grid-text">50</text>
            <text x="${padding - 6}" y="${getY(100) + 3}" text-anchor="end" class="svg-grid-text">100</text>
            <text x="${padding}" y="${height - 4}" text-anchor="start" class="svg-grid-text">Hafta 0</text>
            <text x="${width - padding}" y="${height - 4}" text-anchor="end" class="svg-grid-text">Hafta ${maxWeeks}</text>
            ${STATS.map(stat => `<polyline fill="none" stroke="${colors[stat]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${line(stat)}" />`).join('')}
        </svg>
    `;
}
