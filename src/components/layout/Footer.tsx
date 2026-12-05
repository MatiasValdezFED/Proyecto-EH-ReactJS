import Link from "next/link";
import { STORE_INFO, WHATSAPP_URL } from "@/lib/config";
import { SITE_TITLE } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="siteFooter">
      <div className="container siteFooter__inner">
        <div>
          <p className="siteFooter__name">{SITE_TITLE}</p>
          <p className="siteFooter__address">
            {STORE_INFO.address}, {STORE_INFO.city}
          </p>
        </div>

        <nav aria-label="Pie de página">
          <Link href="/nosotros">Nosotros</Link>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        </nav>
      </div>
    </footer>
  );
}
