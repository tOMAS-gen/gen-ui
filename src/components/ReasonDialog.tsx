"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { InlineAlert } from "./Alert";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { Field, Textarea } from "./Field";
import { DEFAULT_LABELS, useLabels, type GenUILabels } from "./Provider";
import { useToast } from "./Toast";

export type ReasonDialogProps = {
  open: boolean;
  /** Cancelar, Esc, la X o el fondo. Mientras envía no se llama: el diálogo espera la respuesta. */
  onClose: () => void;
  title: string;
  /** Qué pasa al confirmar. Lo leen los lectores de pantalla junto con el título. */
  description?: ReactNode;
  /** Texto del botón que confirma ("Revocar", "Suspender", "Sí, cancelarla"). */
  confirmLabel: string;
  /** Acción destructiva: el botón de confirmar va en rojo. */
  danger?: boolean;
  /** Etiqueta del campo (por defecto "Motivo"). */
  label?: string;
  /** Ayuda bajo el campo ("Queda en el historial. El cliente no lo ve."). */
  hint?: ReactNode;
  placeholder?: string;
  /** El motivo es obligatorio (por defecto). Con `false` se puede confirmar vacío (con el botón, no con Enter) y `onConfirm` recibe `""`. */
  required?: boolean;
  /** Mínimo de caracteres, sin contar espacios de los bordes (por defecto 3). Si es opcional, vale sólo cuando se escribe algo. */
  minLength?: number;
  /** Tope de caracteres (por defecto 500). Muestra el contador bajo el campo. */
  maxLength?: number;
  /** Toast de éxito al terminar. Sin él, no hay toast (el consumidor puede mostrar el suyo en `onConfirm`). */
  successMessage?: string;
  /**
   * Recibe el motivo sin espacios en los bordes. Si resuelve, el diálogo se cierra (`onClose`).
   * Si lanza un error, queda abierto con lo escrito y muestra el mensaje adentro.
   */
  onConfirm: (reason: string) => Promise<void> | void;
};

const fill = (text: string, values: Record<string, number>) => text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));

/**
 * Valida un motivo con las reglas de `ReasonDialog`. Devuelve el mensaje de error o `null`.
 * Exportada para validar igual en otra pantalla (o en pruebas).
 */
export function reasonError(
  value: string,
  { required = true, minLength = 3, maxLength = 500 }: { required?: boolean; minLength?: number; maxLength?: number } = {},
  labels: Pick<GenUILabels, "reasonRequired" | "reasonTooShort" | "reasonTooLong"> = DEFAULT_LABELS,
): string | null {
  const reason = value.trim();
  if (!reason) return required ? labels.reasonRequired : null;
  if (reason.length < minLength) return fill(labels.reasonTooShort, { min: minLength });
  if (reason.length > maxLength) return fill(labels.reasonTooLong, { max: maxLength });
  return null;
}

/**
 * Confirmar una acción escribiendo el motivo (cancelar, anular, revocar, suspender…): el motivo
 * queda en el historial. No conoce la entidad: el consumidor pasa `onConfirm`.
 *
 * - Enter confirma si hay un motivo escrito (si no es válido, marca el error); con el campo vacío no
 *   hace nada, también cuando es opcional: confirmar sin motivo es sólo con el botón. Shift+Enter
 *   agrega un renglón; Esc, la X o el fondo cancelan.
 * - Al abrir, el foco va al campo. La validación corre al confirmar: el error queda en el campo
 *   (`aria-invalid`, anunciado) y el foco vuelve a él.
 * - Mientras envía, el botón muestra el spinner, el campo queda de sólo lectura y no se puede cerrar.
 * - Si `onConfirm` lanza, el mensaje se muestra adentro como aviso (`role="alert"`).
 */
