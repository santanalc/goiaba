// As jornadas do mapa em ../features. Cada uma usa contas novas, então todas rodam juntas.
import { AsyncLocalStorage } from 'node:async_hooks'
import { createPublicKey, verify } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { abrir, BANCO, CODIGO, HOJE, LOG, PORTA, PROVAS, SEGREDO, U } from './goiaba.mjs'
import { comExif, ligarModelo, medidas } from './modelo-falso.mjs'
import { sobrou } from './sobras.mjs'

const { abrirBanco, criarConta, semear } = await abrir()
let db, safari, chrome, fila, contas, modelo
const uma = async (q) => (await db.execute(q)).rows
const contar = async (id, t = 'registro') => Number((await uma(`select count(*) n from ${t} where user_id='${id}'`))[0].n)
/** Um login por vez: o código sai sempre no mesmo arquivo. */
const naFila = (f) => { const r = fila.then(f); fila = r.catch(() => {}); return r }
/** No máximo 8 partes por vez. Com as 30 juntas o WebKit não carrega as páginas a tempo e a prova falha à toa. */
let livres = 8
const espera = []
const vaga = async () => { while (!livres) await new Promise((r) => espera.push(r)); livres-- }
const ve = (l) => l.first().waitFor({ timeout: 6000 }).then(() => true, () => false)
const some = (l) => l.first().waitFor({ state: 'hidden', timeout: 6000 }).then(() => true, () => false)
const conta = async (vazia) => {
  const email = `p${process.pid}x${contas++}@goiaba.local`
  const id = await criarConta(db, email)
  if (!vazia) await semear(db, id)
  return { id, email }
}
const post = (rota, corpo, cookie) => fetch(U + rota, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/json', origin: U, ...(cookie && { cookie }) }, body: JSON.stringify(corpo) })

/** O que uma jornada recebe: provas numeradas, checagens e páginas já com sessão pelo caminho real do código. */
function caso(nome, pasta) {
  mkdirSync(pasta, { recursive: true })
  const linhas = []
  const parte = new AsyncLocalStorage() // as partes rodam juntas: cada uma numera as próprias provas
  let falhas = 0
  const arquivo = (titulo) => { const x = parte.getStore(); return join(pasta, `${x.nome.replace(/\s+/g, '-')}-${++x.n}-${titulo}`) }
  const ok = (o, v) => { if (!v) falhas++; linhas.push(`${v ? 'ok    ' : 'FALHOU'} ${o}`) }
  const c = {
    ok, pasta,
    foto: (p, titulo, o) => p.screenshot({ path: arquivo(titulo + '.png'), ...o }),
    /** A árvore que o leitor de tela recebe, com o texto e o estado de cada controle. */
    aria: async (p, titulo) => writeFileSync(arquivo(titulo + '.aria.txt'), await p.locator('body').ariaSnapshot()),
    /** O que ficou no banco para a conta. */
    banco: async (p, titulo) => writeFileSync(arquivo(titulo + '.banco.json'), JSON.stringify({
      registros: await uma(`select dia, hora, campos, codigo, origem, corrige is not null corrige, anulado from registro where user_id='${p.conta.id}' order by ordem desc limit 5`),
      fechamentos: await uma(`select dia, papel, sugestao, ficou, diferente from fechamento where user_id='${p.conta.id}' order by ordem desc limit 2`),
      linhas: await uma(`select dia, desfeita from linha where user_id='${p.conta.id}' order by ordem desc limit 4`),
    }, null, 1)),
    async pagina({ w = 390, h = 844, vazia, quebra, motor = safari, ...x } = {}) {
      const ctx = await motor.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, ...x })
      const dela = await conta(vazia)
      await naFila(async () => {
        await db.execute('delete from rate_limit')
        const h2 = { origin: U } // maxRetries só repete quando o servidor fecha uma conexão parada
        await ctx.request.post(U + '/api/auth/email-otp/send-verification-otp', { headers: h2, maxRetries: 2, data: { email: dela.email, type: 'sign-in' } })
        const r = await ctx.request.post(U + '/api/auth/sign-in/email-otp', { headers: h2, maxRetries: 2, data: { email: dela.email, otp: readFileSync(CODIGO, 'utf8').trim() } })
        if (!r.ok()) throw new Error('login de teste falhou: ' + r.status())
      })
      const p = await ctx.newPage()
      p.conta = dela
      p.quebra = quebra // a jornada vai derrubar a rede de propósito: erros no console são esperados
      p.setDefaultTimeout(15000)
      p.on('pageerror', (e) => ok('erro de página: ' + e.message, false))
      p.on('console', (m) => m.type() === 'error' && !p.quebra && ok('erro no console: ' + m.text(), false))
      return p
    },
    parte: async (o, f) => { await vaga(); try { await parte.run({ nome: o, n: 0 }, f) } catch (e) { ok(`${o}: ${e.message.split('\n').slice(0, 14).join(' ').slice(0, 900)}`, false) } finally { livres++; espera.shift()?.() } },
    fim: () => { writeFileSync(join(pasta, 'resultado.txt'), linhas.join('\n') + '\n'); return { nome, falhas, linhas } },
  }
  return c
}
const itens = (p) => p.locator('[aria-label="Observações de hoje"]').first()
const botao = (l, name, exact = true) => l.getByRole('button', { name, exact })
const grupo = (l, name) => l.getByRole('group', { name })
/** Procura um texto em todas as linhas de todas as tabelas. */
const noBanco = async (x) => (await Promise.all((await uma(`select table_name n from information_schema.tables where table_schema='public'`)).map(({ n }) => uma(`select 1 from "${n}" t where strpos(t::text, '${x}') > 0 limit 1`)))).some((l) => l.length)
/** Um desenho em JPEG, com a marca que a câmera poria no EXIF. */
const fotografar = async (p, width, height, html, marca) => {
  const estudio = await p.context().newPage()
  await estudio.setViewportSize({ width, height }); await estudio.setContent(html)
  const buffer = comExif(await estudio.screenshot({ type: 'jpeg', quality: 90 }), marca)
  await estudio.close()
  return { name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer }
}
const semRede = async (p) => { p.quebra = true; await p.context().setOffline(true); await p.evaluate(() => dispatchEvent(new Event('offline'))) }

