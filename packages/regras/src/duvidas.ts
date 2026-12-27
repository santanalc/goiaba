// Dúvidas sobre o método, com texto fixo e fonte. O agente só escolhe qual delas é; ele nunca escreve a resposta.
// Resumos nossos, conferidos com as fontes em dezembro de 2026. Nenhuma instrutora revisou.
// Mudou um texto? Abra a fonte e confira de novo.

export type Fonte = { nome: string; url: string }
export type Duvida = { pergunta: string; resposta: string[]; fontes: Fonte[] }

const LEGENDA: Fonte = { nome: 'Legenda oficial da ficha, em inglês', url: 'https://saintpaulvi.com/PDF/CrMS_App_Copyright.pdf' }
const CAPITULO: Fonte = { nome: 'Instruções básicas do método, RRM Academy, em inglês', url: 'https://rrmacademy.org/library/chapter-9-basic-crms-instructions-recezek415bjjxmyl/' }
const ROTEIRO: Fonte = { nome: 'Roteiro de acompanhamento traduzido no Brasil', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12266854/' }
const POS_PARTO: Fonte = { nome: 'Estudo de 2018 com 26 mulheres no pós-parto, em inglês', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6322125/' }
const INSTRUTORAS: Fonte = { nome: 'FertilityCare Brasil', url: 'https://fertilitycarebrasil.com.br/' }

export const DUVIDAS = {
  apice: {
    pergunta: 'O que é o dia ápice?',
    resposta: [
      'É o último dia com muco do tipo ápice: transparente, que estica 2,5 cm ou mais, ou que escorrega.',
      'Só dá para saber qual foi depois que ele passa. Por isso o P aparece na ficha com alguns dias de atraso.',
    ],
    fontes: [LEGENDA, CAPITULO],
  },
  tipos_de_muco: {
    pergunta: 'Qual a diferença entre muco tipo ápice e não-ápice?',
    resposta: [
      'Tipo ápice tem pelo menos uma destas três coisas: é transparente, estica 2,5 cm ou mais, ou escorrega.',
      'Não-ápice não tem nenhuma delas. Se faltou olhar uma, o app trata como dúvida e fica com o lado mais fértil.',
    ],
    fontes: [LEGENDA],
  },
  escorregar: {
    pergunta: 'O que quer dizer escorregar?',
    resposta: [
      'No app, é o papel deslizar quando você se limpa. A ficha chama de lubrificante.',
      'Escorregar já basta para o sinal ser do tipo ápice, mesmo sem muco no papel. São os códigos 10DL, 10SL e 10WL.',
    ],
    fontes: [LEGENDA],
  },
  contar_mais_3: {
    pergunta: 'Quando a ficha conta mais 3 dias?',
    resposta: [
      'Depois do dia ápice e depois de qualquer dia isolado de muco tipo ápice.',
      'Depois de três dias ou mais de muco não-ápice antes do ápice, e depois de sangramento incomum.',
      'Na dúvida, a legenda manda tratar como tipo ápice e contar 3 também.',
    ],
    fontes: [LEGENDA],
  },
  como_observar: {
    pergunta: 'Como faço a observação?',
    resposta: [
      'Use papel liso, em camadas, sem perfume e sem cor. Passe da uretra até o períneo, até não sair mais muco.',
      'O que aparecer no papel passa pelo teste do dedo. No app, diga também se o papel deslizou e quanto o muco esticou.',
      'O roteiro pergunta se você olha antes e depois de urinar, antes e depois de evacuar e antes de dormir.',
    ],
    fontes: [ROTEIRO],
  },
  quando_anotar: {
    pergunta: 'Quando preencho a ficha?',
    resposta: [
      'No fim do dia, todos os dias, com o sinal mais fértil que apareceu.',
      'No app você pode anotar cada ida ao banheiro e conferir tudo quando fechar o dia com o papel.',
    ],
    fontes: [LEGENDA],
  },
  na_duvida: {
    pergunta: 'Não olhei ou fiquei na dúvida. E agora?',
    resposta: [
      'Se não olhou, anote “não olhei”. O app guarda como falta de informação e nunca troca por seca.',
      'Se olhou e ficou na dúvida, a legenda manda considerar o sinal do tipo ápice e contar 3.',
    ],
    fontes: [LEGENDA],
  },
  numeros: {
    pergunta: 'O que são os números 6, 8 e 10?',
    resposta: [
      'Dizem quanto o muco esticou. 6 é até 0,5 cm, 8 é de 1 a 2 cm e 10 é 2,5 cm ou mais.',
      'Quando não há muco e não escorregou, 0 é seca, 2 é úmida, 2W é molhada e 4 é brilhante. Se escorregou, o número é outro: 10DL, 10SL ou 10WL.',
    ],
    fontes: [LEGENDA],
  },
  vezes: {
    pergunta: 'O que querem dizer x1, x2, x3 e AD?',
    resposta: ['Contam quantas vezes o sinal mais fértil apareceu no dia: uma, duas, três ou o dia todo.'],
    fontes: [LEGENDA],
  },
  sangramento_incomum: {
    pergunta: 'O que é sangramento incomum?',
    resposta: [
      'A legenda pede para contar mais 3 dias depois dele, mas não define quais são.',
      'No app, é incomum todo sangramento que não começou junto com uma linha marcada por você.',
      'Se o sangramento preocupa, fale com quem acompanha a sua saúde. O app não avalia isso.',
    ],
    fontes: [LEGENDA],
  },
  adesivo_amarelo: {
    pergunta: 'Quando uso o adesivo amarelo?',
    resposta: ['Só com as instruções de quem ensina o método, como pede a legenda. Por isso o app nunca sugere amarelo.'],
    fontes: [LEGENDA],
  },
  muco_amamentando: {
    pergunta: 'O muco muda enquanto amamento?',
    resposta: [
      'Pode mudar, e pode enganar. Num estudo pequeno, antes da primeira menstruação, o muco acompanhou os hormônios em só 35% das mulheres.',
      'Continue anotando todo dia e leve a ficha a uma instrutora. Esta fase é mais difícil de ler sem ajuda.',
    ],
    fontes: [POS_PARTO],
  },
  fertilidade_amamentando: {
    pergunta: 'A fertilidade pode voltar antes da menstruação?',
    resposta: [
      'Pode. A ovulação pode vir antes da primeira menstruação, e o tempo varia muito de uma mulher para outra.',
      'Amamentar não garante que ela não voltou. Leve essa pergunta a uma instrutora ou a quem acompanha a sua saúde.',
    ],
    fontes: [POS_PARTO],
  },
  instrutora: {
    pergunta: 'Preciso de uma instrutora?',
    resposta: [
      'Sim, para aprender e usar o método. A própria legenda diz que ele não deve ser aprendido sem instrução e acompanhamento de quem tem formação.',
      'O app organiza o que você observa. Ele não substitui esse acompanhamento.',
    ],
    fontes: [LEGENDA, INSTRUTORAS],
  },
  hoje_pode: {
    pergunta: 'O app ajuda a decidir sobre relações?',
    resposta: [
      'Não. O app guarda o que você observou e compara com o papel. Ele não serve para essa decisão.',
      'Essa conversa é com uma instrutora, com a sua ficha na mão.',
    ],
    fontes: [INSTRUTORAS],
  },
} satisfies Record<string, Duvida>

export type IdDuvida = keyof typeof DUVIDAS
export const IDS_DUVIDAS = Object.keys(DUVIDAS) as [IdDuvida, ...IdDuvida[]]
