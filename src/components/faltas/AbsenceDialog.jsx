import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { auditar } from "@/lib/auditoria";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import SelectField from "@/components/common/SelectField";
import { CAMPO, AREA, BOTAO_PRIMARIO, ROTULO } from "@/lib/ui";
import { hojeISO, somarDias } from "@/lib/format";
import { notificarFalta } from "@/lib/server-fns";

export default function AbsenceDialog({ open, onOpenChange, user }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    data_falta: hojeISO(),
    tipo: "posterior",
    motivo: "",
  });
  const [arquivo, setArquivo] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const enviar = async (event) => {
    event.preventDefault();
    if (!form.motivo.trim()) {
      toast.error("Descreva o motivo da falta.");
      return;
    }
    setSalvando(true);
    try {
      let atestado_file_uri = "";
      let atestado_nome = "";
      if (arquivo) {
        const upload = await base44.integrations.Core.UploadPrivateFile({ file: arquivo });
        atestado_file_uri = upload.file_uri;
        atestado_nome = arquivo.name;
      }

      const criada = await base44.entities.JustificativaFalta.create({
        profissional_id: user.id,
        profissional_nome: user.full_name || user.email,
        data_falta: form.data_falta,
        tipo: form.tipo,
        motivo: form.motivo,
        atestado_file_uri,
        atestado_nome,
        status: "pendente",
        prazo_limite: somarDias(form.data_falta, 5),
      });
      auditar("criar", "JustificativaFalta", criada);

      // Avisa os pacientes do dia sobre a remarcação; se o envio falhar, a
      // justificativa já registrada continua valendo.
      const aviso = await notificarFalta({ data: { id: criada.id } }).catch(() => null);

      await queryClient.invalidateQueries({ queryKey: ["justificativas"] });
      toast.success(
        aviso?.enviados
          ? `Justificativa enviada. ${aviso.enviados} paciente(s) avisado(s) da remarcação.`
          : "Justificativa enviada para análise."
      );
      onOpenChange(false);
      setArquivo(null);
      setForm({ data_falta: hojeISO(), tipo: "posterior", motivo: "" });
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível enviar a justificativa.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Justificar falta"
      description="Faltas antecipadas ou posteriores devem ser justificadas em até 5 dias, com atestado auditável."
    >
      <form onSubmit={enviar} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={ROTULO} htmlFor="data-falta">Data da falta</label>
            <input id="data-falta" type="date" value={form.data_falta} onChange={atualizar("data_falta")} className={`${CAMPO} mt-1.5`} required />
          </div>
          <div>
            <label className={ROTULO} htmlFor="tipo-falta">Tipo</label>
            <SelectField
              id="tipo-falta"
              value={form.tipo}
              onValueChange={(valor) => setForm((atual) => ({ ...atual, tipo: valor }))}
              options={[
                { value: "antecipada", label: "Antecipada" },
                { value: "posterior", label: "Posterior" },
              ]}
            />
          </div>
        </div>

        <div>
          <label className={ROTULO} htmlFor="motivo-falta">Motivo</label>
          <textarea id="motivo-falta" rows={4} value={form.motivo} onChange={atualizar("motivo")} className={`${AREA} mt-1.5`} required />
        </div>

        <div>
          <label className={ROTULO} htmlFor="atestado">Atestado (auditável)</label>
          <input
            id="atestado"
            type="file"
            accept="application/pdf,image/*"
            onChange={(event) => setArquivo(event.target.files?.[0] ?? null)}
            className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            O arquivo fica guardado de forma privada, acessível apenas para auditoria interna.
          </p>
        </div>

        <button type="submit" disabled={salvando} className={`${BOTAO_PRIMARIO} w-full`}>
          {salvando ? "Enviando..." : "Enviar justificativa"}
        </button>
      </form>
    </ResponsiveDialog>
  );
}