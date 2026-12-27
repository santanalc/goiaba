# Conversa

Ela escreve uma frase, o agente devolve os campos que entendeu e nada entra no diário até ela tocar em `Está certo`. O que ela não disse vira pergunta, com `Não sei` já marcado. Ela também pode perguntar sobre o próprio diário ou sobre o método: a resposta sai dos registros ou de um texto pronto com fonte, e nada é gravado.

## Sub-features

- `conversa-proposta` mostra o que foi entendido sem gravar.
- `conversa-confirmar` grava o que está no cartão.
- `conversa-completar` pergunta o que faltou e aceita `Não sei`.
- `conversa-fluxo` exige a força do sangramento antes de guardar.
- `conversa-ajustar` abre o formulário já preenchido.
- `conversa-descartar` não grava nada.
- `conversa-perguntar` responde sobre um dia, a última vez, quantos dias, o dia da linha e os dias abertos, e diz o que ficou fora da conta.
- `conversa-duvida` mostra texto pronto com fonte, ou diz que não sabe.
- `conversa-hoje-pode` nunca responde se pode.
- `conversa-foto` olha uma foto, marca só o que se vê e pergunta o resto.
- `conversa-foto-aviso` diz para onde a foto vai antes da primeira.
- `conversa-foto-apaga` tira a foto da tela ao confirmar ou descartar, e nada dela fica no banco, no agente nem no registro do servidor.
- `conversa-falha` mantém a frase na tela para tentar de novo.
- `conversa-apaga` apaga a frase do lado do agente depois de ler.

## How to get to it (user POV)

- Escrever em `Escreva como foi` na aba `Hoje`. O app abre a conversa.
- Abrir a aba `Conversa` e escrever, ou tocar em um dos exemplos.
- Tocar em `Enviar uma foto`, ao lado do `+`, na aba `Conversa`.
- Para ler todas as dúvidas: `Ajustes`, `Dúvidas sobre o método`, ou `Ver todas as dúvidas` numa resposta.

## Driving it with goiaba.mjs

Preconditions:

- `K doutor` passa, incluindo `agente aceita o segredo do app`.

- **Rodar tudo.** `K provar conversa`. A saída termina com `Tudo ok`.
- **Propor.** Enviar `úmida, muco branco que esticou 1 cm`. Parte `confirmar`. O cartão `Guardar no diário?` aparece e o total no banco não muda.
- **Confirmar.** Tocar em `Está certo`. Parte `confirmar`. Aparece `Guardada no diário` e o banco ganha uma linha com origem `frase`.
- **Completar.** Enviar `estava seca, sem muco`. Parte `completar`. A pergunta `O papel escorregou?` vem em `Não sei`, e é isso que o banco guarda.
- **Faltar a força.** Enviar `desceu sangue`. Parte `confirmar`. `Está certo` fica desligado até ela escolher.
- **Ajustar.** Tocar em `Ajustar`, mudar e guardar. Parte `ajustar`. O resumo mostra o que ela guardou, não o que o agente leu.
- **Perguntar ao diário.** Enviar `quantos dias com muco?`. Parte `perguntar ao diário`. Aparece `6 dias com muco desde 1 de julho, começo da linha.`, `Fora da conta` com o motivo e um botão por dia. O total no banco não muda.
- **Perguntar por dia aberto.** Enviar `o que anotei hoje?`. Aparecem as observações e `O dia ainda está aberto.`, sem código nem adesivo.
- **Tirar dúvida.** Tocar em `O que é o dia ápice?`. Parte `tirar dúvida`. Aparece o texto e o link `Legenda oficial da ficha`. Enviar `hoje pode?` mostra que o app não serve para decidir isso.
- **Falhar.** A rota é derrubada. Parte `falha ao ler`. Aparece `Sua frase continua aqui` e `Tentar de novo` lê.
- **Apagar.** Parte `a frase não sobra`. A busca acha uma conversa de controle ainda aberta e não acha a frase lida.
- **Mandar foto.** Tocar em `Enviar uma foto`, depois em `Entendi, escolher foto`. Parte `foto`. O cartão marca `Sim` em `Tinha muco?` e a cor, e deixa a sensação em `Não sei`. `Está certo` grava com origem `foto` e o balão vira `Foto apagada daqui`.
- **Não achar muco.** Aparece `Isso não quer dizer que não havia`, com `Não sei` marcado, e `Está certo` fica desligado até ela responder algo.
- **Parecer sangue.** A pergunta do fluxo traz `Não era sangue`.
- **Falhar com foto.** Aparece `Sua foto continua nesta tela`, com `Apagar foto` e `Tentar de novo`.
- **Proof.** `conversa/confirmar-*-proposta.png`, `confirmar-*-guardada.png`, `confirmar-*-guardada.banco.json` e `resultado.txt`.

## Gotchas

- O leitor desta prova reconhece palavras-chave. Ele prova o caminho, não a qualidade da leitura do Haiku.
- Na parte `foto`, um servidor de mentira na porta 4285 faz o papel da Anthropic. Ele prova o pedido que sai (JPEG reduzido, sem os dados da câmera, sem dados da conta) e cada resposta possível. Não prova que o Haiku acerta a cor.
- O leitor desta prova só trata como pergunta o que termina com `?`. O Haiku não precisa disso.
- `comprei pão` e `bom dia` não têm observação e precisam terminar sem cartão.
- Pode haver mais de um cartão na tela. Se um anterior ficou aberto, `Está certo` acha dois botões.
- A conversa some ao recarregar a página. Só o que ela confirmou fica.
