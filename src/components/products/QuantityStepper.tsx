import styles from "./QuantityStepper.module.css";

type QuantityStepperProps = {
  value: number;
  /** Cantidad mínima (el botón − se deshabilita al llegar). */
  min?: number;
  /** Cantidad máxima, normalmente el stock (el botón + se deshabilita al llegar). */
  max: number;
  onChange: (next: number) => void;
  decreaseLabel: string;
  increaseLabel: string;
  disabled?: boolean;
};

/** Contador controlado con botones − y +: lo usan el detalle del producto y el carrito. */
export default function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  decreaseLabel,
  increaseLabel,
  disabled = false,
}: QuantityStepperProps) {
  return (
    <div className={styles.stepper}>
      <button
        type="button"
        className={styles.button}
        aria-label={decreaseLabel}
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        −
      </button>
      <span className={styles.count} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={styles.button}
        aria-label={increaseLabel}
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        +
      </button>
    </div>
  );
}
