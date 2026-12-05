import type { Metadata } from "next";
import { STORE_INFO, WHATSAPP_URL } from "@/lib/config";
import { buildOpenGraph } from "@/lib/seo";
import { SITE_TITLE } from "@/lib/site";

const DESCRIPTION = `Conocé ${SITE_TITLE}: nuestra historia, dónde estamos y en qué horarios te esperamos.`;

export const metadata: Metadata = {
  title: "Nosotros",
  description: DESCRIPTION,
  openGraph: buildOpenGraph({ title: "Nosotros", description: DESCRIPTION }),
};

export default function NosotrosPage() {
  return (
    <main className="aboutBack">
      <div className="about">
        <h1 className="aboutTitle">Nosotros</h1>

        <section className="aboutSection" aria-labelledby="historia">
          <h2 id="historia">Nuestra historia</h2>
          <p>
            Entre Hilos es una mercería familiar. Empezamos con un pequeño mostrador y unos pocos
            ovillos, y con los años fuimos sumando hilos, lanas, tejidos, cierres, elásticos,
            lencería y tinturas para acompañar cada proyecto, desde un arreglo hasta una prenda
            tejida a mano.
          </p>
          <p>
            Nos gusta aconsejar y ayudarte a elegir el material justo. Armá tu pedido en la tienda
            online y coordinamos la entrega por WhatsApp.
          </p>
        </section>

        <div className="aboutColumns">
          <section className="aboutSection" aria-labelledby="donde-estamos">
            <h2 id="donde-estamos">Dónde estamos</h2>
            <address>
              {STORE_INFO.address}
              <br />
              {STORE_INFO.city}
            </address>

            <h2 id="horarios">Horarios</h2>
            <dl className="aboutHours">
              {STORE_INFO.hours.map(({ days, time }) => (
                <div key={days}>
                  <dt>{days}</dt>
                  <dd>{time}</dd>
                </div>
              ))}
            </dl>

            <a
              className="btn btn-primary aboutWhatsapp"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Escribinos por WhatsApp
            </a>
          </section>

          <iframe
            className="aboutMap"
            title="Mapa con la ubicación de Entre Hilos"
            src={STORE_INFO.mapsEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>
    </main>
  );
}
