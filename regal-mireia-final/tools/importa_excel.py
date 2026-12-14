"""Converteix l'Excel de cartes en js/cartes.js + imatges (assets/cartes/).
Ús:  python3 tools/importa_excel.py dades/Nadal_Mireia_2026_corregit.xlsx
Columnes: País | Domini | Regne | Nom (Nom científic) | Text | Foto (imatge posada sobre la fila) | [Latitud] | [Longitud] | [Enllaç]
Les imatges: es treuen les franges negres i es retallen sempre a 3:4."""
import io, json, math, re, sys, unicodedata, glob, os, openpyxl
import numpy as np
from PIL import Image, ImageFilter

norm = lambda s: unicodedata.normalize("NFD", str(s)).encode("ascii", "ignore").decode().lower().strip()
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", norm(s)).strip("-")[:40]

# codi ISO: (nom en català, latitud, longitud del centre)
CENTRES = {"FI": ("Finlàndia", 64, 26), "NO": ("Noruega", 61, 8.5), "DK": ("Dinamarca", 55.7, 11.5), "DE": ("Alemanya", 51, 10),
  "CZ": ("Txèquia", 49.8, 15.5), "HU": ("Hongria", 47.2, 19.5), "HR": ("Croàcia", 44.6, 15.2), "AL": ("Albània", 41.1, 20),
  "GR": ("Grècia", 37.8, 21), "IN": ("Índia", 22, 79), "TH": ("Tailàndia", 15.5, 101), "VN": ("Vietnam", 16, 107.5),
  "CN": ("Xina", 32, 104), "JP": ("Japó", 36, 138), "PH": ("Filipines", 10, 124), "ID": ("Indonèsia", -8.6, 119.5), "SG": ("Singapur", 1.35, 103.8)}
# totes les maneres d'escriure cada país a l'Excel -> codi (sense accents ni majúscules)
ALIES = {"finlandia": "FI", "noruega": "NO", "dinamarca": "DK", "alemanya": "DE", "republica txeca": "CZ", "txequia": "CZ", "republica checa": "CZ",
  "chequia": "CZ", "hongria": "HU", "croacia": "HR", "albania": "AL", "grecia": "GR", "india": "IN", "tailandia": "TH", "vietnam": "VN",
  "xina": "CN", "japo": "JP", "filipines": "PH", "indonesia": "ID", "singapur": "SG"}
CONTINENT = {i: "Europe" for i in ("FI", "NO", "DK", "DE", "CZ", "HU", "HR", "AL", "GR")} | {i: "Asia" for i in ("IN", "TH", "VN", "CN", "JP", "PH", "ID", "SG")}
REGNES = {"animal": "Animalia", "animalia": "Animalia", "planta": "Plantae", "plantae": "Plantae", "flor": "Plantae",
  "fong": "Fungi", "fongs": "Fungi", "fungi": "Fungi", "protista": "Protista", "protists": "Protista"}
# regnes que falten o que estaven malament a l'Excel (revisat a mà)
REGNE_REVISAT = {"foca comuna (phoca vitulina)": "Animalia", "foc comu (phoca vitulina)": "Animalia", "margarida (argyranthemum frutescens / leucanthemum vulgare)": "Plantae",
  "planta de la pinya (ananas comosus)": "Plantae", "melo amarg / bitter gourd (momordica charantia)": "Plantae"}
