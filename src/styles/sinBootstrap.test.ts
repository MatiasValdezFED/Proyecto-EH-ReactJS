import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return /\.(tsx?|css)$/.test(nombre) && !/\.test\./.test(nombre) ? [ruta] : [];
  });
}

// EH-58: el CSS de Bootstrap (31 KB gzip que bloquean el renderizado) se retiró; esto evita que vuelva
// por una clase suelta (que dejaría de tener estilo sin avisar) o por la dependencia.
describe("sin Bootstrap (EH-58)", () => {
  it("la dependencia no está en package.json", () => {
    const pkg = JSON.parse(readFileSync(join(SRC, "..", "package.json"), "utf8"));

    expect(pkg.dependencies?.bootstrap).toBeUndefined();
    expect(pkg.devDependencies?.bootstrap).toBeUndefined();
  });

  it("ningún archivo de src importa Bootstrap ni usa sus clases o variables", () => {
    const prohibido =
      /(?:from|import)\s+["']bootstrap|--bs-|["'`\s](btn|btn-primary|spinner-border|visually-hidden|text-dark)["'`\s]/;
    const usos = archivos(SRC)
      .filter((ruta) => prohibido.test(readFileSync(ruta, "utf8")))
      .map((ruta) => relative(SRC, ruta));

    expect(usos).toEqual([]);
  });
});
