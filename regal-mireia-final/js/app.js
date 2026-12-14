const $ = s => document.querySelector(s);
const dialeg = $("#dialeg"), contingut = $("#contingut"), botoPin = $("#boto-pin"), botoUll = $("#boto-ull"), etiqueta = $("#etiqueta");
let món, fitxes = [], esborrany = null, carregant = false, pinsVisibles = false;

// Cartes d'un mateix país a partir de les quals es fusionen en un sol pin: 10 als països grans, 6 als petits (< 150.000 km²)
const minGrup = iso => (AREA_ISO[iso] ?? 0) < 150000 ? 6 : 10;
// Clau del país: les cartes d'un mateix país s'ajunten encara que les hagi creat algú altre o abans
const ISO_PER_NOM = Object.fromEntries(FITXES_INICIALS.map(f => [f.pais, f.iso]));
const clau = f => f.iso || ISO_PER_NOM[f.pais] || f.pais;
const domiDe = f => f.domini || "Eukarya", subDe = f => f.regne || f.metabolisme || "";
const filtre = { text: "", continent: "", pais: "", domini: "", sub: "", estat: "" };
const passaFiltre = f => {
  const eu = domiDe(f) === "Eukarya";
  const pallola = norm([f.nom, f.cientific, f.pais, nomEn(f), CONTINENTS[f.continent]?.[0], domiDe(f), f.regne, f.metabolisme].join(" "));
  return (!filtre.continent || CONTINENTS[f.continent]?.[0] === filtre.continent)
    && (!filtre.pais || clau(f) === filtre.pais) && (!filtre.domini || domiDe(f) === filtre.domini)
    && (!filtre.sub || subDe(f) === filtre.sub)
    && (!filtre.estat || (eu && (filtre.estat === "vist" ? f.vist : !f.vist)))
    && norm(filtre.text).split(/\s+/).filter(Boolean).every(m => pallola.includes(m));
};
// colors de cada regne: [color fort, color suau]
const REGNE_COLOR = { Animalia: ["#8b5a2b", "#ecd9c4"], Plantae: ["#2f9e44", "#d9f1de"], Fungi: ["#d4b978", "#fbf2da"], Protista: ["#868e96", "#e7e9ec"] };
const filtresActius = () => Object.values(filtre).filter(Boolean).length;
const mostrar = id => ["acces", "benvinguda", "mapa"].forEach(x => $("#" + x).hidden = x !== id);
const avis = t => $("#avis").textContent = t;
function node(tag, props = {}) { return Object.assign(document.createElement(tag), props); }
function obrir(...nodes) {
  contingut.replaceChildren(...nodes); dialeg.classList.remove("amb-pestanyes");
  dialeg.style.removeProperty("--vora"); dialeg.style.removeProperty("--fons");
  if (!dialeg.open) dialeg.showModal();
  dialeg.scrollTop = 0;
}
function colors(continent) {
  const c = CONTINENTS[continent] || CONTINENTS.Ocean;
  dialeg.style.setProperty("--vora", c[1]); dialeg.style.setProperty("--fons", c[2]);
}
dialeg.querySelector(".tancar").onclick = () => dialeg.close();
dialeg.onclose = () => { contingut.replaceChildren(); dialeg.classList.remove("amb-pestanyes"); }; // atura el vídeo

// ---------- Pins
const grups = new Map();
function centreGrup(l) {
  const lat = l.reduce((s, f) => s + f.lat, 0) / l.length, lng = l.reduce((s, f) => s + f.lng, 0) / l.length;
  return ubicar(lat, lng).iso === l[0].iso ? { lat, lng } : { lat: l[0].lat, lng: l[0].lng };
}
function pinsAMostrar() {
  const perPais = new Map();
  fitxes.filter(passaFiltre).forEach(f => perPais.set(clau(f), [...(perPais.get(clau(f)) || []), f]));
  const res = [];
  for (const [k, l] of perPais) {
    if (l.length >= minGrup(l[0].iso)) {
      const g = grups.get(k) || {};
      Object.assign(g, { grup: true, pais: l[0].pais, iso: l[0].iso, fitxes: l, ...centreGrup(l), continent: l[0].continent, nom: `${nomPais(l[0])} · ${l.length} cartes`, id: "g:" + k });
      grups.set(k, g); res.push(g);
    } else { grups.delete(k); res.push(...l); }
  }
  return esborrany ? [...res, esborrany] : res;
}
function pintar() {
  món.htmlElementsData(pinsVisibles ? pinsAMostrar() : []);
  refrescaMarques();
  const n = filtresActius(), chip = $("#filtres-actius");
  $("#boto-cerca").setAttribute("aria-pressed", n > 0);
  chip.hidden = n === 0;
  chip.textContent = `Filtres actius (${n}) ✕`;
}
$("#filtres-actius").onclick = () => { Object.keys(filtre).forEach(k => filtre[k] = ""); pintar(); };
function veurePins(v) {
  pinsVisibles = v; botoUll.setAttribute("aria-pressed", v);
  permetreGir(!v); pintar();
  avis(v ? "Toca una fitxa. Gira el món amb els dits." : "Toca l'ull per veure els pins.");
}
botoUll.onclick = () => món && veurePins(!pinsVisibles);

