import { Stagger } from "@/components/motion";
import { Container } from "@/components/ui";
import styles from "./HowToBuy.module.css";

/** Los tres pasos del flujo real de compra: no promete envíos, pagos online ni plazos. */
export const HOW_TO_BUY_STEPS = [
  {
    title: "Elegí tus productos",
    text: "Recorré las categorías o buscá por nombre y sumá al carrito lo que necesites.",
  },
  {
    title: "Armá el pedido",
    text: "Revisá las cantidades en el carrito y completá tus datos para confirmarlo.",
  },
  {
    title: "Envialo por WhatsApp",
    text: "Te mostramos el resumen listo para mandar al local, y ahí coordinan el pago y el retiro.",
  },
] as const;

export default function HowToBuy() {
  return (
    <Container>
      <Stagger as="ol" itemAs="li" step={80} className={styles.steps}>
        {HOW_TO_BUY_STEPS.map(({ title, text }, index) => (
          <div key={title} className={styles.step}>
            <span className={styles.number} aria-hidden="true">
              {index + 1}
            </span>
            <h3 className={styles.stepTitle}>{title}</h3>
            <p className={styles.text}>{text}</p>
          </div>
        ))}
      </Stagger>
    </Container>
  );
}
