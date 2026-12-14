# Regal per a la tieta Mireia

## Provar-ho
Descomprimeix i obre `index.html` (cal internet). Contrasenya de prova: `gatet`.
En mode de prova les fitxes només es desen en aquell navegador.

## Firebase (pla gratuït Spark)
1. console.firebase.google.com > Crear projecte > Afegir app web. Copia la configuració a `js/config.js`.
2. Authentication > activa "Correu/contrasenya" > Afegeix l'usuari `tieta@regal.app` amb la contrasenya del regal.
3. Firestore Database > Crear > pestanya Regles: enganxa `firestore.rules` i publica.
4. Esborra el valor de `contrasenyaProva`.

## Publicar
1. Puja aquesta carpeta a un repositori **privat** de GitHub.
2. vercel.com > Add New > Project > importa'l (Framework: Other, sense build) > Deploy.
3. Firebase > Authentication > Settings > Authorized domains: afegeix el domini de Vercel.
4. Genera el QR amb l'enllaç definitiu.

## Vídeo
A `js/config.js`, camp `video`: un enllaç de YouTube ocult (recomanat) o `assets/video.mp4`.

## Icona a la pantalla d'inici
Ja està inclosa (`manifest.webmanifest` i `assets/icona-*.png`). Un cop publicat a Vercel:
- iPhone (Safari): Compartir > Afegeix a la pantalla d'inici.
- Android (Chrome): menú ⋮ > Instal·la l'aplicació / Afegeix a la pantalla d'inici.