function treuEsborrany() { esborrany = null; botoPin.setAttribute("aria-pressed", false); pintar(); }
botoPin.onclick = () => {
  if (!món) return;
  if (esborrany) { treuEsborrany(); return avis("Pin cancel·lat."); }
  const { lat, lng } = món.pointOfView();
  esborrany = { esborrany: true, lat, lng, ...ubicar(lat, lng) };
  botoPin.setAttribute("aria-pressed", true);
  veurePins(true);
  avis("Arrossega el pin fins al lloc exacte i toca'l per crear la fitxa.");
};

const cb = {
  obrir: f => f.esborrany ? formulari(f) : volaA(f),
  arrossegant: f => { etiqueta.textContent = `📍 ${nomPais(f)} · ${CONTINENTS[f.continent][0]}`; etiqueta.hidden = false; },
  llarg: () => avis("Ara pots arrossegar el pin a un altre lloc."),
  solt: async (f, mogut) => {
    etiqueta.hidden = true;
    if (f.esborrany) return avis(`Pin a ${nomPais(f)}. Toca'l per crear la fitxa.`);
    if (!mogut) return;
    try { f.id = await Magatzem.actualitzar(f); pintar(); avis(`Fitxa moguda a ${nomPais(f)}.`); }
    catch (err) { console.error(err); avis("No s'ha pogut desar el canvi d'ubicació."); }
  }
};

// ---------- Accés, felicitació i vídeo
$("#form-acces").onsubmit = async e => {
  e.preventDefault();
  try { await Magatzem.entrar($("#clau").value); mostrar("benvinguda"); }
  catch { $("#error-acces").textContent = "No s'ha pogut entrar. Revisa la contrasenya i la connexió."; }
};
if (!CONFIG.demanarContrasenya) mostrar("benvinguda");
else Magatzem.jaDins().then(dins => dins && mostrar("benvinguda")); // si ja ha entrat abans, no es torna a demanar la contrasenya