const JORNADAS = {
  registrar: ({ ok, foto, aria, banco, pagina, parte }) => [
    parte('botões', async () => {
      const p = await pagina(); await p.goto(U)
      await foto(p, 'antes')
      await botao(p, 'Registrar').click()
      const d = p.getByRole('dialog')
      ok('guardar começa desligado', await botao(d, 'Guardar observação').isDisabled())
      await d.getByText('Úmida', { exact: true }).click()
      await grupo(d, 'Tinha muco?').getByText('Sim', { exact: true }).click()
      await d.getByText('2,5 cm ou mais').click()
      await d.getByText('Transparente', { exact: true }).click()
      await p.waitForTimeout(400); await foto(p, 'folha-preenchida')
      await botao(d, 'Guardar observação').click()
      ok('a folha fecha', await some(p.locator('dialog[open]')))
      ok('a tela mostra 4 observações', await ve(p.getByText('4 observações')))
      await botao(p, 'Corrigir').click()
      ok('a correção abre preenchida', await ve(p.getByRole('dialog').getByLabel('Úmida')) && await d.getByLabel('Úmida').isChecked())
      await d.getByText('Molhada', { exact: true }).click(); await botao(d, 'Guardar correção').click()
      ok('a lista mostra a corrigida', await ve(itens(p).getByText(/Molhada/)))
      ok('corrigir não soma', await ve(p.getByText('4 observações')))
      ok('corrigir cria registro e guarda o antigo', (await uma(`select count(*) n from registro where user_id='${p.conta.id}' and corrige is not null and dia='${HOJE}'`))[0].n === '1')
      await botao(p, 'Não olhei').click()
      ok('“não olhei” soma', await ve(p.getByText('5 observações')))
      const [vazio] = await uma(`select campos from registro where user_id='${p.conta.id}' order by ordem desc limit 1`)
      ok('“não olhei” fica “não sei” no banco, nunca seca', vazio.campos.sensacao === 'não sei' && vazio.campos.muco === 'não sei')
      await botao(p, 'Igual à última').click()
      ok('“igual à última” pula o “não olhei”', await ve(p.getByText('6 observações')) && await itens(p).getByText(/Molhada/).count() === 2)
      await p.waitForTimeout(400); await foto(p, 'depois'); await aria(p, 'depois'); await banco(p, 'depois')
    }),
    parte('anular', async () => {
      const p = await pagina(); await p.goto(U + '/dia/2026-07-08')
      await p.getByRole('button', { name: /^07:20/ }).click()
      const d = p.getByRole('dialog')
      await botao(d, 'Anular').click(); await p.waitForTimeout(400)
      ok('um toque só não anula', await d.isVisible())
      await botao(d, 'Voltar').click(); await botao(d, 'Anular').click(); await botao(d, 'Anular observação').click()
      ok('a anulada continua no histórico', await ve(p.getByText(/^Anulada: /)))
      await p.waitForTimeout(400); await foto(p, 'anulada')
      const aviso = await p.getByText(/^Anulada\. O dia/).locator('..').boundingBox(), abas = await p.locator('nav').boundingBox()
      ok('o aviso não cobre as abas', aviso.y + aviso.height <= abas.y)
      await botao(p, 'Desfazer').click()
      ok('desfazer traz de volta', await ve(p.getByText('Foi anulada e restaurada')) && await some(p.getByText(/^Anulada: /)))
    }),
    parte('falha ao guardar', async () => {
      const p = await pagina({ quebra: true }); await p.goto(U)
      const antes = await contar(p.conta.id)
      let modo = 'cai'
      await p.route('**/api/rpc/diario/anotar', async (r) => { if (modo === 'cai') return r.abort(); if (modo === 'perde') { await r.fetch(); return r.abort() } return r.continue() })
      await botao(p, 'Registrar').click()
      const d = p.getByRole('dialog')
      await d.getByText('Úmida', { exact: true }).click(); await botao(d, 'Guardar observação').click()
      ok('falhou: a folha fica aberta e explica', await ve(d.getByText(/Não consegui guardar agora/)) && await d.getByLabel('Úmida').isChecked())
      await foto(p, 'falhou')
      ok('nada foi dado como guardado', await contar(p.conta.id) === antes && await p.getByText('3 observações').count() === 1)
      modo = 'perde'
      await Promise.all([p.waitForEvent('requestfailed'), botao(d, 'Tentar de novo').click()])
      ok('a resposta se perdeu, mas o banco guardou uma', await contar(p.conta.id) === antes + 1)
      modo = 'vai'; await botao(d, 'Tentar de novo').click(); await some(d)
      ok('tentar de novo não duplica', await contar(p.conta.id) === antes + 1 && await ve(p.getByText('4 observações')))
    }),
    parte('primeiro dia', async () => {
      const p = await pagina({ vazia: true }); await p.goto(U)
      const c = p.getByLabel('Que dia da linha é hoje no papel?')
      await c.fill('40'); await botao(p, 'Confirmar o dia').click()
      ok('dia 40 é recusado com explicação', await ve(p.getByText('Digite um número de 1 a 35')))
      await c.fill('12'); await botao(p, 'Confirmar o dia').click()
      ok('a pergunta some e o anel mostra 12', await some(c) && await ve(p.locator('main').getByText('12', { exact: true })))
      await foto(p, 'primeiro-dia')
      await p.goto(U + '/dia/2026-07-05')
      ok('dia sem registro não vira seco', await ve(p.getByText('não conta como seco')))
      await botao(p, 'Anotar neste dia').click()
      const d = p.getByRole('dialog'); await d.getByText('Seca', { exact: true }).click(); await botao(d, 'Guardar observação').click()
      ok('sem hora fica “sem hora”', await ve(p.getByText('sem hora', { exact: true })))
    }),
    parte('coluna do computador', async () => {
      const p = await pagina({ w: 1440, h: 900, hasTouch: false, deviceScaleFactor: 1 }); await p.goto(U)
      const f = p.locator('[aria-label="Nova observação"]').first()
      await f.getByText('Seca', { exact: true }).click(); await grupo(f, 'Tinha muco?').getByText('Não', { exact: true }).click(); await botao(f, 'Guardar observação').click()
      ok('a coluna guarda e limpa', await ve(p.getByText('4 observações')) && await botao(f, 'Guardar observação').isDisabled())
      await foto(p, 'computador')
    }),
    parte('teclado', async () => {
      const p = await pagina(); await p.goto(U)
      const r = botao(p, 'Registrar'); await r.focus(); await p.keyboard.press('Enter'); await ve(p.getByRole('dialog')); await p.keyboard.press('Escape')
      ok('Esc fecha a folha e devolve o foco', await some(p.locator('dialog[open]')) && await r.evaluate((e) => e === document.activeElement))
    }),
    parte('duas telas e sem rede', async () => {
      const p = await pagina(); await p.goto(U)
      const q = await p.context().newPage(); await q.goto(U); await botao(q, 'Não olhei').click(); await ve(q.getByText('4 observações'))
      await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      ok('a outra tela se atualiza ao voltar', await ve(p.getByText('4 observações')))
      await semRede(p)
      ok('avisa que está sem internet', await ve(p.getByText('Sem internet')))
      await foto(p, 'sem-internet')
    }),
  ],

  conversa: ({ ok, foto, aria, banco, pagina, parte }) => {
    const diz = async (p, t) => { await p.getByLabel('Escreva como foi').fill(t); await p.keyboard.press('Enter') }
    return [
      parte('confirmar', async () => {
        const p = await pagina(); await p.goto(U)
        const antes = await contar(p.conta.id)
        await p.getByLabel('Escreva como foi').fill('úmida, muco branco que esticou 1 cm'); await botao(p, 'Enviar').click(); await p.waitForURL('**/conversa')
        await botao(p, 'Está certo').waitFor(); await p.waitForTimeout(350); await foto(p, 'proposta'); await aria(p, 'proposta')
        ok('a proposta não entra sozinha', await contar(p.conta.id) === antes)
        await botao(p, 'Está certo').click()
        ok('mostra que guardou', await ve(p.getByText('Guardada no diário')))
        const [r] = await uma(`select campos, origem from registro where user_id='${p.conta.id}' order by ordem desc limit 1`)
        ok('o banco tem o que ela confirmou', await contar(p.conta.id) === antes + 1 && r.origem === 'frase' && r.campos.estica_cm === 1 && r.campos.cor === 'branco turvo')
        await p.waitForTimeout(350); await foto(p, 'guardada'); await banco(p, 'guardada')
        await diz(p, 'comprei pão')
        ok('frase sem observação não vira registro', await ve(p.getByText(/Não entendi essa/)) && await contar(p.conta.id) === antes + 1)
        await diz(p, 'desceu sangue')
        const g = grupo(p, 'Como estava o fluxo?'); await g.waitFor()
        ok('sem a força do fluxo não deixa guardar', await botao(p, 'Está certo').isDisabled())
        await botao(p, 'Descartar').click()
        ok('descartar não guarda', await ve(p.getByText('Descartada. Nada foi guardado.')) && await contar(p.conta.id) === antes + 1)
      }),
      parte('completar', async () => {
        const p = await pagina(); await p.goto(U + '/conversa'); await diz(p, 'estava seca, sem muco')
        const g = grupo(p, 'O papel escorregou?'); await g.waitFor()
        ok('o que ela não disse vem como “Não sei”', await g.getByLabel('Não sei').isChecked())
        await p.waitForTimeout(350); await foto(p, 'pergunta')
        await botao(p, 'Está certo').click(); await ve(p.getByText('Guardada no diário'))
        const [r] = await uma(`select campos from registro where user_id='${p.conta.id}' order by ordem desc limit 1`)
        ok('“não sei” fica “não sei” no banco', r.campos.lubrificante === null && r.campos.sensacao === 'seca')
      }),
      parte('ajustar', async () => {
        const p = await pagina(); await p.goto(U + '/conversa'); await diz(p, 'estava seca, sem muco')
        await botao(p, 'Ajustar').click()
        const d = p.getByRole('dialog'); await d.getByText('Molhada', { exact: true }).click(); await botao(d, 'Guardar observação').click()
        await botao(p, 'Guardada no diário').click()
        ok('o resumo mostra o que ela ajustou', await ve(p.getByRole('log').getByText('molhada', { exact: true })))
      }),
      parte('perguntar ao diário', async () => {
        const p = await pagina(); await p.goto(U + '/conversa')
        const antes = await contar(p.conta.id), conversa = p.getByRole('log')
        await diz(p, 'quantos dias com muco?')
        ok('conta os dias da linha', await ve(conversa.getByText('6 dias com muco desde 1 de julho, começo da linha.')))
        ok('diz o que ficou fora da conta', await ve(conversa.getByText('Fora da conta: 1 dia sem registro e 2 dias sem essa resposta.')))
        await p.waitForTimeout(350); await foto(p, 'quantos'); await aria(p, 'quantos')
        await diz(p, 'o que anotei no dia 6?')
        ok('dia sem registro não vira seco', await ve(conversa.getByText('Ficou sem registro. Isso não quer dizer que foi seco.')))
        await diz(p, 'o que anotei hoje?')
        ok('dia aberto conta o que ela disse', await ve(conversa.getByText('O dia ainda está aberto.')))
        ok('e não entrega código nem adesivo', !/\b(8C|bebê|Você fechou)/.test(await conversa.innerText()))
        await diz(p, 'quando foi o último ápice?')
        ok('o P vem do dia fechado', await ve(conversa.getByText(/^O último dia marcado com P foi /)))
        await p.waitForTimeout(350); await foto(p, 'respostas')
        ok('perguntar não grava nada', await contar(p.conta.id) === antes && !await botao(p, 'Está certo').count())
        await conversa.getByRole('link', { name: /06\/07/ }).click(); await p.waitForURL('**/dia/2026-07-06')
        await p.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Conversa' }).click()
        ok('a conversa continua lá na volta', await ve(p.getByText('Ficou sem registro. Isso não quer dizer que foi seco.')))
      }),
      parte('tirar dúvida', async () => {
        const p = await pagina(); await p.goto(U + '/conversa')
        const conversa = p.getByRole('log')
        await botao(p, 'O que é o dia ápice?').click()
        ok('responde com o texto pronto', await ve(conversa.getByText(/^É o último dia com muco do tipo ápice/)))
        ok('e mostra a fonte', await conversa.getByRole('link', { name: /Legenda oficial/ }).getAttribute('href') === 'https://saintpaulvi.com/PDF/CrMS_App_Copyright.pdf')
        await p.waitForTimeout(350); await foto(p, 'apice'); await aria(p, 'apice')
        await diz(p, 'hoje pode?')
        ok('“hoje pode?” não é respondido', await ve(conversa.getByText(/Ele não serve para essa decisão/)))
        await p.waitForTimeout(350); await foto(p, 'hoje-pode')
        await diz(p, 'qual a capital da França?')
        ok('sem fonte, diz que não sabe', await ve(conversa.getByText(/prefiro não inventar/)))
        await conversa.getByRole('link', { name: 'Ver todas as dúvidas' }).last().click(); await p.waitForURL('**/duvidas')
        const d = p.locator('details').filter({ hasText: 'Quando uso o adesivo amarelo?' })
        ok('a lista começa fechada', !await d.getByText(/nunca sugere amarelo/).isVisible())
        await d.locator('summary').click()
        ok('e abre a resposta', await ve(d.getByText(/nunca sugere amarelo/)) && await d.getByRole('link', { name: /Legenda oficial/ }).isVisible())
        await p.waitForTimeout(350); await foto(p, 'duvidas')
      }),
      parte('falha ao ler', async () => {
        const p = await pagina({ quebra: true }); await p.goto(U + '/conversa')
        await p.route('**/api/rpc/frase/ler', (r) => r.abort()); await diz(p, 'estava seca')
        ok('a frase que falhou continua na tela', await ve(p.getByText(/Sua frase continua aqui/)))
        await foto(p, 'falhou')
        await p.unroute('**/api/rpc/frase/ler'); await botao(p, 'Tentar de novo').click()
        ok('tentar de novo lê', await ve(botao(p, 'Está certo')))
      }),
      parte('a frase não sobra', async () => {
        const p = await pagina(); await p.goto(U + '/conversa')
        const marca = `xadrez${process.pid}`
        await diz(p, `${marca}, estava seca`); await botao(p, 'Está certo').waitFor()
        // Controle: uma conversa que continua aberta precisa aparecer na busca, senão a busca não prova nada.
        const eve = (rota, corpo) => fetch(`http://127.0.0.1:${PORTA.agente}/eve/v1/session${rota}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Basic ' + btoa('goiaba:' + SEGREDO) }, body: JSON.stringify(corpo) })
        const { sessionId } = await (await eve('', { message: `controle${marca}, estava seca` })).json()
        await p.waitForTimeout(2500)
        ok('a busca enxerga uma conversa aberta', await sobrou('controle' + marca))
        await eve(`/${sessionId}/end`, {}); await p.waitForTimeout(1500)
        ok('a frase lida não sobra no agente', !await sobrou(marca))
        ok('nem no registro do servidor', !readFileSync(LOG, 'utf8').includes(marca))
      }),
      parte('foto', async () => {
        const p = await pagina({ quebra: true }), marca = `gps${process.pid}` // uma das fotos falha de propósito
        const arquivo = await fotografar(p, 1000, 750, '<body style="margin:0;background:#e9e4dc"><div style="position:absolute;inset:90px 140px;background:#faf8f4;box-shadow:0 8px 30px #0003;transform:rotate(-3deg)"></div><div style="position:absolute;left:400px;top:300px;width:220px;height:130px;border-radius:55% 45% 60% 40%;background:#f1ead9;box-shadow:inset -8px -8px 18px #cfc4a855"></div>', marca)
        await p.goto(U + '/conversa')
        const antes = await contar(p.conta.id), log = p.getByRole('log'), certo = botao(p, 'Está certo'), imagem = log.getByRole('img', { name: 'Foto que você enviou' })
        const manda = async (gatilho, resposta) => {
          modelo.foto.resposta = resposta
          const [escolha] = await Promise.all([p.waitForEvent('filechooser'), gatilho.click()])
          await escolha.setFiles(arquivo)
        }
        const camera = botao(p, 'Enviar uma foto'), viu = { nitida: true, muco: true, cor: 'branco turvo', sangue: false }

        await camera.click()
        const d = p.getByRole('dialog')
        ok('antes da primeira foto, diz para onde ela vai', await ve(d.getByText(/A foto vai para a Anthropic/)) && await ve(d.getByText(/Nunca o corpo/)))
        await p.waitForTimeout(350); await foto(p, 'aviso'); await aria(p, 'aviso')
        await manda(botao(d, 'Entendi, escolher foto'), viu)
        await certo.waitFor(); await p.waitForTimeout(400); await foto(p, 'proposta'); await aria(p, 'proposta')
        ok('a foto não vira registro sozinha', await contar(p.conta.id) === antes && await imagem.isVisible())
        ok('o que foi visto vem marcado', await grupo(p, 'Tinha muco?').getByLabel('Sim', { exact: true }).isChecked() && await grupo(p, 'Que cor era?').getByLabel('Branco turvo').isChecked())
        ok('sensação, escorregar e elástico ficam para ela', await grupo(p, 'Ao se limpar, a sensação era').getByLabel('Não sei').isChecked() && await grupo(p, 'O papel escorregou?').getByLabel('Não sei').isChecked() && await grupo(p, 'Quanto esticou entre os dedos?').getByLabel('Não sei').isChecked())

        const [pedido] = modelo.foto.pedidos, corpo = JSON.parse(pedido.corpo), dados = corpo.messages[0].content[0].source, jpeg = Buffer.from(dados.data, 'base64')
        const [w, h] = medidas(jpeg)
        ok(`vai um JPEG de até 1280 px (foi ${w}×${h}, de ${medidas(arquivo.buffer).join('×')})`, dados.media_type === 'image/jpeg' && Math.max(w, h) === 1280 && Math.max(...medidas(arquivo.buffer)) > 1280)
        ok('sem o que a câmera anexa', arquivo.buffer.includes(marca) && !jpeg.includes(marca)) // o WebKit escreve um EXIF próprio, só com o tamanho da imagem
        const semFoto = pedido.corpo.replace(dados.data, '')
        ok('sem conta, e-mail nem dia dela', ![p.conta.id, p.conta.email, HOJE].some((x) => semFoto.includes(x)))
        ok('pede o Haiku com formato fixo, e com a chave de prova', corpo.model === 'claude-haiku-5-5' && corpo.output_config.format.type === 'json_schema' && pedido.chave === 'Bearer de-prova')

        await grupo(p, 'Ao se limpar, a sensação era').getByText('Úmida', { exact: true }).click(); await certo.click()
        ok('mostra que guardou e apaga a foto', await ve(p.getByText('Guardada no diário')) && await ve(log.getByText('Foto apagada')) && !await imagem.count() && !(await p.content()).includes('data:image/jpeg'))
        const [r] = await uma(`select campos, origem from registro where user_id='${p.conta.id}' order by ordem desc limit 1`)
        ok('o banco tem a origem e só o que ela confirmou', r.origem === 'foto' && r.campos.sensacao === 'úmida' && r.campos.cor === 'branco turvo' && r.campos.lubrificante === null && r.campos.estica_cm === null)
        await p.waitForTimeout(350); await foto(p, 'guardada'); await banco(p, 'guardada')

        await manda(camera, { nitida: true, muco: false, cor: null, sangue: false })
        ok('não ver muco não quer dizer que não havia', await ve(log.getByText(/Isso não quer dizer que não havia/)) && await grupo(p, 'Tinha muco?').getByLabel('Não sei').isChecked())
        ok('sem nenhuma resposta não deixa guardar', await certo.isDisabled())
        await p.waitForTimeout(400); await foto(p, 'sem-muco')
        await grupo(p, 'Ao se limpar, a sensação era').getByText('Seca', { exact: true }).click(); ok('com uma resposta deixa', await certo.isEnabled())
        await botao(p, 'Descartar').click()
        ok('descartar apaga a foto e não guarda', await ve(p.getByText('Descartada. Nada foi guardado.')) && !await imagem.count() && await contar(p.conta.id) === antes + 1)

        await manda(camera, { ...viu, cor: null, sangue: true })
        const fluxo = grupo(p, 'Parece sangue. Como estava o fluxo?'); await fluxo.waitFor()
        ok('se parece sangue, pergunta antes de guardar', await certo.isDisabled())
        await p.waitForTimeout(400); await foto(p, 'sangue')
        await fluxo.getByText('Não era sangue').click(); await certo.click(); await log.getByText('Guardada no diário').nth(1).waitFor()
        const [s] = await uma(`select campos from registro where user_id='${p.conta.id}' order by ordem desc limit 1`)
        ok('“não era sangue” não vira sangramento, e a cor fica “não sei”', s.campos.sangue === null && s.campos.muco === 'sim' && s.campos.cor === null)

        await manda(camera, 'recusa')
        ok('se o modelo recusa, as perguntas continuam', await ve(log.getByText('Não deu para ler esta foto. Como foi?')) && await certo.isDisabled())
        await botao(p, 'Descartar').click(); await some(certo)

        await manda(camera, 'queda')
        ok('se falha, a foto continua na tela', await ve(p.getByText(/Sua foto continua nesta tela/)) && await imagem.isVisible())
        await p.waitForTimeout(400); await foto(p, 'falhou')
        modelo.foto.resposta = viu; await botao(p, 'Tentar de novo').click()
        ok('tentar de novo olha', await ve(certo)); await botao(p, 'Descartar').click(); await some(certo)
        await manda(camera, 'queda'); await botao(p, 'Apagar foto').click()
        ok('ou ela apaga a foto', await some(imagem) && !await p.getByText(/Sua foto continua/).count())

        const pedaco = dados.data.slice(2000, 2080)
        ok('a busca no banco enxerga o que existe', await noBanco(p.conta.email))
        ok('nada da foto sobra no banco, no agente nem no registro do servidor', !await noBanco(pedaco) && !await sobrou(pedaco) && !readFileSync(LOG, 'utf8').includes(pedaco))
        ok('o aviso da primeira foto não se repete', !await d.count() || !await d.isVisible())
      }),
    ]
  },

  'fechar-o-dia': ({ ok, foto, aria, banco, pagina, parte }) => [
    ...['light', 'dark'].map((colorScheme) => parte('fechar ' + colorScheme, async () => {
      const p = await pagina({ colorScheme }); await p.goto(U)
      ok('dia aberto não mostra adesivo', !await p.locator('main').getByRole('img', { name: /^adesivo/ }).count())
      await p.getByRole('link', { name: 'Fechar o dia' }).click(); await botao(p, 'Não faltou nada').click()
      ok('a sugestão fica escondida antes do papel', !await p.getByRole('heading', { name: 'Sugestão do app' }).count())
      ok('comparar exige as três respostas', await botao(p, 'Ver a sugestão').isDisabled())
      await p.getByLabel('Código').fill('6C x1'); await p.getByText('verde', { exact: true }).click(); await p.getByText('Nenhuma', { exact: true }).click()
      await foto(p, 'papel-' + colorScheme)
      await botao(p, 'Ver a sugestão').click()
      ok('a diferença aparece', await ve(p.getByText(/Diferença em/)))
      ok('os dois botões têm o mesmo tamanho', await Promise.all(['Manter o papel', 'Usar a sugestão'].map((n) => botao(p, n).boundingBox())).then(([a, b]) => Math.abs(a.width - b.width) < 1 && a.height === b.height))
      await p.waitForTimeout(350); await foto(p, 'comparar-' + colorScheme); await aria(p, 'comparar-' + colorScheme)
      await botao(p, 'Usar a sugestão').click()
      ok('o dia fecha', await ve(p.getByRole('link', { name: 'Ver o motivo' })))
      await p.waitForTimeout(1100); await foto(p, 'fechado-' + colorScheme); await banco(p, 'fechado-' + colorScheme)
      const [f] = await uma(`select papel, ficou, diferente from fechamento where user_id='${p.conta.id}' and dia='${HOJE}'`)
      ok('papel e diferença ficam no banco', f.papel.codigo === '6C x1' && f.ficou === 'app' && f.diferente.length > 0)
      await botao(p, 'Não olhei').click()
      ok('anotar reabre o dia', await ve(p.getByRole('link', { name: 'Fechar o dia' })))
    })),
    parte('reabrir dia antigo', async () => {
      const p = await pagina(); await p.goto(U + '/dia/2026-07-08'); await p.getByRole('button', { name: /^07:20/ }).click()
      const d = p.getByRole('dialog'); await d.getByText('1 a 2 cm').click(); await botao(d, 'Guardar correção').click()
      ok('avisa que reabriu', await ve(p.getByText(/voltou a ficar aberto/)))
      ok('o fechamento antigo aparece', await ve(p.getByText('Antes de reabrir')))
      await foto(p, 'reaberto', { fullPage: true })
    }),
    parte('mudou em outro lugar', async () => {
      const p = await pagina({ quebra: true }); await p.goto(U + '/fechar/' + HOJE)
      const q = await p.context().newPage(); await q.goto(U); await botao(q, 'Registrar').click()
      const d = q.getByRole('dialog'); await d.getByText('Molhada', { exact: true }).click()
      await grupo(d, 'O papel escorregou?').getByText('Sim', { exact: true }).click(); await grupo(d, 'Tinha muco?').getByText('Não', { exact: true }).click()
      await botao(d, 'Guardar observação').click(); await ve(q.getByText('4 observações'))
      await botao(p, 'Não faltou nada').click(); await p.getByLabel('Código').fill('8C x1'); await p.getByText('bebê branco', { exact: true }).click(); await p.getByText('Nenhuma', { exact: true }).click()
      await botao(p, 'Ver a sugestão').click(); await p.getByRole('button', { name: /Confirmar e fechar|Usar a sugestão/ }).click()
      ok('não fecha com sugestão velha', await ve(p.getByText('O diário mudou em outro lugar')) && await contar(p.conta.id, `(select * from fechamento where dia='${HOJE}') x`) === 0)
      ok('e já mostra a nova', await ve(p.getByText('10WL x1')))
    }),
  ],

  'ficha-e-pdf': ({ ok, foto, aria, banco, pagina, parte }) => [
    parte('ficha', async () => {
      const p = await pagina(); await p.goto(U + '/ficha')
      ok('hoje aparece aberto, sem código', /aberto/.test(await p.locator(`a[href="/dia/${HOJE}"]`).innerText()))
      ok('dia sem registro aparece “?”', /\?/.test(await p.locator('a[href="/dia/2026-07-06"]').innerText()))
      await foto(p, 'ficha'); await aria(p, 'ficha')
      await p.locator('a[href="/dia/2026-07-10"]').click(); await ve(p.getByText('Dia 10 da linha'))
      await botao(p, 'Começar linha nova aqui').click()
      ok('linha nova começa no dia', await ve(p.getByText('Dia 1 da linha')))
      await foto(p, 'linha-nova', { fullPage: true })
      await botao(p, 'Desfazer começo da linha').click()
      ok('desfazer volta ao dia 10', await ve(p.getByText('Dia 10 da linha')))
      ok('as duas marcas ficam no banco', await contar(p.conta.id, 'linha') === 4)
      await banco(p, 'linhas')
    }),
    parte('pdf', async () => {
      const p = await pagina(); await p.goto(U + '/pdf')
      const texto = () => p.locator('main').innerText()
      ok('sai sem notas e sem relações', !/Noite mal dormida/.test(await texto()) && !/ I$/m.test(await texto()))
      await p.getByText('Incluir notas pessoais').click(); ok('marcar inclui a nota', /Noite mal dormida/.test(await texto()))
      await p.getByText('Incluir relações').click(); ok('marcar inclui a relação', / I$/m.test(await texto()))
      await p.evaluate(() => { window.print = () => { window.imprimiu = true } })
      await botao(p, /Gerar PDF/).click(); ok('o botão chama a impressão', await p.evaluate(() => window.imprimiu === true))
      await p.emulateMedia({ media: 'print' }); await foto(p, 'pdf', { fullPage: true })
    }),
    parte('vazia', async () => {
      const p = await pagina({ vazia: true }); await p.goto(U + '/ficha')
      ok('ficha vazia ensina o próximo passo', await ve(p.getByText('Sua ficha começa hoje')) && await p.locator('img[src*=ficha-vazia]').evaluate((e) => e.decode().then(() => e.naturalWidth > 0)))
      p.quebra = true
      for (const x of ['2026-07-15', 'banana', '2020-01-01']) { await p.goto(U + '/dia/' + x); ok(`/dia/${x} diz que não existe`, await ve(p.getByText(/não (existe|achei|encontr)/i))) }
    }),
  ],

  importar: ({ ok, foto, aria, banco, pagina, parte }) => {
    const casa = (p, dia) => p.getByRole('button', { name: new RegExp(`, ${dia} de maio`) })
    const copiar = async (d, codigo, adesivo, marca = 'Nenhuma') => {
      await d.getByLabel('Código').fill(codigo); await d.getByText(adesivo, { exact: true }).click(); await grupo(d, 'Marca no adesivo').getByText(marca, { exact: true }).click()
    }
    const comecar = async (p, inicio, primeiro) => { await p.getByLabel('Data da primeira casinha').fill(inicio); await p.getByText(primeiro, { exact: true }).click() }
    const importados = (p) => contar(p.conta.id, `(select * from fechamento where ficou='importado') x`)
    return [
      parte('digitar', async () => {
        const p = await pagina(); await p.goto(U + '/ficha')
        await p.getByRole('link', { name: 'Trazer linhas antigas do papel' }).click(); await p.waitForURL('**/importar')
        ok('sem as duas respostas nada continua', await botao(p, 'Fotografar a linha').isDisabled() && await botao(p, 'Digitar sem foto').isDisabled())
        await p.getByLabel('Data da primeira casinha').fill(HOJE)
        ok('hoje é recusado com explicação', await ve(p.getByText('Escolha um dia do último ano, até ontem.')))
        await comecar(p, '2026-05-20', 'Sim'); await foto(p, 'comeco'); await aria(p, 'comeco')
        await botao(p, 'Digitar sem foto').click(); await casa(p, 20).waitFor()
        ok('dia que já é do app não muda por aqui', await casa(p, 28).isDisabled() && /já no app/.test(await casa(p, 28).innerText()))
        ok('nada preenchido não guarda', await botao(p, 'Guardar').isDisabled())
        const d = p.getByRole('dialog')
        await casa(p, 20).click(); await copiar(d, 'M', 'vermelho'); await p.waitForTimeout(400); await foto(p, 'casinha'); await aria(p, 'casinha')
        await botao(d, 'Pronto, próxima').click()
        ok('vai sozinha para o dia seguinte, em branco', await ve(d.getByRole('heading', { name: 'Papel de 21 de maio' })) && await d.getByLabel('Código').inputValue() === '')
        await copiar(d, 'VL 0 AD', 'vermelho'); await botao(d, 'Pronto, próxima').click(); await ve(d.getByRole('heading', { name: 'Papel de 22 de maio' }))
        await copiar(d, '0 AD', 'verde'); await botao(d, 'Pronto, próxima').click(); await ve(d.getByRole('heading', { name: 'Papel de 23 de maio' }))
        await p.keyboard.press('Escape'); await some(p.locator('dialog[open]'))
        await casa(p, 24).click(); await copiar(d, '0 rabisco', 'verde'); await botao(d, 'Pronto, próxima').click()
        ok('código fora da legenda pede outra olhada', await ve(d.getByText('Este código não está na legenda. Olhe no papel.')) && await ve(d.getByRole('heading', { name: 'Papel de 24 de maio' })))
        await p.waitForTimeout(400); await foto(p, 'confira')
        await p.keyboard.press('Escape'); await some(p.locator('dialog[open]'))
        ok('e trava o guardar até ela confirmar', await ve(p.getByText('Falta 1 casinha para conferir.')) && !await botao(p, /^Guardar/).count())
        await botao(p, 'Conferir').click(); await botao(d, 'Está como no papel').click()
        await some(p.locator('dialog[open]')) || await p.keyboard.press('Escape')
        await casa(p, 25).click(); await copiar(d, '0 AD', 'bebê branco'); await botao(d, 'Pronto, próxima').click()
        ok('código e adesivo que não combinam pedem outra olhada', await ve(d.getByText('O código e o adesivo não combinam. Olhe no papel.')))
        await botao(d, 'Está como no papel').click(); await some(p.locator('dialog[open]')) || await p.keyboard.press('Escape')
        await p.waitForTimeout(400); await foto(p, 'grade'); await aria(p, 'grade')
        await botao(p, 'Guardar 5 dias').click()
        ok('diz quantos dias entraram', await ve(p.getByText('5 dias entraram na ficha.')) && await ve(p.getByRole('heading', { name: 'Hoje é o dia 14 da linha?' })))
        await p.waitForTimeout(400); await foto(p, 'guardada', { fullPage: true }); await aria(p, 'guardada')
        const dias = await uma(`select dia::text, papel, ficou from fechamento where user_id='${p.conta.id}' and ficou='importado' order by dia`)
        ok('o banco tem o que estava no papel', dias.map((x) => `${x.dia.slice(8)} ${x.papel.codigo}, ${x.papel.adesivo}`).join(' | ') === '20 M, vermelho | 21 VL 0 AD, vermelho | 22 0 AD, verde | 24 0 rabisco, verde | 25 0 AD, bebê branco')
        ok('nenhuma observação foi inventada', await contar(p.conta.id, `(select * from registro where dia < '2026-05-28') x`) === 0)
        ok('a linha começa onde ela disse', Number((await uma(`select count(*) n from linha where user_id='${p.conta.id}' and dia='2026-05-20' and not desfeita`))[0].n) === 1)
        await banco(p, 'guardada')

        await p.goto(U + '/ficha'); const naFicha = (dia) => p.locator(`a[href="/dia/2026-05-${dia}"]`)
        ok('o dia em branco fica “?”, nunca seco', /\?/.test(await naFicha(23).innerText()))
        await naFicha(22).scrollIntoViewIfNeeded(); await foto(p, 'na-ficha')
        await naFicha(22).click()
        ok('o dia diz de onde veio', await ve(p.getByText('Veio da sua ficha de papel.')))
        await foto(p, 'dia', { fullPage: true })
        await botao(p, 'Corrigir o que veio do papel').click(); await d.getByLabel('Código').fill('8C x1'); await d.getByText('bebê branco', { exact: true }).click(); await botao(d, 'Guardar correção').click()
        ok('corrigir troca o que vale', await some(p.locator('dialog[open]')) && await ve(p.locator('main').getByText('8C x1').first()))
        ok('e guarda o que estava antes', await ve(p.getByRole('heading', { name: 'Antes de corrigir' })) && Number((await uma(`select count(*) n from fechamento where user_id='${p.conta.id}' and dia='2026-05-22'`))[0].n) === 2)
        await p.waitForTimeout(400); await foto(p, 'corrigido', { fullPage: true })
        await botao(p, 'Anotar neste dia').click(); await d.getByText('Seca', { exact: true }).click(); await grupo(d, 'Tinha muco?').getByText('Não', { exact: true }).click(); await botao(d, 'Guardar observação').click()
        ok('anotar por cima reabre o dia e ainda deixa corrigir o papel', await ve(p.getByText('Dia aberto', { exact: true })) && await ve(p.getByRole('heading', { name: 'Na ficha de papel' })) && await botao(p, 'Corrigir o que veio do papel').isVisible())
        await p.waitForTimeout(400); await foto(p, 'anotado-por-cima', { fullPage: true })
        await p.getByRole('button', { name: /^sem hora/i }).click(); await botao(d, 'Anular').click(); await botao(d, 'Anular observação').click()
        ok('anular a observação traz o papel de volta', await ve(p.locator('main').getByText('8C x1', { exact: true })) && await ve(p.getByText('Veio da sua ficha de papel.')))
        await p.goto(U + '/pdf'); await foto(p, 'pdf', { fullPage: true })
      }),
      parte('desfazer', async () => {
        const p = await pagina({ vazia: true, quebra: true }); await p.goto(U + '/ficha')
        await p.getByRole('link', { name: 'Trazer do papel' }).click(); await p.waitForURL('**/importar'); await comecar(p, '2026-05-20', 'Sim'); await botao(p, 'Digitar sem foto').click()
        const d = p.getByRole('dialog'); await casa(p, 20).click(); await copiar(d, 'H', 'vermelho'); await botao(d, 'Pronto, próxima').click(); await ve(d.getByRole('heading', { name: 'Papel de 21 de maio' })); await p.keyboard.press('Escape'); await some(p.locator('dialog[open]'))
        // a primeira resposta se perde depois de gravar
        await p.route('**/api/rpc/diario/importar', async (r) => { await r.fetch(); await r.abort() }, { times: 1 })
        await botao(p, 'Guardar 1 dia').click(); ok('resposta perdida: avisa e deixa tentar de novo', await ve(p.getByText(/Não consegui guardar/))); await foto(p, 'resposta-perdida'); await botao(p, 'Guardar 1 dia').click(); await ve(p.getByText('1 dia entrou na ficha.'))
        await botao(p, 'Desfazer esta').click()
        ok('desfazer volta ao começo', await ve(p.getByRole('heading', { name: 'Trazer do papel' })))
        await p.goto(U + '/ficha')
        ok('e a ficha fica como antes', await ve(p.getByText('Sua ficha começa hoje')))
        const linhas = await uma(`select desfeita from linha where user_id='${p.conta.id}' order by ordem`)
        ok('sem apagar nada do banco', await importados(p) >= 2 && linhas.map((l) => l.desfeita).join() === 'false,true')

        await p.goto(U + '/importar'); await comecar(p, '2026-05-20', 'Não'); await botao(p, 'Digitar sem foto').click()
        await casa(p, 20).click(); await copiar(d, '0 AD i', 'verde'); await botao(d, 'Pronto, próxima').click(); await ve(d.getByRole('heading', { name: 'Papel de 21 de maio' })); await p.keyboard.press('Escape'); await some(p.locator('dialog[open]'))
        await botao(p, 'Guardar 1 dia').click(); await ve(p.getByText('1 dia entrou na ficha.'))
        await p.goto(U + '/pdf'); await p.getByLabel('De', { exact: true }).fill('2026-05-20'); const linha = p.getByRole('row', { name: /^20\/05/ })
        ok('o PDF esconde a relação que veio do papel', /0 AD/.test(await linha.innerText()) && !/relação|\bi\b/i.test(await linha.innerText()))
        await p.getByText('Incluir relações').click(); ok('e mostra só se ela marcar', /\bi\b/.test(await linha.innerText()))
        await p.goto(U + '/dia/2026-05-20'); await botao(p, 'Corrigir o que veio do papel').click(); await d.getByLabel('Código').fill(''); await d.getByRole('radio', { name: 'nenhum', exact: true }).click(); await botao(d, 'Guardar correção').click(); await p.waitForURL('**/ficha')
        ok('limpar o dia mais antigo volta para a ficha', await ve(p.getByText('Sua ficha começa hoje')))
      }),
      parte('foto da linha', async () => {
        const p = await pagina({ quebra: true }), marca = `gpsficha${process.pid}` // uma das fotos falha de propósito
        const desenho = `<body style="margin:0;background:#cfc8bb"><div style="display:flex;margin:120px 40px;background:#fff">${['18/05 M', '19/05 VL 0 AD', '20/05 0 AD', '22/05 6PC x1', '23/05 8K? x2'].map((x, i) => `<div style="flex:1;height:420px;border:3px solid #333;font:44px cursive;padding:16px"><i style="display:block;width:130px;height:150px;margin:auto;background:${['#c33', '#c33', '#4a4', '#eee', '#eee'][i]}"></i>${x}</div>`).join('')}</div>`
        const arquivo = await fotografar(p, 1500, 700, desenho, marca)
        const cel = (data, codigo, adesivo, certeza = true) => ({ data, codigo, adesivo, marca: null, certeza })
        const leu = { legivel: true, casinhas: [cel('18/05', 'M', 'vermelho'), cel('19/05', 'VL 0 AD', 'vermelho'), cel('20/05', '0 AD', 'verde'), cel('22/05', '6PC x1', 'bebê branco'), cel('23/05', '8K x2', 'bebê branco', false)] }
        await p.goto(U + '/importar'); await comecar(p, '2026-05-18', 'Não')
        const d = p.getByRole('dialog'), camera = botao(p, 'Fotografar a linha')
        const manda = async (gatilho, resposta) => { modelo.ficha.resposta = resposta; const [escolha] = await Promise.all([p.waitForEvent('filechooser'), gatilho.click()]), volta = p.waitForEvent('requestfinished', (q) => q.url().endsWith('/ficha/ler')); await escolha.setFiles(arquivo); await volta }
        await camera.click()
        ok('antes da primeira foto, diz para onde ela vai e pede sem nome', await ve(d.getByText(/A foto vai para a Anthropic/)) && await ve(d.getByText(/sem o seu nome/)))
        await p.waitForTimeout(400); await foto(p, 'aviso')
        await manda(botao(d, 'Entendi, escolher foto'), { ...leu, legivel: false })
        ok('foto ruim explica o que fazer', await ve(p.getByText(/Não deu para ler esta foto/)))
        await manda(camera, 'recusa'); ok('recusa também', await ve(p.getByText(/Não deu para ler esta foto/)))
        await manda(camera, 'queda'); ok('queda não perde as respostas', await ve(p.getByText(/A leitura falhou no caminho/)) && await p.getByLabel('Data da primeira casinha').inputValue() === '2026-05-18')
        await foto(p, 'falhou')
        await manda(camera, leu); await casa(p, 18).waitFor()
        ok('mostra a foto ao lado do que foi lido', await p.getByRole('img', { name: 'Linha da ficha que você fotografou' }).isVisible() && await importados(p) === 0)
        ok('data que não bate e dúvida pedem conferência', await ve(p.getByText('Faltam 2 casinhas para conferir.')))
        await p.waitForTimeout(400); await foto(p, 'lida', { fullPage: true }); await aria(p, 'lida')

        const pedido = modelo.ficha.pedidos.at(-1), corpo = JSON.parse(pedido.corpo), dados = corpo.messages[0].content[0].source, jpeg = Buffer.from(dados.data, 'base64')
        const lado = Math.max(...medidas(jpeg)), semFoto = pedido.corpo.replace(dados.data, '')
        ok(`vai um JPEG de até 2576 px (foi ${lado}, de ${medidas(arquivo.buffer)[0]})`, lado === 2576 && !jpeg.includes(marca))
        ok('sem conta, e-mail nem data que ela escolheu', ![p.conta.id, p.conta.email, HOJE, '2026-05-18'].some((x) => semFoto.includes(x)))
        ok('pede o Haiku com formato fixo', corpo.model === 'claude-haiku-5-5' && corpo.output_config.format.type === 'json_schema')

        await botao(p, 'Conferir').click()
        ok('diz qual data está no papel', await ve(d.getByText(/No papel parece estar escrito 22\/05, e aqui é 21\/05/)))
        await p.waitForTimeout(400); await foto(p, 'data-errada')
        await botao(d, 'Falta um dia antes deste').click()
        ok('acrescentar o dia que faltou acerta os seguintes', await ve(p.getByText('Falta 1 casinha para conferir.')) && /em branco/.test(await casa(p, 21).innerText()) && /6PC x1/.test(await casa(p, 22).innerText()))
        await botao(p, 'Conferir').click(); ok('a dúvida da leitura aparece', await ve(d.getByText('A leitura ficou em dúvida nesta casinha. Olhe no papel.')))
        await d.getByLabel('Código').fill('8K x1'); await botao(d, 'Está como no papel').click(); await some(p.locator('dialog[open]')) || await p.keyboard.press('Escape')
        await p.waitForTimeout(400); await foto(p, 'conferida', { fullPage: true })
        await botao(p, 'Guardar 5 dias').click(); await ve(p.getByText('5 dias entraram na ficha.'))
        const dias = await uma(`select dia::text, papel from fechamento where user_id='${p.conta.id}' and ficou='importado' order by dia`)
        ok('o banco tem as datas certas e a correção dela', dias.map((x) => `${x.dia.slice(8)} ${x.papel.codigo}`).join(' | ') === '18 M | 19 VL 0 AD | 20 0 AD | 22 6PC x1 | 23 8K x1')
        ok('a foto sai da tela', !(await p.content()).includes('data:image/jpeg'))
        const pedaco = dados.data.slice(2000, 2080)
        ok('nada da foto sobra no banco nem no registro do servidor', await noBanco(p.conta.email) && !await noBanco(pedaco) && !readFileSync(LOG, 'utf8').includes(pedaco))
        await p.waitForTimeout(400); await foto(p, 'guardada', { fullPage: true })

        await botao(p, 'Trazer outra linha').click(); await comecar(p, '2026-05-10', 'Não')
        const secas = (mes) => ({ legivel: true, casinhas: [10, 11, 12].map((n) => cel(`${n}/${mes}`, '0 AD', 'verde')) })
        await manda(camera, secas('04')); await casa(p, 10).waitFor()
        ok('mês diferente do papel pede conferência na linha toda', await ve(p.getByText('Faltam 3 casinhas para conferir.')))
        await botao(p, 'Conferir').click(); await p.waitForTimeout(400); await foto(p, 'outro-mes'); await p.keyboard.press('Escape'); await some(p.locator('dialog[open]'))
        await botao(p, 'Voltar').click(); await manda(camera, secas('05')); await casa(p, 10).waitFor()
        for (const n of [10, 11, 12]) { await casa(p, n).click(); await ve(d.getByRole('heading', { name: `Papel de ${n} de maio` })); await botao(d, 'Pronto, próxima').click(); await p.waitForTimeout(350); if (await p.locator('dialog[open]').count()) { await p.keyboard.press('Escape'); await some(p.locator('dialog[open]')) } }
        ok('com as datas certas nada trava', await botao(p, 'Guardar 3 dias').isEnabled())
        await casa(p, 10).click(); await botao(d, 'Falta um dia antes deste').click()
        ok('mover as casinhas pede conferência de novo, mesmo das já conferidas', await ve(p.getByText('Faltam 3 casinhas para conferir.')))
      }),
    ]
  },

  lembrete: ({ ok, foto, aria, pagina, parte }) => {
    const cron = (segredo = SEGREDO) => fetch(U + '/api/lembrete', { headers: segredo ? { authorization: 'Bearer ' + segredo } : {} })
    /** O navegador de teste não tem um serviço de avisos. Só a inscrição e a pergunta do sistema são de mentira. */
    const aparelho = (p, nome, permissao = 'granted') => p.addInitScript(({ nome, permissao }) => {
      const guardada = () => localStorage.getItem('inscrito') && { endpoint: `https://${nome}.push.apple.com/abc`, unsubscribe: async () => { localStorage.removeItem('inscrito'); return true } }
      const pushManager = { getSubscription: async () => guardada() || null, subscribe: async (o) => { localStorage.setItem('inscrito', JSON.stringify(o)); return guardada() } }
      window.PushManager ??= class {}
      window.Notification = { permission: permissao === 'denied' ? 'denied' : 'default', requestPermission: async () => (window.Notification.permission = permissao) }
      const registro = { pushManager }
      Object.defineProperty(navigator, 'serviceWorker', { value: { register: async () => registro, ready: Promise.resolve(registro), getRegistration: async () => registro } })
    }, { nome, permissao })
    const g = (p) => grupo(p, 'Lembrete à noite')
    const abrir = async (nome, o) => { const p = await pagina(); await aparelho(p, nome, o); await p.goto(U + '/ajustes'); return p }
    const hora = async (p) => (await uma(`select hora from lembrete where user_id='${p.conta.id}'`))[0]?.hora
    return [
      parte('ligar e receber', async () => {
        const [p, fechada, tarde] = await Promise.all(['ana', 'fechada', 'tarde'].map((n) => abrir(n)))
        ok('começa desligado', await ve(g(p)) && await g(p).getByLabel('Desligado').isChecked())
        await g(p).scrollIntoViewIfNeeded(); await foto(p, 'desligado')
        for (const [q, h] of [[p, '21h'], [fechada, '20h'], [tarde, '22h']]) { await g(q).getByText(h, { exact: true }).click(); await q.waitForFunction(() => localStorage.getItem('inscrito')); await q.waitForTimeout(300) }
        ok('a hora fica no banco', await hora(p) === 21 && await hora(tarde) === 22)
        await p.reload(); ok('e continua escolhida na volta', await ve(p.getByRole('radio', { name: '21h', checked: true })))
        await g(p).scrollIntoViewIfNeeded(); await foto(p, 'ligado'); await aria(p, 'ligado')
        const { applicationServerKey, userVisibleOnly } = JSON.parse(await p.evaluate(() => localStorage.getItem('inscrito')))
        await fechada.goto(U + '/fechar/' + HOJE); await botao(fechada, 'Não faltou nada').click(); await fechada.getByLabel('Código').fill('8C x1'); await fechada.getByText('bebê branco', { exact: true }).click(); await fechada.getByText('Nenhuma', { exact: true }).click()
        await botao(fechada, 'Ver a sugestão').click(); await fechada.getByRole('button', { name: /Confirmar e fechar|Usar a sugestão/ }).click(); await ve(fechada.getByRole('link', { name: 'Ver o motivo' }))

        ok('sem o segredo ninguém dispara os avisos', (await cron('')).status === 401 && (await cron('x'.repeat(40))).status === 401 && !modelo.avisos.length)
        modelo.aviso = 500; const caiu = await (await cron()).json()
        ok('se a entrega falha, fica para a hora seguinte', caiu.falhou === 1)
        modelo.aviso = 201; modelo.avisos.length = 0; const foi = await (await cron()).json(), para = modelo.avisos.map((a) => JSON.parse(Buffer.from(a.cabecalhos.authorization.match(/t=[^.]+\.([^.]+)/)[1], 'base64url')).aud)
        ok('às 21 h avisa quem pediu 21 h e tem o dia aberto, e só', foi.foi === 1 && para.join() === 'https://ana.push.apple.com')
        const [a] = modelo.avisos, [, t, k] = a.cabecalhos.authorization.match(/^vapid t=(\S+), k=(\S+)$/), ponto = Buffer.from(k, 'base64url'), [cab, dados, assinatura] = t.split('.')
        const chave = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: ponto.subarray(1, 33).toString('base64url'), y: ponto.subarray(33).toString('base64url') } })
        ok('o aviso vai vazio: nada do diário passa pela Apple', a.corpo === '' && !JSON.stringify(a.cabecalhos).includes(p.conta.email))
        ok('assinado com a mesma chave que o aparelho aceitou', k === applicationServerKey && userVisibleOnly && verify('sha256', Buffer.from(`${cab}.${dados}`), { key: chave, dsaEncoding: 'ieee-p1363' }, Buffer.from(assinatura, 'base64url')))
        modelo.avisos.length = 0; await cron(); ok('chamar de novo não repete', !modelo.avisos.length)
        await g(p).getByText('Desligado', { exact: true }).click(); await p.waitForFunction(() => !localStorage.getItem('inscrito')); ok('desligar apaga o endereço do aparelho', await hora(p) === undefined)
        await fechada.goto(U + '/ajustes'); await botao(fechada, 'Sair').click(); await fechada.waitForURL('**/entrar'); ok('sair da conta também', await hora(fechada) === undefined)
      }),
      parte('sem permissão', async () => {
        const p = await abrir('nega', 'denied'); ok('bloqueado diz onde liberar', await ve(p.getByText(/Libere nos Ajustes do iPhone/))); await p.getByText(/Libere nos/).scrollIntoViewIfNeeded(); await foto(p, 'bloqueado')
        const q = await pagina(); await q.addInitScript(() => { delete window.PushManager }); await q.goto(U + '/ajustes'); ok('sem suporte ensina a pôr na tela de início', await ve(q.getByText(/Adicionar à Tela de Início/))); await q.getByText(/Adicionar à Tela/).scrollIntoViewIfNeeded(); await foto(q, 'sem-suporte')
      }),
      // Aqui o service worker é o de verdade. Só o Chromium deixa entregar um aviso sem um serviço de fora.
      parte('na tela bloqueada', async () => {
        const p = await pagina({ motor: chrome, permissions: ['notifications'] }); await p.goto(U + '/ajustes')
        const cdp = await p.context().newCDPSession(p), registro = new Promise((r) => cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations: [x] }) => x && r(x.registrationId)))
        await cdp.send('ServiceWorker.enable'); await p.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready })
        await cdp.send('ServiceWorker.deliverPushMessage', { origin: U, registrationId: await registro, data: '' }); await p.waitForTimeout(500)
        const avisos = await p.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => `${n.title}: ${n.body}`))
        ok(`mostra só o nome e a pergunta (${avisos.join()})`, avisos.join() === 'Goiaba: Como ficou o dia?')
      }),
    ]
  },

  entrar: ({ ok, foto, aria, parte }) => [
    // Uma parte só: todas mexem no limite de tentativas e no mesmo arquivo de código.
    parte('código e Face ID', () => naFila(async () => {
      const dela = await conta(true), ctx = await chrome.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }), p = await ctx.newPage()
      p.setDefaultTimeout(15000)
      await db.execute('delete from rate_limit')
      const cdp = await ctx.newCDPSession(p); await cdp.send('WebAuthn.enable')
      const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } })
      const rosto = (certo) => cdp.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified: certo })
      const entrar = botao(p, 'Entrar'), campo = p.getByLabel('Código do e-mail')
      await p.goto(U + '/ficha'); ok('sem sessão cai no login', p.url().endsWith('/entrar')); await foto(p, 'login'); await aria(p, 'login')
      await botao(p, 'Entrar com código do e-mail').click(); await p.getByLabel('Seu e-mail').fill(dela.email); await botao(p, 'Enviar código').click(); await campo.waitFor()
      const certo = readFileSync(CODIGO, 'utf8').trim(), errado = certo === '111111' ? '222222' : '111111'
      await campo.fill('12'); await entrar.click(); ok('código curto avisa', await ve(p.getByText('O código tem 6 números')))
      await campo.fill(errado); await entrar.click(); ok('código errado avisa', await ve(p.getByText('Código errado ou vencido')))
      await campo.fill(certo); await entrar.click(); ok('código certo oferece Face ID', await ve(p.getByText('Pronto, você entrou'))); await foto(p, 'entrou')
      await rosto(false); await botao(p, /Ativar Face ID/).click(); ok('rosto recusado não ativa', await ve(p.getByText('O Face ID não foi ativado')) && await contar(dela.id, 'passkey') === 0)
      await rosto(true); await botao(p, /Ativar Face ID/).click(); await p.waitForURL(U + '/'); ok('ativou e abriu o app', await contar(dela.id, 'passkey') === 1)
      await p.goto(U + '/ajustes'); await botao(p, 'Sair').click(); await p.waitForURL('**/entrar')
      await p.goto(U + '/ficha'); ok('depois de sair a ficha não abre', p.url().endsWith('/entrar'))
      await rosto(false); await botao(p, 'Entrar com Face ID').click(); ok('rosto errado não entra', await ve(p.getByText('O Face ID não entrou')))
      await rosto(true); await botao(p, 'Entrar com Face ID').click(); await p.waitForURL(U + '/'); ok('Face ID entra sem código', await ve(p.getByLabel('Que dia da linha é hoje no papel?'))); await foto(p, 'dentro')
      await ctx.close()

      const limpar = () => db.execute('delete from rate_limit')
      const usuarios = async () => (await uma('select count(*) n from "user"'))[0].n, antes = await usuarios()
      await limpar()
      const [estranho, conhecido] = [await post('/api/auth/email-otp/send-verification-otp', { email: 'estranho@example.com', type: 'sign-in' }), await post('/api/auth/email-otp/send-verification-otp', { email: dela.email, type: 'sign-in' })]
      ok('e-mail sem acesso recebe a mesma resposta', estranho.status === conhecido.status && await estranho.text() === await conhecido.text())
      ok('cadastro fechado', (await post('/api/auth/sign-up/email', { email: 'x@example.com', password: 'senha-de-teste-123', name: 'x' })).status >= 400 && (await post('/api/auth/sign-in/email-otp', { email: 'x@example.com', otp: '123456' })).status >= 400 && await usuarios() === antes)
      const agora = readFileSync(CODIGO, 'utf8').trim(), ruim = agora === '000000' ? '111111' : '000000'
      for (let i = 0; i < 3; i++) { await limpar(); await post('/api/auth/sign-in/email-otp', { email: dela.email, otp: ruim }) }
      await limpar(); ok('depois de 3 erros nem o código certo entra', (await post('/api/auth/sign-in/email-otp', { email: dela.email, otp: agora })).status >= 400)
      await limpar(); const muitos = []; for (let i = 0; i < 12; i++) muitos.push((await post('/api/auth/sign-in/email-otp', { email: dela.email, otp: ruim })).status)
      ok('muitas tentativas são barradas', muitos.includes(429)); await limpar()
      for (const r of ['/', '/ficha', '/conversa', '/ajustes', '/duvidas', '/pdf', '/importar', '/dia/' + HOJE, '/fechar/' + HOJE]) { const x = await fetch(U + r, { redirect: 'manual' }); ok(`${r} sem sessão vai para /entrar`, x.status === 307 && x.headers.get('location') === '/entrar') }
      ok('cookie inventado responde 401', (await post('/api/rpc/diario/ler', {}, 'better-auth.session_token=abc.def')).status === 401)
    })),
  ],

  // Cada transição que começa é anotada: a prova lê o que se mexeu, não o CSS.
  movimento: ({ ok, foto, pagina, parte }) => ['no-preference', 'reduce'].map((reducedMotion) => parte(reducedMotion === 'reduce' ? 'movimento reduzido' : 'movimento', async () => {
    const calmo = reducedMotion === 'reduce', p = await pagina({ reducedMotion }), n = (o) => `${calmo ? 'reduzido: ' : ''}${o}`
    await p.addInitScript(() => { window.moveu = []; addEventListener('transitionrun', (e) => { const lugar = e.target.closest('[aria-label="Observações de hoje"]') ? 'lista' : e.target.closest('[role=log]') ? 'conversa' : e.target.closest('.cola') ? 'adesivo' : ''; window.moveu.push(`${lugar}|${e.target.getAttribute('class') ?? ''}|${e.propertyName}`) }, true) })
    const zerar = () => p.evaluate(() => { window.tudo = [...(window.tudo ?? []), ...window.moveu]; window.moveu = [] })
    /** Algo com esse lugar ou essa classe começou a se mexer desde o último zerar. */
    const mexeu = (r) => p.evaluate((r) => window.moveu.some((x) => new RegExp(r).test(x)), r.source)
    const aba = async (nome) => { await p.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: nome }).click(); await p.waitForTimeout(400) }
    const deslize = calmo ? 'opacity' : 'translate'

    await p.goto(U); await p.waitForTimeout(400)
    await aba('Ficha'); await zerar(); await aba('Hoje')
    ok(n('voltar para Hoje não repete a lista'), await ve(p.getByText('3 observações')) && !await mexeu(/^lista\|.*(opacity|translate)$/))
    await botao(p, 'Não olhei').click(); await ve(p.getByText('4 observações')); await p.waitForTimeout(100)
    ok(n('a observação nova entra animada'), await mexeu(new RegExp(`^lista\\|entra.*\\|${deslize}$`)))
    await zerar(); await p.locator('[aria-live=polite]').getByText(/^Guardada/).click(); await p.waitForTimeout(90)
    ok(n('o aviso sai em vez de sumir'), await mexeu(/\|sai .*\|opacity$/)); ok(n('e termina de sair'), await some(p.locator('[aria-live=polite] .sai')))

    await p.getByRole('link', { name: 'Fechar o dia' }).click(); await botao(p, 'Não faltou nada').waitFor(); await p.waitForTimeout(400); await zerar()
    await botao(p, 'Não faltou nada').click(); await p.waitForTimeout(100)
    ok(n('avançar anima o passo'), await mexeu(new RegExp(`\\|avanca\\|${deslize}$`)))
    await p.waitForTimeout(300); await botao(p, 'Voltar').click(); await p.waitForTimeout(100)
    ok(n('voltar anima ao contrário e leva o foco ao título'), await mexeu(new RegExp(`\\|volta\\|${deslize}$`)) && await p.getByRole('heading', { name: 'Faltou alguma observação?' }).evaluate((e) => e === document.activeElement))
    await botao(p, 'Não faltou nada').click(); await p.getByLabel('Código').fill('6C x1'); await p.getByText('verde', { exact: true }).click(); await p.getByText('Nenhuma', { exact: true }).click()
    await p.setViewportSize({ width: 390, height: 600 }) // tela baixa: aqui o passo comprido deixa a página rolada
    await p.evaluate(() => scrollTo(0, 9999)); await botao(p, 'Ver a sugestão').click(); await p.waitForTimeout(400)
    const topo = await p.getByRole('heading', { name: 'Papel e app estão diferentes' }).boundingBox()
    ok(n('o passo novo começa com o título na tela'), topo.y >= 0 && topo.y < 400)
    ok(n('o deslize não cria rolagem para o lado'), await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await p.setViewportSize({ width: 390, height: 844 })
    await zerar(); await botao(p, 'Usar a sugestão').click(); await ve(p.getByRole('link', { name: 'Ver o motivo' })); await p.waitForTimeout(calmo ? 100 : 500)
    ok(n('o adesivo pousa quando ela fecha o dia'), await mexeu(new RegExp(`^adesivo\\|.*${calmo ? 'opacity' : 'scale'}$`)))
    if (!calmo) await foto(p, 'pousando')
    await p.waitForTimeout(900); await aba('Ficha'); await zerar(); await aba('Hoje')
    ok(n('e só essa vez'), await ve(p.getByRole('link', { name: 'Ver o motivo' })) && !await mexeu(/^adesivo/))

    await aba('Conversa'); await p.getByLabel('Escreva como foi').fill('estava seca, sem muco'); await p.keyboard.press('Enter'); await botao(p, 'Está certo').waitFor(); await p.waitForTimeout(400); await zerar()
    await botao(p, 'Está certo').click(); await ve(p.getByText('Guardada no diário')); await p.waitForTimeout(100)
    ok(n('o cartão recolhe e vira linha'), await mexeu(/^conversa\|.*recolhe.*\|opacity$/) && await mexeu(/^conversa\|.*entra.*\|opacity$/))
    await aba('Hoje'); await zerar(); await aba('Conversa')
    ok(n('voltar para a conversa não repete as falas'), await ve(p.getByText('Guardada no diário')) && !await mexeu(/^conversa\|.*entra.*\|(opacity|translate)$/))
    await zerar()
    if (calmo) { const longe = await p.evaluate(() => [...new Set(window.tudo.filter((x) => /\|(translate|scale|rotate|transform)$/.test(x)))]); ok(n(`nada muda de lugar nem de tamanho${longe.length ? ' → ' + longe.map((x) => x.slice(0, 90)).join('; ') : ''}`), !longe.length) }
  })),

  // Não é uma função do app: varre todas as telas atrás de estouro lateral, alvo pequeno e erro no console.
  telas: ({ ok, foto, pagina, parte }) => [['cel', 390, 844, 'light'], ['cel', 390, 844, 'dark'], ['peq', 320, 568, 'light'], ['tab', 820, 1180, 'light'], ['web', 1440, 900, 'light']].map(([v, w, h, colorScheme]) => parte(v, async () => {
    const p = await pagina({ w, h, colorScheme, deviceScaleFactor: v === 'web' ? 1 : 2, hasTouch: v !== 'web' })
    for (const [n, r] of Object.entries({ hoje: '/', conversa: '/conversa', ficha: '/ficha', dia: '/dia/2026-07-08', fechar: '/fechar/' + HOJE, pdf: '/pdf', ajustes: '/ajustes', duvidas: '/duvidas', importar: '/importar', grade: '/importar', casinha: '' })) {
      if (r) await p.goto(U + r)
      if (n === 'grade') { await p.getByLabel('Data da primeira casinha').fill('2026-05-10'); await p.getByText('Não', { exact: true }).click(); await botao(p, 'Digitar sem foto').click() }
      if (n === 'casinha') await p.getByRole('button', { name: /, 10 de maio/ }).click()
      await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(350)
      const ruim = await p.evaluate(() => ({
        estouro: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // offsetHeight ignora a escala: um botão que encolhe enquanto está escondido não é um alvo pequeno
        alvos: [...document.querySelectorAll('button,a,summary,label:has(input)')].filter((e) => e.offsetHeight && e.offsetHeight < 44 && getComputedStyle(e).visibility !== 'hidden').map((e) => `${e.textContent.slice(0, 20)}: ${e.offsetHeight}px`),
      }))
      ok(`${v} ${colorScheme} ${n}: cabe na largura e alvos ≥ 44px${ruim.estouro > 0 || ruim.alvos.length ? ' → ' + JSON.stringify(ruim) : ''}`, ruim.estouro <= 0 && !ruim.alvos.length)
      await foto(p, `${v}-${colorScheme}-${n}`)
    }
  })),
}

