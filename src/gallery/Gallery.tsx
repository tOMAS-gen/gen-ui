"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  AlertInView,
  Avatar,
  BackupCodes,
  Badge,
  BrandLogo,
  Breadcrumbs,
  Button,
  Card,
  CardGrid,
  Checkbox,
  CopyField,
  DnsStatusBadge,
  LogViewer,
  StageProgress,
  UsageMeter,
  VersionList,
  CodeBlock,
  ColorChip,
  ColorDot,
  ColorField,
  Combobox,
  CopyButton,
  DataTable,
  DatePicker,
  DescriptionList,
  Dialog,
  Divider,
  EmptyState,
  Field,
  FileUpload,
  FilterPill,
  GoogleButton,
  IconButton,
  InlineAlert,
  InlineCode,
  OneTimeSecret,
  Input,
  InteractiveCard,
  Kbd,
  LinkButton,
  Menu,
  MoneyInput,
  OtpInput,
  PageHeader,
  PaletteIcon,
  Pagination,
  PasswordInput,
  PhotoFrame,
  PhotoFrameEditor,
  CENTERED_FRAMING,
  type PhotoFraming,
  type PhotoShape,
  ProgressBar,
  ProgressRing,
  PromptDialog,
  QrCode,
  Radio,
  ReasonDialog,
  RecordList,
  RecordRow,
  RowActions,
  rowActionsColumn,
  SectionPanel,
  SplitLayout,
  Steps,
  SegmentedControl,
  Select,
  Skeleton,
  StatCard,
  StatsBar,
  StatusPill,
  Switch,
  Tabs,
  Tag,
  Textarea,
  ThemeToggle,
  Timeline,
  Toolbar,
  ToolbarFilterField,
  showConfirm,
  useToast,
} from "../index";
import {
  AlertCircle,
  CheckCircle,
  Cloud,
  Cpu,
  Database,
  FileText,
  Globe,
  LayoutGrid,
  List,
  Lock,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Server,
  Trash2,
  Upload,
} from "../components/icons";

/** Datos de ejemplo de los dos pasos (clave de demostración de RFC 6238, no es de nadie). */
const OTP_SECRET = "JBSWY3DPEHPK3PXP";
const OTP_URI = `otpauth://totp/gen%20UI:persona%40ejemplo.com?secret=${OTP_SECRET}&issuer=gen%20UI`;
const BACKUP_CODES = ["7f3k-q9xm", "2hd8-vw4n", "p6ra-3jzc", "m9tb-x2ke", "4wqs-h7dl", "c8nv-5ryu", "j2ef-9mpa", "u5gx-6kbt"];

