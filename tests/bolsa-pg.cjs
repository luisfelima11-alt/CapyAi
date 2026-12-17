// Banco descartável. Rodar com @electric-sql/pglite disponível no NODE_PATH.
const { PGlite } = require('@electric-sql/pglite');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const migration = file => fs.readFileSync('supabase/migrations/'+file+'.sql','utf8');

(async () => {
  const db = await PGlite.create();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table accounts(id text primary key,name text,email text);
      create table user_profiles(id text primary key,plan text default 'free',plan_expires_at timestamptz,kiwify_subscription_id text);
      insert into accounts values ('a','Ana','ana@example.test'),('b','Bia','bia@example.test'),('c','Caio','caio@example.test');
      insert into user_profiles(id,plan) values ('b','free'),('c','pro');`);
    await db.exec(migration('202612030001_crm_vendas'));
    await db.exec('grant all on all tables in schema public to service_role;');
    const sql = migration('202612160001_bolsa_super');
    await db.exec(sql);
    await db.exec(sql);
    const q = async s => (await db.query(s)).rows[0];
    const ativar = async (id,aceito=false) => (await q(`select ativar_bolsa_super('${id}',0,'viagem',true,${aceito},'','instagram','teste') as r`)).r;
    await db.exec('set role authenticated');
    await assert.rejects(ativar('a'),/permission denied/);
    await db.exec('set role service_role');
    const [um,dois] = await Promise.all([ativar('a'),ativar('a')]);
    assert.equal(um.estado,'ativada');
    assert.equal(dois.estado,'utilizada');
    assert.equal(um.fim,dois.fim);
    assert.equal((await q('select count(*) as n from crm_contatos')).n,0);
    assert.equal((await ativar('c')).estado,'assinante');
    assert.equal((await ativar('b',true)).estado,'ativada');
    assert.equal((await q('select count(*) as n from crm_contatos')).n,1);
    assert.equal((await q('select count(*) as n from bolsas_super where fim-inicio=interval \'720 hours\'')).n,2);
    await db.exec("update user_profiles set plan='pro',kiwify_subscription_id='compra' where id='b'");
    assert.ok((await q("select compra_em from bolsas_super where conta='b'")).compra_em);
    assert.equal((await q("select plan from user_profiles where id='b'")).plan,'pro');
    console.log('OK: migração reaplicável, permissões, perfil novo, repetição, plano pago, consentimento, compra.');
  } finally { await db.close(); }
})().catch(e=>{console.error(e.message);process.exitCode=1});
