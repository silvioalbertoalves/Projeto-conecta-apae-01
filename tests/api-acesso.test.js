import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { exigirAdmin } from "../src/lib/rotas-admin.js";

// Rotas internas que só a direção pode acionar.
const ROTAS = [
  {
    caminho: "/api/auditoria",
    arquivo: "src/routes/api/auditoria.js",
    mensagem: "Sem permissão para rodar a auditoria.",
  },
  {
    caminho: "/api/lembretes",
    arquivo: "src/routes/api/lembretes.js",
    mensagem: "Sem permissão para enviar lembretes.",
  },
  {
    caminho: "/api/relatorios",
    arquivo: "src/routes/api/relatorios.js",
    mensagem: "Sem permissão para gerar relatórios.",
  },
];

test("toda rota exige sessão e passa pela guarda da direção", () => {
  for (const { caminho, arquivo, mensagem } of ROTAS) {
    const fonte = readFileSync(arquivo, "utf8");
    assert.match(fonte, /middleware:\s*\[requireUserRoute\]/, `${caminho}: falta exigir sessão`);
    assert.ok(fonte.includes(`exigirAdmin(context.user, "${mensagem}")`), `${caminho}: falta a guarda da direção`);
  }
});

// Executa a mesma guarda que roda nas três rotas, sem precisar de token.
test("conta autenticada que não é da direção recebe 403", async () => {
  for (const { caminho, mensagem } of ROTAS) {
    const resposta = exigirAdmin({ id: "u1", role: "user" }, mensagem);
    assert.ok(resposta instanceof Response, `${caminho}: deveria responder`);
    assert.equal(resposta.status, 403, `${caminho} deveria responder 403`);
    const corpo = await resposta.json();
    assert.equal(corpo.error, mensagem, `${caminho}: mensagem inesperada`);
  }
});

test("sem sessão nenhuma a guarda também não deixa passar", () => {
  for (const { caminho, mensagem } of ROTAS) {
    const resposta = exigirAdmin(null, mensagem);
    assert.equal(resposta?.status, 403, `${caminho} não deveria liberar visitante`);
  }
});

test("a direção segue adiante", () => {
  for (const { caminho, mensagem } of ROTAS) {
    assert.equal(exigirAdmin({ id: "a1", role: "admin" }, mensagem), null, `${caminho} bloqueou a direção`);
  }
});

// Verificação ao vivo, opcional: rode contra um endereço real.
//   API_BASE_URL=https://conectaapaeoeiras.com npm run test:api
//   API_BASE_URL=https://conectaapaeoeiras.com API_TOKEN_USUARIO=<token de usuário comum> npm run test:api
const BASE = process.env.API_BASE_URL;
const TOKEN_USUARIO = process.env.API_TOKEN_USUARIO;

const chamar = (caminho, token) =>
  fetch(`${BASE}${caminho}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: "{}",
  });

test("visitante sem sessão recebe 401", { skip: !BASE && "defina API_BASE_URL" }, async () => {
  for (const { caminho } of ROTAS) {
    const resposta = await chamar(caminho);
    assert.equal(resposta.status, 401, `${caminho} deveria responder 401`);
  }
});

test(
  "usuário comum recebe 403",
  { skip: !(BASE && TOKEN_USUARIO) && "defina API_BASE_URL e API_TOKEN_USUARIO" },
  async () => {
    for (const { caminho } of ROTAS) {
      const resposta = await chamar(caminho, TOKEN_USUARIO);
      assert.equal(resposta.status, 403, `${caminho} deveria responder 403`);
    }
  }
);