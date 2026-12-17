import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const ESCOPO = {
  todas: "CID-10 (tabela brasileira do DATASUS/OMS), CID-11 (OMS), escala MIF e DSM-5-TR",
  cid10: "somente a CID-10 (tabela brasileira do DATASUS/OMS)",
  cid11: "somente a CID-11 (OMS, icd.who.int)",
  mif: "somente a escala MIF (Medida de Independência Funcional)",
  dsm: "somente o DSM-5-TR, edição vigente no Brasil",
};

const ESQUEMA = {
  type: "object",
  properties: {
    resultados: {
      type: "array",
      items: {
        type: "object",
        properties: {
          fonte: { type: "string", enum: ["CID-10", "CID-11", "MIF", "DSM-5-TR"] },
          codigo: { type: "string", description: "Código da classificação; vazio na MIF" },
          titulo: { type: "string" },
          grupo: { type: "string", description: "Capítulo, agrupamento ou domínio" },
          descricao: { type: "string" },
          notas: { type: "string", description: "Observações práticas, sem copiar a obra" },
          confianca: { type: "string", enum: ["exata", "aproximada"] },
        },
        required: ["fonte", "titulo", "descricao"],
      },
    },
    aviso: { type: "string" },
  },
  required: ["resultados"],
};

function montarPrompt(termo, fonte) {
  return [
    "Você apoia profissionais da APAE Oeiras na consulta de classificações clínicas. Pesquise na internet fontes oficiais e devolva apenas o que puder verificar.",
    "",
    `Termo consultado: "${termo}"`,
    `Fonte: ${ESCOPO[fonte]}`,
    "",
    "Regras:",
    "1. CID-10: use a tabela oficial (DATASUS/OMS), com o código no formato da CID-10 (letra, dois dígitos e a subcategoria quando existir) e o capítulo ou grupo.",
    "2. CID-11: use a versão da OMS, com o código alfanumérico (por exemplo 6A02) e o agrupamento correspondente.",
    "3. MIF: a escala não usa códigos. Descreva os itens e domínios ligados ao termo (motor, cognitivo, psicossocial) e o que significam os níveis de 1 a 7.",
    "4. DSM-5-TR é a edição vigente no Brasil (texto revisado). Traga o nome do transtorno, o código quando existir e um resumo curto. Nunca copie critérios diagnósticos completos nem trechos da obra, que é protegida por direitos autorais.",
    "5. Nunca invente códigos. Sem correspondência exata, devolva as opções mais próximas e marque confianca como \"aproximada\".",
    "6. Se o termo não pertencer a uma das fontes pedidas, não devolva resultado dessa fonte.",
    "7. No máximo 8 resultados, do mais relevante para o menos relevante.",
    "8. Escreva em português do Brasil, com linguagem técnica e objetiva.",
  ].join("\n");
}

/**
 * Consulta CID-10, CID-11, escala MIF e DSM-5-TR para profissionais e direção.
 * A busca roda no servidor: o navegador não escolhe modelo nem recebe chaves.
 */
export const consultarCid = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      termo: z.string().trim().min(2).max(120),
      fonte: z.enum(["todas", "cid10", "cid11", "mif", "dsm"]),
    })
  )
  .handler(async ({ data, context }) => {
    const liberado = context.user.role === "admin" || context.user.tipo === "profissional";
    if (!liberado) {
      throw Object.assign(new Error("Consulta disponível apenas para profissionais da APAE."), {
        status: 403,
      });
    }

    const servico = context.getBase44().asServiceRole;
    const resposta = await servico.integrations.Core.InvokeLLM({
      prompt: montarPrompt(data.termo, data.fonte),
      add_context_from_internet: true,
      model: "gemini_3_flash",
      response_json_schema: ESQUEMA,
    });

    const dados = typeof resposta === "string" ? JSON.parse(resposta) : resposta;
    const resultados = Array.isArray(dados?.resultados) ? dados.resultados.slice(0, 8) : [];

    return {
      termo: data.termo,
      fonte: data.fonte,
      resultados,
      aviso: dados?.aviso ?? "",
    };
  });