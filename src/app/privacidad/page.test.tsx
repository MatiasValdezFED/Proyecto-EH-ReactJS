import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STORE_INFO } from "@/lib/config";
import PrivacidadPage, { metadata } from "./page";

describe("/privacidad (EH-66)", () => {
  it("tiene título y las secciones que pide el ticket: qué datos, para qué y cómo borrarlos", () => {
    render(<PrivacidadPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Política de privacidad" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Qué datos guardamos" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Para qué los usamos" })).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Cómo pedir que borremos tus datos" }),
    ).toBeVisible();
  });

  it("nombra los tres datos que se guardan: nombre, email y foto de perfil", () => {
    render(<PrivacidadPage />);
    const section = screen.getByRole("region", { name: "Qué datos guardamos" });
    expect(section).toHaveTextContent("tu nombre");
    expect(section).toHaveTextContent("tu email");
    expect(section).toHaveTextContent("tu foto de perfil");
  });

  it("aclara que ingresar es opcional y que se puede comprar sin cuenta", () => {
    render(<PrivacidadPage />);
    expect(screen.getByText("opcional")).toBeVisible();
    expect(screen.getByText(/podés comprar sin crear una cuenta/)).toBeVisible();
  });

  it("indica cómo pedir el borrado con el email de contacto del local", () => {
    render(<PrivacidadPage />);
    expect(screen.getByRole("link", { name: STORE_INFO.email })).toHaveAttribute(
      "href",
      `mailto:${STORE_INFO.email}`,
    );
  });

  it("vuelve a la pantalla de ingreso", () => {
    render(<PrivacidadPage />);
    expect(screen.getByRole("link", { name: "Volver a ingresar" })).toHaveAttribute(
      "href",
      "/ingresar",
    );
  });

  it("tiene título y descripción propios para buscadores", () => {
    expect(metadata.title).toBe("Política de privacidad");
    expect(metadata.description).toMatch(/Google/);
  });
});
