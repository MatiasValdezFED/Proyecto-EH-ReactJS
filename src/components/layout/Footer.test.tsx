import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WHATSAPP_URL } from "@/lib/config";
import Footer from "./Footer";

describe("Footer (EH-23)", () => {
  it("muestra el nombre del local", () => {
    render(<Footer />);

    expect(screen.getByText("Entre Hilos Mercería")).toBeInTheDocument();
  });

  it("enlaza a Nosotros y a WhatsApp", () => {
    render(<Footer />);

    expect(screen.getByRole("link", { name: "Nosotros" }).getAttribute("href")).toBe("/nosotros");
    expect(screen.getByRole("link", { name: "WhatsApp" }).getAttribute("href")).toBe(WHATSAPP_URL);
  });
});
