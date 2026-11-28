import * as THREE from 'three';

// Isometric 3D Aura Store Diorama built with Three.js.
// Reacts live to store stats, seasonal campaigns, critical events,
// purchased upgrades, and option hover previews.

function makeAuraSignTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = '#F9FAFB';
    ctx.font = '800 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AURA', 128, 50);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createPersonMesh(shirtColor, pantsColor = 0x1E293B) {
    const group = new THREE.Group();
    const matPants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.7 });
    const matShirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.55 });
    const matHead = new THREE.MeshStandardMaterial({ color: 0xE7BC98, roughness: 0.65 });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.18), matPants);
    legs.position.y = 0.17;
    group.add(legs);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.2), matShirt);
    torso.position.y = 0.52;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), matHead);
    head.position.y = 0.83;
    group.add(head);

    return group;
}

function renderFallbackSchematic(containerEl) {
    containerEl.innerHTML = `
        <div class="store3d-fallback" aria-label="Aura Store izometrik görünümü">
            <div class="fallback-badge">AURA STORE · 3D SAHNE</div>
            <div class="fallback-grid">
                <span>Teşhir Alanı</span>
                <span>Kasa & POS</span>
                <span>Teknik Servis</span>
                <span>AVM Vitrini</span>
            </div>
        </div>
    `;
}

