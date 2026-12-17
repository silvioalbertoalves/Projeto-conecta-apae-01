import { APP_NAME, LOGO_APAE } from "@/lib/brand";

// Logomarca oficial da APAE Oeiras Piauí, exibida inteira (símbolo e nome).
export default function LogoApae({ className = "h-10 w-10" }) {
  return (
    <span className={`inline-block shrink-0 overflow-hidden bg-white ${className}`}>
      <img src={LOGO_APAE} alt={APP_NAME} className="h-full w-full object-contain" />
    </span>
  );
}