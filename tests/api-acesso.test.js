import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Rotas internas que só a direção pode acionar.
const ROTAS = [
  { caminho: "/api/auditoria", arquivo: "src/routes/api/auditoria.js" },
  { caminho: "/api/lembretes", arquivo: "src/routes/api/lembretes.js" },
  { caminho: "/api/relatorios", arquivo: "src/routes/api/relatorios.js" },
];

test("toda rota exige sessão e recusa quem não é da direção", () => {
  for (const { caminho, arquivo } of ROTAS) {
    const fonte = readFileSync(arquivo, "utf8");
    assert.match(fonte, /middleware:\s*\[requireUserRoute\]/, `${caminho}: falta exigir sessão`);
    assert.match(
      fonte,
      /context\.user\.role\s*!==\s*"admin"/,
      `${caminho}: falta a checagem de direção`
    );
    assert.match(fonte, /status:\s*403/, `${caminho}: falta a resposta 403`);
  }
});

// Verificação ao vivo, opcional: rode contra um endereço real.
//   API_BASE_URL=https://conectaapaeoeiras.com API_TOKEN_USUARIO=<token de usuário comum> npm test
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