NOM_REVISAT = {"foc comu (phoca vitulina)": "Foca comuna (Phoca vitulina)"}
MANG = (12.91, 74.86)  # Mangalore, on fa el voluntariat
# ubicació aproximada deduïda del text (es pot moure després arrossegant el pin). None = al centre del país, repartit
PUNTS = {k: v for k, v in {
 "Ren (Rangifer tarandus)": (69.2, 19.8), "Ant (Alces alces)": (61.2, 11.0), "Marsopa comuna (Phocoena phocoena)": (60.4, 5.0),
 "Bou mesquer (Ovibos moschatus)": (62.3, 9.6), "Guineu àrtica (Vulpes lagopus)": (60.2, 7.5), "Ós polar (Ursus maritimus)": (78.5, 16.0),
 "Eriçó de mar (Echinoidea)": (68.3, 14.5),
 "Àguila pescadora (Pandion haliaetus)": (62.6, 27.6), "Ós bru (Ursus arctos)": (64.2, 29.6), "Cigne cantaire (Cygnus cygnus)": (65.0, 25.8),
 "Foca anellada del Saimaa (Pusa hispida saimensis)": (61.5, 28.3), "Lliri de les valls (Convallaria majalis)": (61.0, 25.5),
 "Cloudberry / Móra de pantà (Rubus chamaemorus)": (67.6, 26.6),
 "Homo no molt sapiens": (55.68, 12.57), "Cigne mut (Cygnus olor)": (56.2, 10.2), "Foc comú (Phoca vitulina)": (55.2, 8.5), "Foca comuna (Phoca vitulina)": (55.2, 8.5),
 "Margarida (Argyranthemum frutescens / Leucanthemum vulgare)": (55.4, 10.4), "Cérvol comú (Cervus elaphus)": (56.6, 9.0),
 "Esquirol roig europeu (Sciurus vulgaris)": (52.52, 13.30), "Linx eurasiàtic (Lynx lynx)": (51.8, 10.6),
 "Gat salvatge europeu (Felis silvestris)": (50.4, 6.4), "Edelweiss (Leontopodium nivale)": (47.65, 11.0),
 "Llúdria eurasiàtica (Lutra lutra)": (49.0, 14.5),
 "Bou gris d'Hongria (Bos taurus hungaricus)": (47.58, 21.15), "Cavall Nonius (Equus caballus)": (46.32, 20.82), "Otarda comuna (Otis tarda)": (46.8, 19.5),
 "Marta comuna / Marta dels pins (Martes martes)": (45.4, 14.8), "Voltor comú (Gyps fulvus)": (44.96, 14.4), "Proteu (Proteus anguinus)": (44.6, 15.5),
 "Gos de raça dàlmata (Canis lupus familiaris)": (43.5, 16.4),
 "Àguila daurada (Aquila chrysaetos)": (42.4, 19.8), "Linx dels Balcans (Lynx lynx balcanicus)": (41.9, 20.4), "Pelicà cresp (Pelecanus crispus)": (40.9, 19.5),
 "Joana Puertas Borràs (Homo sapiens (suposadament))": (37.975, 23.722), "Gat de carrer grec (Felis catus)": (38.03, 23.55), "Ànec mut o mesquer (Cairina moschata)": (38.5, 25.9),
 "Careta / Tortuga boba (Caretta caretta)": (37.8, 20.8), "Tigre de Bengala (Panthera tigris tigris)": (21.95, 88.85)}.items()}
PUNTS = {norm(k): v for k, v in PUNTS.items()}
LLOC_PAIS = {"IN": MANG}  # lloc per defecte d'un país quan una carta no en té (Índia: voluntariat a Mangalore)
FOCUS = {norm("Foca anellada del Saimaa (Pusa hispida saimensis)"): (1.0, 0.5), norm("Ant (Alces alces)"): (0.3, 0.5), norm("Ren (Rangifer tarandus)"): (0.5, 0.62)}  # punt del retall (x, y) de 0 a 1

def treu_negre(im):
    """Treu les franges (quasi) negres de dalt, baix i costats."""
    a = np.asarray(im); h, w = a.shape[:2]; fosc = a.max(axis=2) < 38
    f, c = fosc.mean(axis=1), fosc.mean(axis=0); t = b = l = r = 0
    while t < h - 1 and f[t] > 0.97: t += 1
    while b < h - 1 - t and f[h - 1 - b] > 0.97: b += 1
    while l < w - 1 and c[l] > 0.97: l += 1
    while r < w - 1 - l and c[w - 1 - r] > 0.97: r += 1
    return im.crop((l, t, w - r, h - b)), (t, b, l, r)

def retalla(dades, focus):
    im, tret = treu_negre(Image.open(io.BytesIO(dades)).convert("RGB")); w, h = im.size
    cw, ch = (int(h * 3 / 4), h) if w / h > 0.75 else (w, int(w * 4 / 3))
    x = int((w - cw) * focus[0]); y = int((h - ch) * focus[1])
    im = im.crop((x, y, x + cw, y + ch))
    petita = cw < 600
    im = im.resize((600, 800), Image.LANCZOS)  # totes les cartes: exactament 600x800 (3:4)
    if petita: im = im.filter(ImageFilter.UnsharpMask(radius=1.5, percent=70, threshold=2))  # suavitza el pixelat de les fotos petites
    return im, tret

