/* The 3D rooms, from room.js on the live page. Loaded with three.js only when the room section is near the screen.
   Lupton follows Leeds' own photos, St Marks one advert photo; every measurement is an estimate (see README.md).
   Units are metres. x runs from the bed wall to the desk wall, z from the window to the door. */
import * as THREE from "three";

export function createRoom(canvas, { onPick, onView, calm }) {
  const WOOD = "#CFA470", WOOD_DARK = "#BB8D58", WHITE = "#F4F2EC", WALL = "#F3EEE2", METAL = "#9AA0A6", INK = "#26272B";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  /* ---------- Shapes ---------- */
  const mats = new Map();
  function mat(color, extra) {
    if (extra) return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
    if (!mats.has(color)) mats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
    return mats.get(color);
  }
  function mesh(geometry, color, x, y, z) {
    const m = new THREE.Mesh(geometry, color.isMaterial ? color : mat(color));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  /* A box by its size and the middle of its underside, with softened edges. */
  function box(w, h, d, color, x, y, z, r = 0.008) {
    r = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
    const a = w / 2 - r, b = h / 2 - r, s = new THREE.Shape();
    s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: r > 0.02 ? 5 : 2 });
    g.translate(0, 0, -(d - 2 * r) / 2);
    if (r > 0.02) smooth(g);
    return mesh(g, color, x, y + h / 2, z);
  }
  /* Rounds the light across soft things such as pillows: normals point away from an inner box. */
  function smooth(g) {
    g.computeBoundingBox();
    const p = g.attributes.position, n = g.attributes.normal, s = g.boundingBox.max, v = new THREE.Vector3();
    const r = Math.min(s.x, s.y, s.z) * 0.98;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const c = (q, m) => q - Math.max(-(m - r), Math.min(m - r, q));
      v.set(c(v.x, s.x), c(v.y, s.y), c(v.z, s.z)).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  const tube = (points, r, color) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.2), 24, r, 8), color, 0, 0, 0);
  const rod = (r, h, color, x, y, z, top = r) => mesh(new THREE.CylinderGeometry(top, r, h, 20), color, x, y + h / 2, z);
  /* A flat top drawn as an outline seen from above. */
  function top(draw, h, color, y) {
    const s = new THREE.Shape();
    draw(s, (x, z) => [x, -z]);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 20 });
    g.rotateX(-Math.PI / 2);
    return mesh(g, color, 0, y, 0);
  }
  function curtain(w, h, color, x, y, z) {
    const s = new THREE.Shape(), n = 60, wave = (i) => Math.sin((i / n) * Math.PI * 9) * 0.028;
    for (let i = 0; i <= n; i++) s[i ? "lineTo" : "moveTo"]((i / n - 0.5) * w, wave(i));
    for (let i = n; i >= 0; i--) s.lineTo((i / n - 0.5) * w, wave(i) - 0.012);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return mesh(g, color, x, y, z);
  }
  function carpet(W, D, base, fleck) {
    const c = document.createElement("canvas"), k = 220;
    c.width = Math.round(W * k); c.height = Math.round(D * k);
    const g = c.getContext("2d");
    g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.09)";
      g.fillRect(rnd() * c.width, rnd() * c.height, 3, 3);
    }
    /* Carpet tiles laid in alternate directions, each with a few thin coloured lines. */
    const tile = 0.5 * k;
    g.fillStyle = fleck;
    for (let ty = 0, j = 0; ty < c.height; ty += tile, j++) for (let tx = 0, i = 0; tx < c.width; tx += tile, i++) for (let n = 0; n < 5; n++) {
      const len = tile * (0.3 + rnd() * 0.5), a = rnd() * (tile - len), b = rnd() * tile;
      if ((i + j) % 2) g.fillRect(tx + a, ty + b, len, 2); else g.fillRect(tx + b, ty + a, 2, len);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
  }

  /* ---------- Furniture ---------- */
  function group(item, ...parts) {
    const g = new THREE.Group();
    g.userData.item = item;
    parts.flat(3).forEach((p) => g.add(p));
    return g;
  }
  function chair(x, z, turn, color = INK) {
    const seat = [box(0.46, 0.07, 0.44, color, 0, 0.42, 0, 0.03), box(0.44, 0.4, 0.06, color, 0, 0.52, 0.23, 0.028)];
    seat[1].rotation.x = 0.14;
    const sides = [-1, 1].map((s) => [
      tube([[s * 0.25, 0, -0.22], [s * 0.25, 0.4, -0.21], [s * 0.26, 0.64, -0.17], [s * 0.26, 0.68, 0.02], [s * 0.24, 0.66, 0.24]], 0.013, METAL),
      tube([[s * 0.25, 0, 0.27], [s * 0.24, 0.42, 0.22], [s * 0.23, 0.85, 0.27]], 0.013, METAL),
    ]);
    const g = group("desk", seat, sides);
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    return g;
  }
  function deskLamp(x, y, z, turn) {
    const g = new THREE.Group();
    const shade = mesh(new THREE.CylinderGeometry(0.035, 0.075, 0.12, 24, 1, true), mat("#4B8E95", { side: THREE.DoubleSide }), 0.17, 0.36, 0);
    shade.rotation.z = 0.5;
    g.add(rod(0.07, 0.015, "#4B8E95", 0, 0, 0), tube([[0, 0.01, 0], [-0.07, 0.22, 0], [0.13, 0.42, 0]], 0.008, METAL), shade);
    const bulb = mesh(new THREE.SphereGeometry(0.03, 16, 12), glowMat, 0.19, 0.33, 0);
    bulb.castShadow = false;
    g.add(bulb);
    g.position.set(x, y, z);
    g.rotation.y = turn;
    return g;
  }
  /* Fixed to the window wall: two arms that fold, and a long white shade. */
  function wallLamp(x, y, z) {
    const at = (a, b, c) => [x + a, y + b, z + c], [ax, ay, az] = at(-0.62, -0.03, 0.2);
    const shade = box(0.26, 0.045, 0.08, "#FFFFFF", ax, ay - 0.02, az, 0.015), tube1 = box(0.22, 0.012, 0.05, glowMat, ax, ay - 0.032, az, 0.005);
    shade.rotation.z = tube1.rotation.z = 0.08;
    tube1.castShadow = false;
    return [box(0.05, 0.12, 0.05, "#FFFFFF", x, y - 0.06, z + 0.025, 0.01), tube([at(0, 0, 0.05), at(-0.24, -0.22, 0.14)], 0.009, "#E9EAEA"), tube([at(-0.24, -0.22, 0.14), at(-0.5, 0, 0.2)], 0.009, "#E9EAEA"), shade, tube1];
  }
  function radiator(wall, x, z, w) {
    const parts = [box(0.05, 0.5, w, "#FAF9F5", x - 0.06, 0.12, z, 0.012)];
    for (let i = 0; i < Math.floor(w / 0.06); i++) parts.push(box(0.012, 0.42, 0.03, "#FFFFFF", x - 0.088, 0.16, z - w / 2 + 0.05 + i * 0.06, 0.004));
    parts.forEach((m) => wall.add(m));
  }
  const plant = (x, y, z, s = 1) => {
    const g = new THREE.Group();
    g.add(rod(0.05, 0.09, "#C9775A", 0, 0, 0, 0.06));
    [[0, 0.17, 0, 0.075], [0.05, 0.13, 0.03, 0.05], [-0.05, 0.14, -0.02, 0.055], [0.01, 0.14, 0.055, 0.05]].forEach(([a, b, c, r]) => g.add(mesh(new THREE.IcosahedronGeometry(r, 1), "#5E8A5C", a, b, c)));
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    return g;
  };
  /* Books standing along x, starting at x. */
  const books = (x, y, z, along) => [["#2F6F78", 0.21, 0.035], ["#E3B04B", 0.19, 0.028], ["#B5523B", 0.22, 0.04], ["#EDE7DA", 0.2, 0.03], ["#33507A", 0.18, 0.034]].map(([c, h, w], i, all) => {
    const at = all.slice(0, i).reduce((sum, b) => sum + b[2] + 0.003, 0) + w / 2;
    return along === "z" ? box(0.15, h, w, c, x, y, z + at, 0.004) : box(w, h, 0.15, c, x + at, y, z, 0.004);
  });
  const glowMat = new THREE.MeshStandardMaterial({ color: "#FFF6E0", emissive: "#FFD79A", emissiveIntensity: 1 });
  const paneMat = new THREE.MeshStandardMaterial({ color: "#CFE3EC", emissive: "#CFE3EC", emissiveIntensity: 0.35, roughness: 0.2 });

  /* A made bed with its head at the window end. The bedding is only for show. */
  function bed(w, x, z, colors) {
    const L = 1.96, parts = [
      box(w, 0.3, L, WOOD, x, 0.02, z, 0.012), box(w - 0.03, 0.2, L - 0.03, "#FBFAF7", x, 0.3, z, 0.05),
      box(w + 0.05, 0.13, L * 0.74, colors.duvet, x + 0.012, 0.41, z + L * 0.13, 0.055), box(w + 0.075, 0.05, L * 0.3, colors.throw, x + 0.014, 0.505, z + L * 0.31, 0.024),
    ];
    /* Drawers under the bed, on the open side. */
    [-0.48, 0.48].forEach((dz) => parts.push(box(0.02, 0.2, 0.9, WOOD_DARK, x + w / 2 + 0.004, 0.06, z + dz, 0.006), box(0.02, 0.015, 0.16, METAL, x + w / 2 + 0.02, 0.17, z + dz, 0.005)));
    const p1 = box(Math.min(w - 0.14, 0.72), 0.14, 0.42, "#FFFFFF", x, 0.52, z - L / 2 + 0.24, 0.065);
    p1.rotation.x = 0.35;
    const p2 = box(0.38, 0.38, 0.13, colors.cushion, x + 0.1, 0.55, z - L / 2 + 0.44, 0.06);
    p2.rotation.set(-0.5, 0.25, 0.08);
    parts.push(p1, p2);
    return group("bed", parts);
  }
  function board(color, x, y, z, w, h) {
    const papers = [["#F7F4EA", -0.3, 0.12, 0.2, 0.26], ["#8FC1C6", 0.02, 0.16, 0.17, 0.22], ["#F2D28B", 0.3, 0.1, 0.16, 0.2], ["#F7F4EA", 0.1, -0.2, 0.22, 0.16], ["#D9E4EA", -0.22, -0.22, 0.15, 0.2]];
    return group("board", box(0.025, h, w, color, x, y, z), papers.map(([c, a, b, pw, ph]) => box(0.006, ph, pw, c, x + Math.sign(-x) * 0.017, y + h / 2 + b * h - ph / 2, z + a * w, 0.002)));
  }

  /* ---------- The two rooms ---------- */
  /* Everything fixed to a wall belongs to it, and fades with it when that wall is between you and the room. */
  function shell(W, D, H, floor) {
    const room = new THREE.Group(), T = 0.07;
    const walls = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([sx, sz]) => {
      const g = new THREE.Group();
      const wall = sx ? box(T, H, D + 2 * T, WALL, sx * (W / 2 + T / 2), 0, 0, 0.004) : box(W, H, T, WALL, 0, 0, sz * (D / 2 + T / 2), 0.004);
      wall.castShadow = false;
      const skirting = sx ? box(0.015, 0.09, D, WHITE, sx * (W / 2 - 0.008), 0, 0, 0.003) : box(W, 0.09, 0.015, WHITE, 0, 0, sz * (D / 2 - 0.008), 0.003);
      g.add(wall, skirting);
      g.userData.inward = new THREE.Vector3(-sx, 0, -sz);
      room.add(g);
      return g;
    });
    const base = box(W + 2 * T, 0.09, D + 2 * T, WHITE, 0, -0.092, 0, 0.012);
    const top = mesh(new THREE.PlaneGeometry(W, D), floor, 0, 0.001, 0);
    top.rotation.x = -Math.PI / 2;
    top.castShadow = false;
    room.add(base, top);
    const [left, right, back, front] = walls;
    return { room, left, right, back, front, walls };
  }
  /* Curtains and frame, all of it one thing to tap. */
  function windowOn(wall, D, x, y, w, h, bars, curtains) {
    const z = -D / 2, f = 0.05, parts = [box(w, h, 0.012, paneMat, x, y, z + 0.004, 0.002)];
    [[x, y - f / 2, w + f, f], [x, y + h - f / 2, w + f, f], ...bars.h.map((b) => [x, y + h * b, w, 0.035])].forEach(([a, b, c, d]) => parts.push(box(c, d, 0.05, "#FFFFFF", a, b, z + 0.02, 0.006)));
    [x - w / 2, x + w / 2, ...bars.v.map((b) => x - w / 2 + w * b)].forEach((a) => parts.push(box(f, h, 0.05, "#FFFFFF", a, y, z + 0.02, 0.006)));
    parts.push(box(w + 0.16, 0.03, 0.14, WHITE, x, y - 0.05, z + 0.07, 0.008));
    parts.forEach((m) => { m.castShadow = false; });
    wall.add(group("window", parts, curtains));
  }
  function door(wall, D, x, item) {
    const z = D / 2;
    wall.add(group(item, box(0.94, 2.08, 0.03, WHITE, x, 0, z - 0.012, 0.004), box(0.82, 2.02, 0.03, WOOD, x, 0, z - 0.028, 0.006), box(0.12, 0.02, 0.04, METAL, x + 0.3, 1.02, z - 0.06, 0.008)));
  }
  function wardrobe(x, z, w, d, h, drawer) {
    const face = x + d / 2, parts = [box(d, h, w, WOOD, x, 0, z, 0.01)];
    parts.push(box(0.018, h - drawer - 0.06, w - 0.02, "#D6AD7B", face + 0.006, drawer + 0.04, z, 0.004), box(0.02, 0.24, 0.018, METAL, face + 0.03, h * 0.62, z - w * 0.36, 0.006));
    if (drawer) parts.push(box(0.018, drawer - 0.02, w - 0.02, "#D6AD7B", face + 0.006, 0.03, z, 0.004), box(0.02, 0.018, 0.22, METAL, face + 0.03, drawer * 0.62, z, 0.006));
    return group("wardrobe", parts);
  }
  const bin = (x, z) => group("desk", mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.28, 28, 1, true), mat("#5C6066", { side: THREE.DoubleSide }), x, 0.14, z), rod(0.1, 0.01, "#5C6066", x, 0, z));

  /* From the 360 view and bedroom photo on Leeds' Lupton page. Not in them, so guessed: the door, and every size. */
  function lupton() {
    const W = 2.6, D = 3.5, H = 2.35, s = shell(W, D, H, carpet(W, D, "#3B4048", "#C27A45"));
    const L = -W / 2, R = W / 2, N = -D / 2, deskY = 0.72, bedX = L + 0.48, bedZ = N + 0.56 + 0.98, boardZ = N + 1.08;
    s.room.add(bed(0.9, bedX, bedZ, { duvet: "#F1EFEA", throw: "#7FB2C0", cushion: "#E0A93C" }));
    s.left.add(board("#A63F2E", L + 0.013, 1.05, boardZ, 1.08, 0.9));
    s.room.add(wardrobe(L + 0.31, bedZ + 0.98 + 0.1 + 0.4, 0.78, 0.58, 1.95, 0.36));

    /* One desk top runs under the window and turns the corner along the right wall. */
    s.room.add(group("desk",
      top((p, at) => {
        p.moveTo(...at(L, N)); p.lineTo(...at(R, N)); p.lineTo(...at(R, N + 1.8)); p.lineTo(...at(R - 0.58, N + 1.8));
        p.lineTo(...at(R - 0.58, N + 0.95)); p.quadraticCurveTo(...at(R - 0.58, N + 0.54), ...at(R - 0.98, N + 0.54)); p.lineTo(...at(L, N + 0.54)); p.closePath();
      }, 0.032, WOOD, deskY),
      /* The drawers stop short of the wall, where the radiator starts. */
      box(0.38, deskY, 0.72, WOOD, R - 0.36, 0, N + 1.3, 0.006),
      [0, 1, 2].map((i) => [box(0.018, 0.21, 0.68, "#D6AD7B", R - 0.555, 0.05 + i * 0.22, N + 1.3, 0.004)]),
      /* The cupboard between the bed head and the desk doubles as the bedside unit. */
      box(0.34, deskY, 0.5, WOOD, L + 0.8, 0, N + 0.26, 0.006), box(0.3, 0.6, 0.016, "#D6AD7B", L + 0.8, 0.06, N + 0.515, 0.004),
      box(0.32, 0.018, 0.22, "#8D9399", 0.42, deskY + 0.032, N + 0.33, 0.006),
      books(L + 0.12, deskY + 0.032, N + 0.12), plant(L + 0.5, deskY + 0.032, N + 0.16, 0.9)));
    s.back.add(group("desk", wallLamp(-0.27, 1.48, N)));
    s.room.add(chair(0.42, N + 0.86, 0.35, "#3E5F8F"), bin(R - 0.72, N + 0.62));
    radiator(s.right, R, N + 2.05, 1.1);

    /* Shelves with a closed panel at each end and the wall showing behind them, up to the ceiling. */
    const shelfZ = N + 1.3, sw = 0.98, deep = 0.32, sx = R - deep / 2 - 0.002;
    s.right.add(group("shelves",
      [1.17, 1.6, 2.04].map((y) => box(deep - 0.02, 0.024, sw, WOOD, sx + 0.008, y, shelfZ, 0.004)),
      [-1, 1].map((k) => box(deep, 1.2, 0.026, WOOD, sx, 1.11, shelfZ + (k * sw) / 2, 0.004)),
      books(R - 0.15, 1.194, shelfZ - 0.42, "z"), books(R - 0.15, 1.624, shelfZ + 0.1, "z"), box(0.24, 0.2, 0.28, "#5C6066", R - 0.16, 1.624, shelfZ - 0.28, 0.01), plant(R - 0.16, 1.194, shelfZ + 0.28, 0.9)));

    const rail = rod(0.012, 1.5, METAL, 0, 0, 0);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0.52, 2.12, N + 0.12);
    windowOn(s.back, D, 0.5, 0.85, 0.94, 1.18, { h: [0.32], v: [0.5] }, [rail, curtain(0.3, 1.34, "#C9713A", -0.02, 0.77, N + 0.12), curtain(0.28, 1.34, "#C9713A", 1.06, 0.77, N + 0.12)]);
    door(s.front, D, 0.55, "kitchen");
    return { ...s, W, D, H, lamp: [-0.85, 1.36, N + 0.32], spots: { bed: [bedX, 0.62, bedZ + 0.1], wardrobe: [L + 0.6, 1.3, bedZ + 1.48], desk: [R - 0.45, 0.8, N + 1.2], shelves: [R - 0.3, 1.7, shelfZ], board: [L + 0.05, 1.5, boardZ], window: [0.5, 1.6, N + 0.05], bath: [0.55, 1.6, D / 2], kitchen: [0.55, 0.8, D / 2] }, on: { shelves: s.right, board: s.left, window: s.back, bath: s.front, kitchen: s.front } };
  }

  function stmarks() {
    const W = 2.9, D = 3.7, H = 2.4, s = shell(W, D, H, carpet(W, D, "#4A4F6E", "#8D6FA3"));
    const L = -W / 2, R = W / 2, N = -D / 2, deskY = 0.72, robeW = 0.8, bedX = L + 0.62, bedZ = N + robeW + 0.06 + 1.0;
    const B = bed(1.2, 0, 0, { duvet: "#EEF0E6", throw: "#A9BE86", cushion: "#7E9C55" });
    /* This bed has its head at the door end, with the wardrobe by the window. */
    B.rotation.y = Math.PI;
    B.position.set(bedX, 0, bedZ);
    B.children.forEach((m) => { if (m.position.x > 0.6) m.position.x = -m.position.x; });
    s.room.add(B, wardrobe(L + 0.31, N + robeW / 2 + 0.03, robeW, 0.58, 2.15, 0));
    s.left.add(box(0.03, 0.86, 2.06, "#A9B45A", L + 0.015, 0.6, bedZ, 0.004));
    s.left.add(group("shelves", box(0.4, 0.52, 2.06, WOOD, L + 0.2, 1.63, bedZ, 0.008), [-0.68, 0, 0.68].map((dz) => [box(0.018, 0.46, 0.65, WHITE, L + 0.408, 1.66, bedZ + dz, 0.004), box(0.02, 0.014, 0.14, METAL, L + 0.43, 1.72, bedZ + dz, 0.004)])));

    const dz = N + 1.25;
    s.room.add(group("desk", box(0.6, 0.032, 1.9, WOOD, R - 0.31, deskY, dz, 0.008), box(0.56, deskY, 0.42, WOOD, R - 0.3, 0, dz + 0.71, 0.006), box(0.56, deskY, 0.03, WOOD, R - 0.3, 0, dz - 0.92, 0.004),
      [0, 1, 2].map((i) => box(0.018, 0.21, 0.39, "#D6AD7B", R - 0.585, 0.05 + i * 0.22, dz + 0.71, 0.004)),
      deskLamp(R - 0.18, deskY + 0.032, dz - 0.7, Math.PI), box(0.22, 0.018, 0.32, "#8D9399", R - 0.36, deskY + 0.032, dz - 0.1, 0.006), books(R - 0.15, deskY + 0.032, dz + 0.55, "z"), plant(R - 0.2, deskY + 0.032, dz + 0.35, 0.9)));
    s.room.add(chair(R - 0.8, dz - 0.1, -Math.PI / 2 + 0.25), bin(R - 0.4, dz + 1.15));
    s.right.add(board("#5B6B7C", R - 0.013, 0.95, dz - 0.3, 1.2, 0.62), group("shelves", box(0.32, 0.6, 0.75, WOOD, R - 0.165, 1.65, dz + 0.55, 0.008), box(0.018, 0.54, 0.7, "#D6AD7B", R - 0.33, 1.68, dz + 0.55, 0.004)));

    windowOn(s.back, D, 0.12, 0.45, 0.85, 1.65, { h: [0.42], v: [] }, [curtain(0.28, 1.95, "#CDBFAE", -0.44, 0.25, N + 0.12), curtain(0.24, 1.95, "#CDBFAE", 0.66, 0.25, N + 0.12)]);
    door(s.front, D, 0.75, "kitchen");
    door(s.front, D, -0.75, "bath");
    return { ...s, W, D, H, lamp: [R - 0.36, deskY + 0.4, dz - 0.7], spots: { bed: [bedX, 0.62, bedZ], wardrobe: [L + 0.6, 1.2, N + 0.42], desk: [R - 0.4, 0.8, dz + 0.4], shelves: [L + 0.4, 1.9, bedZ + 0.3], board: [R - 0.05, 1.28, dz - 0.3], window: [0.12, 1.45, N + 0.05], bath: [-0.75, 1.2, D / 2], kitchen: [0.75, 1.2, D / 2] }, on: { shelves: s.left, board: s.right, window: s.back, bath: s.front, kitchen: s.front } };
  }

  /* ---------- Light ---------- */
  const sky = new THREE.HemisphereLight("#FFFFFF", "#DCD2C2", 2.15);
  const sun = new THREE.DirectionalLight("#FFF4E2", 2.1);
  sun.position.set(2.6, 5.4, 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 12 });
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.02;
  const lampLight = new THREE.PointLight("#FFC98A", 0, 5, 1.6);
  scene.add(sky, sun, lampLight);

  const ground = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d"), f = g.createRadialGradient(128, 128, 30, 128, 128, 128);
    f.addColorStop(0, "rgba(0,0,0,.42)"); f.addColorStop(0.55, "rgba(0,0,0,.2)"); f.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = f; g.fillRect(0, 0, 256, 256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = -0.1;
    scene.add(m);
    return m;
  })();

  function setDark(dark) {
    sky.intensity = dark ? 0.85 : 2.15;
    sky.color.set(dark ? "#B9C4E0" : "#FFFFFF");
    sun.intensity = dark ? 0.75 : 2.1;
    sun.color.set(dark ? "#BFD0FF" : "#FFF4E2");
    lampLight.intensity = dark ? 3.6 : 0.4;
    glowMat.emissiveIntensity = dark ? 2.4 : 0.9;
    paneMat.color.set(dark ? "#1D2A44" : "#CFE3EC");
    paneMat.emissive.set(dark ? "#1D2A44" : "#CFE3EC");
    draw();
  }

  /* ---------- Camera ---------- */
  const HOME = { az: 0.62, el: 0.5, zoom: 1, x: 0, y: 0.86, z: 0 };
  const now = { ...HOME }, goal = { ...HOME };
  const rooms = {}, build = { lupton, stmarks };
  let current = null, frame = 0, width = 0, height = 0;

  function prepare(r) {
    /* Each wall gets its own materials, so one can fade without the others. */
    r.walls.forEach((wall) => {
      const own = new Map();
      wall.traverse((o) => {
        if (!o.isMesh) return;
        if (o.material !== paneMat) {
          if (!own.has(o.material)) own.set(o.material, o.material.clone());
          o.material = own.get(o.material);
        }
        if (o.material !== paneMat) o.material.transparent = false;
      });
      wall.userData.mats = [...own.values()];
    });
    return r;
  }
  function show(name) {
    if (current) scene.remove(current.room);
    current = rooms[name] || (rooms[name] = prepare(build[name]()));
    scene.add(current.room);
    lampLight.position.set(...current.lamp);
    ground.scale.set(current.W * 1.75, current.D * 1.6, 1);
    renderer.shadowMap.needsUpdate = true;
    focus(null);
    draw();
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w; height = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const dir = new THREE.Vector3(), point = new THREE.Vector3();
  function paint() {
    size();
    if (!current || !width) return;
    const half = Math.tan((camera.fov * Math.PI) / 360), dist = Math.max(2.5 / half, 2.62 / (half * camera.aspect)) * now.zoom;
    dir.set(Math.sin(now.az) * Math.cos(now.el), Math.sin(now.el), Math.cos(now.az) * Math.cos(now.el));
    camera.position.set(now.x, now.y, now.z).addScaledVector(dir, dist);
    camera.lookAt(now.x, now.y, now.z);
    camera.updateMatrixWorld();
    const flat = Math.hypot(dir.x, dir.z);
    current.walls.forEach((wall) => {
      const facing = (dir.x * wall.userData.inward.x + dir.z * wall.userData.inward.z) / flat;
      const k = Math.max(0, Math.min(1, (facing + 0.02) / 0.2)), o = k * k * (3 - 2 * k);
      /* A hidden wall takes its shadows with it: no curtain shadow on the desk when the curtains aren't showing. */
      const seen = o > 0.02;
      if (wall.visible !== seen) { wall.visible = seen; renderer.shadowMap.needsUpdate = true; }
      wall.userData.mats.forEach((m) => {
        const see = o < 0.99;
        if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; }
        m.opacity = o;
        m.depthWrite = o > 0.5;
      });
    });
    renderer.render(scene, camera);
    onView(Object.entries(current.spots).map(([item, at]) => {
      point.set(...at).project(camera);
      const wall = current.on[item];
      return { item, x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height, shown: !wall || (wall.visible && dir.dot(wall.userData.inward) > 0.15) };
    }));
  }
  function step() {
    frame = 0;
    let moving = false;
    Object.keys(goal).forEach((k) => {
      const gap = goal[k] - now[k];
      if (Math.abs(gap) < 0.0006 || calm()) now[k] = goal[k]; else { now[k] += gap * 0.13; moving = true; }
    });
    paint();
    if (moving) draw();
  }
  function draw() { if (!frame) frame = requestAnimationFrame(step); }

  /* Moves in on one thing, or back out when item is null. */
  function focus(item) {
    const at = item && current.spots[item], wall = at && current.on[item];
    /* On a wall that's faded out? Turn the shorter way round until it faces you. */
    if (wall) {
      const n = wall.userData.inward, base = Math.atan2(n.x, n.z);
      if (Math.cos(goal.az - base) < 0.35) {
        const gap = (a) => Math.atan2(Math.sin(a - goal.az), Math.cos(a - goal.az));
        goal.az += [gap(base - 0.6), gap(base + 0.6)].sort((a, b) => Math.abs(a) - Math.abs(b))[0];
      }
    }
    Object.assign(goal, at ? { x: at[0] * 0.45, y: HOME.y + (at[1] - HOME.y) * 0.3, z: at[2] * 0.45, zoom: 0.8 } : { x: HOME.x, y: HOME.y, z: HOME.z, zoom: 1 });
    draw();
  }
  function turn(by) { goal.az += by; draw(); }
  /* Follows the scroll: p runs through the stops, 0 at the first, 1 at the second and so on. */
  function track(stops, p) {
    const i = Math.max(0, Math.min(stops.length - 2, Math.floor(p))), t = Math.max(0, Math.min(1, p - i)), k = t * t * (3 - 2 * t);
    const pose = ({ az, item }) => {
      const at = item && current.spots[item];
      return at ? { az, x: at[0] * 0.45, y: HOME.y + (at[1] - HOME.y) * 0.3, z: at[2] * 0.45, zoom: 0.8 } : { az, x: HOME.x, y: HOME.y, z: HOME.z, zoom: 1 };
    };
    const a = pose(stops[i]), b = pose(stops[i + 1]);
    Object.keys(a).forEach((key) => { goal[key] = a[key] + (b[key] - a[key]) * k; });
    goal.el = HOME.el;
    draw();
  }

  /* ---------- Touch and mouse ----------
     Sideways turns the room. An up or down swipe is left to the page (touch-action in the CSS). */
  let held = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button) return;
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!held || held.id !== e.pointerId) {
      if (e.pointerType === "mouse") canvas.style.cursor = pick(e) ? "pointer" : "grab";
      return;
    }
    if (!held.moved && Math.hypot(e.clientX - held.sx, e.clientY - held.sy) < 6) return;
    if (!held.moved) { held.moved = true; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; }
    goal.az -= ((e.clientX - held.x) / Math.max(width, 320)) * 3.6;
    if (e.pointerType === "mouse") goal.el = Math.max(0.2, Math.min(1.15, goal.el + (e.clientY - held.y) * 0.005));
    held.x = e.clientX; held.y = e.clientY;
    draw();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!held || held.id !== e.pointerId) return;
    const tap = !held.moved;
    held = null;
    canvas.style.cursor = "grab";
    if (tap) onPick(pick(e));
  });
  canvas.addEventListener("pointercancel", () => { held = null; });
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  function pick(e) {
    if (!current) return null;
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObject(current.room, true);
    for (const h of hits) {
      let o = h.object, item = null, visible = true;
      while (o) { if (!o.visible) visible = false; if (o.userData.item && !item) item = o.userData.item; o = o.parent; }
      if (!visible) continue;
      return item;
    }
    return null;
  }
  if (window.ResizeObserver) new ResizeObserver(() => { draw(); }).observe(canvas); else window.addEventListener("resize", draw);
  canvas.addEventListener("webglcontextrestored", () => { renderer.shadowMap.needsUpdate = true; draw(); });

  function dispose() { cancelAnimationFrame(frame); renderer.dispose(); }
  return { show, turn, focus, track, setDark, draw, dispose };
}