$("#gos").onclick = () => {
  const v = CONFIG.video, text = CARTA.map(p => p === "" ? node("div", { className: "espai" }) : node("p", { textContent: p, className: p.startsWith("*") ? "nota" : p === "💚" ? "cor" : p.startsWith("- ") ? "signatura" : "" }));
  const yt = (v || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  obrir(...(v ? [yt
    ? node("iframe", { src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&playsinline=1`, allow: "autoplay; fullscreen", title: "El meu vídeo" })
    : node("video", { src: v, controls: true, autoplay: true, playsInline: true }),
    node("a", { href: v, target: "_blank", textContent: "Si no es veu, obre'l aquí" })] : []), ...text);
};

$("#tornar").onclick = () => mostrar("benvinguda");
$("#anar-mapa").onclick = async () => {
  mostrar("mapa");
  if (món || carregant) return;
  carregant = true;
  try {
    món = await crearGlobus($("#globus"), cb);
    const [ocultes, propies] = await Promise.all([Magatzem.ocultes(), Magatzem.llegir()]);
    fitxes = [...FITXES_INICIALS.filter(f => !ocultes.includes(f.id)), ...propies];
    fitxes.forEach(f => { const u = ubicar(f.lat, f.lng); f.iso ||= u.iso; f.continent = CONT_ISO[f.iso] || f.continent || u.continent; });
    veurePins(false);
  } catch (err) {
    console.error(err);
    avis("No s'ha pogut carregar tot. Revisa la connexió i torna a obrir la pàgina.");
  }
  carregant = false;
};

async function elimina(f) {
  if (f.esborrany) treuEsborrany();
  else {
    await (esBase(f.id) ? Magatzem.ocultar(f.id) : Magatzem.esborrar(f.id));
    fitxes = fitxes.filter(x => x !== f); pintar();
  }
  dialeg.close();
}

// ---------- Anar a una carta: el món gira, s'apropa al país i s'obre el panell del país
function volaA(f) {
  món.pointOfView({ lat: f.lat, lng: f.lng, altitude: 0.6 }, 1000);
  setTimeout(() => obrePais(clau(f), f.grup ? undefined : f), 1050);
}
function obrePais(k, inicial) {
  const l = fitxes.filter(f => clau(f) === k);
  if (!l.length) return dialeg.close();
  panell({ pais: l[0].pais, iso: l[0].iso, continent: l[0].continent, fitxes: l }, inicial);
}

// ---------- Lectura d'una carta
function fesLectura(f) {
  const eu = (f.domini || "Eukarya") === "Eukarya";
  const dades = node("div", { className: "dades" });
  const linia = (et, v, cursiva) => { const p = node("p"); p.append(et + " ", node("b", { textContent: v, className: cursiva ? "cursiva" : "" })); dades.append(p); };
  if (f.cientific) linia("Nom científic:", f.cientific, true);
  linia("Pertany al domini:", f.domini || "Eukarya");
  if (eu && f.regne) linia("És del regne:", f.regne);
  if (!eu && f.metabolisme) linia("Té un tipus de metabolisme:", f.metabolisme);
  if (eu) {
    const p = node("p", { className: "vist" }), caixa = node("input", { type: "checkbox", checked: Boolean(f.vist) });
    const quadre = node("span", { className: "caixa" }), estat = node("b");
    quadre.append(node("span", { className: "tic", textContent: "✓" }));
    const refresca = () => estat.textContent = caixa.checked ? "Vist" : "No vist, encara";
    const fila = node("label", { className: "fila-vist" });
    fila.append(caixa, quadre, estat); refresca();
    caixa.onchange = async () => {
      f.vist = caixa.checked; refresca(); refrescaMarques();
      try { f.id = await Magatzem.actualitzar(f); }
      catch (err) { console.error(err); f.vist = !caixa.checked; caixa.checked = f.vist; refresca(); refrescaMarques(); avis("No s'ha pogut desar el canvi."); }
    };
    p.append("Estat de l'albirament:", fila);
    dades.append(p);
  }
  const lectura = node("div", { className: "lectura" });
  lectura.append(node("h2", { textContent: f.nom }));
  // la imatge (sempre 3:4 i de la mateixa mida) queda a l'esquerra i el text l'envolta: sota la imatge torna a començar a l'esquerra
  if (f.imatge) lectura.append(node("img", { src: f.imatge, alt: f.nom || "" }));
  lectura.append(dades, node("p", { textContent: f.text || "" }));
  if (/^https?:\/\//i.test(f.web || "")) lectura.append(node("a", { href: f.web, target: "_blank", rel: "noopener", textContent: "Més informació: " + new URL(f.web).hostname }));
  return [lectura, node("button", { className: "boto editar", textContent: "Editar carta", onclick: () => formulari(f) })];
}

// Panell del país: totes les cartes del país en un sol bloc (de qualsevol regne o domini).
// El pas ‹ › les recorre totes; les pestanyes (dominis a l'esquerra, regnes o metabolismes a la dreta) hi salten directament.
function panell(g, inicial) {
  const dom = f => f.domini || "Eukarya", sub = f => f.regne || f.metabolisme || "";
  const ordenades = g.fitxes.map((f, i) => [f, i])
    .sort((x, y) => (x[0].creada ?? Infinity) - (y[0].creada ?? Infinity) || x[1] - y[1]).map(x => x[0]);
  let idx = Math.max(0, ordenades.indexOf(inicial || ordenades[0])), buit = false;
  let domini = dom(ordenades[idx]), cat = sub(ordenades[idx]);
  const arrel = node("div", { className: "amb-tabs" });
  const salta = i => { idx = (i + ordenades.length) % ordenades.length; domini = dom(ordenades[idx]); cat = sub(ordenades[idx]); buit = false; pinta(); };
  const pinta = () => {
    const f = ordenades[idx], esq = node("div", { className: "tabs esq" }), dre = node("div", { className: "tabs dre" });
    Object.keys(DOMINIS).forEach(d => esq.append(node("button", {
      className: d === domini ? "activa" : "", textContent: `${d} (${ordenades.filter(x => dom(x) === d).length})`,
      onclick: () => { const p = ordenades.find(x => dom(x) === d); if (p) salta(ordenades.indexOf(p)); else { domini = d; cat = ""; buit = true; pinta(); } } })));
    Object.keys(domini === "Eukarya" ? REGNES : METABOLISMES[domini]).forEach(c => dre.append(node("button", {
      className: c === cat ? "activa" : "", textContent: `${c} (${ordenades.filter(x => dom(x) === domini && sub(x) === c).length})`,
      onclick: () => { const p = ordenades.find(x => dom(x) === domini && sub(x) === c); if (p) salta(ordenades.indexOf(p)); else { cat = c; buit = true; pinta(); } } })));
    const cap = node("div", { className: "capsalera" }), carta = node("div", { className: "carta" });
    cap.append(node("b", { textContent: "📍 " + nomPais(g) }));
    if (ordenades.length > 1) cap.append(node("button", { className: "pas", textContent: "‹", onclick: () => salta(idx - 1) }), node("span", { textContent: `${idx + 1}/${ordenades.length}` }), node("button", { className: "pas", textContent: "›", onclick: () => salta(idx + 1) }));
    carta.append(cap, ...(buit ? [node("p", { textContent: "Encara no hi ha cap carta en aquest apartat." })] : fesLectura(f)));
    arrel.replaceChildren(esq, carta, dre);
    dialeg.scrollTop = 0;
  };
  pinta(); obrir(arrel); dialeg.classList.add("amb-pestanyes"); colors(g.continent);
}

// ---------- Cerca i filtres (els filtres es mantenen al món fins que s'esborrin)
const norm = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const nomEn = f => { try { return f.iso && new Intl.DisplayNames(["en"], { type: "region" }).of(f.iso); } catch { return ""; } };
$("#boto-cerca").onclick = () => {
  if (!món) return;
  const entrada = node("input", { type: "search", placeholder: "Escriu el que vulguis…", autocomplete: "off", value: filtre.text });
  const llegenda = node("div", { className: "llegenda" }), controls = node("div", { className: "filtres" }), resum = node("p", { className: "resum" }), llista = node("div", { className: "resultats" });
  const desplegable = (etiqueta, k, opcions, grups) => {
    const sel = node("select");
    sel.append(new Option("Tots", ""));
    (grups || [{ opcions }]).forEach(g => {
      const pare = g.nom ? node("optgroup", { label: g.nom }) : sel;
      g.opcions.forEach(o => pare.append(new Option(o[1], o[0])));
      if (g.nom) sel.append(pare);
    });
    sel.value = filtre[k];
    sel.onchange = () => { filtre[k] = sel.value; if (k === "domini") filtre.sub = ""; pinta(); };
    const l = node("label", { textContent: etiqueta }); l.append(sel); return l;
  };
  const pinta = () => {
    const continents = [...new Set(Object.values(CONTINENTS).map(c => c[0]))].filter(c => c !== "Oceà");
    const paisos = [...new Map(fitxes.map(f => [clau(f), nomPais(f)])).entries()].sort((x, y) => x[1].localeCompare(y[1]));
    const metabs = [...new Set(Object.values(METABOLISMES).flatMap(m => Object.keys(m)))];
    const subs = filtre.domini === "Eukarya" ? [{ opcions: Object.keys(REGNES).map(r => [r, r]) }]
      : filtre.domini ? [{ opcions: Object.keys(METABOLISMES[filtre.domini]).map(r => [r, r]) }]
      : [{ nom: "Regnes", opcions: Object.keys(REGNES).map(r => [r, r]) }, { nom: "Metabolismes", opcions: metabs.map(r => [r, r]) }];
    controls.replaceChildren(
      desplegable("Continent", "continent", continents.map(c => [c, c])),
      desplegable("País", "pais", paisos),
      desplegable("Domini", "domini", Object.keys(DOMINIS).map(d => [d, d])),
      desplegable(filtre.domini && filtre.domini !== "Eukarya" ? "Metabolisme" : filtre.domini ? "Regne" : "Regne o metabolisme", "sub", null, subs),
      desplegable("Estat de l'albirament", "estat", [["vist", "Vist"], ["novist", "No vist, encara"]]));
    llegenda.replaceChildren(...Object.entries(REGNE_COLOR).map(([r, [fort, suau]]) => node("button", {
      className: "xip" + (filtre.sub === r ? " activa" : ""), textContent: r, style: `background:${suau};border-color:${fort}`,
      onclick: () => { filtre.domini = "Eukarya"; filtre.sub = filtre.sub === r ? "" : r; pinta(); } })));
    const trobades = fitxes.filter(passaFiltre);
    resum.textContent = `${trobades.length} ${trobades.length === 1 ? "carta" : "cartes"}`;
    llista.replaceChildren(...(trobades.length
      ? trobades.map(f => node("button", { className: "resultat", textContent: `${f.nom} · ${nomPais(f)}`, style: REGNE_COLOR[f.regne] ? `background:${REGNE_COLOR[f.regne][1]};border-left:7px solid ${REGNE_COLOR[f.regne][0]}` : "",
          onclick: () => { dialeg.close(); if (!pinsVisibles) veurePins(true); volaA(f); } }))
      : [node("p", { textContent: "No hi ha cap carta amb aquests filtres." })]));
    pintar();
  };
  entrada.oninput = () => { filtre.text = entrada.value; pinta(); };
  const accions = node("div", { className: "accions" });
  accions.append(
    node("button", { className: "boto", textContent: "Veure el món", onclick: () => { dialeg.close(); if (filtresActius() && !pinsVisibles) veurePins(true); } }),
    node("button", { className: "boto perill", textContent: "Esborra filtres", onclick: () => { Object.keys(filtre).forEach(k => filtre[k] = ""); entrada.value = ""; pinta(); } }));
  pinta();
  obrir(node("h2", { textContent: "Cerca i filtres" }), entrada, llegenda, controls, resum, accions, llista);
};

// ---------- Estadístiques
$("#boto-estadistiques").onclick = () => {
  if (!món) return;
  const compta = (llista, fun) => {
    const m = new Map(); llista.forEach(x => { const k = fun(x); if (k) m.set(k, (m.get(k) || 0) + 1); });
    return [...m.entries()].sort((x, y) => y[1] - x[1]);
  };
  const barres = (titol, dades, color) => {
    const max = Math.max(1, ...dades.map(d => d[1])), sec = node("section", { className: "estad" });
    sec.append(node("h3", { textContent: titol }));
    dades.forEach(([et, n, c]) => {
      const pista = node("div", { className: "pista" }), b = node("i"), fila = node("div", { className: "barra" });
      b.style.width = n / max * 100 + "%"; b.style.background = c || color || "var(--fosc)"; pista.append(b);
      fila.append(node("span", { textContent: et }), pista, node("b", { textContent: n })); sec.append(fila);
    });
    return sec;
  };
  const eu = fitxes.filter(f => domiDe(f) === "Eukarya"), vistes = eu.filter(f => f.vist).length;
  const paisos = new Set(fitxes.map(clau)).size;
  const resum = node("div", { className: "gran" });
  resum.append(node("b", { textContent: fitxes.length }), node("span", { textContent: ` ${fitxes.length === 1 ? "ésser" : "éssers"} (cartes) a ${paisos} ${paisos === 1 ? "país" : "països"}` }));
  obrir(node("h2", { textContent: "Estadístiques" }), resum,
    barres("Albirats (domini Eukarya)", [["Vistos", vistes, "#2f9e44"], ["No vistos, encara", eu.length - vistes, "#9aa5a3"]]),
    barres("Per domini", Object.keys(DOMINIS).map(d => [d, fitxes.filter(f => domiDe(f) === d).length])),
    barres("Per regne o metabolisme", compta(fitxes, subDe).map(([n, v]) => [n, v, REGNE_COLOR[n]?.[0]])),
    barres("Per continent", compta(fitxes, f => CONTINENTS[f.continent]?.[0]).map(([n, v]) => [n, v, Object.values(CONTINENTS).find(c => c[0] === n)[1]])),
    barres("Per país", compta(fitxes, f => f.pais)));
};

// ---------- Formulari de creació i edició
function formulari(f) {
  const nou = Boolean(f.esborrany), form = node("form");
  form.innerHTML = `
    <label>Domini<select name="domini"></select></label><small id="info-domini"></small>
    <label><span id="titol-sub"></span><select name="sub" required></select></label><small id="info-sub"></small>
    <label>Nom<input name="nom" required maxlength="80"></label>
    <label>Nom científic<input name="cientific" maxlength="120"></label>
    <label>El teu text<textarea name="text" rows="5" maxlength="3000"></textarea></label>
    <label>${f.imatge ? "Canvia la foto" : "Puja una foto"}<input name="foto" type="file" accept="image/*"></label>
    <label>O enganxa l'enllaç d'una imatge<input name="enllac" type="url" placeholder="https://"></label>
    <label>Enllaç per saber-ne més (opcional)<input name="web" type="url" placeholder="https://"></label>
    <div class="accions"><button class="boto">${nou ? "Desar carta" : "Desar canvis"}</button>
    <button type="button" class="boto perill">Eliminar carta</button></div><p role="alert"></p>`;
  const { domini, sub, nom, cientific, text, web } = form.elements;
  const info = s => form.querySelector(s);
  const opcions = (sel, llista) => sel.replaceChildren(...llista.map(v => new Option(v, v)));
  const llistaSub = () => domini.value === "Eukarya" ? REGNES : METABOLISMES[domini.value];
  const canviSub = () => info("#info-sub").textContent = llistaSub()[sub.value] || "";
  const canviDomini = () => {
    info("#info-domini").textContent = DOMINIS[domini.value];
    info("#titol-sub").textContent = domini.value === "Eukarya" ? "Regne" : "Tipus de metabolisme";
    opcions(sub, Object.keys(llistaSub()));
    sub.prepend(new Option("Tria una opció", "", true, true));
    canviSub();
  };
  opcions(domini, Object.keys(DOMINIS));
  domini.value = f.domini || "Eukarya"; canviDomini();
  sub.value = f.regne || f.metabolisme || ""; canviSub();
  nom.value = f.nom || ""; cientific.value = f.cientific || ""; text.value = f.text || ""; web.value = f.web || "";
  domini.onchange = canviDomini; sub.onchange = canviSub;

  const perill = form.querySelector(".perill");
  perill.onclick = async () => {
    if (perill.textContent !== "Segur? Torna a tocar") return perill.textContent = "Segur? Torna a tocar";
    try { await elimina(f); avis("Carta eliminada."); }
    catch (err) { console.error(err); info("[role=alert]").textContent = "No s'ha pogut eliminar. Revisa la connexió."; }
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const d = new FormData(form), boto = form.querySelector(".boto"), foto = d.get("foto");
    boto.disabled = true;
    try {
      const eu = d.get("domini") === "Eukarya";
      const canvis = {
        domini: d.get("domini"), regne: eu ? d.get("sub") : undefined, metabolisme: eu ? undefined : d.get("sub"),
        tipus: undefined, cientific: d.get("cientific") || undefined, vist: eu ? f.vist : undefined, web: d.get("web") || undefined, nom: d.get("nom"), text: d.get("text"),
        imatge: foto.size ? await comprimirFoto(foto) : d.get("enllac") || f.imatge
      };
      const abans = { ...f };
      Object.assign(f, canvis);
      try {
        if (nou) {
          const n = await Magatzem.desar(f); f.id = n.id; f.creada = n.creada; delete f.esborrany;
          fitxes.push(f); esborrany = null; botoPin.setAttribute("aria-pressed", false);
        } else f.id = await Magatzem.actualitzar(f);
      } catch (err) { Object.assign(f, abans); throw err; }
      pintar(); avis("Fitxa desada 🌿"); obrePais(clau(f), f);
    } catch (err) {
      console.error(err);
      boto.disabled = false;
      info("[role=alert]").textContent = "No s'ha pogut desar. Prova amb una altra foto o revisa la connexió.";
    }
  };
  obrir(node("h2", { textContent: nou ? "Nova fitxa a " + nomPais(f) : f.nom }), ...(f.imatge ? [node("img", { src: f.imatge, alt: f.nom || "", style: "width:40%" })] : []), form);
}
