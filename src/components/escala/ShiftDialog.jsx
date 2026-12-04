import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import SelectField from "@/components/common/SelectField";
import { CAMPO, AREA, BOTAO_PRIMARIO, ROTULO } from "@/lib/ui";
import { hojeISO } from "@/lib/format";

const TIPOS = [
  { valor: "atendimento", rotulo: "Atendimento" },
  { valor: "plantao", rotulo: "Plantão" },
  { valor: "reuniao", rotulo: "Reunião" },
  { valor: "supervisao", rotulo: "Supervisão" },
];

export default function ShiftDialog({ open, onOpenChange, user }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    data: hojeISO(),
    hora_inicio: "08:00",
    hora_fim: "12:00",
    tipo: "atendimento",
    local: "",
    observacoes: "",
  });
  const [salvando, setSalvando] = useState(false);

  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const enviar = async (event) => {
    event.preventDefault();
    setSalvando(true);
    try {
      await base44.entities.Escala.create({
        ...form,
        profissional_id: user.id,
        profissional_nome: user.full_name || user.email,
        status: "previsto",
      });
      await queryClient.invalidateQueries({ queryKey: ["escalas"] });
      toast.success("Turno adicionado à escala.");
      onOpenChange(false);
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível salvar o turno.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange} title="Adicionar turno" description="Registre dias e horários trabalhados.">
      <form onSubmit={enviar} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={ROTULO} htmlFor="data-turno">Data</label>
            <input id="data-turno" type="date" value={form.data} onChange={atualizar("data")} className={`${CAMPO} mt-1.5`} required />
          </div>
          <div>
            <label className={ROTULO} htmlFor="inicio-turno">Início</label>
            <input id="inicio-turno" type="time" value={form.hora_inicio} onChange={atualizar("hora_inicio")} className={`${CAMPO} mt-1.5`} required />
          </div>
          <div>
            <label className={ROTULO} htmlFor="fim-turno">Fim</label>
            <input id="fim-turno" type="time" value={form.hora_fim} onChange={atualizar("hora_fim")} className={`${CAMPO} mt-1.5`} required />
          </div>
        </div>

        <div>
          <label className={ROTULO} htmlFor="tipo-turno">Tipo</label>
          <SelectField
            id="tipo-turno"
            value={form.tipo}
            onValueChange={(valor) => setForm((atual) => ({ ...atual, tipo: valor }))}
            options={TIPOS.map((item) => ({ value: item.valor, label: item.rotulo }))}
          />
        </div>

        <div>
          <label className={ROTULO} htmlFor="local-turno">Local</label>
          <input id="local-turno" value={form.local} onChange={atualizar("local")} placeholder="Unidade Oeiras · Sala 2" className={`${CAMPO} mt-1.5`} />
        </div>

        <div>
          <label className={ROTULO} htmlFor="obs-turno">Observações</label>
          <textarea id="obs-turno" rows={2} value={form.observacoes} onChange={atualizar("observacoes")} className={`${AREA} mt-1.5`} />
        </div>

        <button type="submit" disabled={salvando} className={`${BOTAO_PRIMARIO} w-full`}>
          {salvando ? "Salvando..." : "Salvar turno"}
        </button>
      </form>
    </ResponsiveDialog>
  );
}