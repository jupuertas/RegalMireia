const CONTINENTS = {
  "Europe":["Europa","#3e63dd","#e8eeff"], "Asia":["Àsia","#e5484d","#fdeaea"], "Africa":["Àfrica","#f5d90a","#fff7c2"],
  "North America":["Amèrica","#30a46c","#e2f5ea"], "South America":["Amèrica","#30a46c","#e2f5ea"],
  "Oceania":["Oceania","#f76808","#ffeddc"], "Antarctica":["Antàrtida","#8ba3b5","#eef2f5"], "Ocean":["Oceà","#0897b3","#e0f4f8"]
};
const CDN = "https://cdn.jsdelivr.net/npm/globe.gl@2.45.0/example/";
const IMG = "https://cdn.jsdelivr.net/npm/three-globe@2.45.0/example/img/";
let paisos = [];

// Nom en anglès amb la traducció al català entre parèntesis: "Norway (Noruega)"
function nomPais(f) {
  let en; try { en = f.iso && new Intl.DisplayNames(["en"], { type: "region" }).of(f.iso); } catch {}
  return en && en !== f.pais ? `${en} (${f.pais})` : f.pais;
}

const icona = f => ({ animal: "🐾", flor: "🌸", insecte: "🐞" }[f.tipus] || { Animalia: "🐾", Plantae: "🌿", Fungi: "🍄", Protista: "🔬", Bacteria: "🦠", Archaea: "🌋" }[f.regne || f.domini] || "➕");

// Còpia lleugerament més gran de la Terra amb la textura de núvols
function posarNuvols(món, url) {
  let terra;
  món.scene().traverse(o => {
    if (o.isMesh && o.material.map && o.geometry.parameters?.radius === món.getGlobeRadius()) terra = o;
  });
  if (!terra) return;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const mapa = new terra.material.map.constructor(img);
    mapa.colorSpace = terra.material.map.colorSpace;
    mapa.needsUpdate = true;
    const material = terra.material.clone();
    Object.assign(material, { map: mapa, bumpMap: null, transparent: true, depthWrite: false });
    const nuvols = terra.clone(false);
    nuvols.material = material;
    nuvols.scale.multiplyScalar(1.006);
    nuvols.raycast = () => {};
    terra.parent.add(nuvols);
    (function gira() { nuvols.rotation.y -= 0.0001; requestAnimationFrame(gira); })();
  };
  img.src = url;
}

// el mapa no porta el codi de Noruega, França, etc. (-99): s'hi posa a mà
const isoDe = prop => [prop.ISO_A2_EH, prop.ISO_A2].find(c => /^[A-Z]{2}$/.test(c || "")) || { Norway: "NO", France: "FR", "Northern Cyprus": "CY", Somaliland: "SO" }[prop.ADMIN];
const CONT_ISO = {}, AREA_ISO = {}; // continent i superfície (km²) de cada país
function areaKm2(geom) {
  const pols = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  const anell = r => {
    const k = Math.cos(r.reduce((s, p) => s + p[1], 0) / r.length * Math.PI / 180); let a = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * k * r[i][1] - r[i][0] * k * r[j][1];
    return Math.abs(a / 2) * 111.32 * 110.57;
  };
  return pols.reduce((s, p) => s + anell(p[0]) - p.slice(1).reduce((t, h) => t + anell(h), 0), 0);
} // continent de cada país: tots els pins d'un país (també les illes) tenen el seu color

function dinsAnell([x, y], anell) {
  let dins = false;
  for (let i = 0, j = anell.length - 1; i < anell.length; j = i++) {
    const [xi, yi] = anell[i], [xj, yj] = anell[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) dins = !dins;
  }
  return dins;
}

