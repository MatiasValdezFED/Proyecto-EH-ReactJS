import Image from "next/image";
import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import CartWidget from "./CartWidget";

export default function NavBar() {
  return (
    <nav className="navbar mainNav">
      <div className="container">
        <Link href="/" className="navbar-brand">
          <Image
            className="imgLogo"
            src="/images/logo.jpg"
            alt="Entre Hilos Logo"
            width={90}
            height={90}
            priority
          />
        </Link>

        <div className="navbar-nav flex-row me-auto">
          {CATEGORIES.map(({ slug, label }) => (
            <Link key={slug} className="linkNav" href={`/category/${slug}`}>
              {label}
            </Link>
          ))}
        </div>

        <Link href="/cart" aria-label="Ver carrito">
          <CartWidget />
        </Link>
      </div>
    </nav>
  );
}