/** Archivo de muestra con el peso pedido (no tiene contenido real). */
/** Un dibujo apaisado, para ver qué parte queda en un lugar vertical. */
const SAMPLE_PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#bfdbfe"/><circle cx="880" cy="220" r="90" fill="#f59e0b"/><path d="M0 800 320 330 560 620 780 380 1200 800Z" fill="#0f766e"/><path d="M0 800 200 600 520 800Z" fill="#134e4a"/></svg>',
)}`;

function sampleFile(name: string, type: string, size: number): File {
  const file = new File([""], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

/** Momento fijo de los ejemplos de la línea de tiempo: así se ve igual en el servidor y en el navegador. */
const SAMPLE_VERSIONS = [
  { id: "v3", label: "a1b2c3d", digest: "sha256:9f86d081884c7d659a2feaa0c55ad015", at: "2026-11-03T14:00:00Z", state: "actual" as const },
  { id: "v2", label: "e4f5a6b", digest: "sha256:60303ae22b998861bce3b28f33eec1be", at: "2026-10-28T11:30:00Z", state: "anterior" as const },
  { id: "v1", label: "0c9d8e7", digest: "sha256:fd61a03af4f77d870fc21e05e7e80678", at: "2026-10-20T09:15:00Z", state: "fallida" as const },
];
const SAMPLE_LOG = [
  "Step 1/6 : FROM node:22-alpine",
  "Step 2/6 : WORKDIR /app",
  "Step 3/6 : COPY package*.json ./",
  "Step 4/6 : RUN npm ci --omit=dev",
  "added 214 packages in 9s",
  "Step 5/6 : COPY . .",
  "Step 6/6 : CMD [\"node\", \"server.js\"]",
  "Successfully built 9f86d081884c",
  "<script>alert(1)</script>  ← se ve como texto",
];
const TIMELINE_NOW = new Date("2026-11-03T15:00:00Z");
const TIMELINE_ZONE = "America/Argentina/Buenos_Aires";
const TIMELINE_TYPES = {
  pago: { icon: CheckCircle, tone: "success" },
  documento: { icon: FileText, tone: "info" },
  cambio: { icon: Pencil, tone: "accent" },
  alerta: { icon: AlertCircle, tone: "warning" },
} as const;
const TIMELINE_EVENTS = [
  { id: "e1", at: "2026-11-03T14:52:00Z", actor: "Marta López", title: "Aprobó el pago de noviembre", detail: "Transferencia de US$ 49,00", type: "pago" },
  { id: "e2", at: "2026-11-03T12:10:00Z", actor: "Cliente de ejemplo", title: "Subió el comprobante", detail: "comprobante-noviembre.pdf · 1,2 MB", type: "documento" },
  { id: "e3", at: "2026-11-02T19:40:00Z", actor: "Julián Sosa", title: "Cambió el plan", detail: "Plan: Chico → Grande", type: "cambio" },
  { id: "e4", at: "2026-11-02T13:05:00Z", actor: "Sistema", title: "Aviso de vencimiento enviado", type: "alerta" },
  { id: "e5", at: "2026-10-30T13:30:00Z", actor: "Julián Sosa", title: "Dio de alta al cliente", type: "cambio" },
  { id: "e6", at: "2026-10-29T17:15:00Z", actor: "Marta López", title: "Subió los datos fiscales", type: "documento" },
  { id: "e7", at: "2026-10-28T11:00:00Z", actor: "Sistema", title: "Cuenta creada" },
];

/** Código de ejemplo de OneTimeSecret: no abre nada. Vence a los 5 minutos de abrir la galería. */
const SAMPLE_PAIRING_CODE = "K7QX92MTR4HB";

/** Valores de ejemplo de InlineCode y CodeBlock (el hash es el SHA-256 de "test"; la clave no existe). */
const SAMPLE_HASH = "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
const SAMPLE_KEY_ID = "projects/gen-ejemplo/locations/global/keyRings/actualizaciones/cryptoKeys/firma/cryptoKeyVersions/1";
const SAMPLE_COMMAND = [
  "gcloud kms asymmetric-sign \\",
  "  --location=global \\",
  "  --keyring=actualizaciones \\",
  "  --key=firma \\",
  "  --version=1 \\",
  "  --digest-algorithm=sha256 \\",
  "  --input-file=manifiesto.json \\",
  "  --signature-file=manifiesto.sig",
].join("\n");
const SAMPLE_PAYLOAD = JSON.stringify(
  { version: "2.4.0", sha256: SAMPLE_HASH, canal: "estable", publicadoEn: "2026-11-03T15:00:00Z" },
  null,
  2,
);

/** Bloque titulado de la galería. */
/** Lista agrupada con su detalle al lado (`SplitLayout` + `DataTable` con `groups` e `isRowSelected`). */
function SplitDemo() {
  const [selected, setSelected] = useState("saas.ejemplo.com.ar");
  const [closed, setClosed] = useState<string[]>([]);
  const groups = [
    { key: "ejemplo.com.ar", label: "ejemplo.com.ar", meta: "2 direcciones · todas bien", rows: ["saas.ejemplo.com.ar", "nube.ejemplo.com.ar"] },
    { key: "otro.com.ar", label: "otro.com.ar", meta: "1 dirección", rows: ["www.otro.com.ar"] },
  ].map((g) => ({ ...g, collapsed: closed.includes(g.key) }));
  return (
    <SplitLayout
      asideLabel="Detalle de la dirección"
      asideKey={selected}
      aside={
        <SectionPanel title={selected}>
          <DescriptionList items={[{ term: "Servicio", detail: "Panel" }, { term: "Dónde corre", detail: "Central" }]} />
        </SectionPanel>
      }
    >
      <SectionPanel>
        <DataTable
          caption="Direcciones"
          columns={[{ key: "name", header: "Dirección", render: (name: string) => name }]}
          groups={groups}
          onToggleGroup={(key) => setClosed((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]))}
          rowKey={(name) => name}
          isRowSelected={(name) => name === selected}
          onRowClick={setSelected}
          rowLabel={(name) => `Ver ${name}`}
        />
      </SectionPanel>
    </SplitLayout>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <SectionPanel className="gallery-section">
      <h2 id={id} className="gallery-title">
        {title}
      </h2>
      {children}
    </SectionPanel>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="gallery-row">{children}</div>;
}

type Server = { id: string; name: string; ip: string; status: "online" | "degraded" | "offline"; cpu: number; services: number };

const SERVERS: Server[] = [
  { id: "s1", name: "gen-node-01", ip: "10.0.0.11", status: "online", cpu: 42, services: 12 },
  { id: "s2", name: "gen-node-02", ip: "10.0.0.12", status: "degraded", cpu: 88, services: 9 },
  { id: "s3", name: "gen-node-03", ip: "10.0.0.13", status: "offline", cpu: 0, services: 0 },
];

const STATUS = {
  online: { tone: "success", label: "En línea" },
  degraded: { tone: "warning", label: "Degradado" },
  offline: { tone: "danger", label: "Sin conexión" },
} as const;

/**
 * Galería de todos los componentes de gen-ui. La usan el playground de la
 * librería y la ruta /ui de cada producto para verificar la marca activa.
 */
export function Gallery({ heading = "Componentes", showThemeToggle = true }: { heading?: string; showThemeToggle?: boolean }) {
  const { toast } = useToast();
  // Vence a los 5 min de abrir la galería; en el servidor no hay hora fija (el componente recién cuenta al montar).
  const [pairingExpiry] = useState(() => Date.now() + 5 * 60_000);
  const [tab, setTab] = useState("resumen");
  const [segment, setSegment] = useState<"dia" | "semana" | "mes">("semana");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [sort, setSort] = useState("name");
  const [pill, setPill] = useState("");
  const [page, setPage] = useState(3);
  const [otp, setOtp] = useState("");
  const [date, setDate] = useState<string | null>("2026-10-10");
  const [color, setColor] = useState<string | null>("#e52713");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [reasonFor, setReasonFor] = useState<"revocar" | "reanudar" | "falla" | null>(null);
  const [revoking, setRevoking] = useState<Server | null>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [checked, setChecked] = useState(true);
  const [on, setOn] = useState(true);
  const [price, setPrice] = useState<number | null>(4900);
  const [priceUsd, setPriceUsd] = useState<number | null>(null);
  const [failed, setFailed] = useState(0);
  const [framing, setFraming] = useState<PhotoFraming>({ x: 0.7, y: 0.5, zoom: 1.4 });
  const [photoShape, setPhotoShape] = useState<PhotoShape>("arch");
  const [receipt, setReceipt] = useState<File[]>([]);
  const [photos, setPhotos] = useState<File[]>(() => [
    sampleFile("remito-1042.pdf", "application/pdf", 1_258_291),
    sampleFile("foto-mostrador.jpg", "image/jpeg", 3_400_000),
  ]);
  const [upload, setUpload] = useState<number | undefined>(undefined);

  // Simula una subida: el avance sube de a poco y al llegar a 100 vuelve al estado inicial.
  useEffect(() => {
    if (upload === undefined) return;
    const timer = setTimeout(() => setUpload(upload >= 100 ? undefined : Math.min(100, upload + 6)), upload >= 100 ? 700 : 500);
    return () => clearTimeout(timer);
  }, [upload]);

  const matches = SERVERS.filter((s) => s.name.includes(query.toLowerCase()));

  return (
    <div className="gallery page-stack">
      <PageHeader
        title={heading}
        description="Componentes de interfaz para construir tus aplicaciones."
        icon={LayoutGrid}
        actions={
          <>
            {showThemeToggle && <ThemeToggle mini />}
            <Button variant="primary" icon={<Plus size={18} />} onClick={() => toast("Acción simulada", "success")}>
              Nuevo servicio
            </Button>
          </>
        }
      >
        <Breadcrumbs items={[{ label: "Panel", href: "#" }, { label: "Sistema" }, { label: "Componentes" }]} />
      </PageHeader>

      <Section id="marca" title="Marca">
        <h3 className="gallery-subtitle">Logotipo de texto</h3>
        <Row>
          <BrandLogo />
          <BrandLogo product="ui" />
        </Row>
        {/* Una marca con logotipo dibujado, con su tema acotado (`themes/palette-scope.css`). */}
        <div data-brand="palette" className="gallery-stack">
          <h3 className="gallery-subtitle">Logotipo dibujado: Palette Studio</h3>
          <div className="gallery-brand">
            <BrandLogo mark="palette" layout="stacked" />
            <BrandLogo mark="palette" />
            <PaletteIcon size={48} aria-label="Ícono de Palette Studio" />
            <PaletteIcon size={20} aria-label="Ícono de Palette Studio, chico" />
          </div>
          <Row>
            <Button variant="primary">Primario</Button>
            <Button variant="outline">Contorno</Button>
            <Button variant="danger">Eliminar</Button>
            <LinkButton>Link de acción</LinkButton>
            <StatusPill tone="accent">Marca</StatusPill>
          </Row>
          <InlineAlert title="No se pudo guardar">El rojo de peligro no se confunde con el borravino.</InlineAlert>
        </div>
      </Section>

      <Section id="botones" title="Botones">
        <Row>
          <Button variant="primary">Primario</Button>
          <Button>Por defecto</Button>
          <Button variant="outline">Contorno</Button>
          <Button variant="ghost">Fantasma</Button>
          <Button variant="danger" icon={<Trash2 size={18} />}>
            Eliminar
          </Button>
          <Button variant="primary" loading loadingLabel="Guardando…">
            Guardar
          </Button>
          <Button disabled>Deshabilitado</Button>
          <Button size="sm">Chico</Button>
        </Row>
        <Row>
          <IconButton label="Editar">
            <Pencil size={18} />
          </IconButton>
          <IconButton label="Actualizar">
            <RefreshCw size={18} />
          </IconButton>
          <Menu
            items={[
              { label: "Editar", icon: <Pencil size={16} />, onSelect: () => toast("Editar") },
              { label: "Reiniciar", icon: <RefreshCw size={16} />, onSelect: () => toast("Reinicio simulado", "success") },
              { label: "Eliminar", icon: <Trash2 size={16} />, danger: true, onSelect: () => void showConfirm("¿Eliminar el servicio?", { danger: true, confirmLabel: "Eliminar" }) },
            ]}
          />
          <LinkButton>Link de acción</LinkButton>
          <LinkButton muted>Link apagado</LinkButton>
          <span className="muted">
            Atajo <Kbd>⌘</Kbd> <Kbd>K</Kbd>
          </span>
        </Row>
        <div style={{ maxWidth: 360 }}>
          <GoogleButton onClick={() => toast("Google simulado", "info")} />
        </div>
      </Section>

      <Section id="estados" title="Estados, etiquetas y avisos">
        <Row>
          <StatusPill tone="success" dot>
            En línea
          </StatusPill>
          <StatusPill tone="warning" dot>
            Degradado
          </StatusPill>
          <StatusPill tone="danger" dot>
            Sin conexión
          </StatusPill>
          <StatusPill tone="info">Desplegando</StatusPill>
          <StatusPill tone="accent">Nuevo</StatusPill>
          <StatusPill>Pausado</StatusPill>
          <Badge count={7} />
          <Badge count={1200} />
        </Row>
        <div style={{ maxWidth: 260 }}>
          <StatusPill tone="info" dot wrap>
            Programada para el miércoles 28/11, de 03:00 a 05:00
          </StatusPill>
        </div>
        <Row>
          <Tag kind="work">#proyecto</Tag>
          <Tag kind="exec">@ejecutor</Tag>
          <Tag kind="ref">$referencia</Tag>
          <Tag kind="label">etiqueta</Tag>
          <ColorChip color="#0f766e">Producción</ColorChip>
          <ColorChip color="#7c3aed">Staging</ColorChip>
          <ColorDot color="#e52713" label="Color rojo" />
          <Avatar name="Tomás Gentile" />
          <Avatar name="iara@gen.net.ar" size={28} />
        </Row>
        <div className="gallery-stack">
          <InlineAlert tone="danger" title="No se pudo conectar">
            El servidor gen-node-03 no responde desde hace 5 minutos.
          </InlineAlert>
          <InlineAlert tone="success">Certificado renovado para menuweb.ar.</InlineAlert>
          <InlineAlert tone="warning">El disco de gen-node-02 está al 88%.</InlineAlert>
          <InlineAlert tone="info">Los procesos de esta etapa son simulados.</InlineAlert>
          <Button size="sm" onClick={() => setFailed((n) => n + 1)}>
            Guardar (falla)
          </Button>
          {failed > 0 && <AlertInView tone="danger">{`No se pudo guardar (intento ${failed}).`}</AlertInView>}
        </div>
        <Row>
          <Button onClick={() => toast("Servicio creado", "success")}>Toast éxito</Button>
          <Button onClick={() => toast("No se pudo desplegar", "error")}>Toast error</Button>
          <Button onClick={() => toast("Sincronizando…", "info")}>Toast info</Button>
        </Row>
      </Section>

      <Section id="formularios" title="Formularios">
        <div className="gallery-grid">
          <Field label="Nombre del servicio" hint="Minúsculas, sin espacios." charCount={{ length: 9, max: 40 }}>
            <Input defaultValue="menuweb-1" />
          </Field>
          <Field label="Email" error="Ingresá un email válido.">
            <Input type="email" defaultValue="tomi@" startIcon={<Mail size={18} />} />
          </Field>
          <Field label="Contraseña" labelAction={<LinkButton>¿La olvidaste?</LinkButton>}>
            <PasswordInput defaultValue="secreto" startIcon={<Lock size={18} />} />
          </Field>
          <Field label="Región" optional>
            <Select
              placeholder="Elegir…"
              options={[
                { value: "ar", label: "Argentina (Mendoza)" },
                { value: "us", label: "Estados Unidos" },
              ]}
            />
          </Field>
          <Field label="Notas">
            <Textarea rows={3} placeholder="Detalle del despliegue…" />
          </Field>
          <div className="gallery-stack">
            <Checkbox label="Respaldos diarios" hint="Se guardan 7 días en R2." checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            <Radio name="plan" label="Plan chico" defaultChecked />
            <Radio name="plan" label="Plan grande" />
            <Switch label="Monitoreo activo" checked={on} onChange={(e) => setOn(e.target.checked)} />
            <Row>
              <DatePicker value={date} onChange={setDate} ariaLabel="Fecha de renovación" />
              <ColorField value={color} onChange={setColor} />
            </Row>
          </div>
        </div>
        <Divider>o</Divider>
        <div className="gallery-grid">
          <div className="gallery-stack">
            <span className="field-label">Código de verificación</span>
            <OtpInput value={otp} onChange={setOtp} onComplete={(v) => toast(`Código ${v}`, "info")} />
          </div>
          <div className="gallery-stack">
            <span className="field-label">Buscar servidor</span>
            <Combobox
              query={query}
              onQueryChange={setQuery}
              results={matches}
              getKey={(s) => s.id}
              renderItem={(s) => (
                <>
                  <span className="combobox-item-name">{s.name}</span>
                  <span className="combobox-item-email muted">{s.ip}</span>
                </>
              )}
              onSelect={(s) => {
                setPicked(s.name);
                setQuery("");
              }}
              ariaLabel="Buscar servidor"
              placeholder="gen-node…"
            />
            {picked && <span className="muted">Elegido: {picked}</span>}
          </div>
        </div>
      </Section>

      <Section id="importes" title="Importes">
        <div className="gallery-grid">
          <Field label="Precio mensual" hint="Se guarda en centavos: $ 49,00 es 4900.">
            <MoneyInput value={price} onChange={setPrice} min={100} max={10_000_000} />
          </Field>
          <Field label="Precio en dólares" hint="Mínimo US$ 5,00." optional>
            <MoneyInput value={priceUsd} onChange={setPriceUsd} currency="USD" min={500} />
          </Field>
          <Field label="Descuento" error="El descuento no puede superar el precio.">
            <MoneyInput defaultValue={1_250_000} />
          </Field>
          <Field label="Importe cobrado">
            <MoneyInput defaultValue={123456} readOnly />
          </Field>
          <Field label="Importe bloqueado">
            <MoneyInput defaultValue={250000} disabled />
          </Field>
        </div>
        <span className="muted">Valor actual: {price === null ? "vacío" : `${price} centavos`}</span>
      </Section>

      <Section id="archivos" title="Subir archivos">
        <div className="gallery-grid">
          <Field label="Comprobante de pago">
            <FileUpload accept=".pdf,image/png,image/jpeg" maxSize={5 * 1024 * 1024} value={receipt} onChange={setReceipt} />
          </Field>
          <Field label="Fotos y remitos" optional>
            <FileUpload multiple maxFiles={5} accept=".pdf,image/*" maxSize={10 * 1024 * 1024} value={photos} onChange={setPhotos} />
          </Field>
          <Field label="Con error del servidor">
            <FileUpload error="No pudimos subir el archivo. Probá de nuevo." accept=".pdf" />
          </Field>
          <Field label="Deshabilitado">
            <FileUpload disabled accept=".pdf" />
          </Field>
          <div className="gallery-stack">
            <Field label="Subiendo">
              <FileUpload
                accept=".zip"
                defaultValue={[sampleFile("version-2.4.0.zip", "application/zip", 48_000_000)]}
                progress={upload}
              />
            </Field>
            <Row>
              <Button size="sm" icon={<Upload size={16} />} disabled={upload !== undefined} onClick={() => setUpload(0)}>
                Simular subida
              </Button>
            </Row>
          </div>
        </div>
      </Section>

      <Section id="acomodar-fotos" title="Acomodar una foto">
        <div className="gallery-grid">
          <PhotoFrameEditor src={SAMPLE_PHOTO} alt="Un paisaje de montañas con sol" shape={photoShape} ratio="4:5" value={framing} onChange={setFraming} />
          <div className="gallery-stack">
            <SegmentedControl
              ariaLabel="Forma del lugar"
              value={photoShape}
              onChange={setPhotoShape}
              options={[
                { value: "rectangle", label: "Rectángulo" },
                { value: "arch", label: "Arco" },
                { value: "corner", label: "Esquina" },
                { value: "circle", label: "Círculo" },
              ]}
            />
            <h3 className="gallery-subtitle">Así queda en su lugar</h3>
            <div style={{ width: 160 }}>
              <PhotoFrame src={SAMPLE_PHOTO} alt="" shape={photoShape} ratio="4:5" framing={framing} />
            </div>
            <InlineCode>{JSON.stringify(framing)}</InlineCode>
          </div>
          <PhotoFrameEditor src={SAMPLE_PHOTO} alt="La misma foto, sin poder moverla" ratio="4:3" value={CENTERED_FRAMING} onChange={() => undefined} disabled />
        </div>
      </Section>

      <Section id="dos-pasos" title="Dos pasos">
        <div className="gallery-grid">
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">1. Escaneá el código con la app de autenticación</h3>
            <QrCode value={OTP_URI} secret={OTP_SECRET} />
          </div>
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">2. Guardá los códigos de respaldo</h3>
            <BackupCodes codes={BACKUP_CODES} heading="gen UI · persona@ejemplo.com" fileName="gen-ui-codigos-de-respaldo.txt" />
          </div>
        </div>
        <div className="gallery-grid">
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Secreto que se muestra una sola vez</h3>
            <OneTimeSecret value={SAMPLE_PAIRING_CODE} group={4} label="Código de vinculación" expiresAt={pairingExpiry} />
          </div>
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Oculto hasta que se pide</h3>
            <OneTimeSecret value={SAMPLE_PAIRING_CODE} group={4} label="Clave de acceso" revealable expiresAt={pairingExpiry} />
          </div>
        </div>
        <div className="gallery-stack">
          <h3 className="gallery-subtitle">Copiar al portapapeles</h3>
          <Row>
            <CopyButton text="https://ejemplo.com/invitacion" label="Copiar enlace" />
          </Row>
        </div>
      </Section>

      <Section id="codigo" title="Código">
        <div className="gallery-grid">
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">En línea: dentro de un texto</h3>
            <p className="muted">
              La clave <InlineCode>firma-2026-11</InlineCode> firmó la versión 2.4.0.
            </p>
            <h3 className="gallery-subtitle">Hash recortado, con ver completo y copiar</h3>
            <p className="muted">
              SHA-256: <InlineCode copy copyLabel="Copiar hash" maxChars={17}>{SAMPLE_HASH}</InlineCode>
            </p>
            <h3 className="gallery-subtitle">Id de clave largo, sin recortar</h3>
            <p className="muted">
              <InlineCode copy copyLabel="Copiar id de clave">{SAMPLE_KEY_ID}</InlineCode>
            </p>
          </div>
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Bloque con copiar: comando de Cloud Shell</h3>
            <CodeBlock label="Cloud Shell" copy copyLabel="Copiar comando">
              {SAMPLE_COMMAND}
            </CodeBlock>
          </div>
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Bloque con alto máximo y renglones partidos</h3>
            <CodeBlock label="manifiesto.json" copy wrap maxHeight={140}>
              {SAMPLE_PAYLOAD}
            </CodeBlock>
          </div>
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Bloque simple, sin encabezado</h3>
            <CodeBlock>{"npm install @gen/ui"}</CodeBlock>
          </div>
        </div>
      </Section>

      <Section id="navegacion" title="Navegación">
        <Tabs
          ariaLabel="Secciones del servicio"
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: "resumen", label: "Resumen", icon: LayoutGrid },
            { key: "dominios", label: "Dominios", icon: Globe },
            { key: "recursos", label: "Recursos", icon: Cpu },
            { key: "base", label: "Base de datos", icon: Database },
          ]}
        />
        <Row>
          <SegmentedControl
            ariaLabel="Período"
            value={segment}
            onChange={setSegment}
            options={[
              { value: "dia", label: "Día" },
              { value: "semana", label: "Semana" },
              { value: "mes", label: "Mes" },
            ]}
          />
          <FilterPill
            value={pill}
            onChange={setPill}
            placeholder="Estado"
            ariaLabel="Filtrar por estado"
            options={[
              { value: "online", label: "En línea" },
              { value: "offline", label: "Sin conexión" },
            ]}
          />
        </Row>
        <Pagination page={page} totalPages={9} onChange={setPage} />
      </Section>

      <Section id="datos" title="Datos">
        <StatsBar ariaLabel="Resumen de infraestructura">
          <StatCard value="3" label="Servidores" detail="2 en línea" />
          <StatCard value="21" label="Servicios" />
          <StatCard value="64%" label="CPU promedio" />
          <StatCard value="1.2 TB" label="Almacenamiento" />
        </StatsBar>
        <Toolbar
          ariaLabel="Buscar, filtrar y ordenar servidores"
          search={{ value: search, onChange: setSearch, placeholder: "Buscar servidores…", ariaLabel: "Buscar servidores" }}
          filters={{
            activeCount: region ? 1 : 0,
            content: (
              <ToolbarFilterField
                label="Región"
                value={region}
                onChange={setRegion}
                allLabel="Todas las regiones"
                options={[
                  { value: "mza", label: "Mendoza" },
                  { value: "bsas", label: "Buenos Aires" },
                ]}
              />
            ),
          }}
          sort={{
            value: sort,
            onChange: setSort,
            ariaLabel: "Ordenar servidores",
            options: [
              { value: "name", label: "Nombre · A–Z" },
              { value: "cpu", label: "Más CPU" },
            ],
          }}
          view={{
            value: view,
            onChange: setView,
            ariaLabel: "Vista",
            options: [
              { value: "grid", label: "Ver como grilla", icon: LayoutGrid },
              { value: "list", label: "Ver como lista", icon: List },
            ],
          }}
          count={`${SERVERS.length} servidores`}
          chips={region ? [{ key: "region", label: region === "mza" ? "Mendoza" : "Buenos Aires", onRemove: () => setRegion("") }] : []}
          onReset={search || region ? () => (setSearch(""), setRegion("")) : undefined}
        />
        <DataTable
          caption="Servidores"
          columns={[
            {
              key: "name",
              header: "Servidor",
              className: "col-primary",
              render: (s: Server) => (
                <>
                  <Server size={18} /> {s.name}
                </>
              ),
            },
            { key: "ip", header: "IP", render: (s) => <span className="mono">{s.ip}</span> },
            { key: "status", header: "Estado", render: (s) => <StatusPill tone={STATUS[s.status].tone} dot>{STATUS[s.status].label}</StatusPill> },
            { key: "cpu", header: "CPU", render: (s) => <ProgressBar value={s.cpu} size="sm" tone={s.cpu > 80 ? "warning" : "accent"} /> },
            { key: "services", header: "Servicios", align: "right", render: (s) => <span className="num">{s.services}</span> },
            rowActionsColumn((s: Server) => (
              <RowActions
                label={s.name}
                primary={{ label: "Reiniciar", icon: <RefreshCw size={16} />, disabled: s.status === "offline", onSelect: () => toast(`Reinicio de ${s.name} simulado`, "success") }}
                items={[
                  { label: "Ver registros", icon: <FileText size={18} />, onSelect: () => toast(`Registros de ${s.name}`) },
                  s.status !== "offline" && { label: "Renombrar", icon: <Pencil size={18} />, onSelect: () => setPromptOpen(true) },
                  { label: "Dar de baja", icon: <Trash2 size={18} />, danger: true, onSelect: () => setRevoking(s) },
                ]}
              />
            )),
          ]}
          rows={SERVERS}
          rowKey={(s) => s.id}
          onRowClick={(s) => toast(`Abrir ${s.name}`)}
          rowLabel={(s) => `Abrir ${s.name}`}
        />
        <CardGrid>
          {SERVERS.map((s) => (
            <InteractiveCard
              key={s.id}
              href="#"
              label={s.name}
              header={
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
                  <Server size={18} /> {s.name}
                </span>
              }
              actions={<Menu items={[{ label: "Reiniciar", onSelect: () => toast("Reinicio simulado", "success") }]} />}
            >
              <Row>
                <StatusPill tone={STATUS[s.status].tone} dot>
                  {STATUS[s.status].label}
                </StatusPill>
                <span className="muted mono">{s.ip}</span>
              </Row>
              <ProgressBar value={s.cpu} label={`CPU ${s.cpu}%`} />
            </InteractiveCard>
          ))}
        </CardGrid>
        <RecordList>
          <RecordRow title="menuweb.ar" subtitle="Certificado válido hasta 08/01/2027" leading={<Globe size={20} />} meta={<StatusPill tone="success">Activo</StatusPill>} actions={<Button size="sm">Configurar</Button>} />
          <RecordRow title="app.example.com" subtitle="Proxy → gen-node-01:3010" leading={<Globe size={20} />} meta={<StatusPill tone="warning">Renovar</StatusPill>} actions={<Button size="sm">Configurar</Button>} />
        </RecordList>
        <Card>
          <DescriptionList
            items={[
              { term: "Servidor", detail: "gen-node-01" },
              { term: "Imagen", detail: <span className="mono">ghcr.io/example/app:1.4.2</span> },
              { term: "Memoria", detail: "512 MB de 1 GB" },
            ]}
          />
        </Card>
        <Row>
          <ProgressRing percent={72} size={44} />
          <ProgressRing percent={100} tone="ok" size={44} />
          <ProgressRing percent={30} tone="danger" size={44} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <ProgressBar value={38} />
          </div>
        </Row>
      </Section>

      <Section id="historial" title="Línea de tiempo">
        <div className="gallery-grid">
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Historial de un cliente (relativo, de a 4)</h3>
            <Timeline events={TIMELINE_EVENTS} types={TIMELINE_TYPES} pageSize={4} now={TIMELINE_NOW} timeZone={TIMELINE_ZONE} />
          </div>
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Con hora exacta, del más viejo al más nuevo</h3>
            <Timeline
              events={TIMELINE_EVENTS.slice(0, 4)}
              types={TIMELINE_TYPES}
              timeFormat="absolute"
              order="asc"
              now={TIMELINE_NOW}
              timeZone={TIMELINE_ZONE}
            />
          </div>
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Sin eventos</h3>
            <Timeline events={[]} emptyTitle="Sin accesos de soporte" emptyDescription="Nadie entró a ver esta cuenta." />
          </div>
        </div>
      </Section>

      <Section id="lista-detalle" title="Lista agrupada con detalle">
        <SplitDemo />
      </Section>

      <Section id="servicios" title="Servicios: DNS, volumen, versiones y registro">
        <div className="gallery-grid">
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Regla para copiar</h3>
            <CopyField label="Regla esperada" value="A  sitio.ejemplo.com.ar  203.0.113.7  sin proxy" />
          </div>
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Estado del DNS</h3>
            <Row>
              <DnsStatusBadge status="coincide" />
              <DnsStatusBadge status="falta-cargar" />
              <DnsStatusBadge status="apunta-a-otro-lado" />
              <DnsStatusBadge status="proxy-distinto" />
              <DnsStatusBadge status="sobra" />
              <DnsStatusBadge status="sin-verificar" />
            </Row>
          </div>
        </div>
        <div className="gallery-grid">
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Volumen</h3>
            <UsageMeter label="Normal" used={1.2 * 1024 ** 3} total={5 * 1024 ** 3} />
            <UsageMeter label="Se está llenando" used={4.2 * 1024 ** 3} total={5 * 1024 ** 3} />
            <UsageMeter label="Casi lleno" used={4.9 * 1024 ** 3} total={5 * 1024 ** 3} />
          </div>
          <div className="gallery-stack">
            <h3 className="gallery-subtitle">Versiones</h3>
            <VersionList
              timeZone="America/Argentina/Buenos_Aires"
              versions={SAMPLE_VERSIONS}
              onRollback={(v) => toast(`Volver a ${v.label} (simulado)`, "success")}
            />
          </div>
        </div>
        <div className="gallery-stack">
          <h3 className="gallery-subtitle">Pasos de un asistente</h3>
          <Steps items={[{ key: "a", label: "Repositorio" }, { key: "b", label: "Dirección" }, { key: "c", label: "Revisar y montar" }]} current="b" />
        </div>
        <div className="gallery-stack">
          <h3 className="gallery-subtitle">Registro de construcción</h3>
          <LogViewer label="Registro de construcción" lines={SAMPLE_LOG} height={160} />
        </div>
        <div className="gallery-stack">
          <h3 className="gallery-subtitle">Avance por etapas</h3>
          <StageProgress
            ariaLabel="Avance de la construcción"
            logHeight={140}
            stages={[
              { key: "bajar", label: "Bajar el código", state: "success", startedAt: "2026-12-17T10:00:00Z", finishedAt: "2026-12-17T10:00:08Z", log: ["Código bajado."] },
              { key: "construir", label: "Construir la imagen", state: "failure", startedAt: "2026-12-17T10:00:08Z", finishedAt: "2026-12-17T10:02:13Z", detail: "El Dockerfile no se pudo construir.", log: SAMPLE_LOG },
              { key: "revisar", label: "Revisar la imagen", state: "skipped" },
              { key: "montar", label: "Montar", state: "pending" },
            ]}
          />
        </div>
      </Section>

      <Section id="feedback" title="Carga, vacío y diálogos">
        <Row>
          <Skeleton width="180px" />
          <Skeleton variant="circle" width="32px" height="32px" />
          <Skeleton variant="card" width="220px" height="60px" />
        </Row>
        <Card>
          <EmptyState icon={Cloud} title="Sin servicios todavía" description="Creá el primer servicio para verlo acá." action={{ label: "Nuevo servicio", onClick: () => toast("Acción simulada", "success") }} />
        </Card>
        <Row>
          <Button onClick={() => setDialogOpen(true)}>Abrir diálogo</Button>
          <Button onClick={() => setPromptOpen(true)}>Renombrar…</Button>
          <Button onClick={() => void showConfirm("¿Dar de baja el servicio?", { title: "Dar de baja", danger: true, confirmLabel: "Dar de baja" })}>Confirmación</Button>
        </Row>
        <Row>
          <Button variant="danger" onClick={() => setReasonFor("revocar")}>Revocar con motivo…</Button>
          <Button onClick={() => setReasonFor("reanudar")}>Reanudar con motivo…</Button>
          <Button onClick={() => setReasonFor("falla")}>Motivo con error del servidor</Button>
        </Row>
        <ReasonDialog
          open={reasonFor === "revocar"}
          onClose={() => setReasonFor(null)}
          title="¿Revocar la licencia?"
          description="El inventario queda en bloqueo parcial en su próxima renovación: vende, pero no edita."
          confirmLabel="Revocar"
          danger
          hint="Queda en el historial."
          successMessage="Licencia revocada (simulado)."
          onConfirm={() => new Promise((r) => setTimeout(r, 900))}
        />
        <ReasonDialog
          open={reasonFor === "reanudar"}
          onClose={() => setReasonFor(null)}
          title="Reanudar el túnel"
          description="Vuelve a conectar solo, con la misma dirección."
          confirmLabel="Reanudar"
          required={false}
          hint="Queda en el historial de la licencia."
          successMessage="Túnel reanudado (simulado)."
          onConfirm={() => new Promise((r) => setTimeout(r, 600))}
        />
        <ReasonDialog
          open={reasonFor === "falla"}
          onClose={() => setReasonFor(null)}
          title="Anular el pago"
          confirmLabel="Anular"
          danger
          hint="Queda en el historial; deja de contar como deuda."
          onConfirm={() => new Promise((_, reject) => setTimeout(() => reject(new Error("El pago ya estaba confirmado: no se puede anular.")), 600))}
        />
        <ReasonDialog
          open={revoking !== null}
          onClose={() => setRevoking(null)}
          title={`¿Dar de baja ${revoking?.name ?? ""}?`}
          description="Se apaga y deja de recibir tráfico. Sus datos se conservan."
          confirmLabel="Dar de baja"
          danger
          successMessage={`${revoking?.name ?? ""} quedó dado de baja (simulado).`}
          onConfirm={() => new Promise((r) => setTimeout(r, 700))}
        />
        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Nuevo dominio"
          description="Se configura el proxy y el certificado automáticamente."
          footer={
            <>
              <Button onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button
                variant="primary"
                onClick={() => {
                  setDialogOpen(false);
                  toast("Dominio agregado (simulado)", "success");
                }}
              >
                Agregar
              </Button>
            </>
          }
        >
          <Field label="Dominio">
            <Input placeholder="cliente.com.ar" />
          </Field>
        </Dialog>
        <PromptDialog
          open={promptOpen}
          onClose={() => setPromptOpen(false)}
          title="Renombrar servicio"
          label="Nombre"
          initialValue="menuweb-1"
          maxLength={40}
          onSave={() => new Promise((r) => setTimeout(r, 600))}
        />
      </Section>
    </div>
  );
}
