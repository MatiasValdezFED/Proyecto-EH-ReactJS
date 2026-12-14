import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SelectField, TextAreaField, TextField } from "./Field";

describe("campos del panel (EH-68)", () => {
  describe("TextField", () => {
    it("asocia la etiqueta con el campo", async () => {
      render(<TextField label="Nombre" />);
      await userEvent.type(screen.getByLabelText("Nombre"), "Hilo");
      expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue("Hilo");
    });

    it("marca los opcionales", () => {
      render(<TextField label="Código" optional />);
      expect(screen.getByLabelText(/Código/)).toBeInTheDocument();
      expect(screen.getByText("(opcional)", { exact: false })).toBeVisible();
    });

    it("sin error no es inválido ni lleva aviso", () => {
      render(<TextField label="Nombre" />);
      expect(screen.getByLabelText("Nombre")).not.toHaveAttribute("aria-invalid");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("con error lo anuncia, marca el campo inválido y lo asocia con aria-describedby", () => {
      render(
        <TextField label="Nombre" hint="Como se ve en la tienda." error="Escribí un nombre." />,
      );
      const input = screen.getByLabelText("Nombre");
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent("Escribí un nombre.");
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input.getAttribute("aria-describedby")).toContain(alert.id);
      expect(input.getAttribute("aria-describedby")).toContain(
        screen.getByText("Como se ve en la tienda.").id,
      );
    });

    it("pasa el resto de las propiedades al <input>", () => {
      render(<TextField label="Precio" type="number" inputMode="decimal" disabled />);
      const input = screen.getByLabelText("Precio");
      expect(input).toHaveAttribute("type", "number");
      expect(input).toHaveAttribute("inputmode", "decimal");
      expect(input).toBeDisabled();
    });

    it("dos campos no comparten id", () => {
      render(
        <>
          <TextField label="Uno" />
          <TextField label="Dos" />
        </>,
      );
      expect(screen.getByLabelText("Uno").id).not.toBe(screen.getByLabelText("Dos").id);
    });
  });

  describe("TextAreaField", () => {
    it("es un área de texto con etiqueta y error", async () => {
      render(<TextAreaField label="Descripción" error="Es muy corta." />);
      const area = screen.getByRole("textbox", { name: "Descripción" });
      expect(area.tagName).toBe("TEXTAREA");
      expect(area).toHaveAttribute("aria-invalid", "true");
      await userEvent.type(area, "Hola");
      expect(area).toHaveValue("Hola");
    });
  });

  describe("SelectField", () => {
    it("lista las opciones y permite elegir una", async () => {
      render(
        <SelectField label="Categoría" defaultValue="">
          <option value="">Elegí una</option>
          <option value="hilos">Hilos</option>
          <option value="lanas">Lanas</option>
        </SelectField>,
      );
      const select = screen.getByRole("combobox", { name: "Categoría" });
      await userEvent.selectOptions(select, "lanas");
      expect(select).toHaveValue("lanas");
    });

    it("con error lo anuncia y marca la lista inválida", () => {
      render(
        <SelectField label="Categoría" error="Elegí una categoría.">
          <option value="a">A</option>
        </SelectField>,
      );
      expect(screen.getByRole("alert")).toHaveTextContent("Elegí una categoría.");
      expect(screen.getByLabelText("Categoría")).toHaveAttribute("aria-invalid", "true");
    });
  });
});
