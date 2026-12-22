"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { InlineAlert } from "./Alert";

/**
 * Un aviso que aparece después de tocar un botón: va junto a él y, si no entra en la ventana (en el celular), la pantalla se
 * corre lo justo para que se lea. También cuando cambia el texto.
 */
export function AlertInView(props: ComponentProps<typeof InlineAlert>) {
  const place = useRef<HTMLDivElement>(null);
  const { title, children } = props;
  // Con llaves: en Chromium `scrollIntoView` devuelve una promesa, y React la llamaría como limpieza del efecto.
  useEffect(() => {
    place.current?.scrollIntoView({ block: "nearest" });
  }, [title, children]);
  return (
    <div ref={place} className="alert-in-view">
      <InlineAlert {...props} />
    </div>
  );
}
