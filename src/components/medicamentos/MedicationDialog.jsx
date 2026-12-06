import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { auditar } from "@/lib/auditoria";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { CAMPO, AREA, BOTAO_PRIMARIO, ROTULO } from "@/lib/ui";

const VAZIO = {
  nome: "",
  dose: "",
  horarios: "08:00",
  frequencia: "Uso contínuo",
  prescrito_por: "",
  data_inicio: "",
  data_fim: "",
  observacoes: "",
};

export default function MedicationDialog({ open, onOpenChange, user, medicamento }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(VAZIO);

  useEffect(() => {
    if (!open) return;
    setForm(
      medicamento
        ? {
            nome: medicamento.nome ?? "",
            dose: medicamento.dose ?? "",
            horarios: (medicamento.horarios ?? []).join(", "),
            frequencia: medicamento.frequencia ?? "",
            prescrito_por: medicamento.prescrito_por ?? "",
            data_inicio: medicamento.data_inicio ?? "",
            data_fim: medicamento.data_fim ?? "",
            observacoes: medicamento.observacoes ?? "",
          }
        : VAZIO
    );
  }, [open, medicamento]);

  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const salvarMedicacao = useMutation({
    mutationFn: async (dados) => {
      if (medicamento) {
        const atualizado = await base44.entities.Medicamento.update(medicamento.id, dados);
        auditar("editar", "Medicamento", medicamento.id);
        return atualizado;
      }
      const criado = await base44.entities.Medicamento.create({
        ...dados,
        paciente_id: user.id,
      });
      auditar("criar", "Medicamento", criado);
      return criado;
    },
    onMutate: async (dados) => {
      await queryClient.cancelQueries({ queryKey: ["medicamentos"] });
      const anterior = queryClient.getQueryData(["medicamentos"]);
      queryClient.setQueryData(["medicamentos"], (atual = []) =>
        medicamento
          ? atual.map((item) => (item.id === medicamento.id ? { ...item, ...dados } : item))
          : [...atual, { ...dados, id: `otimista-${Date.now()}` }]
      );
      return { anterior };
    },
    onError: (error, _dados, contexto) => {
      if (contexto?.anterior) queryClient.setQueryData(["medicamentos"], contexto.anterior);
      toast.error(error?.message ?? "Não foi possível salvar a medicação.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["medicamentos"] }),
  });

  const enviar = async (event) => {
    event.preventDefault();
    if (!form.nome.trim() || !form.dose.trim()) {
      toast.error("Informe o nome e a dose do medicamento.");
      return;
    }
    try {
      await salvarMedicacao.mutateAsync({
        nome: form.nome,
        dose: form.dose,
        horarios: form.horarios
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        frequencia: form.frequencia,
        prescrito_por: form.prescrito_por,
        data_inicio: form.data_inicio,
        data_fim: form.data_fim,
        observacoes: form.observacoes,
        ativo: true,
      });
      toast.success(medicamento ? "Medicação atualizada." : "Medicação cadastrada.");
      onOpenChange(false);
    } catch {
      // o aviso de erro já foi mostrado em onError
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={medicamento ? "Editar medicação" : "Cadastrar medicação"}
      description="Registre as medicações e os horários prescritos."
    >
      <form onSubmit={enviar} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={ROTULO} htmlFor="nome-med">Medicamento</label>
            <input id="nome-med" value={form.nome} onChange={atualizar("nome")} className={`${CAMPO} mt-1.5`} required />
          </div>
          <div>
            <label className={ROTULO} htmlFor="dose-med">Dose</label>
            <input id="dose-med" value={form.dose} onChange={atualizar("dose")} placeholder="50 mg" className={`${CAMPO} mt-1.5`} required />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={ROTULO} htmlFor="horarios-med">Horários</label>
            <input
              id="horarios-med"
              value={form.horarios}
              onChange={atualizar("horarios")}
              placeholder="08:00, 20:00"
              className={`${CAMPO} mt-1.5`}
            />
            <p className="mt-1 text-xs text-muted-foreground">Separe os horários por vírgula.</p>
          </div>
          <div>
            <label className={ROTULO} htmlFor="freq-med">Frequência</label>
            <input id="freq-med" value={form.frequencia} onChange={atualizar("frequencia")} placeholder="Uso contínuo" className={`${CAMPO} mt-1.5`} />
          </div>
        </div>

        <div>
          <label className={ROTULO} htmlFor="prescritor">Prescrito por</label>
          <input id="prescritor" value={form.prescrito_por} onChange={atualizar("prescrito_por")} placeholder="Dra. Marina Prado" className={`${CAMPO} mt-1.5`} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={ROTULO} htmlFor="inicio-med">Início</label>
            <input id="inicio-med" type="date" value={form.data_inicio} onChange={atualizar("data_inicio")} className={`${CAMPO} mt-1.5`} />
          </div>
          <div>
            <label className={ROTULO} htmlFor="fim-med">Término</label>
            <input id="fim-med" type="date" value={form.data_fim} onChange={atualizar("data_fim")} className={`${CAMPO} mt-1.5`} />
          </div>
        </div>

        <div>
          <label className={ROTULO} htmlFor="obs-med">Observações</label>
          <textarea id="obs-med" rows={2} value={form.observacoes} onChange={atualizar("observacoes")} className={`${AREA} mt-1.5`} />
        </div>

        <button type="submit" disabled={salvarMedicacao.isPending} className={`${BOTAO_PRIMARIO} w-full`}>
          {salvarMedicacao.isPending ? "Salvando..." : medicamento ? "Salvar alterações" : "Cadastrar medicação"}
        </button>
      </form>
    </ResponsiveDialog>
  );
}