import { vi } from "vitest";

/** Simula `matchMedia` para `(prefers-reduced-motion: reduce)`. jsdom no lo implementa. */
export function mockReducedMotion(reduce: boolean) {
  const listeners = new Set<() => void>();
  let matches = reduce;

  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? matches : false,
      media: query,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    })),
  );

  return {
    /** Cambia la preferencia con la página abierta y avisa a quienes escuchan. */
    set(next: boolean) {
      matches = next;
      listeners.forEach((listener) => listener());
    },
  };
}

type ObserverRecord = {
  callback: IntersectionObserverCallback;
  options?: IntersectionObserverInit;
  target: Element | null;
  disconnected: boolean;
};

/** Reemplaza `IntersectionObserver` por uno controlable desde el test. */
export function mockIntersectionObserver() {
  const records: ObserverRecord[] = [];

  class FakeObserver {
    private record: ObserverRecord;
    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.record = { callback, options, target: null, disconnected: false };
      records.push(this.record);
    }
    observe(target: Element) {
      this.record.target = target;
    }
    disconnect() {
      this.record.disconnected = true;
    }
    unobserve() {}
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal("IntersectionObserver", FakeObserver);

  return {
    records,
    /** Simula que el elemento observado entra (o sale) del viewport. */
    intersect(index = 0, isIntersecting = true) {
      const record = records[index];
      record.callback(
        [{ isIntersecting, target: record.target } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    },
  };
}

/** Posición que devuelve `getBoundingClientRect` (jsdom devuelve todo en cero). */
export function mockElementPosition(top: number, bottom: number) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    top,
    bottom,
    left: 0,
    right: 0,
    width: 0,
    height: bottom - top,
    x: 0,
    y: top,
    toJSON: () => ({}),
  });
}
