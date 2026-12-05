"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { CATEGORIES } from "@/lib/categories";
import CartWidget from "./CartWidget";

/**
 * Barra de navegación: por debajo de 768 px las categorías van en un menú colapsable,
 * y el carrito queda siempre visible junto al botón del menú.
 */
export default function NavBar() {
  const [expanded, setExpanded] = useState(false);

  return (
    <Navbar
      as="nav"
      expand="md"
      className="mainNav"
      expanded={expanded}
      onToggle={setExpanded}
      aria-label="Principal"
    >
      <Container>
        <Link href="/" className="navbar-brand" onClick={() => setExpanded(false)}>
          <Image
            className="imgLogo"
            src="/images/logo.jpg"
            alt="Entre Hilos Logo"
            width={90}
            height={90}
            priority
          />
        </Link>

        {/* El carrito va fuera del menú colapsable para que se vea siempre. */}
        <Link href="/cart" className="navCart" aria-label="Ver carrito">
          <CartWidget />
        </Link>

        <Navbar.Toggle
          aria-controls="menu-categorias"
          aria-expanded={expanded}
          label="Abrir menú de categorías"
        />

        <Navbar.Collapse id="menu-categorias">
          <Nav className="me-auto">
            {CATEGORIES.map(({ slug, label }) => (
              <Link
                key={slug}
                className="linkNav"
                href={`/category/${slug}`}
                onClick={() => setExpanded(false)}
              >
                {label}
              </Link>
            ))}
            <Link className="linkNav" href="/nosotros" onClick={() => setExpanded(false)}>
              Nosotros
            </Link>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
