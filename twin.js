/* =========================================================
   Afterlife Intelligence — Digital Twin (Three.js + GSAP ScrollTrigger)
   8S11P 18650 pack · BMS atop · steel slab · inverter · powder-coated enclosure
   Units: 1 unit ≈ 1 cm
   ========================================================= */
window.AfterlifeTwin = (function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------- canvas texture helpers ---------- */
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
  }
  function noiseTex(size, amp) {
    const t = canvasTex(size, size, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 128 + (Math.random() - .5) * amp;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
    t.encoding = THREE.LinearEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  function pcbTex(base, label, sub) {
    return canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3;
      for (let i = 0; i < 26; i++) {
        g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y);
        for (let k = 0; k < 3; k++) { Math.random() > .5 ? x += (Math.random() - .5) * 220 : y += (Math.random() - .5) * 140; g.lineTo(x, y); }
        g.stroke();
      }
      g.fillStyle = 'rgba(220,190,90,.7)';
      for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 4, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '600 34px "JetBrains Mono", monospace'; g.fillText(label, 24, h - 54);
      if (sub) { g.font = '22px "JetBrains Mono", monospace'; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(sub, 24, h - 22); }
    });
  }
  function textPlate(w, h, bg, lines) {
    return canvasTex(w, h, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      lines.forEach(l => { g.fillStyle = l.c || '#fff'; g.font = l.f; g.textAlign = l.a || 'left'; g.fillText(l.t, l.x, l.y); });
    });
  }

  /* ---------- geometry helpers ---------- */
  function rbox(w, h, d, r) {
    const b = Math.min(0.06, d / 4);
    const iw = w - 2 * b, ih = h - 2 * b, rr = Math.min(r, iw / 2, ih / 2);
    const s = new THREE.Shape(), x = -iw / 2, y = -ih / 2;
    s.moveTo(x + rr, y); s.lineTo(x + iw - rr, y); s.quadraticCurveTo(x + iw, y, x + iw, y + rr);
    s.lineTo(x + iw, y + ih - rr); s.quadraticCurveTo(x + iw, y + ih, x + iw - rr, y + ih);
    s.lineTo(x + rr, y + ih); s.quadraticCurveTo(x, y + ih, x, y + ih - rr);
    s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -(d - 2 * b) / 2); g.computeVertexNormals(); return g;
  }
  function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m); return m;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, s = 24) => new THREE.CylinderGeometry(rt, rb, h, s);

  function init() {
    const canvas = document.getElementById('twinCanvas');
    const pinEl = canvas.parentElement;
    const labelsEl = document.getElementById('twinLabels');
    const isMobile = () => window.innerWidth < 760;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 600);

    /* ---------- studio environment (generated) ---------- */
    (function buildEnv() {
      const pm = new THREE.PMREMGenerator(renderer);
      const env = new THREE.Scene();
      const sg = new THREE.SphereGeometry(60, 32, 16);
      const cols = []; const p = sg.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = (p.getY(i) / 60 + 1) / 2; const v = 0.03 + t * t * .35; cols.push(v, v, v * 1.05); }
      sg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      env.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
      const panel = (w, h, col, pos, look) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); m.position.copy(pos); m.lookAt(look); env.add(m); };
      panel(40, 20, new THREE.Color(5, 5, 5), V(0, 45, 10), V(0, 0, 0));
      panel(20, 30, new THREE.Color(4, 2.2, 1.1), V(-45, 10, 20), V(0, 0, 0));
      panel(20, 30, new THREE.Color(1.2, 1.8, 3.2), V(45, 12, -15), V(0, 0, 0));
      panel(60, 6, new THREE.Color(2, 2, 2), V(0, 8, -50), V(0, 0, 0));
      scene.environment = pm.fromScene(env, 0.035).texture;
    })();

    /* ---------- lights ---------- */
    scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1410, 0.45));
    const key = new THREE.DirectionalLight(0xfff1e0, 2.1);
    key.position.set(30, 55, 35); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 160 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff7a33, 1.2); rim.position.set(-40, 20, -40); scene.add(rim);
    const fill = new THREE.DirectionalLight(0x7fa8ff, 0.5); fill.position.set(-30, 10, 40); scene.add(fill);

    /* ---------- ground ---------- */
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.45 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const grid = new THREE.PolarGridHelper(60, 24, 8, 96, 0x2a2b30, 0x1c1d21);
    grid.position.y = 0.01; grid.material.transparent = true; grid.material.opacity = 0.6; scene.add(grid);

    /* ---------- materials ---------- */
    const speck = noiseTex(256, 70); speck.repeat.set(6, 6);
    const M = {
      powder: new THREE.MeshStandardMaterial({ color: 0xe9e7e1, roughness: 0.62, metalness: 0.2, bumpMap: speck, bumpScale: 0.015, envMapIntensity: 0.9 }),
      powderDark: new THREE.MeshStandardMaterial({ color: 0x1f2024, roughness: 0.55, metalness: 0.3, bumpMap: speck, bumpScale: 0.01 }),
      steel: new THREE.MeshStandardMaterial({ color: 0xc3c8cf, roughness: 0.28, metalness: 1 }),
      nickel: new THREE.MeshStandardMaterial({ color: 0xd8dbe0, roughness: 0.22, metalness: 1 }),
      black: new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.6, metalness: 0.1 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.85 }),
      white: new THREE.MeshStandardMaterial({ color: 0xf8f8f5, roughness: 0.35, metalness: 0.0 }),
      slot: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 }),
      red: new THREE.MeshStandardMaterial({ color: 0xd4232b, roughness: 0.4, emissive: 0x5a0005, emissiveIntensity: 0.6 }),
      alu: new THREE.MeshStandardMaterial({ color: 0xaeb3ba, roughness: 0.35, metalness: 0.9 }),
      graphite: new THREE.MeshStandardMaterial({ color: 0x2a2c31, roughness: 0.42, metalness: 0.6 }),
      copper: new THREE.MeshStandardMaterial({ color: 0xc97b3f, roughness: 0.3, metalness: 1 }),
    };

    /* ---------- dimensions ---------- */
    const W = 35, H = 12, D = 18, t = 0.35;
    const root = new THREE.Group(); root.position.y = 0.4; scene.add(root);
    const parts = {}; // name -> {obj, base:Vector3, off:Vector3, delay}
    const addPart = (name, obj, off, delay) => { parts[name] = { obj, base: obj.position.clone(), off, delay }; };

    // feet
    [[-15, -7.5], [15, -7.5], [-15, 7.5], [15, 7.5]].forEach(([x, z]) => mesh(cyl(0.7, 0.8, 0.4), M.rubber, x, -0.2, z, root));

    /* ---------- enclosure ---------- */
    const base = mesh(box(W, t, D), M.powder, 0, t / 2, 0, root);

    const lid = new THREE.Group(); lid.position.set(0, H + t / 2, 0); root.add(lid);
    mesh(box(W + 0.3, t, D + 0.3), M.powder, 0, 0, 0, lid);
    const handle = mesh(new THREE.TorusGeometry(3.6, 0.32, 14, 40, Math.PI), M.powderDark, 0, t / 2, 0, lid);
    handle.scale.y = 0.55;
    [-3.6, 3.6].forEach(x => mesh(cyl(0.6, 0.7, 0.3), M.powderDark, x, t / 2 + 0.1, 0, lid));
    addPart('lid', lid, V(0, 14, 0), 0);

    // front panel
    const front = new THREE.Group(); front.position.set(0, H / 2, D / 2 - t / 2); root.add(front);
    mesh(rbox(W, H, t, 0.25), M.powder, 0, 0, 0, front);
    const fz = t / 2;
    // 2-gang receptacle (BS1363 / Type G)
    const recep = new THREE.Group(); recep.position.set(9.6, 0.6, fz + 0.16); front.add(recep);
    mesh(rbox(8.6, 4.4, 0.32, 0.35), M.white, 0, 0, 0, recep);
    [-2.15, 2.15].forEach(sx => {
      mesh(box(0.32, 0.82, 0.06), M.slot, sx, 0.75, 0.17, recep);
      mesh(box(0.82, 0.32, 0.06), M.slot, sx - 0.62, -0.55, 0.17, recep);
      mesh(box(0.82, 0.32, 0.06), M.slot, sx + 0.62, -0.55, 0.17, recep);
      mesh(rbox(0.62, 0.95, 0.22, 0.08), M.white, sx + 1.35, 1.2, 0.2, recep);
      mesh(box(0.18, 0.18, 0.05), M.red, sx + 1.35, 1.48, 0.33, recep);
    });
    // status display + main switch + brand plate
    const lcdTex = textPlate(512, 256, '#06140f', [
      { t: '29.6 V', x: 30, y: 110, f: '600 84px "JetBrains Mono", monospace', c: '#2ee68a' },
      { t: 'SOC 87%  ·  OUT 240V~', x: 32, y: 180, f: '30px "JetBrains Mono", monospace', c: '#8af5c0' },
      { t: '● BMS OK   ● RS485', x: 32, y: 225, f: '24px "JetBrains Mono", monospace', c: '#4c8dff' }]);
    const lcd = new THREE.Group(); lcd.position.set(-11.2, 2.1, fz + 0.1); front.add(lcd);
    mesh(rbox(5.8, 3.1, 0.2, 0.2), M.black, 0, 0, 0, lcd);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.5), new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false })); scr.position.z = 0.11; lcd.add(scr);
    const sw = new THREE.Group(); sw.position.set(-11.2, -2.2, fz + 0.1); front.add(sw);
    mesh(rbox(2.2, 1.5, 0.2, 0.2), M.black, 0, 0, 0, sw);
    const rock = mesh(box(1.6, 0.9, 0.4), M.red, 0, 0, 0.15, sw); rock.rotation.x = 0.18;
    const brandTex = textPlate(1024, 160, '#0a0a0b', [
      { t: 'AFTERLIFE', x: 40, y: 104, f: '700 76px "Space Grotesk", sans-serif', c: '#ffffff' },
      { t: '8S11P · 29.6 V · 2nd-LIFE Li-ion', x: 480, y: 98, f: '34px "JetBrains Mono", monospace', c: '#ffb22e' }]);
    const brand = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.875), new THREE.MeshStandardMaterial({ map: brandTex, roughness: 0.4 }));
    brand.position.set(-1.6, 4.2, fz + 0.02); front.add(brand);
    addPart('front', front, V(0, 0, 12), 0.1);

    // back panel
    const back = new THREE.Group(); back.position.set(0, H / 2, -(D / 2 - t / 2)); root.add(back);
    mesh(rbox(W, H, t, 0.25), M.powder, 0, 0, 0, back);
    addPart('back', back, V(0, 0, -12), 0.1);

    // right panel (vents)
    const right = new THREE.Group(); right.position.set(W / 2 - t / 2, H / 2, 0); root.add(right);
    mesh(box(t, H, D - 2 * t), M.powder, 0, 0, 0, right);
    const vents = new THREE.Group(); right.add(vents);
    for (let r = 0; r < 9; r++) {
      const y = -3.6 + r * 0.9;
      [-3.4, 3.4].forEach(z => {
        mesh(box(0.04, 0.36, 5.4), M.slot, t / 2 + 0.01, y, z, vents);
        const lip = mesh(box(0.55, 0.07, 5.6), M.powder, t / 2 + 0.2, y + 0.24, z, vents); lip.rotation.z = -0.55;
      });
    }
    addPart('right', right, V(14, 0, 0), 0.15);

    // left panel (AC input)
    const left = new THREE.Group(); left.position.set(-(W / 2 - t / 2), H / 2, 0); root.add(left);
    mesh(box(t, H, D - 2 * t), M.powder, 0, 0, 0, left);
    const gland = new THREE.Group(); gland.position.set(-t / 2, -2.6, 3.6); left.add(gland);
    const g1 = mesh(cyl(1.0, 1.0, 0.35, 6), M.alu, -0.17, 0, 0, gland); g1.rotation.z = Math.PI / 2;
    const g2 = mesh(cyl(0.75, 0.85, 1.0, 28), M.rubber, -0.85, 0, 0, gland); g2.rotation.z = Math.PI / 2;
    const g3 = mesh(cyl(0.45, 0.75, 0.45, 28), M.rubber, -1.55, 0, 0, gland); g3.rotation.z = Math.PI / 2;
    const cordCurve = new THREE.CatmullRomCurve3([V(-1.6, -2.6, 3.6), V(-4, -2.9, 3.8), V(-6, -4.6, 4.8), V(-7.2, -6.15, 6.4), V(-9.5, -6.2, 9), V(-13, -6.2, 10.2)]);
    mesh(new THREE.TubeGeometry(cordCurve, 80, 0.36, 14), M.rubber, 0, 0, 0, left);
    const plug = new THREE.Group(); plug.position.set(-14.1, -5.8, 10.4); left.add(plug);
    mesh(rbox(2.2, 1.6, 2.6, 0.3), M.black, 0, 0, 0, plug).rotation.y = 0.35;
    const brk = new THREE.Group(); brk.position.set(-t / 2 - 0.5, 2.3, 3.6); left.add(brk);
    mesh(box(1.0, 2.6, 1.3), M.white, 0, 0, 0, brk);
    mesh(box(0.5, 0.7, 0.4), M.black, -0.6, 0.2, 0, brk);
    const inTex = textPlate(512, 192, '#0a0a0b', [
      { t: 'AC IN', x: 30, y: 90, f: '700 72px "Space Grotesk", sans-serif', c: '#fff' },
      { t: '230–240V~ 50Hz · 10A', x: 30, y: 150, f: '30px "JetBrains Mono", monospace', c: '#ffb22e' }]);
    const inPlate = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.7), new THREE.MeshStandardMaterial({ map: inTex, roughness: 0.4 }));
    inPlate.rotation.y = -Math.PI / 2; inPlate.position.set(-t / 2 - 0.02, 2.4, -2.2); left.add(inPlate);
    addPart('left', left, V(-14, 0, 0), 0.15);

    /* ---------- battery pack 8S11P ---------- */
    const pack = new THREE.Group(); pack.position.set(-6.6, t, 0); root.add(pack);
    const PITCH = 1.86, R = 0.9, CH = 6.5, NX = 11, NZ = 8;
    const cx = i => (i - (NX - 1) / 2) * PITCH, cz = j => (j - (NZ - 1) / 2) * PITCH;
    mesh(box(NX * PITCH + 0.6, 0.5, NZ * PITCH + 0.6), M.black, 0, 0.25, 0, pack);
    // end plates
    [-1, 1].forEach(s => mesh(box(0.3, 5.5, NZ * PITCH + 0.6), M.black, s * (NX * PITCH / 2 + 0.15), 3.1, 0, pack));

    const cellGeo = cyl(R, R, CH, 28);
    const cellMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.1, envMapIntensity: 0.6 });
    const cells = new THREE.InstancedMesh(cellGeo, cellMat, NX * NZ);
    cells.castShadow = cells.receiveShadow = true;
    const caps = new THREE.InstancedMesh(cyl(0.62, 0.62, 0.14, 20), M.nickel, NX * NZ);
    const dummy = new THREE.Object3D(); const col = new THREE.Color();
    const FOCUS = { i: 1, j: 7 }; let n = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const focus = i === FOCUS.i && j === FOCUS.j;
      dummy.position.set(cx(i), 0.5 + CH / 2, cz(j)); dummy.scale.setScalar(focus ? 0.0001 : 1); dummy.updateMatrix();
      cells.setMatrixAt(n, dummy.matrix);
      col.setHSL(0.41 + (Math.random() - .5) * 0.025, 0.85, 0.16 + Math.random() * 0.05); cells.setColorAt(n, col);
      dummy.position.y = 0.5 + CH + 0.07; dummy.scale.setScalar(1); dummy.updateMatrix(); caps.setMatrixAt(n, dummy.matrix);
      n++;
    }
    pack.add(cells, caps);
    // nickel strips (one per series bank)
    for (let j = 0; j < NZ; j++) mesh(box(NX * PITCH - 0.4, 0.06, 0.9), M.nickel, 0, 0.5 + CH + 0.17, cz(j), pack);
    // series links + main terminals
    mesh(box(0.5, 0.08, NZ * PITCH - 1), M.copper, -NX * PITCH / 2 + 0.2, 0.5 + CH + 0.2, 0, pack);
    mesh(cyl(0.35, 0.35, 0.8), M.red, cx(10) + 0.6, 0.5 + CH + 0.3, cz(7) + 0.5, pack);
    mesh(cyl(0.35, 0.35, 0.8), M.black, cx(10) + 0.6, 0.5 + CH + 0.3, cz(0) - 0.5, pack);

    // focus cell
    const focusMat = new THREE.MeshStandardMaterial({ color: 0x18a65e, roughness: 0.45, metalness: 0.1, envMapIntensity: 0.4, emissive: 0x16c46a, emissiveIntensity: 0 });
    const focusCell = mesh(cellGeo, focusMat, cx(FOCUS.i), 0.5 + CH / 2, cz(FOCUS.j), pack);
    const scanMat = new THREE.MeshBasicMaterial({ color: 0xffb22e, transparent: true, opacity: 0, toneMapped: false });
    const scan = mesh(new THREE.TorusGeometry(1.08, 0.05, 8, 48), scanMat, cx(FOCUS.i), 3, cz(FOCUS.j), pack);
    scan.rotation.x = Math.PI / 2; scan.castShadow = false;
    const focusLight = new THREE.PointLight(0x2ee68a, 0, 12); focusLight.position.set(cx(FOCUS.i), 8, cz(FOCUS.j) + 1); pack.add(focusLight);
    addPart('pack', pack, V(0, 0, 0), 0);

    /* ---------- BMS atop ---------- */
    const TOP = 0.5 + CH;
    const bms = new THREE.Group(); bms.position.set(-3.0, TOP + 0.75, -3.4); pack.add(bms);
    const bmsTop = pcbTex('#0b5e3c', 'AFTERLIFE BMS · 8S · 100A', 'RS485 · NTC · BAL');
    const pcbSide = new THREE.MeshStandardMaterial({ color: 0x0b5e3c, roughness: 0.5 });
    mesh(box(11, 0.16, 5.6), [pcbSide, pcbSide, new THREE.MeshStandardMaterial({ map: bmsTop, roughness: 0.45 }), pcbSide, pcbSide, pcbSide], 0, 0, 0, bms);
    const sink = mesh(box(9.2, 0.7, 1.3), M.alu, 0, 0.43, -1.9, bms);
    for (let k = 0; k < 10; k++) mesh(box(0.5, 0.12, 0.7), M.black, -3.6 + k * 0.8, 0.14, 0.4, bms);
    mesh(box(1.2, 0.12, 1.2), M.black, 3.6, 0.14, 1.6, bms);
    mesh(box(2.6, 0.55, 0.7), M.white, -2.6, 0.36, 2.3, bms);
    const uart = mesh(box(1.1, 0.5, 0.7), M.white, -4.6, 0.33, 2.3, bms);
    [-4.6, -2.6, 0.2].forEach(x => mesh(cyl(0.12, 0.12, 0.7, 8), M.alu, x, -0.42, -2.2, bms));
    [-4.6, 4.6].forEach(x => [-2.2, 2.2].forEach(z => mesh(cyl(0.12, 0.12, 0.7, 8), M.alu, x, -0.42, z, bms)));
    // balance leads
    const leadCols = [0x111111, 0xd4232b, 0xd4232b, 0xd4232b, 0xd4232b, 0xd4232b, 0xd4232b, 0xd4232b, 0xd4232b];
    leadCols.forEach((c, k) => {
      const zEnd = cz(Math.min(k, 7)) + (k === 8 ? 0.5 : 0);
      const curve = new THREE.CatmullRomCurve3([V(-4.0 + k * 0.17, TOP + 1.0, -1.0), V(-6.6 - k * 0.2, TOP + 1.2, -1.5 + k * 0.2), V(-9.4, TOP + 0.4, zEnd)]);
      mesh(new THREE.TubeGeometry(curve, 24, 0.05, 6), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }), 0, 0, 0, pack).castShadow = false;
    });
    addPart('bms', bms, V(0, 4.5, 0), 0.35);

    /* ---------- telemetry boards ---------- */
    function board(name, x, w, d, color, label, sub, extras) {
      const g = new THREE.Group(); g.position.set(x, TOP + 0.7, 3.6); pack.add(g);
      const side = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
      mesh(box(w, 0.16, d), [side, side, new THREE.MeshStandardMaterial({ map: pcbTex('#' + new THREE.Color(color).getHexString(), label, sub), roughness: 0.45 }), side, side, side], 0, 0, 0, g);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => mesh(cyl(0.08, 0.08, 0.6, 6), M.alu, a * (w / 2 - 0.3), -0.35, b * (d / 2 - 0.3), g));
      extras(g, w, d);
      addPart(name, g, V(0, 4.5, 0), 0.4);
      return g;
    }
    const term = (g, x, z, n2, c = 0x1d8f4e) => { for (let k = 0; k < n2; k++) mesh(box(0.5, 0.55, 0.6), new THREE.MeshStandardMaterial({ color: c, roughness: .5 }), x + k * 0.52, 0.35, z, g); };
    const rs485 = board('rs485', -8.5, 3.2, 2.2, 0x1f4fb0, 'RS485↔TTL', 'AUTO-DIR', (g) => { term(g, -1.2, -0.6, 3); mesh(box(0.8, 0.12, 0.5), M.black, 0.8, 0.14, 0.4, g); });
    const max485 = board('max485', -3.8, 4.4, 1.5, 0x1b3f8f, 'MAX485', 'TTL↔485', (g) => { mesh(box(0.9, 0.18, 0.6), M.black, 0, 0.17, 0, g); term(g, 1.4, 0, 2, 0x2563eb); for (let k = 0; k < 4; k++) mesh(box(0.15, 0.35, 0.15), M.alu, -1.9, 0.25, -0.45 + k * 0.3, g); });
    const esp32 = board('esp32', 1.8, 5.2, 2.8, 0x15161a, 'ESP32-WROOM', 'DEVKIT v1', (g) => { mesh(box(1.9, 0.32, 1.6), M.alu, 1.2, 0.24, 0, g); mesh(box(0.9, 0.3, 0.7), M.alu, -2.4, 0.22, 0, g); for (let k = 0; k < 15; k++) { mesh(box(0.12, 0.4, 0.12), M.black, -2.0 + k * 0.28, 0.28, 1.2, g); mesh(box(0.12, 0.4, 0.12), M.black, -2.0 + k * 0.28, 0.28, -1.2, g); } });
    const lm2596 = board('lm2596', 7.4, 4.3, 2.1, 0x1f4fb0, 'LM2596', 'DC-DC BUCK', (g) => {
      mesh(cyl(0.6, 0.6, 0.7, 24), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: .6 }), 0.2, 0.43, 0, g);
      mesh(cyl(0.35, 0.35, 0.95, 18), new THREE.MeshStandardMaterial({ color: 0x1a2f7a, roughness: .4 }), -1.4, 0.55, -0.5, g);
      mesh(cyl(0.35, 0.35, 0.95, 18), new THREE.MeshStandardMaterial({ color: 0x1a2f7a, roughness: .4 }), 1.5, 0.55, 0.5, g);
      mesh(box(0.5, 0.4, 0.6), new THREE.MeshStandardMaterial({ color: 0x2f7cf6 }), 1.5, 0.28, -0.6, g);
      mesh(box(0.7, 0.15, 0.7), M.black, -1.4, 0.15, 0.5, g);
    });

    /* ---------- steel slab + inverter ---------- */
    const slab = mesh(box(0.4, 11, D - 2 * t - 0.2), M.steel, 4.3, t + 5.5, 0, root);
    addPart('slab', slab, V(2.2, 0, 0), 0.3);

    const inv = new THREE.Group(); inv.position.set(10.9, t + 3.25, 0); root.add(inv);
    mesh(rbox(10.6, 6.5, 14, 0.4), M.graphite, 0, 0, 0, inv);
    for (let k = 0; k < 12; k++) mesh(box(9.4, 1.3, 0.16), M.alu, 0, 3.25 + 0.65, -6 + k * 1.09, inv);
    const fan = new THREE.Group(); fan.position.set(-2.4, -0.2, 7.05); inv.add(fan);
    mesh(new THREE.TorusGeometry(1.7, 0.16, 10, 40), M.black, 0, 0, 0, fan);
    const blades = new THREE.Group(); fan.add(blades);
    mesh(cyl(0.5, 0.5, 0.3, 20), M.black, 0, 0, 0, blades).rotation.x = Math.PI / 2;
    for (let k = 0; k < 7; k++) { const b = mesh(box(0.55, 1.4, 0.06), M.black, 0, 0, 0, blades); b.position.set(Math.cos(k / 7 * 6.283) * 0.95, Math.sin(k / 7 * 6.283) * 0.95, 0); b.rotation.z = k / 7 * 6.283 + 0.4; b.rotation.y = 0.45; }
    const invTex = textPlate(1024, 400, '#15161a', [
      { t: 'AFTERLIFE', x: 50, y: 110, f: '700 80px "Space Grotesk", sans-serif', c: '#ffffff' },
      { t: 'PURE SINE INVERTER', x: 50, y: 180, f: '44px "JetBrains Mono", monospace', c: '#ffb22e' },
      { t: '24–29.6 V DC  →  240 V~ 50 Hz', x: 50, y: 260, f: '38px "JetBrains Mono", monospace', c: '#c9cad0' },
      { t: '1000 W continuous · 2000 W peak', x: 50, y: 320, f: '38px "JetBrains Mono", monospace', c: '#c9cad0' }]);
    const invLabel = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.58), new THREE.MeshStandardMaterial({ map: invTex, roughness: .5 }));
    invLabel.position.set(1.8, 0.4, 7.02); inv.add(invLabel);
    mesh(cyl(0.4, 0.4, 0.7), M.red, -4.2, 3.6, -5.5, inv); mesh(cyl(0.4, 0.4, 0.7), M.black, -4.2, 3.6, -3.9, inv);
    addPart('inverter', inv, V(6.5, 0, 0), 0.3);

    /* ---------- telemetry flow (pack-local, exploded coords) ---------- */
    const flow = new THREE.Group(); pack.add(flow);
    const EY = TOP + 0.7 + 4.5 + 0.1; // board top in exploded state
    const dataCol = 0x33c3ff, powCol = 0xffb22e;
    const flows = [
      { c: dataCol, pts: [V(-7.6, EY + 0.9, -1.1), V(-8.0, EY + 2.4, 0.9), V(-8.5, EY + 0.3, 2.5)] },
      { c: dataCol, pts: [V(-6.9, EY + 0.2, 3.6), V(-6.45, EY + 1.6, 3.6), V(-6.0, EY + 0.2, 3.6)] },
      { c: dataCol, pts: [V(-1.6, EY + 0.2, 3.6), V(-1.2, EY + 1.6, 3.6), V(-0.8, EY + 0.2, 3.6)] },
      { c: dataCol, pts: [V(1.8, EY + 0.5, 3.6), V(1.9, EY + 4, 3.6), V(1.8, EY + 8, 3.6)] },
      { c: powCol, pts: [V(cx(10) + 0.6, TOP + 0.75, cz(7) + 0.5), V(10.8, TOP + 4, 6.4), V(9.3, EY + 0.3, 4.3)] },
      { c: powCol, pts: [V(5.25, EY + 0.2, 2.9), V(4.85, EY + 1.4, 2.9), V(4.4, EY + 0.2, 2.9)] },
    ];
    const flowMats = []; const pulses = [];
    flows.forEach(f => {
      const curve = new THREE.CatmullRomCurve3(f.pts);
      const m = new THREE.MeshBasicMaterial({ color: f.c, transparent: true, opacity: 0, toneMapped: false });
      flowMats.push({ m, max: 0.45 });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.07, 8), m); flow.add(tube);
      for (let k = 0; k < 3; k++) {
        const pm = new THREE.MeshBasicMaterial({ color: f.c, transparent: true, opacity: 0, toneMapped: false });
        flowMats.push({ m: pm, max: 1 });
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), pm); flow.add(s);
        pulses.push({ s, curve, off: k / 3, speed: 0.35 + Math.random() * 0.1 });
      }
    });
    const cloud = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), new THREE.MeshBasicMaterial({ color: dataCol, wireframe: true, transparent: true, opacity: 0, toneMapped: false }));
    cloud.position.set(1.8, EY + 9.2, 3.6); flow.add(cloud); flowMats.push({ m: cloud.material, max: 0.9 });

    /* ---------- labels ---------- */
    const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
    const L = [
      ['Powder-coated lid', anchor(lid, -10, 0.6, 0), [1], '#e9e7e1'],
      ['Front panel', anchor(front, -1.6, 5.5, 0.4), [1], '#e9e7e1'],
      ['BMS', anchor(bms, 2, 1.0, 0), [1, 6, 8], '#2ee68a'],
      ['8S11P pack · 88 cells', anchor(pack, -6, 7.4, -6.8), [1], '#2ee68a'],
      ['Steel separator slab', anchor(slab, 0, 5.6, 0), [1], '#c3c8cf'],
      ['Inverter', anchor(inv, 0, 5, 0), [1], '#ffb22e'],
      ['2-gang 13 A AC output', anchor(recep, 0, 2.3, 0.2), [2], '#ffb22e', 1],
      ['Status display', anchor(lcd, 0, 1.7, 0.2), [2], '#2ee68a'],
      ['Main switch', anchor(sw, 0, -0.9, 0.3), [2], '#ff4d4d'],
      ['Louvred vents', anchor(right, 0.6, 3.6, 0), [3], '#ffb22e', 1],
      ['Cable gland', anchor(gland, -1.6, 0.9, 0), [4], '#ffb22e', 1],
      ['AC input breaker', anchor(brk, -0.6, 1.4, 0), [4], '#e9e7e1'],
      ['Input power cord', anchor(plug, 0, 1, 0), [4], '#e9e7e1'],
      ['Mild steel · powder coat', anchor(lid, 6, 0.3, 4), [5], '#e9e7e1', 1],
      ['S1', anchor(pack, cx(0) - 1.6, TOP, cz(0)), [6], '#2ee68a'],
      ['S8', anchor(pack, cx(0) - 1.6, TOP, cz(7)), [6], '#2ee68a'],
      ['P1 → P11 (parallel)', anchor(pack, 0, TOP + 0.3, cz(7) + 1.2), [6], '#4c8dff'],
      ['S8 · P2', anchor(pack, cx(FOCUS.i), TOP + 0.6, cz(FOCUS.j)), [7], '#2ee68a', 1],
      ['RS485-to-TTL', anchor(rs485, 0, 0.9, 0), [8], '#33c3ff', 1],
      ['MAX485', anchor(max485, 0, 0.9, 0), [8], '#33c3ff', 1],
      ['ESP32', anchor(esp32, -1, 0.9, 0), [8], '#33c3ff', 1],
      ['LM2596 buck', anchor(lm2596, 0, 1.2, 0), [8], '#ffb22e', 1],
      ['Afterlife Intelligence ☁', anchor(flow, 1.8, EY + 11, 3.6), [8], '#33c3ff', 1],
    ].map(([text, obj, steps, c, big]) => {
      const el = document.createElement('div'); el.className = 'tl' + (big ? ' big' : ''); el.style.setProperty('--c', c);
      el.innerHTML = `<span style="color:${c}">${text}</span>`; labelsEl.appendChild(el);
      return { el, obj, steps };
    });

    /* ---------- state + camera shots ---------- */
    const state = { explode: 0, dim: 0, focus: 0, flow: 0, px: 36, py: 20, pz: 44, tx: 0, ty: 6, tz: 0, shift: -0.08 };
    const shots = [
      { px: 36, py: 20, pz: 44, tx: 0, ty: 6, tz: 0, shift: -0.1 },          // 0 assembled
      { px: 50, py: 40, pz: 68, tx: 0, ty: 9, tz: 0, shift: -0.1 },          // 1 exploded
      { px: 15, py: 9.5, pz: 40, tx: 8.2, ty: 6.8, tz: 21, shift: -0.12 },   // 2 receptacle
      { px: 52, py: 11, pz: 13, tx: 31.3, ty: 6.4, tz: 0, shift: -0.12 },    // 3 vents
      { px: -52, py: 9, pz: 20, tx: -32.5, ty: 4.5, tz: 4.5, shift: -0.12 }, // 4 ac input
      { px: -16, py: 40, pz: 36, tx: -4, ty: 26.4, tz: 3, shift: 0.12 },      // 5 material
      { px: -2, py: 30, pz: 36, tx: -6.6, ty: 6.5, tz: 0, shift: -0.06 },    // 6 pack
      { px: -8.5, py: 15, pz: 23, tx: -13.6, ty: 5.2, tz: 6.5, shift: 0.16 }, // 7 cell
      { px: -5, py: 24, pz: 30, tx: -6.4, ty: 13.6, tz: 2.5, shift: 0.05 },  // 8 data
      { px: 56, py: 42, pz: 74, tx: 2, ty: 8, tz: 0, shift: 0.07 },          // 9 pack metrics
    ];
    Object.assign(state, shots[0]);

    const HOLD = 0.6, MOVE = 1.0, STEP = HOLD + MOVE;
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    for (let i = 1; i < shots.length; i++) {
      const at = (i - 1) * STEP + HOLD;
      tl.to(state, { ...shots[i], duration: MOVE }, at);
      if (i === 1) tl.to(state, { explode: 1, duration: MOVE, ease: 'power3.inOut' }, at);
      if (i === 7) tl.to(state, { dim: 1, focus: 1, duration: MOVE * .8 }, at + .2);
      if (i === 8) { tl.to(state, { dim: 0, focus: 0, duration: MOVE * .6 }, at); tl.to(state, { flow: 1, duration: MOVE * .8 }, at + .2); }
      if (i === 9) tl.to(state, { flow: 0.35, duration: MOVE }, at);
    }
    tl.to({}, { duration: HOLD + 0.4 }); // final hold
    const midOf = i => (i - 1) * STEP + HOLD + MOVE * 0.5;

    let step = 0, active = false;
    tl.eventCallback('onUpdate', () => {
      const tm = tl.time(); let s = 0;
      for (let i = 1; i < shots.length; i++) if (tm >= midOf(i)) s = i;
      setStep(s);
      gsap.set('#tcBar', { scaleX: tl.progress() });
    });
    const tcs = gsap.utils.toArray('.tc');
    const panels = { 5: '#panelMaterial', 7: '#panelCell', 8: '#panelData', 9: '#panelPack' };
    gsap.set(tcs[0], { autoAlpha: 1 });

    function setStep(s) {
      if (s === step) return;
      const prev = step; step = s;
      gsap.to(tcs[prev], { autoAlpha: 0, y: -16, duration: .3, overwrite: true });
      gsap.fromTo(tcs[s], { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .5, delay: .1, overwrite: true });
      document.getElementById('tcNum').textContent = String(s + 1).padStart(2, '0');
      Object.entries(panels).forEach(([k, sel]) => {
        const on = +k === s;
        const el = document.querySelector(sel);
        if (on) {
          gsap.fromTo(el, { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: .6, ease: 'power3.out', overwrite: true });
          window.AfterlifeUI && window.AfterlifeUI.playPanel(el);
        } else gsap.to(el, { autoAlpha: 0, x: 30, duration: .3, overwrite: true });
      });
      gsap.to('#twinHint', { autoAlpha: s === 0 ? 1 : 0, duration: .3 });
    }

    ScrollTrigger.create({
      trigger: '#twinStage', pin: true, refreshPriority: 1, start: 'top top', end: () => '+=' + window.innerHeight * 9.5,
      scrub: 1, animation: tl, anticipatePin: 1,

      onToggle: self => { active = self.isActive || isNear(); }
    });
    function isNear() { const r = pinEl.getBoundingClientRect(); return r.bottom > -50 && r.top < window.innerHeight + 50; }

    /* ---------- render ---------- */
    const tmp = new THREE.Vector3();
    function resize() {
      const w = pinEl.clientWidth, h = pinEl.clientHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize); resize();

    const clock = new THREE.Clock();
    function render() {
      if (!isNear()) return;
      const time = clock.getElapsedTime();
      const w = pinEl.clientWidth, h = pinEl.clientHeight, aspect = w / h, mob = isMobile();

      // explode parts
      Object.values(parts).forEach(p => {
        const e = gsap.utils.clamp(0, 1, (state.explode - p.delay) / (1 - p.delay));
        const k = e * e * (3 - 2 * e);
        p.obj.position.set(p.base.x + p.off.x * k, p.base.y + p.off.y * k, p.base.z + p.off.z * k);
      });

      // camera with framing compensation for narrow viewports
      const tgt = V(state.tx, state.ty, state.tz);
      const fit = Math.pow(Math.max(1, 1.55 / aspect), 0.9) * (mob ? 1.1 : 1);
      tmp.set(state.px, state.py, state.pz).sub(tgt).multiplyScalar(fit).add(tgt);
      tmp.x += Math.sin(time * 0.35) * 0.4; tmp.y += Math.sin(time * 0.5) * 0.25;
      camera.position.copy(tmp); camera.lookAt(tgt);
      const sh = mob ? 0 : state.shift;
      camera.setViewOffset(w, h, sh * w, mob && step >= 5 ? -h * 0.12 : 0, w, h);

      // focus / dim / flow
      cellMat.color.setScalar(1 - state.dim * 0.7);
      M.nickel.color.setScalar(1 - state.dim * 0.5);
      focusMat.emissiveIntensity = state.focus * (0.3 + Math.sin(time * 3) * 0.12);
      focusLight.intensity = state.focus * 1.6;
      scanMat.opacity = state.focus;
      scan.position.y = 0.5 + CH / 2 + Math.sin(time * 1.8) * (CH / 2 - 0.2);
      flowMats.forEach(f => f.m.opacity = f.max * state.flow);
      flow.visible = state.flow > 0.01;
      pulses.forEach(p => { p.curve.getPointAt((time * p.speed + p.off) % 1, p.s.position); });
      cloud.rotation.y = time * 0.6; cloud.rotation.x = time * 0.3;
      blades.rotation.z = time * 9;

      renderer.render(scene, camera);

      // labels
      L.forEach(l => {
        const on = l.steps.includes(step);
        l.el.classList.toggle('on', on);
        if (!on) return;
        l.obj.getWorldPosition(tmp); tmp.project(camera);
        const x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
        l.el.style.transform = `translate(${x}px,${y}px)`;
      });
    }
    gsap.ticker.add(render);
    return { tl };
  }
  return { init };
})();
