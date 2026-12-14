import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const PANEL_DIR = join(__dirname, "(panel)");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
  });
}

/**
 * Regla de EH-67: el layout del panel no protege nada por sí solo (Next renderiza layout y página en
 * paralelo y no cubre las acciones). Toda página, ruta y archivo de acciones del panel tiene que
 * llamar a `requireAdmin()`. Este test falla si alguien agrega uno sin hacerlo.
 */
describe("panel de administración: cada punto de entrada verifica la sesión (EH-67)", () => {
  const entryPoints = sourceFiles(PANEL_DIR).filter(
    (file) =>
      /(^|[\\/])(page|route|default)\.tsx?$/.test(file) ||
      /(^|[\\/])actions\.ts$/.test(file) ||
      /^["']use server["']/m.test(readFileSync(file, "utf8")),
  );

  // Next resuelve la metadata aunque el layout responda 404: un título estático delataría el panel.
  it("ninguna página del panel define `metadata` estática", () => {
    const withMetadata = sourceFiles(PANEL_DIR).filter((file) =>
      /export\s+const\s+metadata\b/.test(readFileSync(file, "utf8")),
    );
    expect(withMetadata.map((file) => relative(PANEL_DIR, file))).toEqual([]);
  });

  it("hay al menos una página (si no, el test no está mirando donde debe)", () => {
    expect(entryPoints.length).toBeGreaterThan(0);
  });

  it.each(entryPoints.map((file) => [relative(PANEL_DIR, file), file]))(
    "%s llama a requireAdmin()",
    (_name, file) => {
      expect(readFileSync(file, "utf8")).toMatch(/\brequireAdmin\(\)/);
    },
  );
});