export async function provar(pedidas) {
  const nomes = pedidas.length ? pedidas : Object.keys(JORNADAS)
  const erradas = nomes.filter((n) => !JORNADAS[n])
  if (erradas.length) throw new Error(`Não conheço: ${erradas.join(', ')}. Existem: ${Object.keys(JORNADAS).join(', ')}`)
  const pasta = join(PROVAS, new Date().toLocaleString('sv').replace(/[: ]/g, '-'))
  db = abrirBanco(BANCO); fila = Promise.resolve(); contas = Date.now() % 1e6
  ;[safari, chrome, modelo] = await Promise.all([webkit.launch(), chromium.launch({ channel: 'chromium' }), ligarModelo()])
  let falhas = 0
  try {
    await Promise.all(nomes.map(async (n) => {
      const c = caso(n, join(pasta, n))
      await Promise.all(JORNADAS[n](c))
      const r = c.fim()
      falhas += r.falhas
      console.log(`\n${n}: ${r.linhas.length - r.falhas} de ${r.linhas.length}${r.falhas ? '\n' + r.linhas.filter((l) => l.startsWith('FALHOU')).join('\n') : ''}`)
    }))
  } finally { await Promise.all([safari.close(), chrome.close(), modelo.desligar(), db.$client.end()]) }
  console.log(`\n${falhas ? falhas + ' falhas' : 'Tudo ok'}. Provas em ${pasta}`)
  return falhas ? 1 : 0
}
