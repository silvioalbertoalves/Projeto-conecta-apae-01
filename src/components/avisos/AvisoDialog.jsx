import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import SelectField from "@/components/common/SelectField";
import { CAMPO, AREA, BOTAO_PRIMARIO, ROTULO } from "@/lib/ui";
import { hojeISO } from "@/lib/format";

const TIPOS = [
  { valor: "ausencia_profissional", rotulo: "Ausência de profissional" },
  { valor: "problema_empresa", rotulo: "Problema na empresa" },
  { valor: "geral", rotulo: "Aviso geral" },
];

const VAZIO = {
  tipo: "ausencia_profissional",
  titulo: "",
  mensagem: "",
  data_inicio: hojeISO(),
  data_fim: "",
};

export default function AvisoDialog({ open, onOpenChange, user }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(VAZIO);

  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const publicar = useMutation({
    mutationFn: (dados) => base44.entities.Aviso.create(dados),
    onMutate: async (dados) => {
      await queryClient.cancelQueries({ queryKey: ["avisos"] });
      const anterior = queryClient.getQueryData(["avisos"]);
      queryClient.setQueryData(["avisos"], (atual = []) => [
        { ...dados, id: `otimista-${Date.now()}` },
        ...atual,
      ]);
      return { anterior };
    },
    onError: (error, _dados, contexto) => {
      if (contexto?.anterior) queryClient.setQueryData(["avisos"], contexto.anterior);
      toast.error(error?.message ?? "Não foi possível publicar o aviso.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["avisos"] }),
  });

  const enviar = async (event) => {
    event.preventDefault();
    if (!form.titulo.trim() || !form.mensagem.trim()) {
      toast.error("Informe o título e a mensagem do aviso.");
      return;
    }
    try {
      await publicar.mutateAsync({
        ...form,
        profissional_id: form.tipo === "ausencia_profissional" ? user.id : "",
        profissional_nome:
          form.tipo === "ausencia_profissional" ? user.full_name || user.email : "",
        criado_por_nome: user.full_name || user.email,
        ativo: true,
      });
      toast.success("Aviso publicado.");
      onOpenChange(false);
      setForm(VAZIO);
    } catch {
      // o aviso de erro já foi mostrado em onError
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Publicar aviso"
      description="Pacientes e profissionais veem este aviso no portal."
    >
      <form onSubmit={enviar} className="space-y-3">
        <div>
          <label className={ROTULO} htmlFor="tipo-aviso">Tipo</label>
          <SelectField
            id="tipo-aviso"
            value={form.tipo}
            onValueChange={(valor) => setForm((atual) => ({ ...atual, tipo: valor }))}
            options={TIPOS.map((item) => ({ value: item.valor, label: item.rotulo }))}
          />
        </div>

        <div>
          <label className={ROTULO} htmlFor="titulo-aviso">Título</label>
          <input id="titulo-aviso" value={form.titulo} onChange={atualizar("titulo")} className={`${CAMPO} mt-1.5`} required />
        </div>

        <div>
          <label className={ROTULO} htmlFor="mensagem-aviso">Mensagem</label>
          <textarea id="mensagem-aviso" rows={4} value={form.mensagem} onChange={atualizar("mensagem")} className={`${AREA} mt-1.5`} required />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={ROTULO} htmlFor="inicio-aviso">A partir de</label>
            <input id="inicio-aviso" type="date" value={form.data_inicio} onChange={atualizar("data_inicio")} className={`${CAMPO} mt-1.5`} />
          </div>
          <div>
            <label className={ROTULO} htmlFor="fim-aviso">Até (opcional)</label>
            <input id="fim-aviso" type="date" value={form.data_fim} onChange={atualizar("data_fim")} className={`${CAMPO} mt-1.5`} />
          </div>
        </div>

        <button type="submit" disabled={publicar.isPending} className={`${BOTAO_PRIMARIO} w-full`}>
          {publicar.isPending ? "Publicando..." : "Publicar aviso"}
        </button>
      </form>
    </ResponsiveDialog>
  );
}