// Retorna el continent i el país; a prop de la costa o en illes petites agafa el més proper
function ubicar(lat, lng) {
  const poligons = p => p.geometry.type === "Polygon" ? [p.geometry.coordinates] : p.geometry.coordinates;
  let trobat = paisos.find(p => poligons(p).some(pol => dinsAnell([lng, lat], pol[0])));
  if (!trobat) {
    let min = 5; // graus
    for (const p of paisos) for (const pol of poligons(p)) for (const [x, y] of pol[0]) {
      const d = Math.hypot((x - lng) * Math.cos(lat * Math.PI / 180), y - lat);
      if (d < min) { min = d; trobat = p; }
    }
  }
  if (!trobat) return { continent: "Ocean", pais: "Enmig del mar", iso: undefined };
  const prop = trobat.properties;
  let continent = CONTINENTS[prop.CONTINENT] ? prop.CONTINENT : "Ocean";
  if (prop.ADMIN === "Russia" && (lng > 60 || lng < 0)) continent = "Asia";
  let pais = prop.ADMIN;
  // el mapa no porta el codi de Noruega, França, etc. (-99): s'hi posa a mà
  const iso = isoDe(prop);
  try { pais = new Intl.DisplayNames(["ca"], { type: "region" }).of(iso) || pais; } catch {}
  pais = { "República Txeca": "Txèquia" }[pais] || pais;
  return { continent, pais, iso };
}

let globus, interactuant = false, permetGir = true, espera;
const marques = new Set();

const PIN_SVG = '<svg viewBox="0 0 32 40" width="32" height="40" aria-hidden="true"><path d="M16 39C16 39 3 26 3 15a13 13 0 0 1 26 0c0 11-13 24-13 24z" stroke="#fff" stroke-width="2.5"/><text x="16" y="15.5" text-anchor="middle" dominant-baseline="central" font-size="14" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif"></text><g class="pota" fill="#111" style="display:none"><ellipse cx="16" cy="19.2" rx="4.4" ry="3.5"/><circle cx="10.6" cy="14.4" r="2"/><circle cx="14" cy="11" r="2"/><circle cx="18" cy="11" r="2"/><circle cx="21.4" cy="14.4" r="2"/></g></svg>';

function estilMarca(m) {
  const f = m._f, b = m.firstChild;
  f.continent ||= ubicar(f.lat, f.lng).continent;
  const camí = b.querySelector("path");
  camí.setAttribute("fill", CONTINENTS[f.continent][1]);
  camí.setAttribute("stroke", f.vist && (f.domini || "Eukarya") === "Eukarya" ? "#3fd35f" : "#fff");
  const ic = f.esborrany ? "➕" : f.grup ? "🤍" : icona(f), pota = ic === "🐾";
  b.querySelector(".pota").style.display = pota ? "" : "none"; // les potes es dibuixen en negre
  b.querySelector("text").textContent = pota ? "" : ic;
  b.classList.toggle("grup", Boolean(f.grup));
  b.classList.toggle("esborrany", Boolean(f.esborrany));
  b.setAttribute("aria-label", f.nom || "Pin nou");
}
const refrescaMarques = () => marques.forEach(estilMarca);
function repinta() { globus.htmlElementsData([...globus.htmlElementsData()]); refrescaMarques(); }
function permetreGir(b) { permetGir = b; if (globus) globus.controls().autoRotate = b && !interactuant; }

// Només es veuen els pins de la cara del món que tenim davant
function filtrarCara() {
  const c = globus.camera().position, R2 = globus.getGlobeRadius() ** 2;
  const mida = Math.min(1.15, Math.max(0.5, 320 / Math.hypot(c.x, c.y, c.z))); // més lluny, més petits (mai desapareixen)
  for (const m of marques) {
    if (!m.isConnected) { marques.delete(m); continue; }
    const p = globus.getCoords(m._f.lat, m._f.lng, 0);
    m.firstChild.style.visibility = p.x * c.x + p.y * c.y + p.z * c.z > R2 * 0.99 ? "visible" : "hidden";
    if (Math.abs((m._s || 0) - mida) > 0.01) { m._s = mida; m.firstChild.style.setProperty("--s", mida); }
  }
}

