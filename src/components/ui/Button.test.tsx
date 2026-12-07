import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Button from "./Button";

describe("Button", () => {
  it("es un <button type=button> primario de tamaño mediano por defecto", () => {
    render(<Button>Agregar</Button>);
    const button = screen.getByRole("button", { name: "Agregar" });

    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("data-variant", "primary");
    expect(button).toHaveAttribute("data-size", "md");
    // Marca que lo deja fuera del estilo heredado de `button` en globals.css.
    expect(button).toHaveClass("ui-button");
  });

  it.each(["primary", "secondary", "ghost"] as const)("acepta la variante %s", (variant) => {
    render(<Button variant={variant}>Acción</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", variant);
  });

  it.each(["sm", "md", "lg"] as const)("acepta el tamaño %s", (size) => {
    render(<Button size={size}>Acción</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("data-size", size);
  });

  it("permite type=submit y ejecuta onClick", async () => {
    const onClick = vi.fn();
    render(
      <Button type="submit" onClick={onClick}>
        Enviar
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Enviar" });
    await userEvent.click(button);

    expect(button).toHaveAttribute("type", "submit");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("estado cargando: se bloquea, avisa aria-busy y no ejecuta onClick", async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Guardando
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Guardando" });
    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("data-loading", "true");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("sin cargar no tiene aria-busy y respeta disabled", () => {
    render(<Button disabled>Sin stock</Button>);
    const button = screen.getByRole("button", { name: "Sin stock" });

    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute("aria-busy");
  });

  it("con href se renderiza como enlace con el mismo aspecto", () => {
    render(
      <Button href="/cart" variant="secondary">
        Ver carrito
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Ver carrito" });

    expect(link).toHaveAttribute("href", "/cart");
    expect(link).toHaveAttribute("data-variant", "secondary");
    expect(link).toHaveClass("ui-button");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("un enlace en estado cargando no navega ni se enfoca con el teclado", async () => {
    const onClick = vi.fn();
    render(
      <Button href="/checkout" loading onClick={onClick}>
        Continuar
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Continuar" });
    await userEvent.click(link);

    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("tabindex", "-1");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("fullWidth y className se agregan sin perder las clases base", () => {
    render(
      <Button fullWidth className="extra">
        Comprar
      </Button>,
    );
    const button = screen.getByRole("button");

    expect(button).toHaveClass("extra", "ui-button");
  });

  // Regresión (EH-50): con `href` le pasa un `onClick` a `Link`; si fuera un Server Component, usarlo
  // desde una página de servidor (como el héroe de la home) rompía con "Event handlers cannot be
  // passed to Client Component props". En jsdom no se ve: se comprueba la directiva.
  it("es un componente de cliente, para poder usarlo con href desde Server Components", () => {
    const source = readFileSync(
      join(process.cwd(), "src", "components", "ui", "Button.tsx"),
      "utf8",
    );

    expect(source.trimStart().startsWith('"use client"')).toBe(true);
  });
});
