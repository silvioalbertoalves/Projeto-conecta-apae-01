import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CAMPO } from "@/lib/ui";

const VAZIO = "__vazio";

/**
 * Select no padrão do app, usado no lugar do <select> nativo.
 * Aceita a mesma lista de opções (value/label) e avisa a escolha por onValueChange;
 * a opção de valor vazio aparece como placeholder e volta a avisar "".
 */
export default function SelectField({
  id,
  value,
  onValueChange,
  options = [],
  placeholder = "Selecione...",
  className = "",
}) {
  return (
    <Select
      value={value === "" || value == null ? undefined : value}
      onValueChange={(escolhido) => onValueChange(escolhido === VAZIO ? "" : escolhido)}
    >
      <SelectTrigger
        id={id}
        className={`${CAMPO} mt-1.5 justify-between px-3 text-left ${className}`}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-72 overscroll-contain-y">
        {options.map((opcao) => (
          <SelectItem
            key={opcao.value || VAZIO}
            value={opcao.value === "" ? VAZIO : opcao.value}
            className="min-h-[44px]"
          >
            {opcao.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}