export function ReasonDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  danger,
  label,
  hint,
  placeholder,
  required = true,
  minLength = 3,
  maxLength = 500,
  successMessage,
  onConfirm,
}: ReasonDialogProps) {
  const labels = useLabels();
  const { toast } = useToast();
  const formId = useId();
  const fieldId = useId();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState<string | null>(null);
  // Cuántas veces se marcó un error del campo: el mismo mensaje dos veces seguidas se vuelve a anunciar.
  const [invalidCount, setInvalidCount] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  // Cada error del servidor monta un aviso nuevo (`role="alert"`): el mismo mensaje repetido se vuelve a anunciar.
  const [serverErrorCount, setServerErrorCount] = useState(0);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  // Cada apertura es una sesión: la respuesta de un envío de una apertura anterior (si el consumidor
  // cerró a la fuerza y volvió a abrir) no debe cerrar ni marcar error en la nueva.
  const session = useRef(0);

  // Cada apertura empieza de cero. El efecto del hijo (`Dialog` → showModal) corre antes que
  // éste, así que el foco al campo queda después de que el navegador abrió el modal.
  useEffect(() => {
    if (!open) return;
    session.current += 1;
    setValue("");
    setInvalid(null);
    setServerError(null);
    setSending(false);
    sendingRef.current = false;
    fieldRef.current?.focus();
  }, [open]);

  // El `<dialog>` nativo avisa `close` también cuando lo cerramos nosotros (`open` ya en false):
  // ese aviso no se repite hacia el consumidor.
  const close = () => {
    if (open && !sendingRef.current) onClose();
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (sendingRef.current) return;
    const message = reasonError(value, { required, minLength, maxLength }, labels);
    if (message) {
      setInvalid(message);
      setInvalidCount((n) => n + 1);
      fieldRef.current?.focus();
      return;
    }
    setInvalid(null);
    setServerError(null);
    setSending(true);
    sendingRef.current = true;
    const mine = session.current;
    try {
      await onConfirm(value.trim());
      if (mine !== session.current) return;
      sendingRef.current = false;
      setSending(false);
      if (successMessage) toast(successMessage, "success");
      onClose();
    } catch (err) {
      if (mine !== session.current) return;
      sendingRef.current = false;
      setSending(false);
      setServerErrorCount((n) => n + 1);
      setServerError((err instanceof Error ? err.message : typeof err === "string" ? err : "") || labels.actionFailed);
      fieldRef.current?.focus();
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Safari avisa el Enter que cierra la composición (IME) con `isComposing` en false y keyCode 229.
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    // Con el campo vacío Enter no hace nada: confirmar sin motivo (o ver que falta) es sólo con el botón.
    // Así un Enter suelto no descarta ni manda nada cuando el motivo es opcional.
    if (!value.trim()) return;
    void submit();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={title}
      description={description}
      closeDisabled={sending}
      footer={
        <>
          <Button type="button" onClick={close} disabled={sending}>
            {labels.cancel}
          </Button>
          <Button type="submit" form={formId} variant={danger ? "danger" : "primary"} loading={sending}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form id={formId} className="form-stack" onSubmit={(e) => void submit(e)} noValidate aria-busy={sending || undefined}>
        {serverError && (
          <InlineAlert key={serverErrorCount} tone="danger">
            {serverError}
          </InlineAlert>
        )}
        {/* El error del campo no es una región viva: con el foco ya en el campo, esto lo anuncia.
            Un espacio duro alterno cambia el texto para que el mismo error repetido se vuelva a leer. */}
        <span className="visually-hidden" aria-live="assertive">
          {invalid ? `${invalid}${invalidCount % 2 ? "\u00a0" : ""}` : ""}
        </span>
        <Field
          id={fieldId}
          label={label ?? labels.reason}
          hint={hint}
          error={invalid ?? undefined}
          optional={!required}
          charCount={{ length: value.length, max: maxLength }}
        >
          <Textarea
            ref={fieldRef}
            value={value}
            rows={2}
            maxLength={maxLength}
            placeholder={placeholder}
            readOnly={sending}
            aria-required={required || undefined}
            onChange={(e) => {
              setValue(e.target.value);
              if (invalid) setInvalid(null);
            }}
            onKeyDown={onKeyDown}
          />
        </Field>
      </form>
    </Dialog>
  );
}
