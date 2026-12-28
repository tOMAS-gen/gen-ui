# gen-ui

Biblioteca general de componentes, estilos y ejemplos para React y Flutter.
La identidad de **›gen UI** usa naranja `#F97316` como color principal.

El sistema visual sale de genwork (que a su vez sigue a genstock). Las reglas están en
[DESIGN.md](DESIGN.md) y los nombres comunes en [NOMENCLATURA.md](NOMENCLATURA.md).

## Uso en una app Next.js

```bash
npm install https://github.com/tOMAS-gen/gen-ui/releases/download/v0.1.0/gen-ui-0.1.0.tgz
```

```ts
// next.config.ts — el paquete se publica como fuente TS/TSX, sin build.
const nextConfig = { transpilePackages: ["@gen/ui"] };
```

```tsx
// src/app/layout.tsx
import { Montserrat, Roboto_Mono } from "next/font/google";
import Link from "next/link";
import "@gen/ui/styles.css";
import "@gen/ui/themes/ui.css"; // siempre DESPUÉS de styles.css
import { GenUIProvider, ThemeScript, ToastProvider } from "@gen/ui";

const sans = Montserrat({ subsets: ["latin"], variable: "--font-sans" });
const mono = Roboto_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <ThemeScript storageKey="gs:theme" />
      </head>
      <body>
        <GenUIProvider linkComponent={Link} storagePrefix="gs:">
          <ToastProvider>{children}</ToastProvider>
        </GenUIProvider>
      </body>
    </html>
  );
}
```

`GenUIProvider` necesita un componente cliente para recibir `next/link`; ver `gen-saas/src/app/providers.tsx`.

Íconos: `import { Server, Globe } from "@gen/ui/icons"` (Material Symbols Outlined en SVG, sin fuentes).
Tailwind (opcional): `presets: [require("@gen/ui/tailwind-preset")]`.

## Correos (`@gen/ui/email`)

