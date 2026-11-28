// Stylized Canvas2D character portrait generator for all 11 characters + Mağaza.
// Renders clean cel-shaded geometric vector portraits sized for 160x160 HiDPI canvases.

const PROFILES = {
    'Batıkan Dikyar': {
        bg: '#1E293B', ring: '#A78BFA',
        skin: '#E7BC98', skinShadow: '#CF9E76',
        hair: '#222633', hairStyle: 'slick',
        outfit: '#111827', shirt: '#F3F4F6', tie: '#3B82F6',
        glasses: 'square', facial: 'stubble'
    },
    'Can': {
        bg: '#17253B', ring: '#38BDF8',
        skin: '#EAC3A2', skinShadow: '#D1A17D',
        hair: '#3A281E', hairStyle: 'short',
        outfit: '#1D4ED8', shirt: '#E5E7EB', earpiece: true
    },
    'Semih': {
        bg: '#172738', ring: '#3B82F6',
        skin: '#DFB08A', skinShadow: '#C28F69',
        hair: '#1A1C24', hairStyle: 'quiff',
        outfit: '#2563EB', shirt: '#1E3A8A', lanyard: true
    },
    'Fırat': {
        bg: '#1A2B36', ring: '#38BDF8',
        skin: '#E4B894', skinShadow: '#C99770',
        hair: '#2B221E', hairStyle: 'neat',
        outfit: '#0F766E', shirt: '#115E59', lanyard: true, pocketBadge: true
    },
    'Gizem': {
        bg: '#241E38', ring: '#EC4899',
        skin: '#F1CCB0', skinShadow: '#D7AD8E',
        hair: '#4A251B', hairStyle: 'bob',
        outfit: '#374151', shirt: '#F9FAFB', glasses: 'round'
    },
    'Gökhan': {
        bg: '#182834', ring: '#10B981',
        skin: '#E3B28C', skinShadow: '#C6916A',
        hair: '#201D1B', hairStyle: 'curly',
        outfit: '#1E40AF', shirt: '#1D4ED8', lanyard: true
    },
    'Enes': {
        bg: '#1F2A3A', ring: '#60A5FA',
        skin: '#F2CEB2', skinShadow: '#D7AF90',
        hair: '#3B2C24', hairStyle: 'messy',
        outfit: '#2563EB', shirt: '#DBEAFE', traineePin: true
    },
    'Annen': {
        bg: '#2B2129', ring: '#F59E0B',
        skin: '#ECC4A6', skinShadow: '#CFA281',
        hair: '#5A443B', hairStyle: 'bun',
        outfit: '#9F1239', shirt: '#FDE68A', scarf: true
    },
    'Kemal Bey': {
        bg: '#1D2430', ring: '#9CA3AF',
        skin: '#DFB594', skinShadow: '#C29472',
        hair: '#9CA3AF', hairStyle: 'parted',
        outfit: '#334155', shirt: '#F8FAFC', tie: '#94A3B8', facial: 'moustache'
    },
    'Ramazan': {
        bg: '#182232', ring: '#38BDF8',
        skin: '#D5A27B', skinShadow: '#B6815B',
        hair: '#1B1D24', hairStyle: 'cap',
        outfit: '#1E3A8A', shirt: '#60A5FA', cap: true, facial: 'moustache'
    },
    'Hüseyin': {
        bg: '#29221E', ring: '#F59E0B',
        skin: '#DFB18D', skinShadow: '#C18E68',
        hair: '#2E211A', hairStyle: 'short',
        outfit: '#78350F', shirt: '#F5F5F4', apron: true, facial: 'beard'
    },
    'Mağaza': {
        bg: '#172554', ring: '#3B82F6',
        isLogo: true
    }
};

export function resolveMood(event, stats = {}) {
    if (!event) return 'neutral';
    if (event.id === 'ac_broke') return 'stressed';
    if (event.trigger) return 'urgent';
    if (event.category === 'AİLE') return 'warm';
    if (event.category === 'GÜVENLİK' || event.category === 'KAMPANYA') return 'alert';
    const anyDanger = Object.values(stats).some(v => v <= 20 || v >= 85);
    if (anyDanger) return 'stressed';
    if (event.category === 'BÖLGE') return 'alert';
    return 'neutral';
}

