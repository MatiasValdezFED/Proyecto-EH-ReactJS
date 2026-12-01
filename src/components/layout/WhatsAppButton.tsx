import { FaWhatsapp } from "react-icons/fa6";
import { WHATSAPP_URL } from "@/lib/config";

export default function WhatsAppButton() {
  return (
    <a
      className="whatsappButton"
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contactar por WhatsApp"
    >
      <FaWhatsapp aria-hidden="true" />
    </a>
  );
}
