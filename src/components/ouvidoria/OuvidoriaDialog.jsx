import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { enviarOuvidoria } from "@/lib/server-fns";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import SelectField from "@/components/common/SelectField";
import { CAMPO, AREA, BOTAO_PRIMARIO, ROTULO } from "@/lib/ui";

const TIPOS = [
  { valor: "reclamacao", rotulo: "Reclamação" },
  { valor: "elogio", rotulo: "Elogio" },
  { valor: "sugestao", rotulo: "Sugestão" },
  { valor: "duvida", rotulo: "Dúvida" },
];

export default function OuvidoriaDialog({ open, onOpenChange, user }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ tipo: "sugestao", assunto: "", mensagem: "" });
  const [salvando, setSalvando] = useState(false);
  const ehProfissional = user?.tipo === "profissional";

  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const enviar = async (event) => {
    event.preventDefault();
    if (!form.assunto.trim() || form.mensagem.trim().length < 10) {
      toast.error("Informe um assunto e descreva sua mensagem.");
      return;
    }
    setSalvando(true);
    try {
      const registro = await base44.entities.Ouvidoria.create({
        autor_id: user.id,
        autor_nome: user.full_name || user.email,
        autor_email: user.email,
        autor_perfil: ehProfissional ? "profissional" : "paciente",
        tipo: form.tipo,
        assunto: form.assunto,
        mensagem: form.mensagem,
        status: "recebido",
      });

      await queryClient.invalidateQueries({ queryKey: ["ouvidoria"] });
      onOpenChange(false);
      setForm({ tipo: "sugestao", assunto: "", mensagem: "" });
      setSalvando(false);
      toast.success(
        ehProfissional ? "Queixa registrada para a direção." : "Mensagem registrada na ouvidoria."
      );

      const resultado = await enviarOuvidoria({ data: { id: registro.id } });
      await queryClient.invalidateQueries({ queryKey: ["ouvidoria"] });
      if (resultado?.enviado) {
        toast.success("Encaminhada à direção da APAE.");
      } else {
        toast.warning(
          "Mensagem registrada. O envio por e-mail depende da configuração do domínio da clínica."
        );
      }
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível enviar sua mensagem.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={ehProfissional ? "Ouvidoria do profissional" : "Ouvidoria"}
      description="Sua mensagem é encaminhada somente à direção da APAE."
    >
      <form onSubmit={enviar} className="space-y-3">
        <div>
          <label className={ROTULO} htmlFor="tipo-ouv">Tipo de manifestação</label>
          <SelectField
            id="tipo-ouv"
            value={form.tipo}
            onValueChange={(valor) => setForm((atual) => ({ ...atual, tipo: valor }))}
            options={TIPOS.map((item) => ({ value: item.valor, label: item.rotulo }))}
          />
        </div>

        <div>
          <label className={ROTULO} htmlFor="assunto-ouv">Assunto</label>
          <input
            id="assunto-ouv"
            value={form.assunto}
            onChange={atualizar("assunto")}
            placeholder={ehProfissional ? "Resumo da sua queixa" : "Resumo da sua manifestação"}
            className={`${CAMPO} mt-1.5`}
            required
          />
        </div>

        <div>
          <label className={ROTULO} htmlFor="mensagem-ouv">Mensagem</label>
          <textarea
            id="mensagem-ouv"
            rows={6}
            value={form.mensagem}
            onChange={atualizar("mensagem")}
            placeholder={
              ehProfissional
                ? "Descreva a queixa sobre o atendimento, a estrutura ou a rotina de trabalho."
                : "Descreva sua insatisfação, elogio ou sugestão."
            }
            className={`${AREA} mt-1.5`}
            required
          />
        </div>

        <p className="rounded-xl bg-secondary/70 px-3 py-2 text-xs leading-relaxed text-primary">
          Destino fixo: silvioalbertoalves@gmail.com (supervisor geral). O conteúdo não fica visível
          no portal.
        </p>

        <button type="submit" disabled={salvando} className={`${BOTAO_PRIMARIO} w-full`}>
          {salvando ? "Enviando..." : ehProfissional ? "Enviar queixa à direção" : "Enviar à ouvidoria"}
        </button>
      </form>
    </ResponsiveDialog>
  );
}