import Toastify from "toastify-js";
import "toastify-js/src/toastify.css";

/** Muestra un aviso abajo al centro. Solo se puede llamar desde el navegador (handlers de eventos). */
export function showToast(text: string, background: string): void {
  Toastify({
    text,
    className: "info",
    position: "center",
    gravity: "bottom",
    style: { background },
  }).showToast();
}
