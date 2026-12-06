import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { auditar } from "@/lib/auditoria";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import SelectField from "@/components/common/SelectField";
import { AREA, BOTAO_PRIMARIO, ROTULO } from "@/lib/ui";

export default function NewDocumentDialog({ open, onOpenChange, user, pacientes = [] }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({ paciente_id: "", tipo: "declaracao", finalidade: "" });
  const [salvando, setSalvando] = useState(false);

  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const enviar = async (event) => {
    event.preventDefault();
    const paciente = pacientes.find((item) => item.id === form.paciente_id);
    if (!paciente) {
      toast.error("Selecione o paciente.");
      return;
    }
    setSalvando(true);
    try {
      const criado = await base44.entities.Documento.create({
        paciente_id: paciente.id,
        paciente_nome: paciente.nome,
        profissional_id: user.id,
        profissional_nome: user.full_name || user.email,
        tipo: form.tipo,
        finalidade: form.finalidade,
        status: "solicitado",
        solicitado_por: "profissional",
      });
      auditar("criar", "Documento", criado);
      await queryClient.invalidateQueries({ queryKey: ["documentos"] });
      onOpenChange(false);
      toast.success("Documento criado. Redija e assine para emitir.");
      navigate({ to: "/documentos/$documentoId", params: { documentoId: criado.id } });
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível criar o documento.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Novo documento"
      description="Emita um atestado ou declaração para um paciente da sua agenda."
    >
      <form onSubmit={enviar} className="space-y-3">
        <div>
          <label className={ROTULO} htmlFor="paciente-doc">Paciente</label>
          <SelectField
            id="paciente-doc"
            value={form.paciente_id}
            onValueChange={(valor) => setForm((atual) => ({ ...atual, paciente_id: valor }))}
            options={pacientes.map((item) => ({ value: item.id, label: item.nome }))}
          />
          {pacientes.length === 0 && (
            <p className="mt-1.5 text-xs text-muted-foreground">
              Você ainda não tem pacientes na sua agenda.
            </p>
          )}
        </div>

        <div>
          <label className={ROTULO} htmlFor="tipo-novo">Tipo</label>
          <SelectField
            id="tipo-novo"
            value={form.tipo}
            onValueChange={(valor) => setForm((atual) => ({ ...atual, tipo: valor }))}
            options={[
              { value: "declaracao", label: "Declaração" },
              { value: "atestado", label: "Atestado" },
            ]}
          />
        </div>

        <div>
          <label className={ROTULO} htmlFor="finalidade-nova">Finalidade</label>
          <textarea
            id="finalidade-nova"
            rows={3}
            value={form.finalidade}
            onChange={atualizar("finalidade")}
            placeholder="Para que serve este documento"
            className={`${AREA} mt-1.5`}
          />
        </div>

        <button type="submit" disabled={salvando || !pacientes.length} className={`${BOTAO_PRIMARIO} w-full`}>
          {salvando ? "Criando..." : "Criar documento"}
        </button>
      </form>
    </ResponsiveDialog>
  );
}