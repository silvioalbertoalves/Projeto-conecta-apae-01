import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { CAMPO, AREA, BOTAO_PRIMARIO, ROTULO } from "@/lib/ui";

export default function DocumentRequestDialog({
  open,
  onOpenChange,
  user,
  profissionais = [],
  objetivoInicial = "",
  terapiasIniciais = "",
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    tipo: "declaracao",
    finalidade: objetivoInicial,
    terapias: terapiasIniciais,
    profissional_id: "",
  });
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (open) {
      setForm((atual) => ({
        ...atual,
        finalidade: objetivoInicial || atual.finalidade,
        terapias: terapiasIniciais || atual.terapias,
      }));
    }
  }, [open, objetivoInicial, terapiasIniciais]);

  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const enviar = async (event) => {
    event.preventDefault();
    if (!form.finalidade.trim()) {
      toast.error("Descreva o objetivo do documento.");
      return;
    }
    setSalvando(true);
    try {
      const profissional = profissionais.find((item) => item.user_id === form.profissional_id);
      await base44.entities.Documento.create({
        paciente_id: user.id,
        paciente_nome: user.full_name || user.email,
        profissional_id: form.profissional_id || "",
        profissional_nome: profissional?.nome || "",
        tipo: form.tipo,
        finalidade: form.finalidade,
        terapias: form.terapias,
        status: "solicitado",
        solicitado_por: "paciente",
      });
      await queryClient.invalidateQueries({ queryKey: ["documentos"] });
      toast.success("Solicitação registrada.");
      onOpenChange(false);
      setForm({ tipo: "declaracao", finalidade: "", terapias: "", profissional_id: "" });
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível registrar a solicitação.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Solicitar atestado ou declaração"
      description="O documento será redigido e assinado pelo profissional responsável."
    >
      <form onSubmit={enviar} className="space-y-3">
        <div>
          <label className={ROTULO} htmlFor="tipo">Tipo de documento</label>
          <select id="tipo" value={form.tipo} onChange={atualizar("tipo")} className={`${CAMPO} mt-1.5`}>
            <option value="declaracao">Declaração</option>
            <option value="atestado">Atestado</option>
          </select>
        </div>

        <div>
          <label className={ROTULO} htmlFor="finalidade">Objetivo</label>
          <textarea
            id="finalidade"
            rows={3}
            value={form.finalidade}
            onChange={atualizar("finalidade")}
            placeholder="Ex.: comprovar comparecimento ao trabalho"
            className={`${AREA} mt-1.5`}
            required
          />
        </div>

        <div>
          <label className={ROTULO} htmlFor="terapias">Terapias realizadas</label>
          <input
            id="terapias"
            value={form.terapias}
            onChange={atualizar("terapias")}
            placeholder="Ex.: fisioterapia motora, terapia ocupacional"
            className={`${CAMPO} mt-1.5`}
          />
        </div>

        <div>
          <label className={ROTULO} htmlFor="profissional-doc">Profissional responsável</label>
          <select
            id="profissional-doc"
            value={form.profissional_id}
            onChange={atualizar("profissional_id")}
            className={`${CAMPO} mt-1.5`}
          >
            <option value="">A definir pela clínica</option>
            {profissionais.map((item) => (
              <option key={item.id} value={item.user_id}>
                {item.nome}
                {item.especialidade ? ` · ${item.especialidade}` : ""}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" disabled={salvando} className={`${BOTAO_PRIMARIO} w-full`}>
          {salvando ? "Enviando..." : "Enviar solicitação"}
        </button>
      </form>
    </ResponsiveDialog>
  );
}