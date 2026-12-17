import { APP_NAME, LOGO_APAE } from "@/lib/brand";

// A logomarca vem em um banner horizontal (o símbolo fica à esquerda e a
// assinatura do Dr. Silvio Alves à direita). O recorte exibe só o símbolo com o
// nome da instituição, sem a assinatura.
export default function LogoApae({ className = "h-10 w-10" }) {
  return (
    <span className={`inline-block shrink-0 overflow-hidden ${className}`}>
      <img
        src={LOGO_APAE}
        alt={APP_NAME}
        className="h-full w-full object-cover"
        style={{ objectPosition: "47% 50%" }}
      />
    </span>
  );
}