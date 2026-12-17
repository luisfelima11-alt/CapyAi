const test = require('node:test');
const assert = require('node:assert/strict');
const { validarBolsa, acessoBolsa } = require('../api/index')._internos;
const prova = { respostas:'1022020210', objetivo:'estudos', autorizado:false, particular:false };

test('a nota vem das dez respostas e zero também participa', () => {
  assert.equal(validarBolsa(prova).p_acertos, 10);
  assert.equal(validarBolsa({...prova,respostas:'2110101001',acertos:10}).p_acertos,0);
  for (const respostas of ['','111','22222222222','3333333333',null,Array(10).fill(0)])
    assert.equal(validarBolsa({...prova,respostas}), null);
  assert.equal(validarBolsa({...prova,autorizado:'false'}),null);
  assert.equal(validarBolsa({...prova,whatsapp:'65999999999',userId:1}).p_whatsapp,'');
  assert.equal(validarBolsa({...prova,autorizado:true,whatsapp:'65999999999'}).p_whatsapp,'65999999999');
  assert.equal(validarBolsa({...prova,objetivo:'<script>'}),null);
});

test('Super por 720 horas, preservando planos ativos e sua validade', () => {
  const fim='2027-01-20T00:00:00Z', t=Date.parse(fim);
  const row={plan:'free',bolsa_ate:fim};
  assert.equal(acessoBolsa(row,t-1).plan,'super');
  assert.equal(acessoBolsa(row,t).plan,'free');
  assert.equal(acessoBolsa({...row,plan:'pro'},t+1).plan,'pro');
  assert.equal(acessoBolsa({...row,plan:'super'},t-1).bolsa,false);
  assert.equal(acessoBolsa({...row,plan:'pro'},t-1).bolsa,true);
  assert.equal(acessoBolsa({plan:'super',plan_expires_at:fim},t+1).plan,'free');
  assert.equal(acessoBolsa(undefined,t).plan,'free');
});