def main(xlsx):
    ws = openpyxl.load_workbook(xlsx).active
    imatges = {im.anchor._from.row + 1: im._data() for im in ws._images}
    cap = [str(c.value or "") for c in ws[1]]
    col = lambda n: cap.index(n) + 1 if n in cap else None
    for old in glob.glob("assets/cartes/*.jpg"): os.remove(old)
    res, vistos_ids, vistos_img = [], set(), set()
    for r in range(2, ws.max_row + 1):
        v = lambda n: ws.cell(r, col(n)).value if col(n) else None
        complet, pais = v("Nom"), v("País")
        if not complet or not pais: continue
        if norm(pais) not in ALIES: print(f"⚠ fila {r}: país desconegut «{pais}» — afegeix-lo a ALIES"); continue
        iso = ALIES[norm(pais)]; ca, lat0, lng0 = CENTRES[iso]
        k = norm(complet); complet = NOM_REVISAT.get(k, complet)
        m = re.match(r"^(.*?)\s*\((.*)\)\s*$", complet)
        nom, cient = (m[1], m[2]) if m else (complet, None)
        nom = nom[:1].upper() + nom[1:]; cient = v("Nom científic") or cient
        regne_xl = REGNES.get(norm(v("Regne") or ""))
        regne = REGNE_REVISAT.get(k, regne_xl)
        if regne != regne_xl: print(f"  ↻ regne fila {r} {nom}: {regne_xl or 'buit'} → {regne}")
        if not regne: print(f"⚠ fila {r}: sense regne"); continue
        web = next((str(ws.cell(r, c).value) for c in range(6, 28) if str(ws.cell(r, c).value or "").startswith("http")), None) or v("Enllaç")
        p = PUNTS.get(k) if not (v("Latitud") and v("Longitud")) else (v("Latitud"), v("Longitud"))
        if p is None and iso in LLOC_PAIS: p = LLOC_PAIS[iso]
        base_id = f"xl_{iso.lower()}_{slug(nom)}"
        if base_id in vistos_ids: base_id += f"-{r}"
        vistos_ids.add(base_id)
        f = {"id": base_id, "creada": -1000 + len(res), "domini": v("Domini") or "Eukarya", "regne": regne, "pais": ca, "iso": iso, "continent": CONTINENT[iso],
             "_aprox": p is None, "lat": float((p or (lat0, lng0))[0]), "lng": float((p or (lat0, lng0))[1]), "nom": nom, "text": (v("Text") or "").strip()}
        if cient: f["cientific"] = cient
        if web: f["web"] = web
        if r in imatges:
            nomf = f"assets/cartes/{iso.lower()}-{slug(nom)}.jpg"
            if nomf in vistos_img: nomf = nomf.replace(".jpg", f"-{r}.jpg")
            vistos_img.add(nomf)
            im, tret = retalla(imatges[r], FOCUS.get(k, (0.5, 0.5)))
            im.save(nomf, quality=82, optimize=True); f["imatge"] = nomf
            if any(tret): print(f"  ✂ fila {r} {nom}: franges negres tretes (dalt {tret[0]}, baix {tret[1]}, esq {tret[2]}, dre {tret[3]} px)")
        else: print("⚠ sense imatge:", nom)
        res.append(f)
    # pins que cauen al mateix punt: es reparteixen una mica en cercle perquè no es tapin
    grups = {}
    for f in res: grups.setdefault((round(f["lat"], 3), round(f["lng"], 3)), []).append(f)
    for l in grups.values():
        if len(l) > 1:
            rad = 1.0 if l[0]["_aprox"] else 0.15
            for i, f in enumerate(l):
                ang = 2 * math.pi * i / len(l)
                f["lat"] = round(f["lat"] + rad * math.sin(ang), 4); f["lng"] = round(f["lng"] + rad * math.cos(ang) / max(0.2, math.cos(math.radians(f["lat"]))), 4)
    print("cartes sense lloc concret (al centre del país):", [(f["pais"], f["nom"]) for f in res if f["_aprox"]])
    for f in res: f.pop("_aprox")
    open("js/cartes.js", "w").write("// Generat per tools/importa_excel.py — no s'edita a mà\nconst CARTES_EXCEL = " + json.dumps(res, ensure_ascii=False, indent=1) + ";\n")
    from collections import Counter
    print(len(res), "cartes;", dict(Counter(f["pais"] for f in res)))
    print("noms de país per codi:", {i: sorted({f["pais"] for f in res if f["iso"] == i}) for i in sorted({f["iso"] for f in res})})

main(sys.argv[1])
