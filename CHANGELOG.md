# Cambios

## 0.10.0 — 2026-12-08

- Nuevo `CopyField`: valor de sólo lectura en monoespaciado con botón «Copiar» y confirmación (para las reglas DNS que
  se cargan en Cloudflare).
- Nuevo `DnsStatusBadge`: coincide, falta cargar, apunta a otro lado, proxy distinto, sobra y sin verificar, con textos
  en español reemplazables por `labels`.
- Nuevo `UsageMeter`: usado / tope con bytes legibles (`formatBytes`) y umbrales 80 % (advertencia) y 95 % (peligro).
- Nuevo `VersionList`: versiones con huella corta, fecha y estado (actual / anterior / fallida) y «Volver a esta» por fila.
- Nuevo `LogViewer`: registro monoespaciado con scroll, «Seguir el final», `maxLines` y sin HTML inyectado.
- Galería, README y NOMENCLATURA actualizados.

## 0.9.0 — 2026-12-04

- Nuevo `OneTimeSecret`: muestra un secreto una sola vez (códigos de vinculación, claves recién creadas) con bloque
  monoespaciado, caracteres agrupados opcionales, copiar con confirmación, cuenta regresiva hasta un `expiresAt`
  absoluto, ojo para mostrar/ocultar y aviso configurable. Al vencer borra el valor del DOM y deshabilita copiar.
  No usa storage, cookies ni la URL. Helpers `formatRemaining` y `groupChars`.
- Galería, README y NOMENCLATURA actualizados.

Versiones anteriores: ver los releases de GitHub.