export function renderPortrait(canvas, characterName = 'Mağaza', mood = 'neutral') {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 160;
    canvas.width = size;
    canvas.height = size;
    ctx.clearRect(0, 0, size, size);

    const p = PROFILES[characterName] || PROFILES['Mağaza'];

    // Background disc fill (clean flat + subtle radial rim, no muddy noise)
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric studio arc behind portrait
    ctx.beginPath();
    ctx.arc(80, 92, 66, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fill();

    if (p.isLogo) {
        drawStoreEmblem(ctx, size);
        return;
    }

    // Back hair (for bob / bun)
    if (p.hairStyle === 'bob') {
        ctx.fillStyle = p.hair;
        roundRect(ctx, 42, 42, 76, 78, 32);
        ctx.fill();
    } else if (p.hairStyle === 'bun') {
        ctx.fillStyle = p.hair;
        ctx.beginPath();
        ctx.arc(80, 32, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(80, 62, 36, Math.PI, Math.PI * 2);
        ctx.fill();
    }

    // Shoulders & Outfit
    ctx.fillStyle = p.outfit;
    ctx.beginPath();
    ctx.moveTo(20, 162);
    ctx.quadraticCurveTo(26, 118, 56, 114);
    ctx.lineTo(104, 114);
    ctx.quadraticCurveTo(134, 118, 140, 162);
    ctx.closePath();
    ctx.fill();

    // Shirt collar / V-neck
    ctx.fillStyle = p.shirt;
    ctx.beginPath();
    ctx.moveTo(62, 114);
    ctx.lineTo(80, 138);
    ctx.lineTo(98, 114);
    ctx.closePath();
    ctx.fill();

    // Tie or Scarf or Apron
    if (p.tie) {
        ctx.fillStyle = p.tie;
        ctx.beginPath();
        ctx.moveTo(76, 126);
        ctx.lineTo(84, 126);
        ctx.lineTo(86, 162);
        ctx.lineTo(74, 162);
        ctx.closePath();
        ctx.fill();
    }
    if (p.scarf) {
        ctx.fillStyle = '#F59E0B';
        roundRect(ctx, 56, 112, 48, 14, 7);
        ctx.fill();
    }
    if (p.apron) {
        ctx.fillStyle = '#451A03';
        ctx.fillRect(56, 130, 48, 32);
        ctx.fillStyle = '#B45309';
        ctx.fillRect(58, 122, 6, 40);
        ctx.fillRect(96, 122, 6, 40);
    }
    if (p.lanyard) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(64, 115);
        ctx.lineTo(80, 145);
        ctx.lineTo(96, 115);
        ctx.stroke();
    }
    if (p.pocketBadge || p.traineePin) {
        ctx.fillStyle = '#F9FAFB';
        roundRect(ctx, 96, 134, 18, 11, 2);
        ctx.fill();
        ctx.fillStyle = p.traineePin ? '#F59E0B' : '#3B82F6';
        ctx.fillRect(99, 137, 12, 3);
    }

    // Neck + chin shadow
    ctx.fillStyle = p.skinShadow;
    roundRect(ctx, 68, 96, 24, 24, 8);
    ctx.fill();

    // Ears
    ctx.fillStyle = p.skinShadow;
    ctx.beginPath();
    ctx.arc(47, 74, 7, 0, Math.PI * 2);
    ctx.arc(113, 74, 7, 0, Math.PI * 2);
    ctx.fill();

    if (p.earpiece) {
        ctx.fillStyle = '#E5E7EB';
        ctx.beginPath();
        ctx.arc(113, 76, 3.5, 0, Math.PI * 2);
        ctx.fill();
    }

    // Head
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.moveTo(50, 58);
    ctx.quadraticCurveTo(50, 38, 80, 38);
    ctx.quadraticCurveTo(110, 38, 110, 58);
    ctx.lineTo(108, 84);
    ctx.quadraticCurveTo(106, 108, 80, 110);
    ctx.quadraticCurveTo(54, 108, 52, 84);
    ctx.closePath();
    ctx.fill();

    // Subtle cheek blush on warm mood
    if (mood === 'warm') {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
        ctx.beginPath();
        ctx.ellipse(61, 83, 7, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(99, 83, 7, 4, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // Facial hair (beard / moustache / stubble)
    if (p.facial === 'beard') {
        ctx.fillStyle = p.hair;
        ctx.beginPath();
        ctx.moveTo(52, 82);
        ctx.quadraticCurveTo(54, 111, 80, 112);
        ctx.quadraticCurveTo(106, 111, 108, 82);
        ctx.quadraticCurveTo(96, 93, 80, 91);
        ctx.quadraticCurveTo(64, 93, 52, 82);
        ctx.fill();
    } else if (p.facial === 'stubble') {
        ctx.fillStyle = 'rgba(17, 24, 39, 0.12)';
        ctx.beginPath();
        ctx.moveTo(53, 84);
        ctx.quadraticCurveTo(56, 109, 80, 110);
        ctx.quadraticCurveTo(104, 109, 107, 84);
        ctx.quadraticCurveTo(80, 96, 53, 84);
        ctx.fill();
    }

    // Eyes
    const eyeY = 71;
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(66, eyeY, 3.6, 0, Math.PI * 2);
    ctx.arc(94, eyeY, 3.6, 0, Math.PI * 2);
    ctx.fill();
    // Catchlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(67.2, eyeY - 1.2, 1.2, 0, Math.PI * 2);
    ctx.arc(95.2, eyeY - 1.2, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.strokeStyle = p.skinShadow;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(80, 72);
    ctx.lineTo(78, 83);
    ctx.lineTo(82, 84);
    ctx.stroke();

    // Eyebrows (expression-driven)
    ctx.strokeStyle = p.hairStyle === 'cap' ? '#111827' : p.hair;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'stressed' || mood === 'urgent') {
        ctx.moveTo(58, 63); ctx.lineTo(72, 60);
        ctx.moveTo(102, 63); ctx.lineTo(88, 60);
    } else if (mood === 'alert') {
        ctx.moveTo(58, 59); ctx.lineTo(72, 62.5);
        ctx.moveTo(102, 59); ctx.lineTo(88, 62.5);
    } else {
        ctx.moveTo(58, 61); ctx.quadraticCurveTo(65, 58, 72, 61);
        ctx.moveTo(88, 61); ctx.quadraticCurveTo(95, 58, 102, 61);
    }
    ctx.stroke();

    // Moustache
    if (p.facial === 'moustache') {
        ctx.fillStyle = p.hair;
        ctx.beginPath();
        ctx.moveTo(67, 89);
        ctx.quadraticCurveTo(80, 84, 93, 89);
        ctx.quadraticCurveTo(80, 93, 67, 89);
        ctx.fill();
    }

    // Mouth (expression-driven)
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (mood === 'warm') {
        ctx.moveTo(71, 93);
        ctx.quadraticCurveTo(80, 100, 89, 93);
    } else if (mood === 'stressed' || mood === 'urgent') {
        ctx.moveTo(72, 97);
        ctx.quadraticCurveTo(80, 92, 88, 97);
    } else if (mood === 'alert') {
        ctx.moveTo(73, 95);
        ctx.lineTo(87, 94);
    } else {
        ctx.moveTo(72, 94);
        ctx.quadraticCurveTo(80, 98, 88, 94);
    }
    ctx.stroke();

    // Glasses
    if (p.glasses === 'square') {
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.2;
        roundRect(ctx, 56, 65, 19, 13, 3);
        ctx.stroke();
        roundRect(ctx, 85, 65, 19, 13, 3);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(75, 70);
        ctx.lineTo(85, 70);
        ctx.stroke();
    } else if (p.glasses === 'round') {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(66, 71, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(94, 71, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(75, 71);
        ctx.lineTo(85, 71);
        ctx.stroke();
    }

    // Front Hair / Cap
    drawHairFront(ctx, p);

    // Contextual mood cue (sweat bead or phone ring)
    if (mood === 'stressed') {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(106, 52);
        ctx.quadraticCurveTo(112, 60, 106, 63);
        ctx.quadraticCurveTo(100, 60, 106, 52);
        ctx.fill();
    } else if (characterName === 'Annen') {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(124, 34, 8, -0.8, 0.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(124, 34, 14, -0.7, 0.7);
        ctx.stroke();
    }
}

function drawHairFront(ctx, p) {
    ctx.fillStyle = p.hair;
    if (p.hairStyle === 'cap') {
        ctx.fillStyle = '#1E3A8A';
        ctx.beginPath();
        ctx.arc(80, 56, 33, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#172554';
        roundRect(ctx, 48, 50, 66, 7, 3);
        ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(76, 38, 8, 5);
        return;
    }

    if (p.hairStyle === 'slick') {
        ctx.beginPath();
        ctx.moveTo(49, 60);
        ctx.quadraticCurveTo(48, 30, 82, 30);
        ctx.quadraticCurveTo(112, 32, 111, 60);
        ctx.quadraticCurveTo(96, 44, 78, 48);
        ctx.quadraticCurveTo(60, 45, 49, 60);
        ctx.fill();
    } else if (p.hairStyle === 'quiff') {
        ctx.beginPath();
        ctx.moveTo(49, 60);
        ctx.quadraticCurveTo(48, 25, 86, 26);
        ctx.quadraticCurveTo(116, 28, 110, 60);
        ctx.quadraticCurveTo(92, 42, 68, 46);
        ctx.quadraticCurveTo(56, 48, 49, 60);
        ctx.fill();
    } else if (p.hairStyle === 'curly') {
        [54, 66, 80, 94, 105].forEach((x, i) => {
            ctx.beginPath();
            ctx.arc(x, i % 2 === 0 ? 40 : 37, 13, 0, Math.PI * 2);
            ctx.fill();
        });
    } else if (p.hairStyle === 'messy') {
        ctx.beginPath();
        ctx.moveTo(48, 60);
        ctx.lineTo(54, 34);
        ctx.lineTo(68, 41);
        ctx.lineTo(80, 29);
        ctx.lineTo(94, 39);
        ctx.lineTo(106, 33);
        ctx.lineTo(112, 58);
        ctx.quadraticCurveTo(80, 46, 48, 60);
        ctx.fill();
    } else if (p.hairStyle === 'bob') {
        ctx.beginPath();
        ctx.moveTo(46, 62);
        ctx.quadraticCurveTo(50, 32, 82, 32);
        ctx.quadraticCurveTo(114, 32, 114, 62);
        ctx.quadraticCurveTo(94, 44, 62, 52);
        ctx.closePath();
        ctx.fill();
    } else if (p.hairStyle === 'bun') {
        ctx.beginPath();
        ctx.moveTo(49, 60);
        ctx.quadraticCurveTo(52, 34, 80, 34);
        ctx.quadraticCurveTo(108, 34, 111, 60);
        ctx.quadraticCurveTo(95, 45, 80, 49);
        ctx.quadraticCurveTo(65, 45, 49, 60);
        ctx.fill();
    } else if (p.hairStyle === 'parted') {
        ctx.beginPath();
        ctx.moveTo(49, 60);
        ctx.quadraticCurveTo(52, 34, 80, 35);
        ctx.quadraticCurveTo(108, 36, 111, 60);
        ctx.quadraticCurveTo(95, 45, 84, 47);
        ctx.quadraticCurveTo(66, 44, 49, 60);
        ctx.fill();
    } else {
        ctx.beginPath();
        ctx.moveTo(49, 59);
        ctx.quadraticCurveTo(50, 33, 80, 33);
        ctx.quadraticCurveTo(110, 33, 111, 59);
        ctx.quadraticCurveTo(90, 44, 49, 59);
        ctx.fill();
    }
}

function drawStoreEmblem(ctx, size) {
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(52, 112);
    ctx.lineTo(80, 44);
    ctx.lineTo(108, 112);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(64, 92);
    ctx.lineTo(96, 92);
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(size / 2, 44, 5, 0, Math.PI * 2);
    ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}
