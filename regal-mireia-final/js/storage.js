// Desa les fitxes a Firebase; si encara no està configurat, al navegador (mode de prova)
const esBase = id => id.startsWith("b_") || id.startsWith("xl_");
const Magatzem = (() => {
  const actiu = Boolean(CONFIG.firebase.apiKey);
  if (actiu) firebase.initializeApp(CONFIG.firebase);
  const col = () => firebase.firestore().collection("fitxes");
  const ajustos = () => firebase.firestore().collection("ajustos").doc("ocultes");
  const neteja = f => JSON.parse(JSON.stringify(f, ["domini","regne","metabolisme","tipus","pais","continent","lat","lng","nom","text","imatge","web","creada","iso","cientific","vist"]));
  const local = () => JSON.parse(localStorage.getItem("fitxes") || "[]");
  const escriu = l => localStorage.setItem("fitxes", JSON.stringify(l));
  return {
    jaDins: () => !actiu ? Promise.resolve(false) : new Promise(res => { const off = firebase.auth().onAuthStateChanged(u => { off(); res(Boolean(u)); }); }),
    async entrar(clau) {
      if (actiu) await firebase.auth().signInWithEmailAndPassword(CONFIG.email, clau);
      else if (clau !== CONFIG.contrasenyaProva) throw new Error("clau");
    },
    async llegir() {
      if (!actiu) return local();
      return (await col().get()).docs.map(d => ({ ...d.data(), id: d.id }));
    },
    async desar(f) {
      const dades = neteja({ ...f, creada: f.creada ?? Date.now() });
      if (actiu) return { ...dades, id: (await col().add(dades)).id };
      const nova = { ...dades, id: "l" + Date.now() };
      escriu([...local(), nova]);
      return nova;
    },
    // Les fitxes d'exemple es copien com a pròpies i l'original s'amaga
    async actualitzar(f) {
      if (esBase(f.id)) { const n = await this.desar(f); await this.ocultar(f.id); return n.id; }
      const dades = neteja(f);
      if (actiu) await col().doc(f.id).set(dades);
      else escriu(local().map(x => x.id === f.id ? { ...dades, id: f.id } : x));
      return f.id;
    },
    async esborrar(id) {
      if (actiu) await col().doc(id).delete();
      else escriu(local().filter(f => f.id !== id));
    },
    async ocultes() {
      if (!actiu) return JSON.parse(localStorage.getItem("ocultes") || "[]");
      const d = await ajustos().get();
      return d.exists ? d.data().ids : [];
    },
    async ocultar(id) {
      if (actiu) await ajustos().set({ ids: firebase.firestore.FieldValue.arrayUnion(id) }, { merge: true });
      else localStorage.setItem("ocultes", JSON.stringify([...new Set([...(await this.ocultes()), id])]));
    }
  };
})();

// Retalla la foto a 3:4 (mateix format a totes les cartes) i la redueix perquè càpiga al document
async function comprimirFoto(fitxer) {
  const img = await createImageBitmap(fitxer);
  const ample = Math.min(img.width, Math.floor(img.height * 3 / 4)), alt = Math.floor(ample * 4 / 3);
  const sx = (img.width - ample) / 2, sy = Math.max(0, (img.height - alt) * 0.45);
  const c = document.createElement("canvas");
  c.width = 600; c.height = 800; // sempre la mateixa mida
  const cx = c.getContext("2d"); cx.imageSmoothingQuality = "high";
  cx.drawImage(img, sx, sy, ample, alt, 0, 0, 600, 800);
  return c.toDataURL("image/jpeg", 0.8);
}
