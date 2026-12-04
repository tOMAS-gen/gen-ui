# Cambios

## 0.9.0 — 2026-12-04

- Nuevo `OneTimeSecret`: muestra un secreto una sola vez (códigos de vinculación, claves recién creadas) con bloque
  monoespaciado, caracteres agrupados opcionales, copiar con confirmación, cuenta regresiva hasta un `expiresAt`
  absoluto, ojo para mostrar/ocultar y aviso configurable. Al vencer borra el valor del DOM y deshabilita copiar.
  No usa storage, cookies ni la URL. Helpers `formatRemaining` y `groupChars`.
- Galería, README y NOMENCLATURA actualizados.

Versiones anteriores: ver los releases de GitHub.