Piezas para armar correos con la marca de cada plataforma, hechas con [React Email](https://react.email). Los
clientes de correo no entienden variables CSS ni clases: los temas son valores fijos (`emailThemes`) y los estilos
van en línea. Necesitan `react-email` en la app que arma los correos (dependencia par opcional; las apps que solo
usan la interfaz no lo instalan).

```tsx
import { render, toPlainText } from "react-email";
import { EmailButton, EmailHeading, EmailLayout, EmailText } from "@gen/ui/email";

const html = await render(
  <EmailLayout marca="gen" preview="Te invitaron al panel de ›gen">
    <EmailHeading>Te invitaron al panel</EmailHeading>
    <EmailText>Para entrar, creá tu contraseña.</EmailText>
    <EmailButton href={enlace}>Crear contraseña</EmailButton>
  </EmailLayout>,
);
const text = toPlainText(html);
```

| Pieza | Para qué |
| --- | --- |
| `EmailLayout` (`marca`, `preview`) | Estructura: logotipo de texto (`›gen`, `›genstock`, `›genwork`; `›genui` en la galería) o dibujado (Palette Studio), tarjeta y aviso "Este es un correo automático, no lo respondas." al pie |
| `EmailHeading` | Título, uno por correo |
| `EmailText` (`muted`) | Párrafo; `muted` para aclaraciones |
| `EmailButton` (`href`) | Acción principal (también se ve en Outlook) |
| `EmailLink` (`href`) | Enlace dentro de un párrafo; sin `children` muestra la dirección. Solo `http(s)://` |
| `EmailCode` | Códigos y enlaces para copiar a mano |
| `EmailDivider` | Separador |

Temas: `ui` (la identidad de gen-ui, la que usa la galería), `gen`, `genstock`, `genwork` y `palette` (cada producto usa
el suyo). Vista previa: pantalla **Correos** del catálogo (`npm run dev`, `?screen=email`), con `ui` y `palette`.

`palette` lleva su logotipo dibujado como imagen adjunta (los clientes de correo no muestran SVG ni `data:`). Al mandar el
correo hay que adjuntarla; para las demás marcas la lista viene vacía:

```ts
import { emailAttachments } from "@gen/ui/email";
await transport.sendMail({ from, to, subject, html, text, attachments: emailAttachments("palette") }); // nodemailer
```

## Tema UI

Importá `@gen/ui/themes/ui.css` después de los estilos compartidos. El color principal es `#F97316`.
El texto usa `#C2410C` en claro y `#FB923C` en oscuro para mantener contraste. Los botones naranjas
usan texto oscuro. Los colores semánticos de éxito, advertencia y error conservan su significado.

## Marca Palette Studio

Es la única con logotipo dibujado, en curvas: no hace falta cargar sus fuentes.

```tsx
import "@gen/ui/themes/palette.css"; // toda la app; o palette-scope.css + <div data-brand="palette"> para una parte
import { AppShell, AuthSplit, BrandLogo, PaletteIcon } from "@gen/ui";

<AuthSplit brand={<BrandLogo mark="palette" layout="stacked" />} … />
<AppShell brand={<BrandLogo mark="palette" />} brandCompact={<PaletteIcon size={24} aria-label="Palette Studio" />} … />
<NavItem icon={PaletteIcon} label="Palette Studio" … />
```

- Colores: borravino `#5C0F32` y petróleo `#0B7478` en claro; rosa `#FFD3E0` y petróleo claro `#5FD0CC` en oscuro. El
  logotipo y el ícono cambian solos con `data-theme`. El color principal de los controles es el borravino en claro y el
  rosa en oscuro.
- Tamaño mínimo: 140 px de ancho en una línea, 120 px apilado. Donde no entra va el ícono (mínimo 16 px), nunca los dos
  juntos. Aire alrededor: el alto de la «e».
- Apilado, alineado a la izquierda; en encabezados centrados, en una línea.
- Los títulos y controles siguen en Montserrat: Abril Fatface es para las piezas de Palette, no para la interfaz.

## Desarrollo

```bash
npm install
npm run build:flutter # prepara las vistas previas Flutter (requiere Flutter 3.44+)
npm run dev        # catálogo en http://localhost:5180 con tema claro y oscuro
npm test           # vitest + Testing Library
npm run typecheck
```

La galería (`@gen/ui/gallery`) también se monta en la ruta `/ui` de cada producto.

## Catálogo de pantallas React y Flutter

El playground es una biblioteca general de **›gen UI** con color principal **naranja `#F97316`**.
Incluye login, registro, recuperación, proyectos, panel de administración, inventario y ventas,
clientes y configuración. Cada ejemplo ofrece código y vista previa en las plataformas disponibles.
No hay selección de producto o entorno: todos los ejemplos usan la misma identidad.

La sección Componentes conserva la galería React existente.

- `playground/src/examples/`: pantallas React, compuestas con `@gen/ui`.
- `examples/flutter/lib/`: implementaciones Flutter y tema compartido, con Montserrat y Roboto Mono incluidas como assets.
- `playground/src/catalog-data.ts`: registro de pantallas. El código mostrado se importa de los archivos
  que ejecuta cada demo; no hay snippets duplicados que mantener.

Los ejemplos simulan acciones con estado local. No envían correos, autentican usuarios ni guardan datos
en un servidor. La sección **Empezar** explica cómo integrarlos en una aplicación real.

Para ejecutar Flutter por separado:

```bash
cd examples/flutter
flutter pub get
flutter run -d chrome
flutter analyze
flutter test
```

La preview Flutter del catálogo ejecuta la compilación web real dentro de un iframe. Después de cambiar
un archivo Dart, ejecutá `npm run build:flutter` y recargá la preview. Si todavía no se compiló, el catálogo
muestra instrucciones y permite consultar el código Dart igualmente. Los widgets también se pueden
integrar en proyectos Flutter para Android/iOS; este repositorio sólo configura el destino web.

Para generar el sitio completo y servirlo localmente:

```bash
npm run build:catalog
npm run preview:catalog
```

Publicá el contenido de `playground/dist/` en un hosting estático. Para un subdirectorio:
`npm run build:catalog -- --base=/ui/`. `npm run build:playground` sigue disponible para compilar React sin
necesitar Flutter; incluye la preview Flutter si ya existe en `playground/public/flutter/`.
Los archivos Flutter compilados se generan localmente y se excluyen de Git.

Cada pantalla se puede compartir por URL, por ejemplo:
`?screen=dashboard`, `?screen=admin-panel` o `?screen=inventory-dashboard&theme=dark`.

## Publicar una versión

1. Subir `version` en `package.json` y anotar el cambio.
2. `npm pack` → `gen-ui-X.Y.Z.tgz`.
3. Tag `vX.Y.Z` y release en GitHub con el `.tgz` adjunto.
4. En cada app, actualizar la URL de la dependencia.

## Componentes

| Grupo | Componentes |
| --- | --- |
| Base | `Button`, `ButtonLink`, `IconButton`, `LinkButton`, `ButtonRow`, `Spinner`, `Card`, `CardGrid`, `InteractiveCard`, `Badge`, `StatusPill`, `Tag`, `ColorChip`, `ColorDot`, `Avatar`, `Kbd`, `Divider`, `BrandLogo`, `PaletteIcon` |
| Formularios | `Field`, `Input`, `PasswordInput`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `SearchInput`, `DatePicker`, `OtpInput`, `Combobox`, `ColorPicker`, `ColorField`, `CharLimit`, `MoneyInput`, `FileUpload`, `PhotoFrame`, `PhotoFrameEditor` |
| Dos pasos y secretos | `QrCode`, `BackupCodes`, `OneTimeSecret`, `CopyButton` |
| Código | `InlineCode`, `CodeBlock` |
| Servicios | `CopyField`, `DnsStatusBadge`, `UsageMeter`, `VersionList`, `LogViewer`, `StageProgress` |
| Feedback | `ToastProvider`/`useToast`/`showToast`, `InlineAlert`, `AlertInView`, `Dialog`, `showConfirm`, `PromptDialog` (`RenameDialog`), `ReasonDialog`, `Skeleton`, `EmptyState`, `ProgressBar`, `ProgressRing` |
| Navegación | `AppShell`, `SidebarNav`, `NavSection`, `NavItem`, `NavGroup`, `NavSubItem`, `SidebarProfile`, `SidebarLogout`, `Tabs`, `RouteTabs`, `SegmentedControl`, `ViewSwitch`, `Breadcrumbs`, `Pagination`, `Menu` |
| Página y datos | `PageHeader`, `PageStack`, `SplitLayout`, `Steps`, `SectionPanel`, `SectionLabel`, `RecordList`, `RecordRow`, `DescriptionList`, `StatsBar`, `StatCard`, `Toolbar`, `ToolbarFilterField`, `FilterPill`, `DataTable`, `RowActions`, `Timeline` |
| Tema y acceso | `GenUIProvider`, `ThemeScript`, `useTheme`, `ThemeToggle`, `AuthLayout`, `AuthSplit`, `GoogleButton` |

### Etiquetas de estado largas (0.19.0)

```tsx
<StatusPill tone="info" dot wrap>Programada para el miércoles 28/11, de 03:00 a 05:00</StatusPill>
```

`StatusPill` va en un solo renglón. Con `wrap`, lo que no entra sigue abajo sin pasarse del ancho disponible. Es para
frases o textos que arma el sistema; un estado corto va sin `wrap`, porque en una fila apretada se partiría. No
sirve donde el contenedor es de un solo renglón (`white-space: nowrap`): en las celdas de `DataTable` queda como sin
`wrap` y la tabla se desplaza; en otro contenedor así, el texto se sale del fondo.

### Importes, archivos y línea de tiempo (0.5.0)

```tsx
// Importe: recibe y entrega centavos enteros, nunca flotantes.
<Field label="Precio mensual" error={errorDelServidor}>
  <MoneyInput value={centavos} onChange={setCentavos} currency="USD" min={500} max={10_000_000} />
</Field>
// Se escribe "1.234,56" (es-AR) y onChange recibe 123456. Con `name`, el <form> envía los centavos.
// Helpers: parseMoney("1.234,56") → 123456, formatMoney(123456, "USD") → "US$ 1.234,56", moneyError(...).

// Archivos: valida tipo y peso al elegirlos y muestra el error. No sube nada: entrega los File.
<Field label="Comprobante">
  <FileUpload
    accept=".pdf,image/png,image/jpeg"
    maxSize={5 * 1024 * 1024}
    value={archivos}
    onChange={setArchivos}
    uploading={subiendo}
    progress={avance} // 0–100; sin él, "Subiendo…" sin porcentaje
    error={errorDelServidor}
  />
</Field>
// `multiple` + `maxFiles` para varios. `onReject` recibe los rechazados con su mensaje.

// Línea de tiempo: quién, qué y cuándo, agrupada por día.
<Timeline
  events={[{ id: "1", at: pago.creadoEn, actor: "Marta López", title: "Aprobó el pago", detail: "US$ 49,00", type: "pago" }]}
  types={{ pago: { icon: CheckCircle, tone: "success" } }}
  timeFormat="relative" // o "absolute"
  pageSize={10}         // "Ver más" suma de a 10
  timeZone="America/Argentina/Buenos_Aires"
/>
```

### Acomodar una foto

```tsx
// La foto entera en un lugar con forma y proporción. El archivo no se recorta: el encuadre se guarda aparte.
<PhotoFrame src={foto.url} alt="Ana y Julián" shape="arch" ratio="4:5" framing={{ x: 0.5, y: 0.2, zoom: 1.25 }} />

// Lo mismo, para moverla y acercarla. `value` es el encuadre; `onChange` avisa con cada movimiento.
<PhotoFrameEditor src={foto.url} alt="Ana y Julián" shape="arch" ratio="4:5" value={encuadre} onChange={setEncuadre} />
```

- `shape`: `rectangle`, `arch`, `corner` (solo la esquina de arriba a la izquierda) o `circle`. `ratio`: «ancho:alto».
- `x` e `y` (0 a 1, desde arriba a la izquierda) son el punto que queda a la vista y `zoom` (1 a `maxZoom`, 4) cuánto se
  acerca. Para dibujarla igual fuera de React: `object-fit: cover; object-position: x% y%; transform-origin: x% y%;
  transform: scale(zoom)` dentro de un contenedor con `overflow: hidden`.
- Mouse y dedo: arrastrar; con dos dedos también acerca. Teclado: con el foco en la foto, flechas (con Mayúsculas, de a
  más) y `+`/`-`. Siempre hay botones para lo mismo. Un botón de mover queda deshabilitado si no sobra foto para ese lado.
- Con el dedo sobre la foto la página no se corre: conviene usarlo en un `Dialog`, no en una lista larga.
- Los textos se cambian con `labels`. Helpers: `clampFraming`, `dragFraming`, `framingOverflow`, `CENTERED_FRAMING`.

### Código: hashes, ids y comandos (0.6.0)

```tsx
// En línea: un valor técnico dentro de un texto. Siempre se pasa como string.
<p>
  Clave <InlineCode>firma-2026-11</InlineCode> activa.
</p>

// Un hash de 64 caracteres: se ve recortado ("9f86d081…b0f00a08"), el lector de pantalla lo lee entero,
// "Ver completo" lo muestra entero y el botón copia siempre el valor completo.
<InlineCode copy copyLabel="Copiar hash" maxChars={17}>{sha256}</InlineCode>

// En bloque: un comando de varias líneas o un payload. Scrollea en su propio contenedor.
<CodeBlock label="Cloud Shell" copy copyLabel="Copiar comando">
  {comando}
</CodeBlock>
// `wrap` parte los renglones largos; `maxHeight` limita el alto. Sin `label` ni `copy` no hay encabezado.
```

- Usan la fuente monoespaciada del tema (`--font-mono-stack`, Roboto Mono) y los colores neutros: cambian solos
  con la marca y con el modo oscuro. No hay resaltado de sintaxis ni dependencias nuevas.
- `copy` es opcional. Al copiar, el botón cambia a «Copiado» (o el ícono, en línea) y se anuncia a los lectores de
  pantalla; si el navegador no deja copiar, dice «No se pudo copiar». Los textos se cambian con `copyLabel` y
  `copiedLabel`.
- `CodeBlock` es una región con nombre (`label`, o «Código») y con foco, para scrollear con el teclado.
- Helper: `shortenMiddle(valor, max)`. `IconButton` suma `size="sm"` (28 px, con el área táctil de 44 px).

### Secreto que se muestra una sola vez (0.9.0)

```tsx
// Código de vinculación, clave de API recién creada… El valor viene de la respuesta de la acción, no de la URL ni de storage.
<OneTimeSecret
  value={codigo}                    // "K7QX92MTR4HB"
  expiresAt={respuesta.expires_at}  // absoluto: ISO 8601, epoch en ms o Date
  label="Código de vinculación"
  group={4}                         // se ve "K7QX 92MT R4HB"; se copia "K7QX92MTR4HB"
  revealable                        // arranca oculto; el ojo lo muestra y lo oculta
  onExpire={() => setCodigo(null)}  // acá se borra del estado de quien lo guarda
  warning="Se muestra una sola vez. Cargalo en la terminal antes de cerrar."
/>
```

- Bloque monoespaciado (`--font-mono-stack`), botón de copiar con «Copiado» anunciado (`aria-live`) y cuenta regresiva
  «Vence en 04:32» (`role="timer"`, sin anunciar cada segundo). Al vencer, el valor **se borra del DOM** (no solo se
  difumina), copiar y el ojo quedan deshabilitados, se muestra `expiredMessage` y una región `role="status"` avisa.
- `warning` es el aviso fijo («Se muestra una sola vez…»): se cambia por cualquier nodo o se saca con `null`.
- Sin `expiresAt` no hay cuenta regresiva. La cuenta usa el reloj del navegador: si puede estar desfasado respecto del
  servidor, calculá `expiresAt` con la hora del cliente al recibir la respuesta.
- **No persiste nada**: no toca localStorage, sessionStorage, cookies ni la URL, y no guarda el valor fuera de las props.
  Quien lo usa tampoco debe dejarlo en un estado que sobreviva a una recarga (query string, storage, caché del router,
  store persistido). Guardalo en un `useState` local, mostralo y descartalo en `onExpire`. Hasta montar en el navegador
  el componente no dibuja el valor, así que no sale en el HTML del servidor.
- Helpers: `formatRemaining(ms)` y `groupChars(valor, tamaño)`.

### Servicios: DNS, volumen, versiones y registro (0.10.0)

```tsx
<CopyField label="Regla esperada" value="A  sitio.ejemplo.com.ar  203.0.113.7  sin proxy" />

<DnsStatusBadge status="falta-cargar" />   // coincide | falta-cargar | apunta-a-otro-lado | proxy-distinto | sobra | sin-verificar

<UsageMeter label="Volumen" used={4.2 * 1024 ** 3} total={5 * 1024 ** 3} />   // 80 % advertencia, 95 % peligro

<VersionList
  versions={[{ id: "v3", label: "a1b2c3d", digest: "sha256:9f86d08…", at: "2026-11-03T14:00:00Z", state: "actual" }]}
  onRollback={(v) => volverA(v.id)}
/>

<LogViewer lines={lineas} maxLines={1000} label="Registro de construcción" />
```

- `CopyField`: valor de sólo lectura en monoespaciado (`<input readOnly>`: Tab lo alcanza, se selecciona entero al
  enfocar) y `CopyButton` al lado. Textos: `copyLabel`, `copiedLabel`.
- `DnsStatusBadge`: sobre `StatusPill`; el estado va en texto e ícono, no sólo en color. `coincide` es éxito, las
  cuatro variantes son advertencia y `sin-verificar` es neutro. Textos por `labels` (`DNS_STATUS_LABELS` trae los de
  defecto).
- `UsageMeter`: sobre `ProgressBar`. Muestra «1,2 GB de 5 GB (24 %)» (`formatBytes`, base 1024, coma decimal), pasa a
  advertencia desde `warningAt` (80) y a peligro desde `dangerAt` (95) con un texto además del color (`warningLabel`,
  `dangerLabel`). Pasado el tope, la barra queda llena y el porcentaje es el real. Helper: `usageLevel`.
- `VersionList`: nombre, huella corta (`shortDigest`, entera en `title`), fecha y estado `actual` / `anterior` /
  `fallida`. La actual lleva `aria-current`. «Volver a esta» (`onRollback`) sólo en las `anterior`; se cambia con
  `canRollback`, y `busy` deshabilita los botones. Sin `onRollback` no hay botones.
- `LogViewer`: región `role="log"` con foco. Las líneas se dibujan como texto de React: nunca se interpreta HTML.
  `maxLines` conserva las últimas y avisa cuántas omitió; se quitan colores ANSI y caracteres de control. «Seguir el
  final» (`role="switch"`, `defaultFollow`, `onFollowChange`) se apaga solo si se sube con el scroll.

### Lista agrupada con detalle (0.11.0)

```tsx
<SplitLayout
  asideLabel="Detalle de la dirección"  // nombre accesible del panel
  asideKey={elegida?.id}                // al cambiar, si el panel quedó apilado, se lo lleva a la vista
  aside={elegida ? <SectionPanel title={elegida.nombre}>…</SectionPanel> : undefined}
>
  <DataTable
    columns={columnas}
    groups={dominios.map((d) => ({ key: d.nombre, label: d.nombre, meta: "4 · todas bien", rows: d.direcciones, collapsed: cerrados.has(d.nombre) }))}
    onToggleGroup={alternar}
    rowKey={(f) => f.id}
    isRowSelected={(f) => f.id === elegida?.id}
    onRowClick={(f) => elegir(f.id)}
    rowLabel={(f) => `Ver ${f.nombre}`}
  />
</SplitLayout>
```

- `SplitLayout` se apila por el ancho del contenedor (no de la ventana). Sin `aside`, el contenido usa todo el ancho.
  La altura de la barra superior fija se cambia con `--split-sticky-top` (56px).
- `DataTable`: con `isRowSelected` el link pasa a la primera celda (un link no admite `aria-selected`). Con `groups`
  todas las filas comparten columnas y encabezado; sin `onToggleGroup` los grupos no se pliegan.

### Producto ›gen como logotipo en el menú (0.14.0)

```tsx
// «›gen» con el color de marca y el producto a continuación, como `BrandLogo`.
<NavItem href="/genstore" icon={Boxes} label="›genstore" brand="store" />
```

- `brand` es el sufijo del producto («store», «stock»). Expandido, la fila dibuja `BrandLogo` al tamaño del texto del
  menú; el producto toma el color de la fila (activa o no). `label` sigue siendo obligatorio: es el texto plano del
  nombre accesible, del `data-tooltip` y del `aria-label` del rail, así que la accesibilidad no cambia.

### Link del menú a otra pestaña (0.7.0)

```tsx
// Un apartado con su propia estructura (otro AppShell) se abre aparte, sin perder el panel de origen.
<NavItem href="/genstock" icon={Boxes} label="›genstock" newTab />
```

- `newTab` pone `target="_blank"` y `rel="noopener noreferrer"` en el `Link` del provider (el del router del producto
  los recibe tal cual), suma al final de la fila el ícono `ExternalLink` (16 px, color tenue) y agrega «(se abre en
  otra pestaña)» al nombre accesible, también en el menú contraído. El texto sale de `labels.opensInNewTab`.
- Con el menú contraído el ícono no se ve: el tooltip dice «›genstock (se abre en otra pestaña)».
- `active` sigue funcionando igual: si la pantalla actual es la del destino, la fila se marca (el ícono externo toma
  el color de la fila activa).

### Diálogo con motivo y acciones de fila (0.8.0)

```tsx
// Confirmar una acción escribiendo el motivo (queda en el historial): revocar, anular, suspender…
<ReasonDialog
  open={revocando}
  onClose={() => setRevocando(false)}
  title="¿Revocar la licencia?"
  description="El inventario queda en bloqueo parcial en su próxima renovación."
  confirmLabel="Revocar"
  danger                         // botón rojo
  hint="Queda en el historial."  // ayuda bajo el campo (la etiqueta es «Motivo»; se cambia con `label`)
  successMessage="Licencia revocada."
  onConfirm={async (motivo) => {
    const r = await revocarAction(licencia.id, motivo);
    if (!r.ok) throw new Error(r.error); // el diálogo queda abierto y lo muestra adentro
    router.refresh();
  }}
/>
// Si resuelve, se cierra solo (llama a onClose). `required={false}` para un motivo opcional
// (onConfirm recibe ""). `minLength` (3) y `maxLength` (500) por defecto, sin contar espacios de los bordes.
```

- Validación al confirmar: vacío → «Contá el motivo.», corto → «…al menos 3 caracteres.», largo → «…hasta 500». El
  error queda en el campo (`aria-invalid`, anunciado) y el foco vuelve a él. El contador muestra cuánto queda.
- Teclado: el foco arranca en el campo; Enter confirma lo escrito (desde 0.8.1, con el campo vacío no hace nada),
  Shift+Enter agrega un renglón; Esc, la X, el fondo o
  Cancelar cierran. Foco atrapado y retorno de foco los da el `<dialog>` nativo.
- Enviando: spinner en el botón, el campo queda de sólo lectura y no se puede cerrar hasta la respuesta (la X se
  deshabilita: `Dialog` suma `closeDisabled`). Un error repetido, del campo o del servidor, se vuelve a anunciar.
- `reasonError(valor, { required, minLength, maxLength })` valida igual fuera del diálogo. Los textos salen de
  `labels` (`reason`, `reasonRequired`, `reasonTooShort` con `{min}`, `reasonTooLong` con `{max}`, `actionFailed`).
- `PromptDialog` sigue igual: es para un valor (renombrar). Para un motivo, `ReasonDialog`.

```tsx
// Acciones de una fila: una principal a la vista y el resto en un menú ⋮.
<DataTable
  rows={servidores}
  rowKey={(s) => s.id}
  onRowClick={(s) => router.push(`/servidores/${s.id}`)} // los clicks y Enter en las acciones no abren la fila
  columns={[
    { key: "nombre", header: "Servidor", render: (s) => s.nombre },
    rowActionsColumn((s) => (
      <RowActions
        label={s.nombre} // «Reiniciar: gen-node-01», «Más acciones: gen-node-01»
        primary={{ label: "Reiniciar", onSelect: () => reiniciar(s), disabled: !s.enLinea }}
        items={[
          { label: "Ver registros", onSelect: () => verRegistros(s) },
          puedeRenombrar && { label: "Renombrar", onSelect: () => renombrar(s) }, // false/null se omiten
          { label: "Dar de baja", onSelect: () => setDandoDeBaja(s), danger: true },
        ]}
      />
    )),
  ]}
/>
```

- `primary`: botón chico (`danger` en rojo, `disabled`, `icon`) o link con `href` (`ButtonLink`). `items`: los
  `MenuItem` del `Menu` (`danger`, `disabled`, `icon`). Sin ítems no hay menú; sin nada, no muestra nada.
- `rowActionsColumn(render, { key, header })` arma la columna: alineada a la derecha, con el encabezado «Acciones»
  sólo para lectores de pantalla, `interactive` y `pinned`.
- `DataColumn` suma dos opciones. `interactive`: la celda tiene controles propios; con `onRowClick` la fila deja de
  ser un link (no puede haber botones dentro de un link) y el link, con el nombre de `rowLabel` y Enter, pasa a la
  primera celda; los clicks y Enter de la celda no abren la fila. `pinned`: la columna queda fija al borde derecho
  cuando la tabla scrollea (en móvil, las acciones siguen a la vista); su fondo es `--surface`, el de los paneles.
- Un `ReasonDialog` abierto desde una fila va fuera de la tabla (como en la galería), no dentro de la celda.
- `Dialog` suma `aria-describedby` cuando tiene `description`, y Esc ahora sólo avisa con `onClose`: el diálogo se
  cierra cuando `open` pasa a `false` (igual que antes para quien cierra en `onClose`). Si el navegador lo cierra
  igual (Chrome manda un Esc repetido como no cancelable) y `open` sigue en `true`, se vuelve a abrir. Quien pide
  confirmación antes de cerrar (`requestClose` de genwork) ya no queda con `open` en `true` y el diálogo oculto.
- Diálogos anidados: Esc o el cierre del de adentro ya no cierran también el de afuera.

### Enter sin motivo y menú ⋮ (0.8.1)

Patch compatible: no cambia ninguna API.

- `ReasonDialog`: Enter sólo confirma si hay un motivo escrito. Con el campo vacío (o sólo espacios) no hace nada,
  sea el motivo obligatorio u opcional, destructivo o no: confirmar sin motivo es sólo con el botón, y en un
  obligatorio el «Contá el motivo.» aparece al apretarlo. Antes, en un diálogo con `required={false}` («Descartar»,
  «Pedir alojamiento») un Enter suelto confirmaba en el acto. Con algo escrito sigue igual: si es válido confirma y
  si no (más corto que `minLength`), marca el error.
- `Menu`: un scroll con el menú abierto ya no lo cierra; el menú sigue al botón y sólo se cierra si el botón queda
  fuera de la vista (de la ventana o del contenedor que lo recorta, como el scroll de una tabla) o tapado (por
  ejemplo, debajo de la barra fija de `AppShell`, sobre la que el menú quedaría flotando). Si el foco estaba en un
  ítem, vuelve al ⋮. Antes se cerraba con el scroll que hace el navegador (o Playwright antes de un clic) para
  llevar el botón a la vista.
- `Menu` (y el ⋮ de `RowActions`): si todos los ítems están deshabilitados, el ⋮ queda deshabilitado, igual que una
  acción principal no disponible, en vez de abrir un menú sin nada que elegir. Se sigue viendo, así la columna de
  acciones queda alineada entre filas. Si se deshabilitan todos con el menú abierto, se cierra.

Límites conocidos del `Menu` (ya estaban en 0.8.0):

- Dentro de un `Dialog` no anda: el menú va en un portal a `body`, que con el `<dialog>` modal abierto queda debajo
  de su capa superior e inerte. Para elegir entre acciones adentro de un diálogo, usar botones o un `Select`.
- No se da vuelta al pie de la ventana: siempre abre hacia abajo del ⋮, así que en la última fila visible puede
  quedar cortado hasta que se haga scroll. Tampoco se reubica si cambia el layout sin scroll (p. ej. aparecen filas
  arriba con el menú abierto).

Origen del CSS: `scripts/extract-genwork-css.py` registra qué rangos de `genwork/src/app/globals.css` se
extrajeron para la v0.1.0.