export function createStoreScene(containerEl) {
    if (!containerEl) {
        return { updateState() {}, triggerDecisionPulse() {}, setHoverStat() {}, dispose() {} };
    }

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (e) {
        renderFallbackSchematic(containerEl);
        return { updateState() {}, triggerDecisionPulse() {}, setHoverStat() {}, dispose() {} };
    }

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    containerEl.innerHTML = '';
    containerEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Orthographic isometric camera
    const frustum = 6.2;
    const camera = new THREE.OrthographicCamera(-frustum, frustum, frustum, -frustum, 0.1, 60);
    const baseCamPos = new THREE.Vector3(9.5, 8.6, 9.5);
    camera.position.copy(baseCamPos);
    camera.lookAt(0, 0.9, 0);

    // Lighting rig
    const ambient = new THREE.AmbientLight(0xB8C7E0, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xFFFFFF, 1.35);
    keyLight.position.set(7, 13, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    const d = 6.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60A5FA, 0.55);
    rimLight.position.set(-8, 5, -6);
    scene.add(rimLight);

    const moodLight = new THREE.PointLight(0x3B82F6, 1.4, 12);
    moodLight.position.set(0, 3.2, 0);
    scene.add(moodLight);

    const root = new THREE.Group();
    scene.add(root);

    // ------------------------------------------------------------------
    // Store Architecture (Cutaway Isometric Room)
    // ------------------------------------------------------------------
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x162033, roughness: 0.85 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.72 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x223047, roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({
        color: 0x3B82F6,
        emissive: 0x2563EB,
        emissiveIntensity: 0.9,
        roughness: 0.3
    });
    const oakMat = new THREE.MeshStandardMaterial({ color: 0x9C7248, roughness: 0.6 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x94A3B8, metalness: 0.55, roughness: 0.35 });
    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x60A5FA,
        transparent: true,
        opacity: 0.28,
        roughness: 0.15,
        depthWrite: false
    });

    // Base plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 7.2), slabMat);
    plinth.position.y = -0.18;
    plinth.receiveShadow = true;
    root.add(plinth);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 6.8), floorMat);
    floor.position.y = 0.03;
    floor.receiveShadow = true;
    root.add(floor);

    // Subtle floor tile grid lines
    const gridHelper = new THREE.GridHelper(6.8, 8, 0x2E3E5B, 0x26354E);
    gridHelper.position.y = 0.065;
    root.add(gridHelper);

    // Back-left wall (X = -3.45) & Back-right wall segments (Z = -3.45) with true doorway cutout
    const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.1, 7.0), wallMat);
    wallLeft.position.set(-3.45, 1.55, 0);
    wallLeft.receiveShadow = true;
    wallLeft.castShadow = true;
    root.add(wallLeft);

    // Cutout spans x: 1.36..2.84, y: 0..2.06 (starts cleanly at x = -3.33 beside wallLeft)
    const wallRightMain = new THREE.Mesh(new THREE.BoxGeometry(4.69, 3.1, 0.24), wallMat);
    wallRightMain.position.set(-0.985, 1.55, -3.45);
    wallRightMain.receiveShadow = true;
    wallRightMain.castShadow = true;
    root.add(wallRightMain);

    const wallRightEnd = new THREE.Mesh(new THREE.BoxGeometry(0.66, 3.1, 0.24), wallMat);
    wallRightEnd.position.set(3.17, 1.55, -3.45);
    wallRightEnd.receiveShadow = true;
    wallRightEnd.castShadow = true;
    root.add(wallRightEnd);

    const wallRightTransom = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.04, 0.24), wallMat);
    wallRightTransom.position.set(2.10, 2.58, -3.45);
    wallRightTransom.receiveShadow = true;
    wallRightTransom.castShadow = true;
    root.add(wallRightTransom);

    // Glowing Aura blue top trim seated cleanly atop walls without corner overlap
    const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 7.04), trimMat);
    trimLeft.position.set(-3.45, 3.15, 0);
    root.add(trimLeft);

    const trimRight = new THREE.Mesh(new THREE.BoxGeometry(6.83, 0.1, 0.28), trimMat);
    trimRight.position.set(0.105, 3.15, -3.45);
    root.add(trimRight);

    // AURA illuminated wall signage
    const signTex = makeAuraSignTexture();
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissive: 0x1D4ED8, emissiveIntensity: 0.3 });
    const signRight = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.68, 0.08), signMat);
    signRight.position.set(0.1, 2.35, -3.28);
    root.add(signRight);

    const signLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 1.8), signMat);
    signLeft.position.set(-3.28, 2.35, -1.2);
    root.add(signLeft);

    // Entrance glass doors seated cleanly inside the wall cutout (no coplanar overlap)
    const doorLeftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.00, 0.28), metalMat);
    doorLeftJamb.position.set(1.40, 1.06, -3.45);
    root.add(doorLeftJamb);
    const doorRightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.00, 0.28), metalMat);
    doorRightJamb.position.set(2.80, 1.06, -3.45);
    root.add(doorRightJamb);
    const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.28), metalMat);
    doorLintel.position.set(2.10, 2.02, -3.45);
    root.add(doorLintel);
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.92, 0.04), glassMat);
    doorGlass.position.set(2.10, 1.02, -3.45);
    root.add(doorGlass);
    const doorCenterMullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.92, 0.09), metalMat);
    doorCenterMullion.position.set(2.10, 1.02, -3.45);
    root.add(doorCenterMullion);

    // ------------------------------------------------------------------
    // Store Furniture: Demo Tables, Checkout Counter, Wall Shelves
    // ------------------------------------------------------------------
    // Checkout counter (back-left)
    const counterGroup = new THREE.Group();
    const counterBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 2.4), new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.5 }));
    counterBase.position.set(-2.35, 0.45, -1.3);
    counterBase.castShadow = true;
    counterBase.receiveShadow = true;
    counterGroup.add(counterBase);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 2.48), metalMat);
    counterTop.position.set(-2.35, 0.9, -1.3);
    counterGroup.add(counterTop);

    const posScreen = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.44), new THREE.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x0284C7, emissiveIntensity: 0.7 }));
    posScreen.position.set(-2.2, 1.12, -1.5);
    counterGroup.add(posScreen);
    root.add(counterGroup);

    // Two oak & aluminum demo tables in center
    const demoTables = [];
    [[0.4, -0.4], [0.5, 1.65]].forEach(([tx, tz]) => {
        const table = new THREE.Group();
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 1.0), oakMat);
        top.position.set(tx, 0.76, tz);
        top.castShadow = true;
        top.receiveShadow = true;
        table.add(top);

        [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), metalMat);
            leg.position.set(tx + lx, 0.38, tz + lz);
            leg.castShadow = true;
            table.add(leg);
        });

        // Demo devices (AuraPhones / AuraPads)
        [-0.55, 0, 0.55].forEach((dx) => {
            const phone = new THREE.Mesh(
                new THREE.BoxGeometry(0.2, 0.04, 0.34),
                new THREE.MeshStandardMaterial({ color: 0x0F172A, emissive: 0x3B82F6, emissiveIntensity: 0.45 })
            );
            phone.position.set(tx + dx, 0.83, tz);
            table.add(phone);
        });

        demoTables.push(table);
        root.add(table);
    });

    // Wall accessory display shelves (along back-right wall)
    const shelfRack = new THREE.Group();
    const rackBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.0, 0.14), new THREE.MeshStandardMaterial({ color: 0x162033, roughness: 0.6 }));
    rackBack.position.set(-1.35, 1.06, -3.26);
    shelfRack.add(rackBack);
    [0.55, 1.05, 1.55].forEach((sy, idx) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.32), metalMat);
        shelf.position.set(-1.35, sy, -3.12);
        shelfRack.add(shelf);
        for (let i = 0; i < 4; i++) {
            const boxColor = [0x3B82F6, 0x10B981, 0xF59E0B, 0xA78BFA][(idx + i) % 4];
            const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.18), new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.45 }));
            box.position.set(-2.0 + i * 0.43, sy + 0.15, -3.12);
            shelfRack.add(box);
        }
    });
    root.add(shelfRack);

    // ------------------------------------------------------------------
    // Physical Upgrade Props (toggled cleanly by state.upgrades)
    // ------------------------------------------------------------------
    const upgradeProps = {};

    // Coffee station (back-left near counter)
    const coffeeGroup = new THREE.Group();
    const coffeeDesk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.82, 0.8), oakMat);
    coffeeDesk.position.set(-2.45, 0.44, 1.5);
    coffeeGroup.add(coffeeDesk);
    const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0xCBD5E1, metalness: 0.7, roughness: 0.25 }));
    espresso.position.set(-2.45, 1.05, 1.5);
    coffeeGroup.add(espresso);
    coffeeGroup.visible = false;
    root.add(coffeeGroup);
    upgradeProps.coffee_machine = coffeeGroup;

    // Charging station pads on demo tables
    const chargeGroup = new THREE.Group();
    [[0.4, -0.4], [0.5, 1.65]].forEach(([tx, tz]) => {
        const pad = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.18, 0.03, 16),
            new THREE.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x0EA5E9, emissiveIntensity: 0.9 })
        );
        pad.position.set(tx, 0.82, tz + 0.25);
        chargeGroup.add(pad);
    });
    chargeGroup.visible = false;
    root.add(chargeGroup);
    upgradeProps.charging_station = chargeGroup;

    // Security iCams on upper walls
    const camGroup = new THREE.Group();
    [[-3.22, 2.85, 2.1], [2.8, 2.85, -3.22]].forEach(([cx, cy, cz]) => {
        const cam = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshStandardMaterial({ color: 0xF8FAFC }));
        cam.position.set(cx, cy, cz);
        camGroup.add(cam);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x38BDF8, emissiveIntensity: 1.5 }));
        led.position.set(cx + 0.08, cy - 0.04, cz + 0.08);
        camGroup.add(led);
    });
    camGroup.visible = false;
    root.add(camGroup);
    upgradeProps.security_cams = camGroup;

    // Heavy duty AC unit on wall
    const acGroup = new THREE.Group();
    const acBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.36), new THREE.MeshStandardMaterial({ color: 0xE2E8F0, roughness: 0.35 }));
    acBox.position.set(2.0, 2.65, -3.18);
    acGroup.add(acBox);
    const acVent = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.1), new THREE.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x0284C7, emissiveIntensity: 0.8 }));
    acVent.position.set(2.0, 2.48, -3.06);
    acGroup.add(acVent);
    acGroup.visible = false;
    root.add(acGroup);
    upgradeProps.heavy_duty_ac = acGroup;

    // Smart lighting suspended rails
    const lightBarGroup = new THREE.Group();
    [-0.4, 1.6].forEach((lz) => {
        const bar = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 0.06, 0.12),
            new THREE.MeshStandardMaterial({ color: 0xF8FAFC, emissive: 0x93C5FD, emissiveIntensity: 1.1 })
        );
        bar.position.set(0.5, 2.95, lz);
        lightBarGroup.add(bar);
    });
    lightBarGroup.visible = false;
    root.add(lightBarGroup);
    upgradeProps.smart_lighting = lightBarGroup;

    // VR Experience corner booth (front-right corner)
    const vrGroup = new THREE.Group();
    const vrPad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.72, 0.06, 24),
        new THREE.MeshStandardMaterial({ color: 0x1E3A8A, emissive: 0x3B82F6, emissiveIntensity: 0.55 })
    );
    vrPad.position.set(2.35, 0.08, 1.9);
    vrGroup.add(vrPad);
    const vrStand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.0, 10), metalMat);
    vrStand.position.set(2.35, 0.58, 1.9);
    vrGroup.add(vrStand);
    const vrHeadset = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), new THREE.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x2563EB, emissiveIntensity: 0.6 }));
    vrHeadset.position.set(2.35, 1.14, 1.9);
    vrGroup.add(vrHeadset);
    vrGroup.visible = false;
    root.add(vrGroup);
    upgradeProps.vr_experience = vrGroup;

    // Ergonomic chairs behind checkout counter
    const chairGroup = new THREE.Group();
    [-1.8, -0.9].forEach((cz) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        seat.position.set(-1.35, 0.52, cz);
        chairGroup.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.42), new THREE.MeshStandardMaterial({ color: 0x3B82F6 }));
        back.position.set(-1.16, 0.8, cz);
        chairGroup.add(back);
    });
    chairGroup.visible = false;
    root.add(chairGroup);
    upgradeProps.ergonomic_chairs = chairGroup;

    // ------------------------------------------------------------------
    // Live Staff & Customer Actors
    // ------------------------------------------------------------------
    const staffActor1 = createPersonMesh(0x2563EB, 0x0F172A);
    staffActor1.position.set(-1.35, 0.06, -1.2);
    root.add(staffActor1);

    const staffActor2 = createPersonMesh(0x0F766E, 0x1E293B);
    staffActor2.position.set(0.4, 0.06, 0.55);
    root.add(staffActor2);

    const customerPalette = [0xF59E0B, 0xEC4899, 0x10B981, 0xA78BFA, 0xF97316, 0x38BDF8, 0xE11D48, 0x84CC16];
    const customerSlots = customerPalette.map((col, idx) => {
        const actor = createPersonMesh(col, 0x1F2937);
        const angle = idx * 0.9;
        actor.userData = {
            baseX: Math.cos(angle) * 1.4 + 0.6,
            baseZ: Math.sin(angle) * 1.6 + 0.4,
            phase: idx * 1.15,
            radius: 0.45 + (idx % 3) * 0.25
        };
        actor.position.set(actor.userData.baseX, 0.06, actor.userData.baseZ);
        root.add(actor);
        return actor;
    });

    // ------------------------------------------------------------------
    // Dynamic State & Animation Loop
    // ------------------------------------------------------------------
    const state = {
        stats: { staff: 55, customer: 55, hq: 50, finance: 50 },
        activeCampaign: null,
        eventId: null,
        upgrades: new Set(),
        hoverStat: null,
        targetMoodColor: new THREE.Color(0x3B82F6),
        targetMoodIntensity: 1.35,
        targetAmbientColor: new THREE.Color(0xB8C7E0),
        pulseAmount: 0,
        dragYaw: 0,
        isDragging: false,
        lastPointerX: 0
    };

    const dom = renderer.domElement;
    dom.style.width = '100%';
    dom.style.height = '100%';
    dom.style.display = 'block';
    dom.style.cursor = 'grab';

    const onPointerDown = (e) => {
        state.isDragging = true;
        state.lastPointerX = e.clientX;
        dom.style.cursor = 'grabbing';
    };
    const onPointerMove = (e) => {
        if (!state.isDragging) return;
        const dx = e.clientX - state.lastPointerX;
        state.lastPointerX = e.clientX;
        state.dragYaw = Math.max(-0.34, Math.min(0.34, state.dragYaw + dx * 0.006));
    };
    const onPointerUp = () => {
        state.isDragging = false;
        dom.style.cursor = 'grab';
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    function resize() {
        const w = containerEl.clientWidth || 400;
        const h = containerEl.clientHeight || 260;
        const aspect = w / Math.max(1, h);
        const f = aspect > 1.35 ? 4.35 : aspect < 1.0 ? 5.8 : 5.1;
        camera.left = -f * aspect;
        camera.right = f * aspect;
        camera.top = f;
        camera.bottom = -f;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(containerEl);

    function refreshAtmosphere() {
        const { stats, activeCampaign, eventId, hoverStat, upgrades } = state;

        // Upgrade visibility
        Object.entries(upgradeProps).forEach(([id, group]) => {
            group.visible = upgrades.has(id);
        });

        // Customer density from stats.customer (2 to 8 shoppers; 0 during night_robbery, 1 during blackout)
        let desiredCount = Math.max(2, Math.min(8, Math.round(2 + (stats.customer / 100) * 6)));
        if (eventId === 'night_robbery') desiredCount = 0;
        else if (eventId === 'mall_blackout') desiredCount = 1;
        customerSlots.forEach((actor, idx) => {
            actor.visible = idx < desiredCount;
        });

        const anyDanger = Object.values(stats).some(v => v <= 20 || v >= 85);

        if (eventId === 'mall_blackout') {
            state.targetMoodColor.setHex(0x1D4ED8);
            state.targetMoodIntensity = 0.7;
            state.targetAmbientColor.setHex(0x3B4966);
        } else if (eventId === 'night_robbery') {
            state.targetMoodColor.setHex(0xEF4444);
            state.targetMoodIntensity = 1.85;
            state.targetAmbientColor.setHex(0x475569);
        } else if (eventId === 'ac_broke') {
            state.targetMoodColor.setHex(0xF97316);
            state.targetMoodIntensity = 2.0;
            state.targetAmbientColor.setHex(0xFCD9B6);
        } else if (anyDanger || eventId === 'night_robbery') {
            state.targetMoodColor.setHex(0xEF4444);
            state.targetMoodIntensity = 1.9;
            state.targetAmbientColor.setHex(0xD8B4B4);
        } else if (activeCampaign === 'black_friday') {
            state.targetMoodColor.setHex(0xF59E0B);
            state.targetMoodIntensity = 1.8;
            state.targetAmbientColor.setHex(0xE2D5B5);
        } else if (activeCampaign === 'new_year') {
            state.targetMoodColor.setHex(0xA78BFA);
            state.targetMoodIntensity = 1.7;
            state.targetAmbientColor.setHex(0xD9D4F5);
        } else if (activeCampaign === 'audit') {
            state.targetMoodColor.setHex(0xF8FAFC);
            state.targetMoodIntensity = 2.0;
            state.targetAmbientColor.setHex(0xE2E8F0);
        } else if (hoverStat === 'staff') {
            state.targetMoodColor.setHex(0x38BDF8);
            state.targetMoodIntensity = 1.75;
            state.targetAmbientColor.setHex(0xC2D7EE);
        } else if (hoverStat === 'customer') {
            state.targetMoodColor.setHex(0xF59E0B);
            state.targetMoodIntensity = 1.75;
            state.targetAmbientColor.setHex(0xDCE2EE);
        } else if (hoverStat === 'hq') {
            state.targetMoodColor.setHex(0xA78BFA);
            state.targetMoodIntensity = 1.75;
            state.targetAmbientColor.setHex(0xCBD5E1);
        } else if (hoverStat === 'finance') {
            state.targetMoodColor.setHex(0x10B981);
            state.targetMoodIntensity = 1.75;
            state.targetAmbientColor.setHex(0xC6E0D6);
        } else {
            state.targetMoodColor.setHex(0x3B82F6);
            state.targetMoodIntensity = 1.35;
            state.targetAmbientColor.setHex(0xB8C7E0);
        }
    }

    let rafId = 0;
    const clock = new THREE.Clock();

    function animate() {
        rafId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;

        // Smooth atmospheric color interpolation
        moodLight.color.lerp(state.targetMoodColor, 0.08);
        moodLight.intensity += (state.targetMoodIntensity - moodLight.intensity) * 0.08;
        ambient.color.lerp(state.targetAmbientColor, 0.08);
        trimMat.emissive.lerp(state.targetMoodColor, 0.08);
        trimMat.color.lerp(state.targetMoodColor, 0.08);

        // Ease drag yaw back toward slight idle float
        if (!state.isDragging) {
            state.dragYaw *= 0.94;
        }
        const hoverShift = state.hoverStat === 'staff' ? -0.1 : state.hoverStat === 'customer' ? 0.1 : 0;
        const idleYaw = reducedMotion ? 0 : Math.sin(t * 0.45) * 0.045;
        root.rotation.y += (state.dragYaw + idleYaw + hoverShift - root.rotation.y) * 0.09;

        // Decision spring bounce
        if (state.pulseAmount > 0.001) {
            state.pulseAmount *= 0.86;
            root.position.y = Math.sin(t * 28) * state.pulseAmount * 0.08;
        } else {
            root.position.y = 0;
        }

        // Animate actors
        if (!reducedMotion) {
            const staffSpeed = 0.6 + (state.stats.staff / 100) * 1.1;
            staffActor1.position.z = -1.2 + Math.sin(t * staffSpeed) * 0.45;
            staffActor2.position.x = 0.4 + Math.cos(t * staffSpeed * 0.8) * 0.55;

            customerSlots.forEach((actor) => {
                if (!actor.visible) return;
                const { baseX, baseZ, phase, radius } = actor.userData;
                const speed = state.activeCampaign === 'black_friday' ? 1.35 : 0.75;
                actor.position.x = baseX + Math.cos(t * speed + phase) * radius;
                actor.position.z = baseZ + Math.sin(t * speed * 0.8 + phase) * radius;
                actor.position.y = 0.06 + Math.abs(Math.sin(t * 4 + phase)) * 0.03;
            });
        }

        renderer.render(scene, camera);
    }

    refreshAtmosphere();
    animate();

    return {
        updateState({ stats, activeCampaign, eventId, upgrades } = {}) {
            if (stats) state.stats = { ...stats };
            if (activeCampaign !== undefined) state.activeCampaign = activeCampaign;
            if (eventId !== undefined) state.eventId = eventId;
            if (upgrades) state.upgrades = new Set(upgrades);
            refreshAtmosphere();
        },
        setHoverStat(statKey) {
            state.hoverStat = statKey || null;
            refreshAtmosphere();
        },
        triggerDecisionPulse(positive = true) {
            state.pulseAmount = positive ? 0.9 : 1.35;
        },
        dispose() {
            cancelAnimationFrame(rafId);
            ro.disconnect();
            dom.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            renderer.dispose();
        }
    };
}
