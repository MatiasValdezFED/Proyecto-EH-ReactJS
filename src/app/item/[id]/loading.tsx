import Loading from "@/components/Loading";

/**
 * Mientras llega el detalle se muestra el indicador de siempre. El `data-purchase-bar` (oculto) deja
 * que globals.css reserve desde ahora el lugar de la barra de compra de mobile: así el botón de
 * WhatsApp no salta hacia arriba cuando aparece el contenido (CLS).
 */
export default function ItemLoading() {
  return (
    <>
      <Loading />
      <span data-purchase-bar hidden />
    </>
  );
}
