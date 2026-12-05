import { z } from "zod";

/** Las órdenes se identifican con un UUID: cualquier otro valor no puede corresponder a una orden. */
export function isOrderId(value: string): boolean {
  return z.uuid().safeParse(value).success;
}
