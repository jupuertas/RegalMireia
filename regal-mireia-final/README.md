# Regal per a la tieta Mireia

Aplicació web (sense instal·lar res): globus 3D amb cartes d'éssers vius. Firebase + GitHub + Vercel, tot gratuït.

## Fitxers que es poden editar
- `js/config.js`: contrasenya activada, dades de Firebase i **enllaç del vídeo** (camp `video`).
- `js/carta.js`: l'escrit que surt en tocar el gos.
- `dades/Nadal_Mireia_2026_corregit.xlsx` + `tools/importa_excel.py`: cartes noves des de l'Excel
  (`python3 tools/importa_excel.py dades/Nadal_Mireia_2026_corregit.xlsx` genera `js/cartes.js` i `assets/cartes/`).

## Firebase (pla gratuït Spark)
1. Authentication > Correu/contrasenya activat > usuari `tieta@regal.app` amb la contrasenya del regal.
2. Firestore Database (mode producció) > Regles: enganxa `firestore.rules` > Publica.
3. Authentication > Configuració > Dominis autoritzats: afegeix el domini de Vercel (`xxx.vercel.app`).

## Publicar
1. GitHub: repositori **privat** amb tot el contingut d'aquesta carpeta a l'arrel (`index.html` ha de quedar a l'arrel).
2. Vercel (vercel.com > entra amb GitHub) > Add New > Project > importa el repositori > Framework: Other, sense build > Deploy.
3. Genera el QR amb l'enllaç definitiu (QR estàtic, sense caducitat).

## Instal·lar-la al mòbil
- iPhone (Safari): Compartir > Afegeix a la pantalla d'inici.
- Android (Chrome): menú ⋮ > Instal·la l'aplicació.
