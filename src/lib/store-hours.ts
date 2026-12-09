import {
  STORE_INFO,
  STORE_TIME_ZONE,
  type StoreHoursGroup,
  type StoreTimeRange,
} from "@/lib/config";

const DAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** Hora y minutos de un "HH:MM" como minutos desde las 0:00. */
function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** "09:00" → "9:00": así se escribe en los textos del sitio. */
function formatTime(time: string): string {
  return `${Number(time.slice(0, 2))}:${time.slice(3)}`;
}

/** Texto de las franjas de un día: "9:00 a 13:00 y de 16:00 a 20:00", o "Cerrado" si no abre. */
export function formatRanges(ranges: readonly StoreTimeRange[]): string {
  if (ranges.length === 0) return "Cerrado";
  return ranges.map(({ start, end }) => `${formatTime(start)} a ${formatTime(end)}`).join(" y de ");
}

/** Número de día (0 domingo … 6 sábado), fecha `AAAA-MM-DD` y minutos desde las 0:00 en la zona del local. */
export function getStoreClock(now: Date): { day: number; date: string; minutes: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: STORE_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  // Para el día de la semana se usa la fecha local como si fuera UTC: no depende de la zona de la máquina.
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return { day, date, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

/** Grupo de horarios que corresponde a un día de la semana. */
export function getHoursForDay(
  day: number,
  hours: readonly StoreHoursGroup[] = STORE_INFO.hours,
): StoreHoursGroup | undefined {
  return hours.find((group) => group.days.includes(day));
}

export type StoreStatus = {
  open: boolean;
  /** "Abierto ahora" o "Cerrado". */
  label: string;
  /** Qué sigue: "Cierra a las 13:00" o "Abre hoy a las 16:00". */
  detail: string;
};

type Schedule = {
  hours?: readonly StoreHoursGroup[];
  closedDates?: readonly string[];
};

/** Fecha `AAAA-MM-DD` que resulta de sumar `days` días a otra. */
function addDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/**
 * Si el local está abierto en el instante `now` (horario de Argentina) y qué sigue. Tiene en cuenta
 * los días cerrados (`closedDates`). La hora de cierre no cuenta como abierto. Si no hay ninguna
 * apertura en los próximos 7 días devuelve solo "Cerrado".
 */
export function getStoreStatus(
  now: Date,
  { hours = STORE_INFO.hours, closedDates = STORE_INFO.closedDates }: Schedule = {},
): StoreStatus {
  const clock = getStoreClock(now);

  for (let offset = 0; offset <= 7; offset++) {
    const date = addDays(clock.date, offset);
    if (closedDates.includes(date)) continue;
    const day = (clock.day + offset) % 7;
    const ranges = getHoursForDay(day, hours)?.ranges ?? [];

    for (const { start, end } of ranges) {
      if (offset === 0 && clock.minutes >= toMinutes(start) && clock.minutes < toMinutes(end)) {
        return { open: true, label: "Abierto ahora", detail: `Cierra a las ${formatTime(end)}` };
      }
      if (offset > 0 || clock.minutes < toMinutes(start)) {
        const when = offset === 0 ? "hoy" : offset === 1 ? "mañana" : `el ${DAY_NAMES[day]}`;
        return { open: false, label: "Cerrado", detail: `Abre ${when} a las ${formatTime(start)}` };
      }
    }
  }

  return { open: false, label: "Cerrado", detail: "" };
}
