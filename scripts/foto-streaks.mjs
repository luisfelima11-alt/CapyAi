#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// foto-streaks.mjs — retrato das sequências (🔥), para provar que uma mudança na
// regra não derrubou a de ninguém
// ════════════════════════════════════════════════════════════════════════════
// Ferramenta de autor. SOMENTE LEITURA. Não vai para o site (.vercelignore tira
// scripts/), e as fotos (scripts/_foto-streaks-*.json) ficam fora do git.
//
//   node scripts/foto-streaks.mjs              tira a foto (API de produção) e salva
//   node scripts/foto-streaks.mjs --comparar   compara as duas fotos mais novas
//   FOTO_PASTA=/tmp/x node scripts/foto-streaks.mjs --comparar   (outra pasta; os testes usam)
//
// Quando: ANTES do deploy que mexe na sequência e de novo 24 h DEPOIS. O BUGS-APRENDIDOS
// manda rodar; o arquivo tinha sumido do repositório e foi recriado em 21/dez/2026
// (o mesmo de set/2026, com o recorde e os 🧊).
//
// Vai pela API de produção (`/api/admin/students`), não direto no Supabase: as
// chaves do banco não estão no .env local, só na Vercel. O CRON_SECRET sai do
// .env e nunca é impresso.
// ════════════════════════════════════════════════════════════════════════════

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://www.capyenglish.com.br';
const PASTA = process.env.FOTO_PASTA || path.join(RAIZ, 'scripts');

const fotos = () => fs.readdirSync(PASTA).filter(f => /^_foto-streaks-.*\.json$/.test(f)).sort();

// ── Comparar ────────────────────────────────────────────────────────────────
// Perder a sequência pode ser LEGÍTIMO: o aluno não estudou. Suspeito é quem
// caiu tendo estudado há no máximo 1 dia na foto de antes (a regra nova teria
// apagado uma sequência viva) e quem caiu e voltou a estudar depois (a data
// andou para a frente e o número desceu). O recorde (melhorSequencia) nunca desce.
export function comparar(antes, depois) {
    const porId = Object.fromEntries(antes.alunos.map(a => [a.id, a]));
    const caiu = [], subiu = [], suspeitos = [];
    for (const d of depois.alunos) {
        const a = porId[d.id];
        if (!a) continue;
        if (d.streakDays < a.streakDays) {
            caiu.push(`${d.name}: ${a.streakDays} -> ${d.streakDays} (ultima pratica ${a.lastPractice || '-'})`);
            if (a.daysSincePractice !== null && a.daysSincePractice <= 1 && d.daysSincePractice !== null && d.daysSincePractice <= 1) {
                suspeitos.push(`${d.name}: ${a.streakDays} -> ${d.streakDays} (estudou ha ${a.daysSincePractice}d e ha ${d.daysSincePractice}d)`);
            }
        } else if (d.streakDays > a.streakDays) {
            subiu.push(`${d.name}: ${a.streakDays} -> ${d.streakDays}`);
        }
        if (Number(d.melhorSequencia) < Number(a.melhorSequencia)) {
            suspeitos.push(`${d.name}: recorde ${a.melhorSequencia} -> ${d.melhorSequencia}`);
        }
    }
    return { caiu, subiu, suspeitos };
}

async function tirarFoto() {
    const envTxt = fs.readFileSync(path.join(RAIZ, '.env'), 'utf8');
    const env = chave => {
        const linha = envTxt.split('\n').find(l => l.trim().startsWith(chave + '='));
        if (!linha) throw new Error(`${chave} não está no .env`);
        return linha.slice(linha.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
    };
    // O assertCsrf é de duplo envio: fora do navegador basta mandar o mesmo valor
    // nos dois lados. A autorização real é o Bearer, conferido pelo isAdminReq.
    const segredo = env('CRON_SECRET');
    const csrf = crypto.randomBytes(24).toString('base64url');
    const r = await fetch(BASE + '/api/admin/students', {
        headers: { Authorization: `Bearer ${segredo}`, Origin: BASE, 'X-CSRF-Token': csrf, Cookie: `__Host-capy-csrf=${csrf}` },
    });
    const t = await r.text();
    if (!r.ok) throw new Error(`${r.status} ${t.slice(0, 200)}`);
    const d = JSON.parse(t);
    const foto = {
        tiradaEm: new Date().toISOString(),
        diaBR: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }),
        resumo: d.summary,
        alunos: (d.students || []).map(s => ({
            id: s.id, name: s.name, streakDays: s.streakDays, melhorSequencia: s.melhorSequencia ?? null, xp: s.xp,
            lastPractice: s.lastPractice, daysSincePractice: s.daysSincePractice, status: s.status, hasPush: s.hasPush,
        })),
    };
    const nome = `_foto-streaks-${foto.tiradaEm.replace(/[:.]/g, '-')}.json`;
    fs.writeFileSync(path.join(PASTA, nome), JSON.stringify(foto, null, 2));
    const vivas = foto.alunos.filter(a => a.streakDays > 0);
    console.log(`foto salva: ${path.join(PASTA, nome)}`);
    console.log(`dia BR: ${foto.diaBR} | alunos: ${foto.alunos.length} | com sequência: ${vivas.length}`);
}

const direto = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (direto) {
    if (process.argv.includes('--comparar')) {
        const arqs = fotos();
        if (arqs.length < 2) {
            console.error(`Preciso de 2 fotos em ${PASTA}, achei ${arqs.length}. Rode sem --comparar antes e depois do deploy.`);
            process.exit(1);
        }
        const [antesArq, depoisArq] = arqs.slice(-2);
        const antes = JSON.parse(fs.readFileSync(path.join(PASTA, antesArq), 'utf8'));
        const depois = JSON.parse(fs.readFileSync(path.join(PASTA, depoisArq), 'utf8'));
        const { caiu, subiu, suspeitos } = comparar(antes, depois);
        console.log(`antes : ${antesArq}  (${antes.tiradaEm})\ndepois: ${depoisArq}  (${depois.tiradaEm})\n`);
        console.log(`alunos: ${antes.alunos.length} -> ${depois.alunos.length} | subiu: ${subiu.length} | caiu: ${caiu.length}`);
        caiu.forEach(c => console.log('   ' + c));
        if (suspeitos.length) {
            console.log('\n=> SUSPEITO: investigar antes de seguir.');
            suspeitos.forEach(s => console.log('   ' + s));
            process.exit(1);
        }
        console.log('\n=> nenhuma queda suspeita: quem caiu estava mesmo sem estudar');
        process.exit(0);
    }
    await tirarFoto();
}