// Tocar = obrir la fitxa. Pin nou = es pot arrossegar. Pin existent = 3 s premut per moure'l.
function gest(b, f, cb) {
  let inici, desfas, temps, arrossegant = false, mogut = false;
  const comença = () => { arrossegant = true; b.classList.add("movent"); globus.controls().enabled = false; cb.arrossegant(f); };
  b.oncontextmenu = e => e.preventDefault();
  b.onkeydown = e => e.key === "Enter" && cb.obrir(f);
  b.onpointerdown = e => {
    e.stopPropagation(); b.setPointerCapture(e.pointerId);
    const t = globus.getScreenCoords(f.lat, f.lng);
    inici = { x: e.clientX, y: e.clientY }; desfas = { x: e.clientX - t.x, y: e.clientY - t.y }; mogut = false;
    if (f.esborrany) comença();
    else if (!f.grup) temps = setTimeout(() => { comença(); navigator.vibrate?.(60); cb.llarg(f); }, 3000);
  };
  b.onpointermove = e => {
    if (Math.hypot(e.clientX - inici.x, e.clientY - inici.y) > 8) { if (!arrossegant) clearTimeout(temps); else mogut = true; }
    if (!arrossegant) return;
    const g = globus.toGlobeCoords(e.clientX - desfas.x, e.clientY - desfas.y);
    if (!g) return;
    Object.assign(f, { lat: g.lat, lng: g.lng }, ubicar(g.lat, g.lng));
    repinta(); cb.arrossegant(f);
  };
  b.onpointerup = b.onpointercancel = e => {
    e.stopPropagation(); clearTimeout(temps);
    if (arrossegant) {
      arrossegant = false; b.classList.remove("movent"); globus.controls().enabled = true;
      cb.solt(f, mogut);
      if (!mogut && f.esborrany && e.type === "pointerup") cb.obrir(f);
    } else if (e.type === "pointerup" && !mogut && Math.hypot(e.clientX - inici.x, e.clientY - inici.y) <= 8) cb.obrir(f);
  };
}

async function crearGlobus(el, cb) {
  const A = window.ASSETS || {
    terra: IMG + "earth-blue-marble.jpg", relleu: IMG + "earth-topology.png",
    cel: IMG + "night-sky.png", nuvols: CDN + "clouds/clouds.png"
  };
  const geo = window.GEO || await fetch(CDN + "datasets/ne_110m_admin_0_countries.geojson").then(r => r.json());
  paisos = geo.features;
  paisos.forEach(p => { const i = isoDe(p.properties); if (i && !CONT_ISO[i]) CONT_ISO[i] = p.properties.CONTINENT; if (i) AREA_ISO[i] = (AREA_ISO[i] || 0) + areaKm2(p.geometry); });
  const món = globus = new Globe(el)
    .globeImageUrl(A.terra)
    .bumpImageUrl(A.relleu)
    .backgroundImageUrl(A.cel)
    .onGlobeReady(() => posarNuvols(món, A.nuvols))
    .htmlAltitude(0)
    .htmlTransitionDuration(0)
    .htmlElement(f => {
      const marca = document.createElement("div"), b = document.createElement("button");
      marca.className = "marca"; marca._f = f;
      b.innerHTML = PIN_SVG; marca.append(b);
      marques.add(marca); estilMarca(marca); gest(b, f, cb);
      return marca;
    });

  const mida = () => món.width(innerWidth).height(innerHeight);
  mida(); addEventListener("resize", mida);
  món.pointOfView({ lat: 35, lng: 40, altitude: 2.2 });
  const c = món.controls();
  c.autoRotate = true; c.autoRotateSpeed = 0.4;
  c.addEventListener("start", () => { interactuant = true; c.autoRotate = false; clearTimeout(espera); });
  c.addEventListener("end", () => { interactuant = false; espera = setTimeout(() => c.autoRotate = permetGir, 4000); });
  (function cara() { filtrarCara(); requestAnimationFrame(cara); })();
  return món;
}
