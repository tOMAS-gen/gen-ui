# Cambios

## 0.19.0 — 2026-12-28

- `StatusPill`: nueva prop `wrap`, para textos largos. Lo que no entra sigue en el renglón de abajo, sin pasarse del
  ancho disponible, y el punto queda a la altura del primero. Sin `wrap` sigue en un solo renglón, como siempre.
- `RecordRow`: si las acciones son más anchas que la fila, siguen en otro renglón en lugar de salirse. Las que entran no
  cambian.
- `DescriptionList`: en el celular, una palabra muy larga ya no ensancha la lista.

## 0.18.0 — 2026-12-22

- Nuevos `PhotoFrame` y `PhotoFrameEditor`: una foto entera dentro de un lugar con forma (rectángulo, arco, esquina o
  círculo) y proporción, y cómo acomodarla: arrastrando, con dos dedos, con el teclado o con botones.
- Nuevo `AlertInView`: un `InlineAlert` que, si al aparecer queda fuera de la ventana, corre la pantalla lo justo.

## 0.17.0 — 2026-12-21

- Marca Palette Studio. `BrandLogo` suma `mark="palette"` con `layout` (`stacked` o `line`): el logotipo en curvas, que
  sigue al tema claro u oscuro. Sin `mark` es el de siempre. Nuevo `PaletteIcon`, para donde el logotipo no entra.
- Temas `themes/palette.css` y `themes/palette-scope.css` (`data-brand="palette"`), con contraste AA en claro y oscuro y
  un solo rojo de peligro. Si la marca acotada abarca la pantalla entera, alcanza también a lo que se monta en `body` (menús).
- `AuthSplit`: nueva prop `brand`, como en `AuthLayout` y `AppShell`.
- `AppShell`: nueva prop `brandCompact`, lo que reemplaza a `brand` en la barra superior con el menú contraído.
- Correo: marca `palette`, con su logotipo como imagen adjunta. Quien manda el correo suma `emailAttachments(marca)`, que
  para las otras marcas viene vacía. Los correos de las demás no cambian.

## 0.16.0 — 2026-12-19

- Correo: nuevo `EmailLink`, un enlace dentro de un párrafo (color de la marca y subrayado). En la versión en texto
  queda la dirección. Solo enlaza direcciones `http(s)://`.

## 0.15.0 — 2026-12-17

- Nuevo `StageProgress`: avance por etapas al estilo de una ejecución de trabajos (girando, ✓ o ✗, tiempo de cada
  una y su registro, que se abre al tocarla y sigue el final). Con `formatStageDuration` y `STAGE_STATE_LABELS`.

## 0.14.0 — 2026-12-15

- `NavItem`: nueva prop `brand` para escribir un producto ›gen como logotipo en el menú (›gen con el color de marca +
  producto). `label` sigue siendo el nombre accesible y el tooltip del rail.

## 0.13.0 — 2026-12-15

- Nuevo `Steps`: indicador de pasos de un asistente; con `onSelect` se puede volver a un paso ya hecho.

## 0.12.1 — 2026-12-14

- `StatCard` en el teléfono: el número va más chico, para que una palabra no se parta («Entregado»).

## 0.12.0 — 2026-12-14

- Nuevo `ButtonRow`: fila de botones separados que baja de renglón si no entran.
- `NavItem`: una etiqueta larga ocupa hasta dos renglones en vez de cortarse con puntos suspensivos.
- `StatCard`: un valor largo corta de renglón en vez de ensanchar la página en el teléfono.

## 0.11.0 — 2026-12-14

- Nuevo `SplitLayout`: contenido con un panel de detalle fijo a la derecha; si el contenedor es angosto (menos de
  880 px) se apila y, al cambiar `asideKey`, lleva el panel a la vista y le da el foco.
- `DataTable`: `isRowSelected` marca la fila elegida (`aria-selected`, y `aria-current` en su link).
- `DataTable`: `groups` agrupa las filas bajo encabezados plegables (`onToggleGroup`), en una sola tabla. `rows` pasa a
  ser opcional. Compatible con lo anterior.
- Galería, README y NOMENCLATURA actualizados.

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
