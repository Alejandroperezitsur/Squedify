# Squedify ? proceso de releases

> Idioma de notas de release: espa?ol.

## Cortar una release

1. Actualiza el n?mero de versi?n de la fuente ?nica:
   - Apps web y portafolio: `package.json`.
   - ITSUR Eats: `composeApp/build.gradle.kts` (`versionName`).
   - GuardianSOS: `app/build.gradle.kts` (`versionName` y `versionCode`).
2. Agrega la secci?n `## [1.0.0] - YYYY-MM-DD` en `CHANGELOG.md`.
3. Verifica localmente: build, lint/typecheck/pruebas y la secci?n del changelog.
4. Confirma en `main`, crea el tag anotado y haz push:

```powershell
git add -A
git commit -m "Prepara release v1.0.0"
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin main
git push origin v1.0.0
```

5. GitHub Actions valida la etiqueta contra la versi?n del proyecto y crea el Release con notas extra?das del CHANGELOG y assets con SHA-256.

## Qu? se publica

- **GitHub Pages / Firebase/Vercel:** sigue desplegando cada push v?lido a `main` (contin?a como hoy). Un tag vuelve a desplegar la versi?n etiquetada y adem?s crea el Release.
- **Assets:** ZIP del build est?tico, o APK/bundle/reglas seg?n el repo; `SHA256SUMS.txt` permite verificar integridad.
- **Tag:** debe ser un tag anotado SemVer `vX.Y.Z`; el workflow rechaza la coincidencia incorrecta.

## Qu? no se publica

- Credenciales, APK obsoletos locales, logs, claves de Firebase, datos personales ni backups privados.
- ITSUR Eats no activa Blaze ni despliega Functions desde el workflow de release: solo verifica, crea el bundle/APK y adjunta `firestore.rules`.

## Rollback

- **GitHub Pages:** vuelve al commit/tag anterior o fuerza el workflow del tag anterior; el despliegue actual se reemplaza por el artefacto estable.
- **ITSUR Eats:** usa el Release anterior como paquete verificable y `firebase hosting:rollback` en la consola/CLI para un rollback de Hosting; las reglas se restauran con el commit anterior y pruebas del emulador.
- **Vercel:** vuelve al deployment anterior desde el dashboard o promueve el commit/tag estable.
- **GuardianSOS:** publica nuevamente el APK del tag anterior; no reemplazar?s la versi?n en Play Store sin firma de release y cambio de `versionCode`.

## Regla de oro

Un release no significa "todo termina": main sigue siendo el flujo normal. Un tag significa que el commit fue seleccionado, construido, verificable y respaldado por un GitHub Release permanente.
