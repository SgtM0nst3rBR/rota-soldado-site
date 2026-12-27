// Lógica pura: dados, sorteio, cronograma e notas. Usada no navegador e nos testes.
const MATERIAS=[];
function D(id,nome,bloco,peso,temas){MATERIAS.push({id,nome,bloco,peso,temas:temas.map((t,i)=>({...t,k:id+'-'+i,mat:id,q:t.q.map((q,j)=>({k:id+'-'+i+'-'+j,mat:id,tema:id+'-'+i,enun:q[0],alts:q[1],exp:q[2]}))}))})}
const mat=id=>MATERIAS.find(m=>m.id===id);
const temas=()=>MATERIAS.flatMap(m=>m.temas);
const tema=k=>temas().find(t=>t.k===k);
const questoes=()=>temas().flatMap(t=>t.q);
let _iq;const questao=k=>(_iq=_iq||new Map(questoes().map(q=>[q.k,q]))).get(k);

function hash(s){let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
function sorteador(s){let a=hash(s);return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function embaralhar(l,r){l=[...l];for(let i=l.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l}
// Ordem estável das alternativas; o índice 0 é sempre a correta na base.
const ordemAlts=q=>embaralhar([0,1,2,3,4],sorteador('alt'+q.k));

// Datas como texto local AAAA-MM-DD
const dia=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const data=s=>{const[a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d,12)};
const mais=(s,n)=>{const d=data(s);d.setDate(d.getDate()+n);return dia(d)};
const entre=(a,b)=>Math.round((data(b)-data(a))/864e5);

// Temas intercalados: cada matéria se espalha por todo o ciclo.
function trilha(){return MATERIAS.flatMap((m,mi)=>m.temas.map((t,i)=>({k:t.k,p:(i+.5)/m.temas.length+mi*1e-4}))).sort((a,b)=>a.p-b.p).map(x=>x.k)}
const porDia=h=>h<=2?1:h<4.5?2:3;
const INTERVALOS=[1,7,30];

// Plano a partir de hoje, só com o que falta: atrasou, ele se reorganiza sozinho.
function planejar({hoje,horas,dias,prova,lidos,semanas=26}){
  const n=porDia(horas),fila=trilha().filter(k=>!lidos[k]),feitosHoje=Object.keys(lidos).filter(k=>lidos[k]===hoje);
  const dSim=dias.length>1?dias[dias.length-1]:null,saida=[];let volta=1,f=[...fila],fim=null,seg=[];
  const limite=prova&&prova>hoje?Math.min(entre(hoje,prova),365):semanas*7;
  for(let i=0;i<limite;i++){
    const d=mais(hoje,i),s=data(d).getDay();if(!dias.includes(s))continue;
    if(s===dSim){saida.push({d,tipo:'simulado',itens:[]});continue}
    if(volta===1){const cota=i===0?Math.max(0,n-feitosHoje.length):n;const it=f.splice(0,cota);
      saida.push({d,tipo:'estudo',itens:i===0?[...feitosHoje,...it]:it});
      if(!f.length&&!fim){fim=d;volta=2;seg=trilha()}
    }else{if(!seg.length)seg=trilha();saida.push({d,tipo:'reforco',itens:seg.splice(0,n+1)})}
  }
  return{dias:saida,fim,sobra:volta===1?f.length:0};
}

const FORMATOS={
  completo:{nome:'Simulado completo',min:270,q:m=>m.peso},
  rapido:{nome:'Simulado rápido',min:60,q:m=>m.id==='port'?4:m.bloco==='geral'?2:1}
};
function montarSimulado(tipo,semente){
  const r=sorteador(tipo+semente),f=FORMATOS[tipo];
  // Percorre os temas em rodízio para o simulado cobrir o máximo do edital.
  return MATERIAS.flatMap(m=>{const p=embaralhar(m.temas,r).map(t=>embaralhar(t.q,r)),s=[];let i=0;while(s.length<f.q(m)){const l=p[i++%p.length];if(l.length)s.push(l.shift().k)}return s});
}
function corrigir(ks,resp){
  const r={ac:0,n:ks.length,mats:{}};
  ks.forEach((k,i)=>{const q=questao(k),m=r.mats[q.mat]=r.mats[q.mat]||{ac:0,n:0};m.n++;if(resp[i]===0){m.ac++;r.ac++}});
  r.nota=Math.round(r.ac/r.n*1e4)/100;return r;
}
if(typeof module!=='undefined'){global.D=D;module.exports={MATERIAS,temas,questoes,questao,ordemAlts,planejar,montarSimulado,corrigir,trilha,mais,entre,data}}

;
// Formato da questão: [enunciado, [CORRETA, errada, errada, errada, errada], explicação]
D('port','Língua Portuguesa','geral',10,[
{t:'Compreensão e interpretação de textos',r:`
**Compreender** é localizar o que o texto diz. **Interpretar** é concluir algo que o texto permite, mesmo sem dizer com todas as letras.

| Comando da questão | O que fazer |
|---|---|
| "Segundo o texto", "o autor afirma" | Volte ao trecho e ache a frase que prova a resposta |
| "Infere-se", "depreende-se", "conclui-se" | Dê um passo além, mas só com apoio no texto |
| "O sentido de... no contexto" | Troque a palavra pela alternativa e releia a frase inteira |

**Erros mais comuns nas alternativas**
- **Extrapolação:** diz mais do que o texto permite.
- **Redução:** pega um detalhe e trata como ideia central.
- **Contradição:** inverte o que foi dito.
- **Generalização:** aparece com "sempre", "nunca", "todos", "apenas".

> Leia primeiro os enunciados e só depois o texto. Você passa a ler procurando respostas, e ganha tempo.`,
c:[['O que é extrapolar um texto?','Concluir algo que o texto não autoriza, ainda que pareça verdadeiro no mundo real.'],['"Infere-se do texto" pede o quê?','Uma conclusão implícita, apoiada em pistas do texto.']],
q:[
['Leia: "A viatura chegou antes da chuva. Ainda assim, a rua já estava vazia." A expressão "Ainda assim" permite inferir que o autor',['esperava encontrar pessoas na rua.','considera a chuva a causa da rua vazia.','afirma que a viatura expulsou as pessoas.','acha que a viatura chegou atrasada.','descreve uma rua sempre deserta.'],'"Ainda assim" marca quebra de expectativa: como a chuva ainda não tinha caído, o esperado era haver gente na rua.'],
['Leia: "Nem todo bairro iluminado é seguro, mas quase todo bairro escuro é temido." De acordo com o texto,',['a iluminação, sozinha, não garante segurança.','todo bairro escuro é perigoso.','a iluminação não tem relação com a sensação de medo.','bairros iluminados são sempre temidos.','a segurança depende apenas de iluminação.'],'"Nem todo bairro iluminado é seguro" significa que a luz não basta. O texto fala em bairro escuro "temido", não necessariamente perigoso.'],
['Ao afirmar que uma alternativa "extrapola" o texto, entende-se que ela',['acrescenta uma conclusão sem apoio no que foi escrito.','resume com fidelidade a ideia central.','repete literalmente um trecho.','apresenta um sinônimo adequado ao contexto.','identifica a tese defendida pelo autor.'],'Extrapolar é ir além do que o texto permite concluir.']]},
{t:'Tipologia textual e gêneros textuais',r:`
**Tipo** é a estrutura (são poucos). **Gênero** é a forma concreta de uso social (são muitos).

| Tipo | Marca principal | Gêneros comuns |
|---|---|---|
| Narrativo | Ações no tempo, personagens | Conto, crônica, boletim de ocorrência |
| Descritivo | Características, verbos de estado | Retrato falado, laudo |
| Expositivo | Explica sem defender posição | Verbete, aula, resumo |
| Argumentativo | Defende uma tese | Editorial, artigo de opinião |
| Injuntivo | Orienta, ordena, instrui | Receita, manual, regulamento |

Um texto pode misturar tipos. Vale o **predominante**.

- **Crônica:** parte do cotidiano, linguagem leve e reflexão. A prova de 2023 usou uma de Drummond.
- **Notícia** informa o fato; **editorial** traz a opinião do veículo.

> Verbos no imperativo? Pense primeiro em texto **injuntivo**.`,
c:[['Diferença entre tipo e gênero textual?','Tipo é a estrutura (narrar, descrever, expor, argumentar, instruir). Gênero é a forma social (crônica, edital, notícia).'],['Editorial é de que tipo?','Argumentativo: expressa a opinião do veículo.']],
q:[
['"Desligue o equipamento. Retire a bateria. Aguarde dez segundos." O trecho é predominantemente',['injuntivo.','narrativo.','descritivo.','expositivo.','argumentativo.'],'Verbos no imperativo que orientam a execução de uma tarefa caracterizam o texto injuntivo (instrucional).'],
['O gênero que parte de um fato do cotidiano, em linguagem leve e com reflexão pessoal do autor, é',['a crônica.','o editorial.','o laudo.','o verbete.','o regulamento.'],'A crônica trata do cotidiano com tom pessoal. O editorial expressa a opinião do veículo de imprensa.'],
['Assinale a característica própria do texto argumentativo.',['Defesa de um ponto de vista com razões que o sustentam.','Sequência de ações de personagens em certo tempo.','Listagem de instruções a serem cumpridas.','Caracterização física detalhada de um ambiente.','Exposição neutra de um conceito.'],'Argumentar é sustentar uma tese. As demais correspondem a narração, injunção, descrição e exposição.']]},
{t:'Ortografia oficial',r:`
**Hífen depois do Acordo**

| Situação | Regra | Exemplo |
|---|---|---|
| Vogal igual à do prefixo | Com hífen | micro-ondas, anti-inflamatório |
| Vogal diferente | Junto | autoescola, infraestrutura |
| Prefixo + r ou s (após vogal) | Dobra a letra | antissocial, contrarregra |
| Antes de h | Com hífen | anti-higiênico, super-homem |
| ex, vice, pré, pós, recém | Com hífen | ex-soldado, vice-diretor |

**Porquês**
- **por que:** em pergunta, ou quando equivale a "por qual razão" ou "pelo qual".
- **por quê:** no fim da frase.
- **porque:** resposta, causa.
- **porquê:** substantivo, com artigo ("o porquê").

**Pares que caem**
- **mal** é o contrário de bem; **mau** é o contrário de bom.
- **há** indica passado; **a** indica futuro ou distância.
- **onde** é lugar fixo; **aonde** pede movimento.
- **sessão** (reunião), **seção** (parte), **cessão** (ato de ceder).

> Na dúvida entre mal e mau, troque pelo contrário: bem ou bom.`,
c:[['Sessão, seção e cessão?','Sessão: reunião. Seção: parte ou setor. Cessão: ato de ceder.'],['Hífen em "anti + inflamatório"?','Sim: anti-inflamatório, porque as vogais são iguais.'],['Quando usar "porquê"?','Como substantivo, com artigo: "o porquê da decisão".']],
q:[
['Assinale a frase em que o termo destacado está corretamente grafado.',['Não informaram **por que** a operação foi adiada.','Ele faltou **por que** estava doente.','Queremos saber o **porque** da mudança.','A equipe se atrasou **porquê** choveu.','Você saiu cedo **porque**?'],'"Por que" separado equivale a "por qual razão". Causa pede "porque"; substantivo pede "porquê"; no fim da frase, "por quê".'],
['Assinale a alternativa em que todas as palavras seguem a ortografia vigente.',['autoescola, micro-ondas, antissocial','auto-escola, microondas, anti-social','autoescola, microondas, antissocial','auto-escola, micro-ondas, antissocial','autoescola, micro-ondas, anti-social'],'Vogais diferentes juntam (autoescola); vogais iguais levam hífen (micro-ondas); prefixo terminado em vogal seguido de s dobra a letra (antissocial).'],
['Complete: "___ dois anos, ele se saiu ___ na prova, mas hoje sabe ___ quer chegar."',['Há – mal – aonde','A – mau – onde','Há – mau – aonde','A – mal – onde','Há – mal – donde'],'Tempo passado: "há". Contrário de bem: "mal". Chegar a algum lugar: "aonde".']]},
{t:'Acentuação gráfica',r:`
| Tipo | Acentua quando termina em | Exemplos |
|---|---|---|
| Oxítona | a(s), e(s), o(s), em, ens | sofá, café, cipó, armazém |
| Paroxítona | l, n, r, x, ps, i(s), us, um, ão(s), ã(s), ditongo | fácil, hífen, caráter, tórax, história |
| Proparoxítona | todas | médico, lâmpada, tráfico |
| Monossílabo tônico | a(s), e(s), o(s) | pá, pé, pó |

"Polícia" e "história" são paroxítonas terminadas em ditongo crescente.

**Hiato:** i e u tônicos, sozinhos na sílaba ou com s, levam acento: *saúde, país, baú*. Não levam antes de nh (*rainha*).

**O que mudou no Acordo**
- Caiu o acento em **éi** e **ói** das paroxítonas: *ideia, heroico, jiboia*. Nas oxítonas continua: *herói, papéis*.
- Caiu em **oo** e **ee**: *voo, leem, creem*.
- Caiu o trema.
- Ficaram **pôde** (passado) e **pôr** (verbo).
- Ele **tem**, eles **têm**; ele **mantém**, eles **mantêm**.

> "Herói" tem acento, "heroico" não. É par clássico de prova.`,
c:[['Por que "ideia" perdeu o acento?','Ditongo aberto "ei" em paroxítona não é mais acentuado.'],['"Ele mantém" no plural?','Eles mantêm.'],['Toda proparoxítona tem acento?','Sim, todas.']],
q:[
['Assinale a alternativa em que todas as palavras estão corretamente acentuadas.',['herói, ideia, saúde','heroi, idéia, saúde','herói, idéia, saude','heroi, ideia, saude','herói, idéia, saúde'],'"Herói" é oxítona com ditongo aberto (mantém acento). "Ideia" é paroxítona (perdeu). "Saúde" tem u tônico em hiato.'],
['As palavras "caráter", "fácil" e "hífen" são acentuadas porque são',['paroxítonas terminadas em r, l e n.','oxítonas terminadas em consoante.','proparoxítonas.','paroxítonas terminadas em ditongo.','monossílabos tônicos.'],'As três têm a penúltima sílaba tônica e terminam em r, l e n.'],
['Assinale a frase correta quanto à acentuação.',['Eles têm certeza de que ela mantém a calma.','Eles tem certeza de que ela mantém a calma.','Eles têm certeza de que ela mantêm a calma.','Eles tem certeza de que ela mantêm a calma.','Eles têem certeza de que ela mantém a calma.'],'Plural: "eles têm". Singular: "ela mantém".']]},
{t:'Classes de palavras',r:`
**Variáveis:** substantivo, artigo, adjetivo, numeral, pronome e verbo.
**Invariáveis:** advérbio, preposição, conjunção e interjeição.

**A mesma palavra muda de classe**
- *Um policial **alto*** (adjetivo). *Falou **alto*** (advérbio).
- *Bastante**s** motivos* (pronome, varia). *Estavam **bastante** cansados* (advérbio, não varia).

**Conjunções que mais caem**

| Ideia | Conjunções |
|---|---|
| Oposição | mas, porém, contudo, todavia, entretanto |
| Concessão | embora, ainda que, conquanto, mesmo que |
| Causa | porque, visto que, já que, uma vez que |
| Conclusão | logo, portanto, pois (depois do verbo) |
| Condição | se, caso, desde que, contanto que |
| Finalidade | para que, a fim de que |

**Colocação pronominal:** palavra negativa, advérbio, pronome relativo e conjunção subordinativa atraem o pronome para **antes** do verbo: *Não **me** avisaram*. Não se começa frase com pronome átono na norma-padrão.

> "Pois" antes do verbo explica; "pois" depois do verbo conclui.`,
c:[['"Conquanto" indica?','Concessão, como "embora".'],['Que palavras puxam o pronome para antes do verbo?','Negativas, advérbios, relativos, indefinidos e conjunções subordinativas.'],['"Bastante" varia quando?','Quando equivale a "muitos": bastantes motivos.']],
q:[
['Em "Embora chovesse, a patrulha prosseguiu", a conjunção pode ser substituída, sem mudança de sentido, por',['ainda que.','portanto.','visto que.','contanto que.','a fim de que.'],'"Embora" é concessiva, como "ainda que". As outras indicam conclusão, causa, condição e finalidade.'],
['Assinale a frase em que a palavra destacada é advérbio.',['Os soldados correram **rápido**.','O soldado **rápido** venceu a prova.','Foi um treino **rápido**.','O **rápido** socorro salvou a vítima.','O carro **rápido** sumiu na curva.'],'Em "correram rápido", a palavra modifica o verbo e fica invariável. Nas demais, caracteriza substantivos.'],
['Está correta, segundo a norma-padrão, a colocação do pronome em:',['Ninguém me informou a mudança.','Ninguém informou-me a mudança.','Me informaram a mudança.','Não informaram-me a mudança.','A pessoa que informou-me já saiu.'],'"Ninguém" é palavra negativa e atrai o pronome. As demais ignoram a atração ou iniciam a frase com pronome átono.']]},
{t:'Uso do sinal indicativo de crase',r:`
Crase é a fusão da **preposição a** com o **artigo a(s)** ou com *aquele, aquela, aquilo*.

**Teste rápido:** troque a palavra feminina por uma masculina. Se virar **ao**, há crase.
*Fui **à** delegacia* → *Fui **ao** quartel*.

| Use | Não use |
|---|---|
| Horas: às 8h | Antes de verbo: a partir |
| Locuções femininas: às pressas, à noite, à direita | Antes de masculino: a pé |
| "À moda de" subentendido | Antes de "ela", "esta", "cada", "você" |
| àquele, àquela | Entre palavras repetidas: cara a cara |

**Facultativa:** antes de possessivo feminino singular (*à/a minha equipe*), nome de mulher e depois de "até".

**Lugares:** *Vou **a**, volto **da**: crase há. Vou **a**, volto **de**: crase para quê?* → *Vou à Bahia; vou a Salvador*.

> Singular antes de plural não leva crase: *referiu-se **a** medidas*. O certo é "a medidas" ou "às medidas".`,
c:[['Crase antes de verbo?','Nunca.'],['Vou ___ Bahia / vou ___ Salvador','à Bahia (volto da Bahia); a Salvador (volto de Salvador).'],['Quando a crase é facultativa?','Antes de possessivo feminino singular, de nome de mulher e depois de "até".']],
q:[
['Assinale a frase em que o sinal de crase está correto.',['O comandante referiu-se à situação da cidade.','A equipe começou à trabalhar cedo.','Entregou o relatório à ele.','Ficaram cara à cara com o suspeito.','Fomos à pé até o posto.'],'"Referir-se a" + "a situação" = "à situação". Não há crase antes de verbo, de pronome pessoal, entre palavras repetidas nem antes de masculino.'],
['Complete: "Chegou ___ Bahia ___ 8 horas e foi ___ pé até o quartel."',['à – às – a','a – as – à','à – as – a','a – às – à','à – às – à'],'Volto "da" Bahia: crase. Horas determinadas: crase. "Pé" é masculino: sem crase.'],
['O sinal indicativo de crase é facultativo em:',['Agradeceu à sua equipe.','Saiu às pressas.','Referiu-se àquela lei.','Obedeceu à regra.','Voltou à tarde.'],'Antes de possessivo feminino singular o artigo é opcional, e por isso a crase também.']]},
{t:'Sintaxe da oração e do período',r:`
**Termos principais**
- **Sujeito:** simples, composto, oculto, indeterminado ou inexistente.
- **Objeto direto:** sem preposição obrigatória. **Objeto indireto:** com preposição.
- **Adjunto adnominal** caracteriza o nome; **complemento nominal** completa o sentido dele.

**Sujeito inexistente:** *haver* no sentido de existir, *fazer* indicando tempo e fenômenos da natureza. O verbo fica no singular: ***Havia** muitas pessoas. **Faz** dois anos*.

**Período composto**

| Oração | Como reconhecer | Exemplo |
|---|---|---|
| Substantiva | Troca por "isso" | Espero **que venha** |
| Adjetiva restritiva | Sem vírgula, parte do grupo | Os soldados **que treinaram** passaram |
| Adjetiva explicativa | Com vírgula, o grupo todo | Os soldados**, que treinaram,** passaram |
| Adverbial | Indica causa, tempo, condição | **Quando chegou**, choveu |

> Tirar ou pôr a vírgula na oração adjetiva **muda o sentido**. É uma das cobranças preferidas da FCC.`,
c:[['"Havia pessoas na rua": qual o sujeito?','Não há. É oração sem sujeito; "pessoas" é objeto direto.'],['Como achar uma oração substantiva?','Substitua por "isso".'],['Restritiva x explicativa?','Restritiva: sem vírgula, só parte do grupo. Explicativa: com vírgula, o grupo todo.']],
q:[
['Em "Havia muitos veículos na avenida", o termo "muitos veículos" é',['objeto direto.','sujeito simples.','objeto indireto.','predicativo do sujeito.','adjunto adverbial.'],'"Haver" com sentido de existir é impessoal: a oração não tem sujeito e "muitos veículos" é objeto direto.'],
['Compare: I. "Os policiais que fizeram o curso foram promovidos." II. "Os policiais, que fizeram o curso, foram promovidos." É correto afirmar que',['em I, só parte dos policiais fez o curso; em II, todos fizeram.','as duas frases têm o mesmo sentido.','em I, todos fizeram o curso; em II, só uma parte.','a vírgula em II é erro gramatical.','em II, nenhum policial foi promovido.'],'Sem vírgulas a oração restringe; com vírgulas ela explica algo que vale para todos.'],
['Em "Espero que a prova seja justa", a oração destacada após o verbo classifica-se como subordinada',['substantiva objetiva direta.','substantiva subjetiva.','adjetiva restritiva.','adverbial causal.','adverbial final.'],'"Espero isso": a oração funciona como objeto direto de "espero".']]},
{t:'Pontuação',r:`
**A vírgula nunca separa**
- sujeito e verbo: ~~Os candidatos, chegaram cedo.~~
- verbo e complemento: ~~O soldado entregou, o relatório.~~

**A vírgula é usada para**
- isolar termo deslocado longo: *Na manhã de domingo, a prova começou.*
- isolar aposto e vocativo: *Salvador, capital da Bahia, ...*
- separar itens de enumeração;
- isolar oração explicativa;
- marcar verbo omitido: *Eu estudo leis; ele, matemática.*

| Sinal | Uso típico |
|---|---|
| Dois-pontos | Anuncia enumeração, explicação ou fala |
| Ponto e vírgula | Separa partes longas ou já com vírgulas |
| Travessão | Destaca trecho ou marca fala; pode trocar por vírgulas |
| Aspas | Citação, ironia, estrangeirismo |

> Intercalou? São **duas** vírgulas ou nenhuma. Uma só costuma ser o erro.`,
c:[['Pode haver vírgula entre sujeito e verbo?','Não, salvo se houver termo intercalado entre duas vírgulas.'],['Vírgula em "Eu estudo leis; ele, matemática"?','Marca a omissão do verbo (zeugma).']],
q:[
['Assinale a frase corretamente pontuada.',['Os candidatos, apesar do calor, permaneceram atentos.','Os candidatos apesar do calor, permaneceram atentos.','Os candidatos, permaneceram atentos apesar do calor.','Os candidatos permaneceram, atentos apesar, do calor.','Os candidatos, apesar do calor permaneceram atentos.'],'O termo intercalado precisa das duas vírgulas. Com apenas uma, sujeito e verbo ficam separados.'],
['Em "Só pediu uma coisa: silêncio", os dois-pontos',['introduzem um esclarecimento do termo anterior.','indicam a fala de um personagem.','separam o sujeito do verbo.','marcam a omissão de um verbo.','isolam um vocativo.'],'"Silêncio" explica qual é a "uma coisa".'],
['Em "Soldado, apresente-se", a vírgula isola',['o vocativo.','o aposto.','o sujeito.','o adjunto adverbial.','o objeto direto.'],'"Soldado" é a pessoa a quem se fala: vocativo, sempre isolado por vírgula.']]},
{t:'Concordância nominal e verbal',r:`
**Verbal: casos que mais caem**

| Caso | Regra | Exemplo |
|---|---|---|
| Haver (existir), fazer (tempo) | Singular | Houve falhas; faz dois anos |
| Verbo + se + objeto direto | Concorda com o sujeito | Vend**em**-se casas |
| Verbo + se + preposição | Singular | Precisa-se **de** soldados |
| A maioria de + plural | Singular ou plural | A maioria dos alunos passou/passaram |
| Quem | 3ª pessoa ou com o antecedente | Fui eu quem fez |
| Que | Com o antecedente | Fui eu que fi**z** |

**Nominal**
- **Anexo, incluso, obrigado, quite** variam: *seguem anexa**s** as fotos*; *muito obrigad**a***.
- **Menos** e **alerta** não variam: *menos pessoas*; *ficaram alerta*.
- **É proibido** só varia com artigo: *é proibido entrada*; *é proibid**a a** entrada*.
- **Meio** como "um pouco" não varia: *meio cansada*. Como metade, varia: *meia hora*.

> Existir **varia**, haver **não**: *existem problemas*; *há problemas*.`,
c:[['Vende-se ou vendem-se casas?','Vendem-se casas: "casas" é o sujeito.'],['"Precisa-se de soldados" vai ao plural?','Não. Com preposição, o sujeito é indeterminado.'],['Meio-dia e ___ (meio/meia)?','Meia, de "meia hora".']],
q:[
['Assinale a frase correta quanto à concordância verbal.',['Houve muitos inscritos e existem poucas vagas.','Houveram muitos inscritos e existem poucas vagas.','Houve muitos inscritos e existe poucas vagas.','Houveram muitos inscritos e existe poucas vagas.','Haviam muitos inscritos e existem poucas vagas.'],'"Haver" no sentido de existir fica no singular. "Existir" concorda com o sujeito "poucas vagas".'],
['Está correta a concordância em:',['Seguem anexas as declarações solicitadas.','Segue anexo as declarações solicitadas.','É proibido a entrada de visitantes.','Ela disse muito obrigado.','Havia menas pessoas na fila.'],'"Anexas" concorda com "declarações". O certo seria "é proibida a entrada", "obrigada" e "menos pessoas".'],
['Complete: "___ dois anos que não se ___ concursos assim; ___-se de mais vagas."',['Faz – realizam – precisa','Fazem – realizam – precisam','Faz – realiza – precisam','Fazem – realiza – precisa','Faz – realizam – precisam'],'"Fazer" (tempo) é impessoal. "Realizam-se concursos" concorda com o sujeito. "Precisa-se de" fica no singular.']]},
{t:'Regência nominal e verbal',r:`
**Verbos campeões de prova**

| Verbo | Sentido | Regência |
|---|---|---|
| Assistir | ver | assistir **a**: assisti **ao** jogo |
| Assistir | ajudar | direto: assistiu **a** vítima (sem crase) |
| Visar | ter por objetivo | visar **a** |
| Visar | mirar ou dar visto | direto |
| Aspirar | desejar | aspirar **a** |
| Aspirar | respirar | direto |
| Obedecer | | obedecer **a** |
| Preferir | | preferir X **a** Y |
| Implicar | acarretar | direto: implica punição |
| Ir, chegar | | **a** (não "em") |
| Lembrar/esquecer | | direto; com pronome, **de** |

**Com pronome relativo, a preposição vai antes:** *o cargo **a que** aspiro*; *a lei **de que** falei*.

> "Prefiro **mais** isto **do que** aquilo" tem dois erros. O certo é *prefiro isto **a** aquilo*.`,
c:[['Regência de "preferir"?','Preferir uma coisa a outra, sem "mais" nem "do que".'],['"Implicar" no sentido de acarretar?','Transitivo direto: a falta implica punição.'],['O filme ___ assisti','a que assisti (ver).']],
q:[
['Assinale a frase em que a regência verbal segue a norma-padrão.',['O candidato aspira ao cargo de soldado.','O candidato aspira o cargo de soldado.','Prefiro estudar do que descansar.','Ele não obedece o regulamento.','Chegamos no quartel às 7h.'],'"Aspirar" no sentido de desejar pede "a". O certo seria "prefiro estudar a descansar", "obedece ao" e "chegamos ao".'],
['Complete: "Esta é a carreira ___ sempre sonhei e ___ me dedico."',['com que – a que','que – que','de que – que','com que – que','que – a que'],'Quem sonha, sonha "com"; quem se dedica, dedica-se "a".'],
['"O descumprimento da ordem implica ___." A forma correta é',['sanção disciplinar','em sanção disciplinar','à sanção disciplinar','com sanção disciplinar','na sanção disciplinar'],'No sentido de acarretar, "implicar" é transitivo direto na norma-padrão.']]},
{t:'Significação das palavras',r:`
| Relação | Significado | Exemplo |
|---|---|---|
| Sinonímia | Sentido próximo | célere e rápido |
| Antonímia | Sentido oposto | ratificar e anular |
| Homonímia | Mesmo som ou grafia | sessão e seção |
| Paronímia | Parecidas, sentidos diferentes | iminente e eminente |
| Polissemia | Uma palavra, vários sentidos | cabo (graduação, fio, parte da faca) |

**Denotação** é o sentido literal. **Conotação** é o figurado.

**Parônimos que confundem**
- **ratificar** (confirmar) e **retificar** (corrigir)
- **iminente** (prestes a ocorrer) e **eminente** (ilustre)
- **flagrante** (evidente, no ato) e **fragrante** (perfumado)
- **mandado** (ordem judicial) e **mandato** (cargo eletivo)
- **infringir** (violar) e **infligir** (aplicar pena)
- **deferir** (conceder) e **diferir** (adiar, ser diferente)
- **descriminar** (tirar o caráter de crime) e **discriminar** (distinguir)

> O policial cumpre **mandado**; o deputado cumpre **mandato**.`,
c:[['Ratificar x retificar','Ratificar: confirmar. Retificar: corrigir.'],['Mandado x mandato','Mandado: ordem judicial. Mandato: representação por tempo certo.'],['Infringir x infligir','Infringir: violar. Infligir: aplicar pena ou castigo.'],['Iminente x eminente','Iminente: prestes a acontecer. Eminente: ilustre.']],
q:[
['Complete: "O policial cumpriu o ___ de prisão contra quem ___ a lei; o perigo era ___."',['mandado – infringiu – iminente','mandato – infringiu – eminente','mandado – infligiu – iminente','mandato – infligiu – iminente','mandado – infringiu – eminente'],'Ordem judicial é "mandado"; violar é "infringir"; prestes a ocorrer é "iminente".'],
['Em "O comandante ratificou a ordem", o verbo significa',['confirmou.','corrigiu.','anulou.','adiou.','divulgou.'],'"Ratificar" é confirmar. "Corrigir" é "retificar".'],
['Há sentido conotativo em:',['A notícia caiu como uma bomba no quartel.','A bomba foi desativada pelo esquadrão.','O soldado ligou a bomba de água.','A perícia examinou os restos da bomba.','A bomba do posto está com defeito.'],'A notícia "caiu como uma bomba" é uso figurado. Nas demais, "bomba" tem sentido literal.']]}
]);

;
D('mat','Matemática','geral',8,[
{t:'Conjuntos numéricos e números complexos',r:`
**N ⊂ Z ⊂ Q ⊂ R ⊂ C**

- **Naturais:** 0, 1, 2... **Inteiros:** incluem os negativos.
- **Racionais:** podem virar fração, inclusive dízimas periódicas (0,333... = 1/3).
- **Irracionais:** decimais infinitas sem período (√2, π).

**Dízima vira fração:** 0,777... = 7/9; 0,2424... = 24/99 = 8/33.

**Complexos:** z = a + bi, com **i² = −1**.

| Ideia | Fórmula |
|---|---|
| Potências de i | repetem de 4 em 4: i, −1, −i, 1 |
| Conjugado | a − bi |
| Módulo | √(a² + b²) |
| Forma trigonométrica | z = ρ(cos θ + i·sen θ) |

**União de conjuntos:** n(A∪B) = n(A) + n(B) − n(A∩B)

> Para iⁿ, divida n por 4 e use o resto: i²³ → resto 3 → −i.`,
c:[['i² = ?','−1'],['Módulo de 3 + 4i','√(9+16) = 5'],['0,555... em fração','5/9'],['n(A∪B) = ?','n(A) + n(B) − n(A∩B)']],
q:[
['Em um grupo de 60 candidatos, 35 estudam Direito, 30 estudam Matemática e 12 estudam as duas matérias. Quantos não estudam nenhuma delas?',['7','5','12','17','23'],'União: 35 + 30 − 12 = 53. Nenhuma: 60 − 53 = 7.'],
['O valor de i²⁶, sendo i a unidade imaginária, é',['−1','1','i','−i','0'],'26 dividido por 4 deixa resto 2, e i² = −1.'],
['O módulo do número complexo z = 6 − 8i é',['10','14','2','−2','100'],'|z| = √(36 + 64) = √100 = 10.']]},
{t:'Sequências, PA e PG',r:`
| | PA (soma r) | PG (multiplica por q) |
|---|---|---|
| Termo geral | aₙ = a₁ + (n − 1)·r | aₙ = a₁ · qⁿ⁻¹ |
| Soma de n termos | Sₙ = (a₁ + aₙ)·n / 2 | Sₙ = a₁(qⁿ − 1)/(q − 1) |
| Termo do meio | média aritmética dos vizinhos | b² = a·c |
| Soma infinita | não existe (r ≠ 0) | a₁/(1 − q), se \\|q\\| < 1 |

**Exemplo:** corrida que começa em 2 km e aumenta 0,5 km por semana. Na 9ª semana: 2 + 8·0,5 = **6 km**.

> São **(n − 1)** passos até o termo n. Usar n no lugar de n − 1 é o erro mais comum.`,
c:[['Termo geral da PA','aₙ = a₁ + (n − 1)r'],['Soma da PA','(a₁ + aₙ)·n/2'],['Soma da PG infinita','a₁/(1 − q), com |q| < 1']],
q:[
['Um candidato faz 10 flexões no primeiro dia e aumenta 3 por dia. Quantas fará no 15º dia?',['52','55','45','49','42'],'a₁₅ = 10 + 14·3 = 52.'],
['A soma dos 20 primeiros números ímpares positivos é',['400','380','420','200','440'],'a₂₀ = 1 + 19·2 = 39. S = (1 + 39)·20/2 = 400. Atalho: n² = 20².'],
['Em uma PG de primeiro termo 3 e razão 2, o 6º termo é',['96','48','192','64','18'],'a₆ = 3·2⁵ = 3·32 = 96.'],
['A soma da PG infinita 8 + 4 + 2 + 1 + ... é',['16','15','14','12','32'],'S = 8/(1 − 1/2) = 16.']]},
{t:'Álgebra, polinômios e equações',r:`
**Produtos notáveis**
- (a + b)² = a² + 2ab + b²
- (a − b)² = a² − 2ab + b²
- (a + b)(a − b) = a² − b²

**Equação do 2º grau:** ax² + bx + c = 0
- Δ = b² − 4ac; x = (−b ± √Δ)/2a
- Δ > 0: duas raízes reais; Δ = 0: uma dupla; Δ < 0: nenhuma real.
- **Soma** = −b/a; **produto** = c/a.

**Polinômios**
- **Teorema do resto:** o resto de P(x) por (x − a) é **P(a)**.
- Se P(a) = 0, então a é raiz e P é divisível por (x − a).
- Grau do produto é a soma dos graus.
- **Girard (3º grau):** soma das raízes = −b/a; produto = −d/a.

**Inequação:** ao multiplicar ou dividir por número negativo, **inverta o sinal**.

> x² − 7x + 12: dois números de soma 7 e produto 12. São 3 e 4, sem usar Bhaskara.`,
c:[['Soma e produto das raízes','−b/a e c/a'],['Resto de P(x) ÷ (x − a)','P(a)'],['(a+b)(a−b)','a² − b²']],
q:[
['A soma e o produto das raízes de 2x² − 10x + 12 = 0 são, respectivamente,',['5 e 6','10 e 12','−5 e 6','5 e 12','−5 e −6'],'Soma = 10/2 = 5. Produto = 12/2 = 6.'],
['O resto da divisão de P(x) = x³ − 2x² + 5 por (x − 2) é',['5','0','−5','13','21'],'P(2) = 8 − 8 + 5 = 5.'],
['O conjunto solução da inequação −3x + 6 > 0, em R, é',['x < 2','x > 2','x < −2','x > −2','x ≥ 2'],'−3x > −6. Ao dividir por −3, o sinal inverte: x < 2.'],
['Se x + 1/x = 5, então x² + 1/x² é igual a',['23','25','27','10','24'],'Elevando ao quadrado: x² + 2 + 1/x² = 25. Logo, 23.']]},
{t:'Funções: 1º e 2º grau, modular, exponencial e logarítmica',r:`
**1º grau:** f(x) = ax + b. Se a > 0 cresce, se a < 0 decresce. Corta o eixo y em b.

**2º grau:** f(x) = ax² + bx + c. Parábola para cima se a > 0.
- Vértice: **xᵥ = −b/2a** e **yᵥ = −Δ/4a**. É o ponto de mínimo (a > 0) ou de máximo (a < 0).

**Modular:** |x| = k (k ≥ 0) dá x = k ou x = −k. |x| < k dá −k < x < k.

**Exponencial:** iguale as bases. 2ˣ = 32 → 2ˣ = 2⁵ → x = 5.

**Logaritmo:** logₐ b = x significa aˣ = b (a > 0, a ≠ 1, b > 0).

| Propriedade | Resultado |
|---|---|
| log(m·n) | log m + log n |
| log(m/n) | log m − log n |
| log(mᵏ) | k·log m |

> "Lucro máximo", "altura máxima", "área máxima": é o **vértice** da parábola.`,
c:[['x do vértice','−b/2a'],['log₂ 8 = ?','3, porque 2³ = 8'],['log(m·n)','log m + log n'],['|x| < 3','−3 < x < 3']],
q:[
['Uma corrida custa R$ 6,00 fixos mais R$ 2,50 por quilômetro. Com R$ 31,00 é possível percorrer, no máximo,',['10 km','12 km','12,4 km','14,8 km','8 km'],'6 + 2,5x = 31 → 2,5x = 25 → x = 10.'],
['A altura de um projétil é h(t) = −5t² + 20t, em metros. A altura máxima atingida é',['20 m','40 m','10 m','15 m','25 m'],'tᵥ = −20/(−10) = 2 s. h(2) = −20 + 40 = 20 m.'],
['A solução de 3ˣ⁺¹ = 81 é',['3','4','2','27','5'],'81 = 3⁴, logo x + 1 = 4 e x = 3.'],
['Sabendo que log 2 = 0,30 e log 3 = 0,48, o valor de log 12 é',['1,08','0,78','1,44','0,144','1,26'],'12 = 2²·3 → 2·0,30 + 0,48 = 1,08.']]},
{t:'Matrizes, determinantes e sistemas lineares',r:`
**Multiplicação:** só existe A(m×n)·B(n×p), e o resultado é m×p. Em geral **A·B ≠ B·A**.

**Determinantes**
- 2×2: ad − bc.
- 3×3: regra de Sarrus.
- Linha nula ou linhas proporcionais: det = 0.
- det(A·B) = det A · det B; **det(k·A) = kⁿ · det A**, com n a ordem.
- A matriz tem inversa se det ≠ 0; det(A⁻¹) = 1/det A.

**Sistemas**

| Tipo | Soluções | Sinal |
|---|---|---|
| Possível e determinado (SPD) | uma | det ≠ 0 |
| Possível e indeterminado (SPI) | infinitas | det = 0 e equações equivalentes |
| Impossível (SI) | nenhuma | det = 0 e contradição |

> O fator kⁿ cai muito: matriz 3×3 com det 2, multiplicada por 2, tem det 2³·2 = **16**.`,
c:[['det(k·A), ordem n','kⁿ · det A'],['Quando A tem inversa?','Quando det A ≠ 0'],['Sistema com det ≠ 0','Possível e determinado: uma solução']],
q:[
['Se A é uma matriz quadrada de ordem 3 com det A = 4, então det(2A) é',['32','8','16','24','64'],'det(2A) = 2³·4 = 32.'],
['Em uma operação há 18 veículos, entre carros e motos, somando 52 rodas. O número de motos é',['10','8','9','12','6'],'c + m = 18 e 4c + 2m = 52. Daí 2c = 16, c = 8 e m = 10.'],
['O sistema x + 2y = 3 e 2x + ky = 5 é impossível quando k é igual a',['4','2','1','−4','0'],'Determinante k − 4 = 0 → k = 4. Aí 2x + 4y seria 6 e também 5: contradição.']]},
{t:'Análise combinatória e binômio de Newton',r:`
**Pergunta-chave: a ordem importa?**

| Técnica | Quando | Fórmula |
|---|---|---|
| Princípio multiplicativo | etapas sucessivas | multiplique as opções |
| Permutação | trocar todos de lugar | n! |
| Com repetição | letras repetidas | n!/(a!·b!) |
| Arranjo | escolhe e **ordem importa** | n!/(n − p)! |
| Combinação | escolhe e **ordem não importa** | n!/(p!(n − p)!) |

- **Comissão, equipe, grupo:** combinação.
- **Senha, pódio, cargos diferentes:** arranjo.

**Binômio:** (x + a)ⁿ tem n + 1 termos. Termo geral: C(n,p)·xⁿ⁻ᵖ·aᵖ. A soma dos coeficientes sai com x = 1.

> "Pelo menos um": calcule o **total menos nenhum**.`,
c:[['Comissão de 3 entre 10: arranjo ou combinação?','Combinação: a ordem não importa.'],['Anagramas de ARARA','5!/(3!·2!) = 10'],['Soma dos coeficientes de (x + 2)³','Faça x = 1: 3³ = 27']],
q:[
['De um grupo de 8 policiais, quantas equipes de 3 podem ser formadas?',['56','336','24','512','112'],'Equipe não tem ordem: C(8,3) = 8·7·6/6 = 56.'],
['Quantos anagramas tem a palavra BAHIA?',['60','120','24','30','20'],'5 letras com o A repetido 2 vezes: 5!/2! = 60.'],
['De 5 homens e 4 mulheres, quantas comissões de 3 pessoas têm pelo menos uma mulher?',['74','84','10','40','64'],'Total C(9,3) = 84. Só homens C(5,3) = 10. 84 − 10 = 74.']]},
{t:'Probabilidade',r:`
**P(A) = casos favoráveis / casos possíveis**, entre 0 e 1.

| Situação | Conta |
|---|---|
| A **ou** B | P(A) + P(B) − P(A e B) |
| A **e** B independentes | P(A)·P(B) |
| Não A | 1 − P(A) |
| Condicional | P(A dado B) = P(A e B)/P(B) |

**Sem reposição**, o total diminui a cada retirada: duas bolas vermelhas entre 3 vermelhas e 2 azuis → 3/5 · 2/4 = 3/10.

> "Dado que", "sabendo que": o total muda. Conte só dentro do grupo informado.`,
c:[['P(A ou B)','P(A) + P(B) − P(A e B)'],['Pelo menos um','1 − P(nenhum)'],['"Sabendo que..." indica','Probabilidade condicional: reduza o espaço amostral']],
q:[
['Uma urna tem 4 bolas brancas e 6 pretas. Retirando duas sem reposição, a probabilidade de ambas serem brancas é',['2/15','4/25','1/5','2/5','3/10'],'4/10 · 3/9 = 12/90 = 2/15.'],
['Lançando dois dados comuns, a probabilidade de a soma ser 7 é',['1/6','1/12','7/36','1/9','5/36'],'São 6 pares com soma 7 em 36 possíveis: 6/36 = 1/6.'],
['Dois alarmes independentes funcionam com probabilidades 0,9 e 0,8. A probabilidade de pelo menos um funcionar é',['0,98','0,72','0,85','0,90','0,95'],'Nenhum funciona: 0,1·0,2 = 0,02. Logo, 1 − 0,02 = 0,98.']]},
{t:'Geometria plana e espacial',r:`
**Áreas planas**

| Figura | Área |
|---|---|
| Triângulo | b·h/2; equilátero: L²√3/4 |
| Trapézio | (B + b)·h/2 |
| Losango | D·d/2 |
| Círculo | πr² (comprimento 2πr) |

**Pitágoras:** a² = b² + c². Ternos prontos: 3-4-5, 5-12-13, 8-15-17.
**Semelhança:** se os lados estão na razão k, as **áreas** estão em **k²** e os **volumes** em **k³**.

**Volumes**

| Sólido | Volume |
|---|---|
| Prisma e cilindro | área da base × altura |
| Pirâmide e cone | área da base × altura ÷ 3 |
| Esfera | 4πr³/3 (área 4πr²) |

**Paralelismo e perpendicularismo:** retas **reversas** não estão no mesmo plano. Uma reta é perpendicular ao plano se for perpendicular a **duas retas concorrentes** dele.

> 1 m³ = 1.000 litros; 1 dm³ = 1 litro.`,
c:[['Área do triângulo equilátero','L²√3/4'],['Volume do cone','πr²h/3'],['Dobrou o lado: e a área?','Quadruplica (k²)'],['1 m³ em litros','1.000 litros']],
q:[
['Um reservatório cilíndrico tem raio de 2 m e altura de 5 m. Usando π = 3,14, sua capacidade é de',['62.800 litros','31.400 litros','6.280 litros','20.000 litros','125.600 litros'],'V = 3,14·4·5 = 62,8 m³ = 62.800 litros.'],
['Uma escada de 13 m está apoiada em um muro, com o pé a 5 m da base. A altura alcançada é',['12 m','8 m','10 m','11 m','14 m'],'Terno 5-12-13: √(169 − 25) = 12.'],
['Se o raio de um círculo aumenta 20%, sua área aumenta',['44%','20%','40%','120%','144%'],'1,2² = 1,44: aumento de 44%.']]},
{t:'Geometria analítica',r:`
| Ideia | Fórmula |
|---|---|
| Distância entre pontos | √[(x₂ − x₁)² + (y₂ − y₁)²] |
| Ponto médio | média das coordenadas |
| Coeficiente angular | m = (y₂ − y₁)/(x₂ − x₁) |
| Reta | y − y₀ = m(x − x₀) |
| Ponto à reta | \\|ax₀ + by₀ + c\\|/√(a² + b²) |
| Circunferência | (x − a)² + (y − b)² = r² |

- Retas **paralelas:** m₁ = m₂.
- Retas **perpendiculares:** m₁·m₂ = −1.

**Da equação para o centro:** (x − 3)² + (y + 2)² = 25 tem centro **(3, −2)** e raio **5**.

> Na circunferência, o centro sai com o **sinal trocado**, e o raio é a **raiz** do segundo membro.`,
c:[['Retas perpendiculares','m₁·m₂ = −1'],['Centro de (x−1)²+(y+4)²=9','(1, −4), raio 3'],['Ponto médio','Média dos x e média dos y']],
q:[
['A distância entre os pontos A(1, 2) e B(7, 10) é',['10','14','8','6','100'],'√(6² + 8²) = √100 = 10.'],
['O centro e o raio da circunferência (x + 2)² + (y − 5)² = 49 são',['(−2, 5) e 7','(2, −5) e 7','(−2, 5) e 49','(2, 5) e 7','(−2, −5) e 49'],'O centro tem sinais trocados e o raio é √49 = 7.'],
['A reta perpendicular a y = 2x + 1 que passa por (0, 3) é',['y = −x/2 + 3','y = 2x + 3','y = −2x + 3','y = x/2 + 3','y = −x/2 − 3'],'m = −1/2, pois 2·(−1/2) = −1, e a reta corta o eixo y em 3.']]},
{t:'Trigonometria',r:`
**No triângulo retângulo:** sen = oposto/hipotenusa; cos = adjacente/hipotenusa; tg = oposto/adjacente.

| | 30° | 45° | 60° |
|---|---|---|---|
| sen | 1/2 | √2/2 | √3/2 |
| cos | √3/2 | √2/2 | 1/2 |
| tg | √3/3 | 1 | √3 |

**Relações**
- sen²x + cos²x = 1; tg x = sen x/cos x
- sen(a + b) = sen a·cos b + sen b·cos a
- cos(a + b) = cos a·cos b − sen a·sen b
- sen 2x = 2·sen x·cos x; cos 2x = cos²x − sen²x

**Triângulo qualquer**
- **Lei dos senos:** a/sen A = b/sen B = c/sen C = 2R
- **Lei dos cossenos:** a² = b² + c² − 2bc·cos A

**Funções:** seno e cosseno têm período 2π e variam de −1 a 1. 180° = π rad.

> Dois lados e o ângulo **entre** eles: lei dos **cossenos**.`,
c:[['sen²x + cos²x','1'],['sen 2x','2·sen x·cos x'],['Lei dos cossenos','a² = b² + c² − 2bc·cos A'],['tg 45°','1']],
q:[
['A 30 m da base de um prédio, vê-se o topo sob ângulo de 30° com a horizontal. Desprezando a altura do observador, o prédio mede',['10√3 m','30√3 m','15 m','15√3 m','60 m'],'tg 30° = h/30 → h = 30·√3/3 = 10√3.'],
['Se sen x = 3/5 e x é agudo, então sen 2x vale',['24/25','6/5','12/25','7/25','18/25'],'cos x = 4/5. sen 2x = 2·3/5·4/5 = 24/25.'],
['Em um triângulo, dois lados medem 5 e 8 e formam ângulo de 60°. O terceiro lado mede',['7','√89','√129','6','9'],'a² = 25 + 64 − 2·5·8·1/2 = 49 → a = 7.']]}
]);

;
D('his','História do Brasil e da Bahia','geral',8,[
{t:'Descobrimento e período pré-colonial (1500 a 1530)',r:`
- **1494, Tratado de Tordesilhas:** divide as terras entre Portugal e Espanha.
- **22 de abril de 1500:** a esquadra de Pedro Álvares Cabral chega ao sul da atual Bahia, na região de Porto Seguro.
- **Pero Vaz de Caminha** escreve a carta que relata a terra ao rei D. Manuel I.

**Período pré-colonial (1500 a 1530)**
- Portugal priorizava o comércio com as Índias.
- A economia girava em torno do **pau-brasil**, extraído com trabalho indígena em troca de objetos: o **escambo**.
- As **feitorias** eram postos de armazenamento no litoral.
- A exploração era **estanco**, ou seja, monopólio da Coroa.
- Franceses contrabandeavam madeira; Portugal reagiu com expedições guarda-costas.

**1530, Martim Afonso de Sousa:** expedição colonizadora. Funda **São Vicente em 1532**.

> Escambo é troca, não salário nem escravidão. A escravização indígena se intensifica depois, com a lavoura.`,
c:[['O que foi o escambo?','Troca de trabalho indígena na extração do pau-brasil por objetos.'],['Primeira vila do Brasil','São Vicente, 1532'],['O que era o estanco?','Monopólio da Coroa sobre um produto.']],
q:[
['No período pré-colonial, a relação de trabalho predominante na extração do pau-brasil foi',['o escambo com os povos indígenas.','a escravidão africana em larga escala.','o trabalho assalariado de colonos.','a parceria com imigrantes europeus.','a servidão nas sesmarias.'],'Os indígenas cortavam e transportavam a madeira em troca de objetos.'],
['O desinteresse inicial de Portugal em colonizar o Brasil entre 1500 e 1530 explica-se, principalmente,',['pela prioridade dada ao comércio com o Oriente.','pela proibição imposta por Tordesilhas.','pela ausência de qualquer produto comercial.','pela ocupação espanhola do litoral.','pela falta de tecnologia naval.'],'O comércio de especiarias com as Índias era muito mais lucrativo naquele momento.']]},
{t:'Brasil Colônia: capitanias, governo-geral e administração',r:`
**Capitanias hereditárias (1534)**
- Faixas de terra entregues a **donatários**, que arcavam com os custos.
- **Carta de Doação:** concede a posse (não a propriedade). **Foral:** direitos e deveres.
- **Sesmarias:** lotes doados para cultivo.
- Prosperaram sobretudo **Pernambuco** e **São Vicente**.
- Dificuldades: falta de recursos, distância, resistência indígena.

**Governo-Geral (1548/1549)**
- **Tomé de Sousa** funda **Salvador em 1549**, primeira capital (até 1763).
- Objetivo: **centralizar** a administração. As capitanias **não acabaram** nesse momento.

| Cargo | Função |
|---|---|
| Ouvidor-mor | Justiça |
| Provedor-mor | Finanças |
| Capitão-mor | Defesa |

**Câmaras municipais:** poder local dos "homens bons", os grandes proprietários.

> Capital: **Salvador (1549–1763) → Rio de Janeiro (1763–1960) → Brasília**.`,
c:[['Capitanias que prosperaram','Pernambuco e São Vicente'],['Fundação de Salvador','1549, com Tomé de Sousa'],['Carta de Doação x Foral','Doação: concede a posse. Foral: direitos e deveres.'],['Quando a capital foi para o Rio?','1763']],
q:[
['A criação do Governo-Geral, em 1548, teve como principal objetivo',['centralizar a administração e apoiar as capitanias.','extinguir de imediato as capitanias hereditárias.','transferir a capital para o Rio de Janeiro.','abrir os portos às nações amigas.','dar autonomia política à colônia.'],'O Governo-Geral coordenava a colônia. As capitanias continuaram a existir até o século XVIII.'],
['No sistema de capitanias hereditárias, o Foral',['definia direitos e deveres dos donatários.','transferia a propriedade plena da terra.','nomeava o governador-geral.','libertava os indígenas escravizados.','criava as câmaras municipais.'],'A Carta de Doação concedia a posse; o Foral fixava direitos, deveres e tributos.'],
['A primeira capital do Brasil e o governador-geral responsável por sua fundação foram, respectivamente,',['Salvador e Tomé de Sousa.','Rio de Janeiro e Mem de Sá.','Olinda e Duarte Coelho.','São Vicente e Martim Afonso de Sousa.','Salvador e Duarte da Costa.'],'Tomé de Sousa fundou Salvador em 1549.']]},
{t:'Economia colonial: açúcar, ouro e pecuária',r:`
| Ciclo | Onde | Características |
|---|---|---|
| Pau-brasil | Litoral | Extrativismo vegetal, escambo |
| Açúcar (séc. XVI–XVII) | Nordeste, com Bahia e Pernambuco | **Plantation:** latifúndio, monocultura, escravidão, exportação |
| Ouro (séc. XVIII) | Minas, Goiás, Mato Grosso | Extrativismo mineral, urbanização, mais controle da Coroa |
| Pecuária | Sertão, vale do São Francisco | Mercado interno, ocupação do interior |
| Drogas do sertão | Amazônia | Missões religiosas |

**Impostos do ouro**
- **Quinto:** 20% do ouro.
- **Casas de Fundição:** transformavam o ouro em barras já tributadas.
- **Derrama:** cobrança forçada dos atrasados.

**Na Bahia:** ouro em Jacobina e Rio de Contas; no século XIX, **diamantes na Chapada Diamantina**. O **fumo do Recôncavo** era usado no tráfico de escravizados.

**Pacto colonial:** a colônia só comerciava com a metrópole.

> A pecuária foi empurrada para o interior: a Carta Régia de 1701 proibiu criar gado a menos de 10 léguas do litoral.`,
c:[['O que é plantation?','Latifúndio, monocultura, mão de obra escravizada e exportação.'],['O que era a derrama?','Cobrança forçada dos impostos atrasados do ouro.'],['Papel da pecuária','Mercado interno e ocupação do sertão.']],
q:[
['A pecuária colonial contribuiu, sobretudo, para',['a ocupação do interior e o abastecimento interno.','a exportação de couro como principal riqueza.','o fim da economia açucareira.','a urbanização de Minas Gerais.','a implantação das feitorias no litoral.'],'O gado seguiu os rios, como o São Francisco, e abasteceu engenhos e minas.'],
['São características do sistema de plantation no Brasil colonial:',['latifúndio, monocultura, trabalho escravo e exportação.','pequena propriedade, policultura e mercado interno.','latifúndio, policultura e trabalho assalariado.','minifúndio, monocultura e trabalho familiar.','terras coletivas, escambo e mercado interno.'],'É o modelo dos engenhos de açúcar do Nordeste.'],
['A "derrama", temida pelos mineradores no século XVIII, consistia',['na cobrança forçada dos impostos atrasados.','na distribuição de lotes de mineração.','na proibição da entrada de escravizados.','na expulsão dos jesuítas.','na liberação do comércio de ouro em pó.'],'A ameaça da derrama foi um dos estopins da Inconfidência Mineira (1789).']]},
{t:'Escravidão e expansão territorial',r:`
**Escravidão africana**
- Durou do século XVI até **1888**. O Brasil foi o último país independente das Américas a aboli-la.
- O tráfico atlântico dava grande lucro à Coroa e aos comerciantes.
- **Resistência:** quilombos, fugas, revoltas, irmandades, religiosidade, sabotagem.
- **Quilombo dos Palmares** (Serra da Barriga, atual Alagoas): **Zumbi** morto em **20 de novembro de 1695**.

**Leis do fim da escravidão**

| Lei | Ano | Conteúdo |
|---|---|---|
| Eusébio de Queirós | 1850 | Proíbe o tráfico |
| Ventre Livre | 1871 | Filhos de escravizadas nascem livres |
| Sexagenários | 1885 | Liberta maiores de 60 anos |
| Áurea | 1888 | Abolição, sem indenizar nem integrar os libertos |

**Expansão territorial**
- **Entradas** (oficiais) e **bandeiras** (particulares): apresamento, sertanismo de contrato e busca de metais.
- **Tratado de Madri (1750):** princípio do ***uti possidetis*** — a terra é de quem a ocupa.

> O 20 de novembro é o **Dia da Consciência Negra**, também previsto na Constituição da Bahia (art. 290).`,
c:[['Ordem das leis abolicionistas','Eusébio (1850), Ventre Livre (1871), Sexagenários (1885), Áurea (1888)'],['Uti possidetis','A terra pertence a quem a ocupa. Tratado de Madri, 1750.'],['Zumbi morreu em','20 de novembro de 1695']],
q:[
['A lei que proibiu o tráfico de africanos escravizados para o Brasil, em 1850, foi a',['Lei Eusébio de Queirós.','Lei do Ventre Livre.','Lei dos Sexagenários.','Lei Áurea.','Lei Saraiva.'],'A sequência é 1850 (tráfico), 1871 (ventre livre), 1885 (sexagenários) e 1888 (abolição).'],
['O Tratado de Madri (1750) redefiniu as fronteiras coloniais com base no princípio',['do uti possidetis.','do pacto colonial.','do padroado.','da livre navegação.','da equidistância de Tordesilhas.'],'Reconhecia a posse de quem efetivamente ocupava a terra, o que favoreceu Portugal.'],
['Sobre a abolição da escravidão no Brasil, é correto afirmar que',['não foi acompanhada de políticas de integração dos libertos.','garantiu terras aos ex-escravizados.','ocorreu antes da independência.','indenizou os trabalhadores libertados.','foi decretada logo após a Proclamação da República.'],'A Lei Áurea só extinguiu a escravidão, sem terra, educação ou indenização. A República veio depois, em 1889.']]},
{t:'Independência do Brasil (1822)',r:`
**Caminho até 1822**
1. **1808:** chegada da família real. Em Salvador, D. João assina a **abertura dos portos às nações amigas**, que encerra o pacto colonial.
2. **1815:** Brasil elevado a **Reino Unido** a Portugal e Algarves.
3. **1820:** Revolução do Porto. As Cortes querem recolonizar o Brasil.
4. **1821:** D. João VI volta a Portugal e deixa **D. Pedro como Príncipe Regente**.
5. **9 de janeiro de 1822, Dia do Fico:** D. Pedro desobedece às Cortes.
6. **Maio de 1822, Cumpra-se:** ordens de Portugal só valem com aval de D. Pedro.
7. **7 de setembro de 1822:** Grito do Ipiranga.

**Reconhecimento**
- **Estados Unidos: 1824**, no contexto da Doutrina Monroe.
- **Portugal: 1825**, com indenização de 2 milhões de libras e mediação inglesa.

**Caráter:** manteve a monarquia, a escravidão e o latifúndio, sem grande participação popular na condução.

> Na Bahia, a guerra continuou: os portugueses só saíram em **2 de julho de 1823**.`,
c:[['Dia do Fico','9 de janeiro de 1822'],['Primeiro país a reconhecer (na cobrança tradicional)','Estados Unidos, 1824'],['Portugal reconheceu quando?','1825, com indenização'],['Onde foi assinada a abertura dos portos?','Em Salvador, 1808']],
q:[
['O "Dia do Fico", em 9 de janeiro de 1822, representou',['a recusa de D. Pedro em cumprir a ordem de voltar a Portugal.','a coroação de D. Pedro como imperador.','a assinatura da abertura dos portos.','o reconhecimento da independência por Portugal.','a dissolução da Assembleia Constituinte.'],'As Cortes exigiam a volta do Príncipe Regente e ele decidiu permanecer.'],
['Portugal reconheceu a independência do Brasil em 1825 mediante',['o pagamento de indenização, com mediação da Inglaterra.','a cessão de parte do território da Bahia.','a abolição imediata da escravidão.','o retorno de D. Pedro a Lisboa.','a adoção do regime republicano.'],'O Brasil pagou 2 milhões de libras, obtidos com empréstimo inglês.'],
['A abertura dos portos, em 1808, teve como efeito direto',['o fim do exclusivo comercial da metrópole.','a independência imediata do Brasil.','a proibição do tráfico de escravizados.','a criação das capitanias hereditárias.','a expulsão dos ingleses do comércio.'],'O pacto colonial obrigava o comércio exclusivo com Portugal. A medida favoreceu a Inglaterra.']]},
{t:'Primeiro Reinado, Regências e Segundo Reinado',r:`
**Primeiro Reinado (1822–1831)**
- **1823:** D. Pedro I dissolve a Constituinte ("Noite da Agonia").
- **Constituição de 1824:** outorgada, voto censitário e **quatro poderes**, com o **Moderador** nas mãos do imperador.
- **1824:** Confederação do Equador (Pernambuco). **1825–1828:** Guerra da Cisplatina.
- **7 de abril de 1831:** abdicação.

**Período Regencial (1831–1840)**
- D. Pedro II era menor. **Ato Adicional de 1834** dá mais autonomia às províncias (assembleias provinciais).
- Revoltas: Cabanagem (PA), Farroupilha (RS), Balaiada (MA), **Malês e Sabinada (BA)**.
- **1840:** Golpe da Maioridade.

**Segundo Reinado (1840–1889)**
- "Parlamentarismo às avessas", café, Lei de Terras (1850), Guerra do Paraguai (1864–1870).
- Queda: questões **abolicionista, militar e religiosa**.

> **Atenção:** o edital de 2022 escreveu "Segundo Reinado (1831-1840)". Esse intervalo é o **Período Regencial**. Estude os dois.`,
c:[['Quarto poder da Constituição de 1824','Poder Moderador, do imperador'],['Período Regencial','1831 a 1840'],['Golpe da Maioridade','1840: antecipa a maioridade de D. Pedro II'],['Ato Adicional','1834: cria assembleias provinciais']],
q:[
['A Constituição de 1824 caracterizou-se',['pela outorga e pelo Poder Moderador.','pela promulgação por assembleia eleita.','pelo voto universal masculino.','pela separação entre Igreja e Estado.','pela adoção da república federativa.'],'Foi imposta por D. Pedro I, com quatro poderes, voto censitário e catolicismo oficial.'],
['O Golpe da Maioridade, em 1840,',['antecipou a coroação de D. Pedro II e encerrou as Regências.','provocou a abdicação de D. Pedro I.','instituiu o Ato Adicional.','proclamou a República.','aboliu o Poder Moderador.'],'D. Pedro II assumiu aos 14 anos, como tentativa de conter as revoltas regenciais.'],
['Pertencem ao Período Regencial as seguintes revoltas:',['Cabanagem, Farroupilha e Sabinada.','Canudos, Contestado e Chibata.','Inconfidência Mineira e Conjuração Baiana.','Confederação do Equador e Cisplatina.','Revolta da Armada e Coluna Prestes.'],'As demais são da República, da Colônia ou do Primeiro Reinado.']]},
{t:'Primeira República (1889 a 1930)',r:`
**República da Espada (1889–1894)**
- **Governo Provisório de Deodoro:** separação Igreja-Estado, casamento civil, crise do **Encilhamento** (Rui Barbosa).
- **Constituição de 1891:** presidencialismo, federalismo, três poderes; voto aberto, masculino, para alfabetizados maiores de 21.
- **Deodoro** renuncia em novembro de 1891, após fechar o Congresso. Assume **Floriano**, o "Marechal de Ferro".
- **Revolta da Armada:** 1891 e 1893–1894.

**República Oligárquica (1894–1930)**
- **Política dos governadores** (Campos Sales): apoio mútuo entre presidente e oligarquias estaduais; a Comissão de Verificação "degolava" opositores.
- **Coronelismo e voto de cabresto:** poder local e voto controlado.
- **Café com leite:** alternância entre São Paulo e Minas.

**Tenentismo**
- 1922: **18 do Forte** de Copacabana. 1924: Revolta em São Paulo.
- **Coluna Prestes (1925–1927):** cerca de 25 mil km pelo interior, sem derrota militar decisiva.
- Pediam voto secreto, moralização e centralização.

> Voto **aberto** é a base do cabresto. O voto secreto só chega em **1932**.`,
c:[['Política dos governadores','Campos Sales: troca de apoio entre presidente e oligarquias estaduais.'],['Coluna Prestes','1925 a 1927, movimento tenentista pelo interior.'],['Voto na Constituição de 1891','Aberto, masculino, alfabetizados maiores de 21']],
q:[
['A "política dos governadores", consolidada por Campos Sales, baseava-se',['no apoio recíproco entre o governo federal e as oligarquias estaduais.','na eleição direta com voto secreto.','no controle militar sobre os estados.','na centralização total do poder na União.','na participação das mulheres nas eleições.'],'O presidente apoiava as oligarquias, que garantiam um Congresso favorável.'],
['A Coluna Prestes (1925–1927)',['percorreu o interior do país criticando as oligarquias.','foi uma revolta de marinheiros contra castigos físicos.','defendia o retorno da monarquia.','resultou na posse imediata de Luís Carlos Prestes.','limitou-se à cidade do Rio de Janeiro.'],'Movimento tenentista contra o governo de Artur Bernardes. A revolta contra castigos foi a da Chibata (1910).'],
['O coronelismo, na Primeira República, sustentava-se em grande parte',['no voto aberto e na dependência econômica dos eleitores.','no voto secreto e na Justiça Eleitoral.','no poder dos sindicatos urbanos.','na estrutura do Exército nacional.','no sufrágio universal.'],'Sem voto secreto, o coronel fiscalizava e controlava o eleitor.']]},
{t:'Revolução de 1930 e Era Vargas (1930 a 1945)',r:`
**Revolução de 1930:** ruptura do café com leite (Washington Luís indica o paulista Júlio Prestes), **Aliança Liberal**, assassinato de João Pessoa e crise de 1929.

| Fase | Marcas |
|---|---|
| Governo Provisório (1930–1934) | Interventores; **Código Eleitoral de 1932** (voto secreto e feminino); Revolução Constitucionalista (SP, 1932) |
| Constitucional (1934–1937) | Constituição de 1934; AIB (integralistas) e ANL; levante comunista de 1935 |
| **Estado Novo (1937–1945)** | Ditadura; Constituição outorgada, a "Polaca"; censura (**DIP**); **CLT (1943)**; CSN; Vale do Rio Doce |

- **Plano Cohen (1937):** falso plano comunista usado como pretexto para o golpe.
- **1942:** o Brasil entra na Segunda Guerra; a **FEB** luta na Itália.
- **1945:** Vargas é deposto. Combater ditaduras fora e manter uma dentro ficou insustentável.

**Trabalhismo:** direitos trabalhistas junto com sindicatos controlados pelo Estado.

> Constituição de **1934: promulgada**. Constituição de **1937: outorgada**.`,
c:[['Plano Cohen','Falso plano comunista usado para justificar o Estado Novo em 1937.'],['DIP','Departamento de Imprensa e Propaganda: censura e propaganda.'],['Voto feminino no Brasil','Código Eleitoral de 1932'],['CLT','1943']],
q:[
['O Estado Novo (1937–1945) caracterizou-se por',['centralização do poder, censura e Constituição outorgada.','eleições diretas regulares e pluripartidarismo.','autonomia ampla dos estados.','parlamentarismo e liberdade de imprensa.','fim da legislação trabalhista.'],'Vargas fechou o Congresso, extinguiu partidos e governou com a "Polaca".'],
['O Código Eleitoral de 1932 inovou ao instituir',['o voto secreto e o voto feminino.','o voto dos analfabetos.','a eleição indireta para presidente.','a reeleição ilimitada.','o voto censitário.'],'Também criou a Justiça Eleitoral. O voto dos analfabetos só veio em 1985.'],
['Contribuiu para a Revolução de 1930',['a ruptura do acordo entre as oligarquias paulista e mineira.','a promulgação da CLT.','a divulgação do Plano Cohen.','a entrada do Brasil na Segunda Guerra.','a criação da Petrobras.'],'Washington Luís apoiou outro paulista e Minas aliou-se ao Rio Grande do Sul e à Paraíba.']]},
{t:'Presidentes do Brasil de 1964 à atualidade',r:`
**Ditadura militar (1964–1985)**

| Presidente | Marca |
|---|---|
| Castelo Branco (1964–67) | AI-1 a AI-4, bipartidarismo (ARENA e MDB) |
| Costa e Silva (1967–69) | **AI-5** (dezembro de 1968) |
| Médici (1969–74) | "Milagre econômico" e auge da repressão |
| Geisel (1974–79) | Abertura "lenta, gradual e segura"; fim do AI-5 |
| Figueiredo (1979–85) | **Anistia (1979)**, pluripartidarismo, Diretas Já |

**Nova República**

| Presidente | Marca |
|---|---|
| Sarney (1985–90) | Plano Cruzado, **Constituição de 1988** |
| Collor (1990–92) | Confisco, abertura econômica, impeachment |
| Itamar Franco (1992–94) | **Plano Real** |
| FHC (1995–2002) | Privatizações, LRF, reeleição |
| Lula (2003–2010) | Bolsa Família, PAC |
| Dilma (2011–2016) | Comissão da Verdade, impeachment |
| Temer (2016–2018) | Teto de gastos, reforma trabalhista |
| Bolsonaro (2019–2022) | Reforma da Previdência, pandemia, autonomia do BC |
| Lula (2023–2026; reeleito em outubro de 2026 para 2027–2030) | Novo arcabouço fiscal, reforma tributária, COP30 em Belém |

> **Tancredo Neves** foi eleito indiretamente em 1985 e morreu sem tomar posse.`,
c:[['AI-5: ano e presidente','1968, Costa e Silva'],['Lei da Anistia','1979, Figueiredo'],['Plano Real: presidente','Itamar Franco (1994)'],['Primeiro presidente eleito pelo voto direto após 1964','Fernando Collor (1989)']],
q:[
['O Ato Institucional nº 5, de 1968,',['permitiu o fechamento do Congresso e suspendeu o habeas corpus para crimes políticos.','restabeleceu as eleições diretas para presidente.','concedeu anistia aos perseguidos políticos.','criou o pluripartidarismo.','convocou a Assembleia Constituinte.'],'Foi o ato mais duro do regime, editado no governo Costa e Silva.'],
['A abertura política "lenta, gradual e segura" foi proposta no governo de',['Ernesto Geisel.','Emílio Médici.','Castelo Branco.','Costa e Silva.','José Sarney.'],'Geisel iniciou a distensão e Figueiredo a concluiu, com anistia e retorno do pluripartidarismo.'],
['O Plano Real foi lançado durante o governo de',['Itamar Franco.','Fernando Collor.','Fernando Henrique Cardoso.','José Sarney.','Luiz Inácio Lula da Silva.'],'Entrou em vigor em 1994. FHC era o ministro da Fazenda, não o presidente.'],
['A Constituição Federal em vigor foi promulgada durante o governo',['Sarney.','Figueiredo.','Collor.','Itamar Franco.','Tancredo Neves.'],'5 de outubro de 1988, a "Constituição Cidadã". Tancredo não chegou a tomar posse.']]},
{t:'História da Bahia e Independência da Bahia',r:`
**Linha do tempo**
- **1501:** a Baía de Todos-os-Santos recebe esse nome.
- **1549:** fundação de Salvador.
- **1624–1625:** invasão holandesa e retomada.
- **1798:** Conjuração Baiana. **1835:** Malês. **1837–38:** Sabinada. **1896–97:** Canudos.

**Independência da Bahia (1822–1823)**
- O general português **Madeira de Melo** controlava Salvador.
- As vilas do **Recôncavo**, com destaque para **Cachoeira** (25 de junho de 1822), aclamam D. Pedro.
- **Batalha de Pirajá (8 de novembro de 1822):** a mais lembrada do conflito.
- **2 de Julho de 1823:** tropas brasileiras entram em Salvador e os portugueses deixam a cidade.

**Personagens**

| Nome | Papel |
|---|---|
| **Maria Quitéria** | Lutou como soldado, disfarçada de homem |
| **Joana Angélica** | Abadessa morta ao defender o Convento da Lapa |
| **Maria Felipa** | Liderança popular em Itaparica |
| Labatut e Lima e Silva | Comandaram o Exército Pacificador |

> Na Bahia houve **guerra** e **participação popular**: negros, indígenas, mulheres e sertanejos. O caboclo e a cabocla simbolizam isso no desfile.`,
c:[['2 de Julho de 1823','Expulsão das tropas portuguesas de Salvador.'],['Joana Angélica','Abadessa morta na defesa do Convento da Lapa, em 1822.'],['Maria Quitéria','Combatente que se alistou com identidade masculina.'],['Batalha de Pirajá','8 de novembro de 1822']],
q:[
['O 2 de Julho, data magna da Bahia, celebra',['a expulsão das tropas portuguesas de Salvador, em 1823.','a fundação de Salvador por Tomé de Sousa.','a vitória sobre os holandeses, em 1625.','a proclamação da República Bahiense.','a abolição da escravidão na província.'],'A guerra na Bahia terminou quase dez meses depois do 7 de setembro.'],
['Sobre as heroínas da Independência da Bahia, assinale a associação correta.',['Maria Quitéria – combatente que se alistou disfarçada de homem.','Joana Angélica – líder popular em Itaparica.','Maria Felipa – abadessa do Convento da Lapa.','Maria Quitéria – abadessa morta por soldados portugueses.','Joana Angélica – comandante do Exército Pacificador.'],'Joana Angélica era a abadessa da Lapa; Maria Felipa liderou a resistência em Itaparica.'],
['Diferentemente do que se costuma afirmar sobre o 7 de setembro, a independência na Bahia',['envolveu guerra e ampla participação popular.','ocorreu sem nenhum confronto armado.','foi decidida apenas por negociação diplomática.','manteve as tropas portuguesas em Salvador até 1831.','teve apoio militar da Holanda.'],'Houve cercos, batalhas e a presença de camadas populares.']]},
{t:'Revoltas baianas: Conjuração, Malês, Sabinada e Canudos',r:`
| Revolta | Quando | Quem | O que queria |
|---|---|---|---|
| **Conjuração Baiana** (Alfaiates, Búzios) | 1798 | Alfaiates, soldados, negros livres, escravizados, parte da elite | República, **fim da escravidão**, igualdade, livre comércio |
| **Revolta dos Malês** | 25/01/1835 | Africanos **muçulmanos** (nagôs e hauçás) | Libertar escravizados, contra a imposição do catolicismo |
| **Sabinada** | 1837–1838 | Camadas médias, militares; líder **Francisco Sabino** | República **provisória**, até a maioridade de D. Pedro II |
| **Canudos** | 1896–1897 | Sertanejos e **Antônio Conselheiro** | Comunidade de Belo Monte, contra a miséria e o abandono |

**Detalhes que caem**
- **Conjuração Baiana:** inspirada na Revolução Francesa e no Haiti. Quatro enforcados: João de Deus, Manuel Faustino, Lucas Dantas e Luís Gonzaga das Virgens.
- **Malês:** muitos sabiam ler e escrever em árabe.
- **Sabinada:** não propunha abolir a escravidão de forma ampla.
- **Canudos:** venceu **três** expedições; caiu na **quarta**. Relatado por **Euclides da Cunha** em *Os Sertões*.

> Conjuração **Baiana** era popular e abolicionista. Inconfidência **Mineira** era de elite e dividida sobre a escravidão.`,
c:[['Malês: quem eram?','Africanos muçulmanos escravizados e libertos, em Salvador, 1835.'],['Sabinada','1837–38: república baiana provisória até a maioridade de D. Pedro II.'],['Canudos: líder e autor do relato','Antônio Conselheiro; Euclides da Cunha, Os Sertões.'],['Outro nome da Conjuração Baiana','Revolta dos Alfaiates ou dos Búzios (1798)']],
q:[
['A Conjuração Baiana (1798) distinguiu-se da Inconfidência Mineira por',['ter base popular e defender o fim da escravidão.','reunir apenas grandes proprietários.','defender a permanência do pacto colonial.','ter obtido a independência da capitania.','propor uma monarquia constitucional.'],'Alfaiates, soldados e negros tiveram papel central e pregavam igualdade racial.'],
['A Revolta dos Malês, ocorrida em Salvador em 1835, foi organizada principalmente por',['africanos muçulmanos, escravizados e libertos.','sertanejos seguidores de um líder religioso.','oficiais descontentes com o recrutamento.','comerciantes portugueses.','indígenas aldeados do Recôncavo.'],'"Malê" designava os africanos de fé islâmica. Muitos eram alfabetizados em árabe.'],
['A Sabinada (1837–1838) tinha como particularidade',['proclamar uma república até a maioridade de D. Pedro II.','defender a volta do domínio português.','lutar pela libertação imediata de todos os escravizados.','propor a anexação da Bahia aos Estados Unidos.','ter ocorrido após a Proclamação da República.'],'A separação era provisória, o que mostra a crítica às Regências, não ao imperador.'],
['Sobre a Guerra de Canudos, é correto afirmar que',['o arraial resistiu a três expedições antes de ser destruído.','ocorreu durante o Segundo Reinado.','foi liderada por Francisco Sabino.','terminou com acordo de paz e anistia.','teve lugar no Recôncavo Baiano.'],'Canudos fica no sertão. O conflito foi de 1896 a 1897, já na República.']]}
]);

;
D('geo','Geografia do Brasil e da Bahia','geral',8,[
{t:'Relevo brasileiro',r:`
O relevo é **antigo, desgastado pela erosão** e de altitudes modestas. O Brasil está no meio da Placa Sul-Americana, sem dobramentos modernos.

| Forma | O que predomina |
|---|---|
| Planalto | Erosão (perde sedimentos) |
| Planície | Sedimentação (ganha sedimentos) |
| Depressão | Erosão, mais baixa que o entorno |

**Classificações**
- **Aroldo de Azevedo:** planaltos e planícies, pela altitude.
- **Aziz Ab'Sáber:** planaltos e planícies, pelos processos de erosão e sedimentação.
- **Jurandyr Ross:** planaltos, planícies e **depressões** (28 unidades), com base no projeto Radambrasil.

**Agentes internos** (tectonismo, vulcanismo) criam o relevo. **Agentes externos** (água, vento, clima, ser humano) modelam.

- Ponto mais alto do Brasil: **Pico da Neblina** (AM), cerca de 2.995 m.
- Ponto mais alto da **Bahia** e do Nordeste: **Pico do Barbado**, cerca de 2.033 m, na Chapada Diamantina.

> Quem incluiu a **depressão** na classificação foi **Ross**.`,
c:[['Quem incluiu depressões na classificação?','Jurandyr Ross'],['Planície: erosão ou sedimentação?','Sedimentação'],['Pico mais alto da Bahia','Pico do Barbado, na Chapada Diamantina']],
q:[
['A classificação do relevo brasileiro que inclui planaltos, planícies e depressões foi proposta por',['Jurandyr Ross.','Aroldo de Azevedo.','Aziz Ab\'Sáber.','Milton Santos.','Josué de Castro.'],'Ross usou os dados do Radambrasil. Os anteriores trabalhavam com planaltos e planícies.'],
['As altitudes modestas do relevo brasileiro explicam-se',['pela antiguidade das estruturas e pelo longo desgaste erosivo.','pela formação recente de dobramentos.','pela proximidade do limite entre placas.','pela intensa atividade vulcânica atual.','pela ausência de agentes externos.'],'O território está no interior da placa e não tem dobramentos modernos, como os Andes.'],
['Nas planícies predomina o processo de',['deposição de sedimentos.','erosão intensa.','vulcanismo.','dobramento.','falhamento.'],'Nas planícies a sedimentação supera a erosão. Nos planaltos ocorre o contrário.']]},
{t:'Urbanização e população',r:`
**Urbanização** é o crescimento da população urbana **maior** que o da rural. No Brasil acelerou a partir de 1950, com a industrialização e o **êxodo rural**. A população urbana passou a rural na década de 1960, registro do Censo de 1970.

| Conceito | Significado |
|---|---|
| Conurbação | Cidades que se juntam fisicamente |
| Metropolização | Concentração nas metrópoles |
| Macrocefalia urbana | Crescimento exagerado sem infraestrutura |
| Segregação socioespacial | Separação por renda no espaço |
| Gentrificação | Valorização que expulsa moradores antigos |
| Movimento pendular | Ida e volta diária para trabalho ou estudo |

**Problemas:** déficit habitacional, ocupação de encostas, saneamento, mobilidade, violência.

**População (Censo 2022)**
- Brasil: cerca de **203 milhões**, com **87%** em área urbana.
- **Pardos** passaram a ser o maior grupo: 45,3%.
- Menos filhos e mais idosos: a base da pirâmide **estreita** e o topo alarga.
- Bahia: cerca de **14,1 milhões**, 4º estado mais populoso.

> Bônus demográfico: fase em que há mais gente em idade de trabalhar do que dependentes.`,
c:[['Conurbação','Junção física de cidades vizinhas'],['Gentrificação','Valorização de área que expulsa a população de menor renda'],['População do Brasil no Censo 2022','Cerca de 203 milhões'],['Movimento pendular','Deslocamento diário entre casa e trabalho ou estudo']],
q:[
['A junção física de duas ou mais cidades vizinhas em razão de seu crescimento chama-se',['conurbação.','gentrificação.','êxodo rural.','movimento pendular.','verticalização.'],'É o que ocorre em regiões metropolitanas, como entre Salvador e Lauro de Freitas.'],
['A queda da fecundidade e o aumento da expectativa de vida no Brasil têm como consequência',['o envelhecimento da população.','o alargamento da base da pirâmide etária.','a redução da proporção de idosos.','a aceleração do crescimento vegetativo.','o fim da demanda por previdência.'],'Nascem menos crianças e vive-se mais: base estreita e topo largo.'],
['A renovação de um bairro que eleva os preços e provoca a saída de moradores de menor renda denomina-se',['gentrificação.','conurbação.','favelização.','metropolização.','desconcentração industrial.'],'É a troca do perfil social de uma área pela valorização imobiliária.']]},
{t:'Fontes de energia',r:`
**Matriz energética** é tudo (transporte, indústria, eletricidade). **Matriz elétrica** é só a eletricidade.

- A matriz **energética** brasileira é cerca de **metade renovável**, bem acima da média mundial.
- A matriz **elétrica** é quase toda renovável: cerca de **87%** em 2025, segundo o Balanço Energético Nacional 2026.

| Fonte | Vantagens | Problemas |
|---|---|---|
| Hidráulica | Renovável, principal da matriz elétrica | Alaga áreas, desloca pessoas, depende de chuva |
| Eólica | Limpa, forte no **Nordeste** | Intermitente, ruído, impacto em aves e comunidades |
| Solar | Limpa, modular | Intermitente, descarte de painéis |
| Biomassa | Usa bagaço de cana, lenha, biogás | Queima, uso da terra |
| Marés (maremotriz) | Previsível | Cara, poucos locais; ainda sem peso no Brasil |

**Bahia:** entre os líderes nacionais em **eólica e solar**, com parques no semiárido (Caetité, Guanambi, Sento Sé, Bom Jesus da Lapa). Hidrelétricas de **Sobradinho** e **Paulo Afonso** no São Francisco.

> Não renováveis: petróleo, gás natural, carvão mineral e **nuclear** (urânio, extraído em Caetité).`,
c:[['Matriz energética x elétrica','Energética: toda a energia. Elétrica: só a eletricidade.'],['Principal fonte da matriz elétrica','Hidráulica'],['Energia nuclear é renovável?','Não, usa urânio.'],['Município baiano com mina de urânio','Caetité']],
q:[
['Sobre a matriz elétrica brasileira, é correto afirmar que',['a fonte hidráulica tem a maior participação.','o carvão mineral é a principal fonte.','as fontes não renováveis são maioria.','a energia das marés responde por grande parcela.','a energia nuclear supera a hidráulica.'],'As renováveis respondem por quase 90% da eletricidade, com a hidráulica à frente.'],
['O Nordeste destaca-se na geração eólica principalmente',['pela constância e velocidade dos ventos.','pela abundância de carvão mineral.','pelo grande volume de chuvas.','pela presença de vulcões ativos.','pelo relevo de dobramentos modernos.'],'Ventos regulares, sobretudo no litoral setentrional e no interior da Bahia, dão alta produtividade.'],
['A energia obtida do bagaço da cana-de-açúcar é classificada como',['biomassa.','geotérmica.','fóssil.','maremotriz.','nuclear.'],'É matéria orgânica, renovável, usada em usinas do próprio setor sucroenergético.']]},
{t:'Problemas ambientais',r:`
| Problema | O que é | Onde aparece |
|---|---|---|
| Desmatamento | Retirada da cobertura vegetal | Amazônia, Cerrado (Matopiba), Mata Atlântica |
| Desertificação | Degradação em áreas secas | Semiárido, como o entorno de Juazeiro (BA) |
| Arenização | Areais em clima úmido | Sudoeste gaúcho |
| Assoreamento | Acúmulo de sedimentos no rio | Rio São Francisco |
| Voçoroca | Erosão profunda | Áreas sem vegetação |
| Eutrofização | Excesso de nutrientes na água | Lagoas e represas com esgoto |
| Ilha de calor | Cidade mais quente que o entorno | Grandes centros |
| Inversão térmica | Ar frio preso embaixo, retém poluentes | Inverno nas metrópoles |
| Chuva ácida | Óxidos de enxofre e nitrogênio | Áreas industriais |

**Matopiba:** Maranhão, Tocantins, Piauí e **Bahia** (oeste), fronteira da soja no Cerrado.

**Desastres da mineração:** Mariana (2015) e Brumadinho (2019), ambos em MG.

> **Desertificação** ocorre em clima seco. **Arenização** ocorre em clima úmido.`,
c:[['Matopiba','MA, TO, PI e BA: fronteira agrícola no Cerrado'],['Desertificação x arenização','Clima seco x clima úmido'],['Assoreamento','Acúmulo de sedimentos no leito do rio'],['Inversão térmica','Ar frio fica preso perto do solo e retém poluentes']],
q:[
['O Matopiba, área de expansão da soja, abrange porções dos estados',['Maranhão, Tocantins, Piauí e Bahia.','Mato Grosso, Pará, Pernambuco e Bahia.','Maranhão, Tocantins, Paraíba e Bahia.','Minas Gerais, Tocantins, Piauí e Bahia.','Mato Grosso, Tocantins, Piauí e Alagoas.'],'A sigla junta MA, TO, PI e BA. Na Bahia, fica no oeste.'],
['A retirada da mata ciliar favorece diretamente',['o assoreamento dos rios.','a inversão térmica.','a chuva ácida.','a redução da erosão.','a formação de ilhas de calor no campo.'],'Sem a vegetação das margens, o solo é carregado para o leito.'],
['A inversão térmica agrava a poluição urbana porque',['impede a dispersão dos poluentes na atmosfera.','aumenta a velocidade dos ventos.','provoca chuvas intensas.','eleva a temperatura junto ao solo.','destrói a camada de ozônio.'],'O ar frio, mais denso, fica embaixo de uma camada quente e não sobe.']]},
{t:'Clima e mudanças climáticas',r:`
**Tempo** é momentâneo. **Clima** é o padrão de cerca de 30 anos.

**Elementos:** temperatura, umidade, pressão, ventos, chuva.

| Fator | Efeito |
|---|---|
| Latitude | Quanto mais longe do Equador, mais frio |
| Altitude | Quanto mais alto, mais frio e **menor a pressão** |
| Maritimidade | Menor amplitude térmica |
| Continentalidade | Maior amplitude térmica |
| Massas de ar, correntes, relevo, vegetação | Alteram umidade e temperatura |

**Pressão:** o vento vai da **alta** para a **baixa** pressão.

**Climas do Brasil:** equatorial, tropical, tropical de altitude, tropical litorâneo, **semiárido** e subtropical.

**Tipos de chuva:** convectiva (calor), frontal (encontro de massas) e **orográfica** (relevo).

**Mudanças climáticas**
- O efeito estufa é **natural**; o problema é a **intensificação** (CO₂, metano).
- **El Niño:** Pacífico mais quente; tende a **seca no Norte e Nordeste** e chuva no Sul. **La Niña:** o oposto, em geral.
- **Acordo de Paris (2015):** limitar o aquecimento a bem menos de 2 °C, com esforços por 1,5 °C.

> No Brasil, a maior fonte de emissões costuma ser a **mudança do uso da terra**, ou seja, o desmatamento.`,
c:[['Vento: de onde para onde?','Da alta para a baixa pressão'],['El Niño no Nordeste','Tende a causar seca'],['Meta do Acordo de Paris','Bem abaixo de 2 °C, com esforços por 1,5 °C'],['Chuva orográfica','Causada pelo relevo']],
q:[
['Em relação à altitude, é correto afirmar que, quanto maior ela for,',['menores tendem a ser a temperatura e a pressão atmosférica.','maiores tendem a ser a temperatura e a pressão.','menor a temperatura e maior a pressão.','maior a temperatura e menor a pressão.','não há alteração da pressão.'],'O ar fica mais rarefeito em altitude, retém menos calor e pesa menos.'],
['Cidades do interior do continente costumam ter maior amplitude térmica que as litorâneas devido',['à continentalidade.','à maritimidade.','à baixa latitude.','às correntes marítimas.','ao efeito estufa.'],'A água esquenta e esfria devagar. Longe do mar, a variação de temperatura é maior.'],
['O fenômeno El Niño tende a provocar no Nordeste brasileiro',['redução das chuvas.','aumento generalizado das chuvas.','queda de neve.','formação de geadas.','ventos polares constantes.'],'O aquecimento anormal do Pacífico altera a circulação e inibe as chuvas na região.']]},
{t:'Geografia da Bahia',r:`
**Dados gerais**
- **417 municípios**, o maior número do Nordeste; área de cerca de **565 mil km²**, a maior da região.
- Capital: **Salvador**. Faz divisa com **8 estados**: SE, AL, PE, PI, TO, GO, MG e ES.
- Tem o **maior litoral** entre os estados brasileiros.

**Aspectos físicos**
- **Biomas:** Mata Atlântica (litoral), **Caatinga** (semiárido, o maior trecho) e Cerrado (oeste).
- **Climas:** tropical úmido no litoral, semiárido no interior, tropical no oeste.
- **Relevo:** planície litorânea, depressão sertaneja, **Chapada Diamantina**, planalto ocidental.
- **Rios:** **São Francisco**, Paraguaçu, Contas, Jequitinhonha, Itapicuru.

**Economia**

| Área | Destaque |
|---|---|
| Região Metropolitana | Polo Industrial de **Camaçari**, refino em São Francisco do Conde |
| Oeste (Barreiras, Luís Eduardo Magalhães) | Soja, algodão, milho |
| Juazeiro | Fruticultura **irrigada** |
| Sul (Ilhéus, Itabuna) | **Cacau**, abalado pela vassoura-de-bruxa |
| Extremo sul | Celulose, turismo |
| Feira de Santana | Comércio e entroncamento rodoviário |

**Cultura:** forte matriz africana, com candomblé, capoeira, samba de roda do Recôncavo. A maioria da população se declara parda ou preta.

> Caatinga é o bioma **exclusivamente brasileiro**.`,
c:[['Quantos municípios tem a Bahia?','417'],['Praga do cacau','Vassoura-de-bruxa'],['Bioma do oeste baiano','Cerrado'],['Polo de fruticultura irrigada','Juazeiro, no vale do São Francisco'],['Com quantos estados a Bahia faz divisa?','Oito']],
q:[
['A crise da lavoura cacaueira no sul da Bahia, a partir do fim dos anos 1980, está associada',['à vassoura-de-bruxa.','à ferrugem do café.','ao bicudo do algodoeiro.','à expansão da soja irrigada.','ao fechamento do porto de Salvador.'],'O fungo devastou os cacauais e somou-se à queda dos preços.'],
['O oeste da Bahia, em torno de Barreiras e Luís Eduardo Magalhães, destaca-se',['pelo agronegócio de grãos e algodão no Cerrado.','pela produção de cacau na Mata Atlântica.','pela petroquímica.','pela pesca oceânica.','pela extração de petróleo em alto-mar.'],'A área integra o Matopiba.'],
['O bioma predominante em extensão no território baiano é',['a Caatinga.','a Mata Atlântica.','o Cerrado.','o Pantanal.','os Pampas.'],'A Caatinga ocupa o amplo semiárido. Cerrado no oeste e Mata Atlântica no litoral completam o quadro.'],
['O desenvolvimento da fruticultura em Juazeiro deve-se principalmente',['à irrigação com águas do rio São Francisco.','ao clima subtropical.','às chuvas abundantes e regulares.','ao solo de terra roxa.','à proximidade do litoral.'],'O calor e a insolação do semiárido, somados à irrigação, permitem mais de uma safra por ano.']]}
]);

;
D('atu','Atualidades','geral',8,[
{t:'Globalização',r:`
**Globalização** é a intensificação dos fluxos de **mercadorias, capitais, informações e pessoas**, apoiada em transportes e tecnologia.

| Dimensão | Efeitos |
|---|---|
| Econômica | Multinacionais, cadeias globais de produção, blocos, dependência entre mercados |
| Social | Desigualdade, precarização, migrações |
| Política | Organismos internacionais, debate sobre soberania |
| Cultural | Troca cultural, mas também **padronização** e consumo |

**Conceitos**
- **Neoliberalismo:** menos Estado, privatizações, abertura comercial.
- **Divisão Internacional do Trabalho:** países ricos concentram tecnologia; periféricos, matérias-primas e montagem.
- **Blocos:** Mercosul, União Europeia, USMCA. **BRICS** é grupo de cooperação, não bloco econômico.
- **Glocalização:** o global adaptado ao local.

**Milton Santos**, geógrafo **baiano** de Brotas de Macaúbas, descreve três globalizações: como **fábula** (o que nos dizem), como **perversidade** (como é) e como **possibilidade** (outra globalização).

> A globalização **integra, mas não iguala**. Alternativa que diz que ela "eliminou as desigualdades" está errada.`,
c:[['As três globalizações de Milton Santos','Fábula, perversidade e possibilidade'],['BRICS é bloco econômico?','Não, é grupo de cooperação entre países.'],['Glocalização','Adaptação do global às características locais']],
q:[
['Para Milton Santos, a globalização como "perversidade" refere-se',['aos seus efeitos reais, como desemprego, pobreza e exclusão.','à imagem de um mundo sem fronteiras difundida pela mídia.','a um futuro mais humano construído de baixo para cima.','ao fim definitivo dos Estados nacionais.','à igualdade de acesso às tecnologias.'],'A fábula é o discurso; a perversidade, a realidade; a possibilidade, o projeto de outra globalização.'],
['Uma consequência cultural frequentemente associada à globalização é',['a tendência à padronização de hábitos de consumo.','o isolamento completo das culturas locais.','o desaparecimento imediato de todas as línguas nacionais.','a proibição de intercâmbios culturais.','a redução do alcance da indústria do entretenimento.'],'Há padronização, mas também reafirmação das identidades locais.'],
['A fragmentação da produção em diferentes países pelas empresas multinacionais busca, sobretudo,',['reduzir custos e aproveitar vantagens locais.','fortalecer sindicatos nacionais.','eliminar o comércio exterior.','igualar salários entre os países.','evitar o uso de novas tecnologias.'],'Mão de obra, impostos e logística orientam a escolha dos locais.'],
['O Mercosul e o BRICS diferenciam-se porque',['o primeiro é bloco de integração regional e o segundo, um agrupamento de cooperação.','ambos são uniões monetárias.','o segundo tem moeda única em circulação.','o primeiro reúne apenas países europeus.','o Brasil participa apenas do BRICS.'],'O Mercosul tem união aduaneira, ainda imperfeita. O BRICS articula países emergentes sem tarifa comum.']]},
{t:'Multiculturalidade, pluralidade e diversidade cultural',r:`
| Conceito | Ideia central |
|---|---|
| Diversidade cultural | Existem muitos modos de viver |
| Multiculturalismo | Culturas convivem no mesmo espaço, com reconhecimento de direitos |
| Interculturalidade | As culturas **dialogam** e se influenciam |
| Etnocentrismo | Julgar o outro pela própria cultura |
| Relativismo cultural | Entender cada cultura em seu contexto |
| Aculturação | Mudança pelo contato, muitas vezes imposta |
| Sincretismo | Fusão de elementos, comum na religiosidade |
| Xenofobia | Aversão ao estrangeiro |

**No Brasil**
- Matrizes indígena, africana e europeia, mais imigrações.
- **Mito da democracia racial:** ideia de convivência sem racismo, contestada pelos dados de desigualdade.
- **Lei 10.639/2003:** ensino de história e cultura afro-brasileira. **Lei 11.645/2008:** inclui a indígena.
- **CF, arts. 215 e 216:** o Estado protege as manifestações populares, indígenas e afro-brasileiras, e o patrimônio material e imaterial.
- Patrimônio imaterial ligado à Bahia: roda de capoeira, samba de roda do Recôncavo, ofício das baianas de acarajé.

> **Racismo estrutural** está nas instituições e práticas sociais, não só em atos individuais.`,
c:[['Etnocentrismo','Julgar outras culturas pelos valores da própria'],['Lei 10.639/2003','Ensino de história e cultura afro-brasileira nas escolas'],['Sincretismo','Fusão de elementos culturais ou religiosos diferentes'],['Racismo estrutural','Reproduzido pelas instituições e práticas da sociedade']],
q:[
['Avaliar costumes de outro povo tomando os próprios valores como superiores caracteriza',['etnocentrismo.','relativismo cultural.','interculturalidade.','sincretismo.','pluralismo.'],'O relativismo faz o contrário: busca compreender a prática no contexto de quem a vive.'],
['A Lei nº 10.639/2003 tornou obrigatório, na educação básica,',['o ensino de história e cultura afro-brasileira.','o ensino religioso confessional.','o uso de uniforme em todas as escolas.','o ensino exclusivo em língua portuguesa para indígenas.','a separação de turmas por origem étnica.'],'Em 2008, a Lei nº 11.645 incluiu a temática indígena.'],
['A expressão "mito da democracia racial" critica a ideia de que',['no Brasil as raças convivem sem desigualdade nem racismo.','a miscigenação ocorreu no país.','a população negra contribuiu para a cultura nacional.','existem leis contra o racismo.','há diversidade religiosa no Brasil.'],'Os indicadores de renda, educação e violência mostram desigualdade racial persistente.'],
['O ofício das baianas de acarajé é reconhecido como patrimônio cultural',['imaterial.','natural.','material edificado.','arqueológico.','paisagístico.'],'Saberes, ofícios, celebrações e formas de expressão são bens imateriais, registrados pelo Iphan.']]},
{t:'Tecnologias de informação e comunicação',r:`
**TICs** são os recursos para produzir, guardar e transmitir informação.

| Conceito | Significado |
|---|---|
| Exclusão digital | Falta de acesso ou de habilidade para usar |
| Algoritmo | Regras que decidem o que você vê |
| Bolha de filtro | Só chega o que confirma suas ideias |
| Desinformação | Conteúdo falso espalhado com intenção |
| Deepfake | Áudio ou vídeo falso feito com IA |
| Big data | Análise de grandes volumes de dados |
| Uberização | Trabalho por aplicativo, sem vínculo formal |
| Internet das coisas | Objetos conectados |

**Leis importantes**
- **Marco Civil da Internet (Lei 12.965/2014):** princípios, direitos e deveres; **neutralidade de rede**.
- **LGPD (Lei 13.709/2018):** proteção de dados pessoais; dado **sensível** inclui raça, religião, saúde e biometria.
- **Lei 15.100/2025:** restringe celular nas escolas da educação básica.
- **Lei 15.211/2025 (ECA Digital):** proteção de crianças e adolescentes no ambiente digital.

**Segurança pública:** câmeras, reconhecimento facial (a Bahia usa em larga escala), com debate sobre **privacidade e viés racial**.

> Neutralidade de rede: o provedor deve tratar todos os dados **igualmente**, sem favorecer sites.`,
c:[['Neutralidade de rede','Tratamento igual de todos os pacotes de dados (Marco Civil)'],['LGPD: exemplo de dado sensível','Origem racial, religião, saúde, biometria'],['Deepfake','Mídia sintética que simula pessoa real'],['Bolha de filtro','O algoritmo mostra só o que confirma suas preferências']],
q:[
['O princípio da neutralidade de rede, previsto no Marco Civil da Internet, determina',['o tratamento igualitário dos pacotes de dados.','o anonimato absoluto dos usuários.','o acesso gratuito a todos os conteúdos.','a proibição de publicidade digital.','a censura prévia de publicações.'],'O provedor não pode privilegiar ou degradar o tráfego conforme conteúdo, origem ou serviço, salvo exceções legais.'],
['Segundo a LGPD, é considerado dado pessoal sensível',['a convicção religiosa.','o número do CEP.','o nome do titular.','o endereço de e-mail.','a placa do veículo.'],'São sensíveis, entre outros, origem racial, religião, opinião política, saúde, vida sexual, dados genéticos e biométricos.'],
['O uso de reconhecimento facial na segurança pública é alvo de críticas principalmente devido',['ao risco de erros e vieses, inclusive raciais, e à privacidade.','à impossibilidade técnica de uso em cidades.','à proibição constitucional do uso de câmeras.','à falta de qualquer utilidade investigativa.','ao baixo volume de dados coletados.'],'Estudos apontam mais falsos positivos em pessoas negras, além de dúvidas sobre a proteção dos dados.'],
['A chamada "uberização" do trabalho refere-se',['à prestação de serviços por plataformas digitais, sem vínculo formal.','à ampliação da estabilidade no emprego.','ao retorno do trabalho artesanal.','ao fim do setor de serviços.','à estatização dos transportes.'],'Há flexibilidade, mas também transferência de riscos e custos ao trabalhador.'],
['Os algoritmos das redes sociais podem favorecer a polarização porque',['priorizam conteúdos alinhados às preferências do usuário.','exibem todos os conteúdos em ordem alfabética.','bloqueiam qualquer tema político.','impedem o compartilhamento de notícias.','garantem a checagem prévia de cada postagem.'],'É o efeito de bolha: o usuário vê menos opiniões diferentes das suas.']]}
]);

;
D('inf','Informática','geral',8,[
{t:'Editores de texto: Word e Writer',r:`
| Ação | Word (português) | Writer |
|---|---|---|
| Salvar | Ctrl + B | Ctrl + S |
| Negrito | Ctrl + N | Ctrl + B |
| Itálico / Sublinhado | Ctrl + I / Ctrl + S | Ctrl + I / Ctrl + U |
| Abrir | Ctrl + A | Ctrl + O |
| Novo | Ctrl + O | Ctrl + N |
| Selecionar tudo | **Ctrl + T** | **Ctrl + A** |
| Localizar | Ctrl + L | Ctrl + F |
| Imprimir | Ctrl + P | Ctrl + P |
| Quebra de página | Ctrl + Enter | Ctrl + Enter |

**Extensões:** Word .docx (modelo .dotx, com macro .docm); Writer .odt. Os dois exportam **PDF**.

**Recursos do Word**
- **Controlar Alterações** e comentários: guia **Revisão**.
- **Mala Direta:** guia **Correspondências**.
- Margens, orientação, colunas e quebras: guia **Layout**.
- Cabeçalho, tabela, imagem: guia **Inserir**.
- **Quebra de seção:** permite formatos diferentes no mesmo arquivo, como uma página em paisagem.

**Seleção com mouse no Word:** 2 cliques, palavra; 3 cliques, parágrafo.

> No Word em português os atalhos seguem o **português**: N de Negrito, T de Tudo, B de "salvar Básico".`,
c:[['Selecionar tudo no Word PT','Ctrl + T'],['Extensão do Writer','.odt'],['3 cliques no texto (Word)','Seleciona o parágrafo'],['Mala direta fica em','Correspondências']],
q:[
['No Microsoft Word em português, o atalho para selecionar todo o texto é',['Ctrl + T','Ctrl + A','Ctrl + S','Ctrl + E','Ctrl + L'],'Ctrl + A abre arquivo no Word em português. No Writer, Ctrl + A seleciona tudo.'],
['Para que apenas uma página de um documento do Word fique em orientação paisagem, deve-se usar',['quebras de seção.','quebras de coluna.','marcadores.','mala direta.','controle de alterações.'],'Cada seção pode ter orientação, margens e cabeçalhos próprios.'],
['O formato padrão de arquivo do LibreOffice Writer é',['.odt','.docx','.ods','.odp','.txt'],'.ods é do Calc e .odp, do Impress.'],
['Os recursos "Controlar Alterações" e "Novo Comentário" ficam, no Word, na guia',['Revisão.','Layout.','Correspondências.','Referências.','Exibir.'],'A guia Revisão reúne ortografia, comentários e controle de alterações.']]},
{t:'Planilhas: Excel e Calc',r:`
**Fórmulas começam com =**

| Função | Faz |
|---|---|
| =SOMA(A1:A5) | Soma de A1 **até** A5 |
| =SOMA(A1;A5) | Soma **só** A1 **e** A5 |
| =MÉDIA(...) | Média aritmética |
| =MÁXIMO / =MÍNIMO | Maior e menor valor |
| =MAIOR(B1:B9;2) | Segundo maior valor |
| =CONT.NÚM | Conta células com número |
| =CONT.VALORES | Conta células não vazias |
| =CONT.SE(int;crit) | Conta as que atendem ao critério |
| =SOMASE(int;crit;soma) | Soma com critério |
| =SE(teste;V;F) | Decide entre dois resultados |
| =PROCV(valor;tabela;col;0) | Busca na vertical |

**Referências**
- **A1** relativa: muda ao copiar.
- **$A$1** absoluta: não muda.
- **A$1** ou **$A1** mista: trava linha ou coluna.

**Ordem das contas:** parênteses, porcentagem, potência (^), * e /, + e −.

**Erros:** #DIV/0! (divisão por zero), #N/D (não encontrou), #NOME? (função escrita errada), #REF! (referência apagada), #VALOR! (tipo errado).

**Extensões:** Excel .xlsx; Calc .ods.

> Dois-pontos é "**até**"; ponto e vírgula é "**e**".`,
c:[['$A$1','Referência absoluta: não muda ao copiar'],['#DIV/0!','Divisão por zero'],['Dois-pontos x ponto e vírgula','"Até" x "e"'],['CONT.VALORES','Conta células não vazias']],
q:[
['No Excel, com A1=10, A2=20 e A3=30, a fórmula =SOMA(A1;A3) retorna',['40','60','30','50','20'],'O ponto e vírgula soma apenas A1 e A3. Com dois-pontos, o resultado seria 60.'],
['A célula C1 contém =A1*$B$1. Copiada para C2, a fórmula passa a ser',['=A2*$B$1','=A1*$B$1','=A2*$B$2','=B2*$B$1','=A1*$B$2'],'A1 é relativa e avança uma linha; $B$1 é absoluta e permanece.'],
['Com B2 = 7, a fórmula =SE(B2>=6;"Apto";"Inapto") retorna',['Apto','Inapto','VERDADEIRO','7','#VALOR!'],'O teste 7 ≥ 6 é verdadeiro, então vale o segundo argumento.'],
['No Excel, o resultado de =2+3*2^2 é',['14','20','100','38','16'],'Potência primeiro: 2² = 4. Depois 3·4 = 12. Por fim, 2 + 12 = 14.']]},
{t:'Apresentações: PowerPoint e Impress',r:`
| Ação | Tecla |
|---|---|
| Iniciar do começo | **F5** |
| Iniciar do slide atual | **Shift + F5** |
| Sair | Esc |
| Tela preta durante a exibição | E ou ponto (no PowerPoint em português) |
| Novo slide | Ctrl + M |

**Transição x animação**
- **Transição:** efeito na passagem **entre slides**.
- **Animação:** efeito nos **objetos** dentro do slide.

**Slide mestre:** define fontes, cores e logotipo para todos os slides. Fica na guia **Exibir**.

**Modos de exibição:** normal, classificação de slides, anotações, leitura, apresentador.

**Extensões:** .pptx (apresentação), **.ppsx** (abre direto em exibição), .potx (modelo); Impress .odp.

> Precisa do mesmo logotipo em todos os slides? **Slide mestre**.`,
c:[['F5 x Shift + F5','Do início x do slide atual'],['Transição x animação','Entre slides x nos objetos do slide'],['Extensão do Impress','.odp']],
q:[
['No PowerPoint, para iniciar a apresentação a partir do slide atual, usa-se',['Shift + F5','F5','Ctrl + F5','Alt + F4','Esc'],'F5 inicia do primeiro slide.'],
['Para aplicar o mesmo logotipo a todos os slides de uma vez, o recurso indicado é',['o slide mestre.','a transição.','a animação.','o modo de leitura.','a mala direta.'],'As alterações no slide mestre refletem nos slides baseados nele.'],
['No PowerPoint, o efeito aplicado à passagem de um slide para outro é',['a transição.','a animação.','o tema.','o layout.','o marcador.'],'Animação atua nos objetos de um mesmo slide.']]},
{t:'Sistemas operacionais: Windows e Linux',r:`
| Atalho (Windows) | Função |
|---|---|
| Win + E | Explorador de Arquivos |
| Win + L | Bloquear a tela |
| Win + D | Mostrar a área de trabalho |
| Win + I | Configurações (Windows 10) |
| Win + Shift + S | Capturar parte da tela |
| Alt + Tab | Alternar janelas |
| Alt + F4 | Fechar janela |
| Ctrl + Shift + Esc | Gerenciador de Tarefas |
| F2 | Renomear |
| **Shift + Del** | Excluir **sem** passar pela Lixeira |

**Linux**
- **Software livre**, código aberto; diferencia **maiúsculas de minúsculas**.
- Distribuições: Ubuntu, Debian, Fedora, Mint. Interfaces: GNOME, KDE.
- **root** é o superusuário. Pastas: /home (usuários), /etc (configuração), /bin (programas).

| Comando | Função |
|---|---|
| ls | lista |
| cd | muda de pasta |
| pwd | mostra a pasta atual |
| mkdir | cria pasta |
| rm | remove |
| cp / mv | copia / move ou renomeia |
| chmod | altera permissões |

> No Linux, "Prova.txt" e "prova.txt" são arquivos **diferentes**. No Windows, são o mesmo nome.`,
c:[['Win + L','Bloqueia o computador'],['Shift + Del','Exclui sem passar pela Lixeira'],['Comando para listar no Linux','ls'],['Superusuário do Linux','root']],
q:[
['No Windows 10, o atalho que bloqueia rapidamente o computador é',['Windows + L','Windows + E','Windows + D','Alt + Tab','Ctrl + Shift + Esc'],'L vem de "lock" (bloquear). Win + E abre o Explorador; Win + D mostra a área de trabalho.'],
['No Linux, o comando usado para listar o conteúdo de um diretório é',['ls','cd','rm','mkdir','pwd'],'cd muda de diretório, rm remove, mkdir cria e pwd mostra o diretório atual.'],
['Sobre o Linux, é correto afirmar que',['diferencia letras maiúsculas e minúsculas nos nomes de arquivos.','tem código-fonte fechado.','não possui interface gráfica.','não permite múltiplos usuários.','usa letras de unidade, como C:, para os discos.'],'É sistema multiusuário, de código aberto e com várias interfaces gráficas.']]},
{t:'Arquivos, pastas, área de trabalho e lixeira',r:`
**Arrastar arquivos no Windows**

| Situação | Resultado |
|---|---|
| Mesma unidade (C: para C:) | **Move** |
| Unidades diferentes (C: para pen drive) | **Copia** |
| Com Ctrl | Sempre copia |
| Com Shift | Sempre move |
| Com Alt | Cria atalho |

**Lixeira**
- Guarda itens apagados do disco local. É possível **restaurar** ao local de origem.
- Itens de **pen drive** e de rede, em regra, são apagados **sem** passar por ela.

**Nomes não podem ter:** \\ / : * ? " < > |

**Extensões comuns:** .pdf, .zip e .rar (compactados), .jpg e .png (imagem), .mp3 (áudio), .mp4 (vídeo), .exe (programa).

**Atalho:** ícone que aponta para o item. Apagar o atalho **não apaga** o arquivo original.

**Unidades:** 1 KB = 1.024 bytes; depois MB, GB, TB.

> Ctrl **C**opia, Ctrl **X** recorta, Ctrl **V** cola, Ctrl **Z** desfaz.`,
c:[['Arrastar de C: para o pen drive','Copia'],['Apagar atalho apaga o arquivo?','Não'],['Item apagado do pen drive vai para a Lixeira?','Em regra, não'],['Caracteres proibidos no nome','\\ / : * ? " < > |']],
q:[
['Ao arrastar um arquivo de uma pasta para outra na mesma unidade do Windows, sem outras teclas, o arquivo será',['movido.','copiado.','excluído.','compactado.','transformado em atalho.'],'Entre unidades diferentes, a ação padrão é copiar.'],
['Assinale o nome de arquivo inválido no Windows.',['relatorio:final.docx','relatorio_final.docx','relatorio-final.docx','relatorio final.docx','relatorio(final).docx'],'O caractere dois-pontos é proibido, assim como \\ / * ? " < > e a barra vertical.'],
['Ao excluir um atalho da área de trabalho,',['o arquivo original permanece no local de origem.','o arquivo original vai para a Lixeira.','o programa é desinstalado.','a pasta de origem é apagada.','o arquivo original muda de extensão.'],'O atalho é só um ponteiro para o item.']]},
{t:'Internet, intranet e segurança',r:`
| Termo | Significado |
|---|---|
| Internet | Rede mundial pública |
| **Intranet** | Rede **privada** da organização, com as mesmas tecnologias |
| **Extranet** | Parte da intranet aberta a parceiros externos |
| URL | Endereço do recurso |
| DNS | Traduz nome em endereço IP |
| HTTP / **HTTPS** | Páginas web / com criptografia |
| FTP | Transferência de arquivos |
| Cookie | Pequeno arquivo com dados da navegação |

**Navegadores:** Chrome, Edge, Firefox, Safari. **Aba anônima** não guarda histórico local, mas **não** torna invisível ao provedor.

**Atalhos:** Ctrl + T (nova aba), Ctrl + Shift + T (reabre), Ctrl + Shift + N (anônima no Chrome), Ctrl + H (histórico), F5 (atualiza).

**Ameaças**
- **Vírus:** precisa de arquivo hospedeiro e execução.
- **Worm:** espalha-se sozinho pela rede.
- **Trojan:** parece útil, mas abre brecha.
- **Ransomware:** sequestra dados e pede resgate.
- **Spyware:** espiona. **Phishing:** isca para roubar dados.

**Proteção:** antivírus, firewall, backup, autenticação em dois fatores.

**Google:** "aspas" (frase exata), **-** (exclui), **site:** (só em um site), **filetype:** (tipo de arquivo).

> **Firewall** filtra o tráfego da rede; **não** é antivírus.`,
c:[['Vírus x worm','Vírus precisa de hospedeiro; worm se propaga sozinho.'],['Função do DNS','Converter nomes em endereços IP'],['Ransomware','Bloqueia dados e exige resgate'],['Intranet x extranet','Rede interna x acesso estendido a parceiros']],
q:[
['A rede privada de uma organização, que usa as mesmas tecnologias da Internet e é restrita aos seus membros, é a',['intranet.','extranet.','Ethernet.','internet pública.','nuvem pública.'],'A extranet estende parte da intranet a usuários externos autorizados.'],
['O programa malicioso que criptografa os dados da vítima e exige pagamento para liberá-los é o',['ransomware.','spyware.','worm.','adware.','keylogger.'],'"Ransom" significa resgate. Backup atualizado é a principal defesa.'],
['No Google, para buscar a palavra edital somente no domínio ba.gov.br, digita-se',['edital site:ba.gov.br','edital -ba.gov.br','"edital ba.gov.br"','edital filetype:ba.gov.br','edital @ba.gov.br'],'O operador site: restringe a pesquisa ao domínio informado.'],
['A mensagem que imita um banco e leva a uma página falsa para capturar senhas é exemplo de',['phishing.','firewall.','backup.','cookie.','streaming.'],'É engenharia social: a vítima entrega os dados acreditando na identidade falsa.']]},
{t:'Correio eletrônico e computação em nuvem',r:`
**E-mail**

| Campo | Quem vê |
|---|---|
| Para | Todos veem |
| Cc (com cópia) | Todos veem |
| **Cco (cópia oculta)** | Os outros **não veem** |

| Protocolo | Função |
|---|---|
| **SMTP** | **Envia** |
| **POP3** | Recebe e, por padrão, baixa para o computador |
| **IMAP** | Recebe e **mantém sincronizado** no servidor |

- **Responder a todos** inclui os endereços de Para e Cc.
- **Encaminhar** leva os anexos; **Responder** não.

**Computação em nuvem**

| Modelo | Você usa | Exemplo |
|---|---|---|
| **SaaS** | O programa pronto | Gmail, Microsoft 365 |
| **PaaS** | Plataforma para desenvolver | Google App Engine |
| **IaaS** | Infraestrutura (servidores) | Amazon EC2 |

- **Tipos:** pública, privada, híbrida, comunitária.
- **Características:** autosserviço, acesso por rede, elasticidade, uso medido.
- **Armazenamento:** Google Drive, OneDrive, Dropbox.

> **S**MTP = **S**aída. POP e IMAP = entrada.`,
c:[['SMTP serve para','Enviar mensagens'],['IMAP x POP3','IMAP sincroniza no servidor; POP3 baixa'],['Gmail é SaaS, PaaS ou IaaS?','SaaS'],['Cco','Cópia oculta: os demais não veem o destinatário']],
q:[
['Para enviar um e-mail a várias pessoas sem que uma veja o endereço da outra, os destinatários devem ficar no campo',['Cco.','Cc.','Para.','Assunto.','Anexo.'],'Cco é a cópia oculta.'],
['O protocolo usado para o envio de mensagens de correio eletrônico é o',['SMTP.','POP3.','IMAP.','HTTP.','DNS.'],'POP3 e IMAP servem para receber ou acessar mensagens.'],
['O uso do Google Docs diretamente pelo navegador é exemplo de',['SaaS.','IaaS.','PaaS.','intranet.','sistema operacional.'],'No software como serviço, o usuário acessa o aplicativo pronto, sem instalar nem cuidar da infraestrutura.']]}
]);

;
D('con','Direito Constitucional','especifico',5,[
{t:'Princípios fundamentais (arts. 1º a 4º)',r:`
| Artigo | Conteúdo | Memorize |
|---|---|---|
| 1º **Fundamentos** | soberania, cidadania, dignidade da pessoa humana, valores sociais do trabalho e da livre iniciativa, pluralismo político | **SO-CI-DI-VA-PLU** |
| 2º **Poderes** | Legislativo, Executivo e Judiciário | independentes e **harmônicos** |
| 3º **Objetivos** | construir, garantir, erradicar, promover | começam com **verbo** |
| 4º **Relações internacionais** | independência nacional, prevalência dos direitos humanos, autodeterminação, não intervenção, igualdade entre Estados, defesa da paz, solução pacífica, repúdio ao terrorismo e ao racismo, cooperação, asilo político | |

**Objetivos (art. 3º)**
- **Construir** sociedade livre, justa e solidária.
- **Garantir** o desenvolvimento nacional.
- **Erradicar** a pobreza e a marginalização e **reduzir** as desigualdades sociais e regionais.
- **Promover** o bem de todos, sem preconceitos.

**Forma de Estado:** federação. **Forma de governo:** república. **Sistema:** presidencialismo. **Regime:** democrático.

> Começa com verbo? É **objetivo**. É substantivo? Provavelmente é **fundamento**.`,
c:[['Fundamentos da República','Soberania, cidadania, dignidade, valores do trabalho e da livre iniciativa, pluralismo político'],['Erradicar a pobreza é fundamento ou objetivo?','Objetivo fundamental (art. 3º)'],['Asilo político é','Princípio das relações internacionais (art. 4º)']],
q:[
['Constitui fundamento da República Federativa do Brasil',['o pluralismo político.','a erradicação da pobreza.','a defesa da paz.','a garantia do desenvolvimento nacional.','a concessão de asilo político.'],'Art. 1º, V. Erradicar a pobreza e garantir o desenvolvimento são objetivos; paz e asilo regem as relações internacionais.'],
['É objetivo fundamental da República Federativa do Brasil',['construir uma sociedade livre, justa e solidária.','a dignidade da pessoa humana.','a autodeterminação dos povos.','a soberania.','a não intervenção.'],'Art. 3º, I. Os objetivos são expressos por verbos.'],
['Nas relações internacionais, o Brasil rege-se, entre outros, pelo princípio',['do repúdio ao terrorismo e ao racismo.','do pluralismo político.','da livre iniciativa.','da redução das desigualdades regionais.','da cidadania.'],'Art. 4º, VIII.']]},
{t:'Direitos e garantias fundamentais',r:`
**Art. 5º: o que mais cai para a PM**

| Tema | Regra |
|---|---|
| Casa (XI) | Só com consentimento; ou **flagrante, desastre, socorro** (qualquer hora); ou **ordem judicial, durante o dia** |
| Comunicações telefônicas (XII) | Ordem **judicial**, para investigação criminal ou instrução penal |
| Reunião (XVI) | Pacífica, sem armas, local público, **sem autorização**, só com **aviso prévio** |
| Prisão (LXI) | Flagrante ou ordem judicial escrita, **salvo transgressão ou crime propriamente militar** |
| Uso de propriedade (XXV) | Iminente perigo público; indenização **posterior, se houver dano** |

**Crimes no art. 5º**

| Crime | Inafiançável | Imprescritível | Sem graça ou anistia |
|---|---|---|---|
| **Racismo** | sim | **sim** | |
| **Grupos armados** contra a ordem constitucional | sim | **sim** | |
| Tortura, tráfico, terrorismo, hediondos | sim | não | **sim** |

**Remédios:** habeas corpus (liberdade de ir e vir), habeas data (informação própria), mandado de segurança (direito líquido e certo), mandado de injunção (falta de norma), ação popular (cidadão).

**Direitos políticos:** voto facultativo para analfabetos, maiores de 70 e de 16 a 18 anos. Conscritos não se alistam.

**Mudou em 2026**
- **EC 142:** inclui os direitos das **vítimas** no art. 5º (LXXX) e suspende direitos políticos na **prisão provisória**, durante o recolhimento (art. 15, III-A).
- **EC 141:** jornada de até **40 horas** semanais e **dois dias** de repouso (art. 7º, XIII e XV), com regras de transição na própria emenda.

> Imprescritíveis são só dois: **RA**cismo e a**ÇÃO** de grupos armados. "RAÇÃO".`,
c:[['Crimes imprescritíveis na CF','Racismo e ação de grupos armados contra a ordem constitucional'],['Entrar em casa com ordem judicial','Só durante o dia'],['Reunião em local público exige autorização?','Não, só prévio aviso'],['Jornada semanal após a EC 141/2026','40 horas (art. 7º, XIII), com regras de transição']],
q:[
['Sem consentimento do morador, a entrada na casa por determinação judicial é permitida',['apenas durante o dia.','a qualquer hora.','apenas à noite.','somente em caso de desastre.','apenas com presença do Ministério Público.'],'Art. 5º, XI. Flagrante, desastre e socorro autorizam a entrada a qualquer hora.'],
['De acordo com a Constituição Federal, são imprescritíveis',['o racismo e a ação de grupos armados contra a ordem constitucional.','a tortura e o tráfico de drogas.','o terrorismo e os crimes hediondos.','o homicídio e o latrocínio.','o racismo e a tortura.'],'Art. 5º, XLII e XLIV. Tortura, tráfico, terrorismo e hediondos são inafiançáveis e insuscetíveis de graça ou anistia.'],
['O direito de reunião pacífica, sem armas, em local aberto ao público',['independe de autorização, exigido apenas prévio aviso.','depende de autorização da Polícia Militar.','depende de autorização judicial.','é vedado em vias de grande circulação.','exige pagamento de taxa.'],'Art. 5º, XVI. Também não pode frustrar reunião já convocada para o mesmo local.'],
['A regra de que ninguém será preso senão em flagrante ou por ordem judicial admite exceção nos casos de',['transgressão militar ou crime propriamente militar.','crime hediondo.','contravenção penal.','crime contra a administração pública.','desacato a policial.'],'Art. 5º, LXI, parte final, definidos em lei.'],
['Para proteger a liberdade de locomoção ameaçada por ilegalidade, cabe',['habeas corpus.','habeas data.','mandado de injunção.','ação popular.','mandado de segurança.'],'Art. 5º, LXVIII. O mandado de segurança é residual: direito líquido e certo não amparado por HC ou HD.']]},
{t:'Organização do Estado',r:`
**Entes federativos:** União, Estados, Distrito Federal e Municípios, todos **autônomos** (art. 18). **Soberana** é a República. Territórios integram a União e **não** são entes.

| Competência | Quem | Exemplo |
|---|---|---|
| **Exclusiva** (art. 21) | União, material, indelegável | Emitir moeda |
| **Privativa** (art. 22) | União legisla, delegável por lei complementar | Direito **penal**, processual, trânsito |
| **Comum** (art. 23) | Todos, executar | Saúde, meio ambiente |
| **Concorrente** (art. 24) | União: normas gerais; Estados e DF: suplementam | Direito tributário, penitenciário |
| Municípios (art. 30) | Interesse local | Transporte coletivo |

**Estados**
- Poderes **remanescentes:** o que não lhes for vedado (art. 25, § 1º).
- Governador: mandato de 4 anos.

**Vedações (art. 19):** criar distinção entre brasileiros, recusar fé a documentos públicos, estabelecer ou subvencionar cultos.

**Mudou em 2026 (EC 142):** segurança pública e defesa social entraram na competência **concorrente** (art. 24, XVII) e no rol da competência **comum** (art. 23).

> Legislar sobre **direito penal** é sempre da **União**, competência privativa.`,
c:[['Quem legisla sobre direito penal?','A União, privativamente (art. 22, I)'],['Territórios são entes federativos?','Não, integram a União'],['Competência residual é de quem?','Dos Estados (art. 25, § 1º)']],
q:[
['Compete privativamente à União legislar sobre',['direito penal.','direito penitenciário.','direito tributário.','assuntos de interesse local.','direito urbanístico.'],'Art. 22, I. Tributário, penitenciário e urbanístico são de competência concorrente (art. 24, I).'],
['Integram a organização político-administrativa do Brasil, como entes autônomos,',['a União, os Estados, o Distrito Federal e os Municípios.','a União, os Estados e os Territórios.','apenas a União e os Estados.','os Estados, os Municípios e as regiões metropolitanas.','a União, os Estados, os Municípios e os Territórios.'],'Art. 18. Os Territórios integram a União.'],
['Aos Estados são reservadas as competências que não lhes sejam vedadas pela Constituição. Trata-se da competência',['remanescente.','exclusiva da União.','privativa da União.','comum.','delegada aos Municípios.'],'Art. 25, § 1º.']]},
{t:'Administração Pública e militares dos Estados',r:`
**Art. 37: LIMPE** — Legalidade, Impessoalidade, Moralidade, Publicidade, Eficiência.

- **Concurso:** validade de **até 2 anos**, prorrogável uma vez por igual período.
- **Cargo em comissão:** direção, chefia e assessoramento. **Função de confiança:** só servidor efetivo.
- **Responsabilidade do Estado (§ 6º):** **objetiva**, com direito de regresso se houver dolo ou culpa do agente.
- **Improbidade (§ 4º):** suspensão dos direitos políticos, perda da função, indisponibilidade dos bens e ressarcimento.
- **Acumulação de cargos (XVI):** com horários compatíveis. A **EC 138** ampliou a alínea "b": um cargo de **professor com outro de qualquer natureza**.

**Militares dos Estados (art. 42)**
- PM e Bombeiros são **militares dos Estados**, com base em hierarquia e disciplina.
- Patentes dos oficiais: conferidas pelo **Governador**.
- Podem acumular na forma do art. 37, XVI, **com prevalência da atividade militar** (EC 101/2019).

**Do art. 142, § 3º, aplicável aos estaduais**
- **Proibidas** sindicalização e greve.
- Na ativa, **não pode** se filiar a partido político.
- Oficial só perde o posto por decisão de tribunal militar permanente, em tempo de paz.

**Militar candidato (art. 14, § 8º):** menos de 10 anos, afasta-se da atividade; mais de 10, é agregado e, se eleito, passa à inatividade na diplomação.

> Ao militar: **greve e sindicato, nunca**; partido, só fora da ativa.`,
c:[['LIMPE','Legalidade, Impessoalidade, Moralidade, Publicidade, Eficiência'],['Militar pode fazer greve?','Não (art. 142, § 3º, IV)'],['Responsabilidade civil do Estado','Objetiva, com regresso em caso de dolo ou culpa'],['Militar com mais de 10 anos, candidato','É agregado; se eleito, inatividade na diplomação']],
q:[
['Ao militar são proibidas, segundo a Constituição Federal,',['a sindicalização e a greve.','a candidatura a cargo eletivo e a greve.','a sindicalização e a promoção por merecimento.','a acumulação de qualquer cargo e a candidatura.','a propriedade de imóveis e a greve.'],'Art. 142, § 3º, IV, aplicável aos militares estaduais pelo art. 42, § 1º. O militar alistável é elegível.'],
['As patentes dos oficiais das Polícias Militares são conferidas',['pelos Governadores dos Estados.','pelo Presidente da República.','pelo Comandante-Geral.','pelo Ministro da Defesa.','pela Assembleia Legislativa.'],'Art. 42, § 1º, da CF.'],
['A responsabilidade civil do Estado pelos danos que seus agentes, nessa qualidade, causarem a terceiros é',['objetiva, assegurado o regresso contra o agente em caso de dolo ou culpa.','subjetiva, dependente sempre de prova de culpa.','inexistente quando o agente for policial.','objetiva, sem possibilidade de regresso.','exclusiva do agente público.'],'Art. 37, § 6º.'],
['São princípios expressos no caput do art. 37 da Constituição:',['legalidade, impessoalidade, moralidade, publicidade e eficiência.','legalidade, igualdade, moralidade, publicidade e economia.','lealdade, impessoalidade, moralidade, probidade e eficiência.','legalidade, impessoalidade, motivação, publicidade e eficácia.','legitimidade, isonomia, moralidade, publicidade e eficiência.'],'É o LIMPE. Eficiência entrou com a EC 19/1998.']]},
{t:'Segurança Pública (art. 144)',r:`
**Atenção: o art. 144 mudou em dezembro de 2026 (EC 142/2026).** Material anterior está desatualizado.

**Definição:** dever do Estado, direito e **responsabilidade de todos**, em regime de **cooperação federativa**, para preservar a ordem pública, a incolumidade das pessoas e o patrimônio.

| Órgão | O que faz |
|---|---|
| Polícia **Federal** | Infrações contra a União, organizações criminosas e milícias com repercussão interestadual; polícia marítima, aeroportuária e de fronteiras; polícia judiciária da União, com **exclusividade** |
| Polícia **Rodoviária Federal** | Ostensivo em rodovias, **ferrovias e hidrovias** federais |
| Polícias **Civis** | Polícia judiciária e apuração, **exceto as militares** |
| Polícias **Militares** | **Polícia ostensiva e preservação da ordem pública** |
| Bombeiros Militares | Defesa civil |
| Polícias **Penais** | Segurança dos estabelecimentos penais |
| Polícias **Municipais** | Ostensivo e comunitário |

**O que mudou**

| Antes | Agora |
|---|---|
| Polícia ferroviária federal no rol | **Revogada** |
| Só guardas municipais (§ 8º) | Guardas continuam, e o Município **pode** criar **polícia municipal** (§ 8º-A) |
| | As duas não coexistem com atribuições sobrepostas |
| | Susp ganhou seção própria na Constituição |

**Não mudou:** PM e Bombeiros são **forças auxiliares e reserva do Exército** e se subordinam aos **Governadores**.

> A função da PM é a mesma de sempre: **ostensiva + ordem pública**. Investigar crime comum é da Polícia Civil.`,
c:[['Função da PM na CF','Polícia ostensiva e preservação da ordem pública (art. 144, § 5º)'],['O que a EC 142/2026 retirou do art. 144?','A polícia ferroviária federal'],['PM é subordinada a quem?','Ao Governador; é força auxiliar e reserva do Exército'],['O que entrou no rol do art. 144?','Polícias municipais (inciso VII)']],
q:[
['Segundo a Constituição Federal, às polícias militares cabem',['a polícia ostensiva e a preservação da ordem pública.','a apuração de infrações penais comuns.','as funções de polícia judiciária da União.','a segurança interna dos estabelecimentos penais.','a execução exclusiva da defesa civil.'],'Art. 144, § 5º. Investigar é função da Polícia Civil; a defesa civil cabe aos bombeiros militares.'],
['Com a redação dada pela Emenda Constitucional nº 142/2026, passou a integrar o rol do art. 144 a',['polícia municipal.','polícia ferroviária federal.','Força Nacional.','Guarda Costeira.','polícia legislativa.'],'O inciso VII incluiu as polícias municipais e o inciso III, da polícia ferroviária federal, foi revogado.'],
['As polícias militares e os corpos de bombeiros militares são',['forças auxiliares e reserva do Exército, subordinadas aos Governadores.','órgãos subordinados ao Ministro da Defesa.','forças auxiliares da Polícia Federal.','subordinados ao Presidente da República em tempo de paz.','órgãos civis vinculados aos Municípios.'],'Art. 144, § 6º.'],
['Exercer, com exclusividade, as funções de polícia judiciária da União compete à',['Polícia Federal.','Polícia Rodoviária Federal.','Polícia Civil.','Polícia Militar.','Polícia Penal Federal.'],'Art. 144, § 1º, IV.']]},
{t:'Constituição do Estado da Bahia',r:`
**Servidores militares estaduais (arts. 46 a 48)**
- São os integrantes da **PM e do Corpo de Bombeiros Militar**.
- Postos e patentes dos **oficiais:** conferidos pelo **Governador**.
- Graduação dos **praças:** conferida pelo **Comandante-Geral** da respectiva corporação.
- Condenado a pena privativa de liberdade **superior a 2 anos**, com trânsito em julgado: será **excluído**.
- Oficial só perde posto e patente se julgado indigno, mediante **Conselho de Justificação** e decisão da Justiça Militar.
- Sanção disciplinar que restrinja a liberdade é cumprida em **área livre do quartel**.

**Segurança pública (arts. 146 a 148)**

Compete à **PM da Bahia** (art. 148), entre outras:
- polícia **ostensiva** de segurança, de trânsito urbano e rodoviário, de florestas e mananciais;
- instrução e orientação das **guardas municipais**, onde houver;
- **polícia judiciária militar**, em relação a seus integrantes;
- garantia ao exercício do poder de polícia dos órgãos públicos.

**Comando:** oficial da ativa, do **último posto** do Quadro de Oficiais (Coronel), **nomeado pelo Governador**.

**Bombeiros:** desde a Emenda Estadual 20/2014 são instituição separada da PM.

> **Oficial → Governador. Praça → Comandante-Geral.** A regra vale para posto e graduação.`,
c:[['Quem confere a graduação do praça na Bahia?','O Comandante-Geral da corporação'],['Quem comanda a PMBA?','Oficial da ativa do último posto, nomeado pelo Governador'],['Pena que exclui o militar estadual (CE, art. 46, § 5º)','Privativa de liberdade superior a 2 anos, transitada em julgado']],
q:[
['Segundo a Constituição do Estado da Bahia, a graduação dos praças da Polícia Militar é conferida pelo',['Comandante-Geral da Polícia Militar.','Governador do Estado.','Secretário da Segurança Pública.','Presidente da Assembleia Legislativa.','Tribunal de Justiça.'],'Art. 46, § 2º. O Governador confere os postos e as patentes dos oficiais.'],
['De acordo com a Constituição baiana, compete à Polícia Militar, entre outras atividades,',['a instrução e orientação das guardas municipais, onde houver.','a apuração das infrações penais comuns.','a administração do sistema penal.','a prevenção e o combate a incêndios.','a emissão de carteiras de identidade.'],'Art. 148, III. O combate a incêndio é do Corpo de Bombeiros Militar, separado da PM em 2014.'],
['A Polícia Militar da Bahia será comandada por',['oficial da ativa, do último posto do Quadro de Oficiais, nomeado pelo Governador.','delegado de carreira nomeado pelo Governador.','oficial da reserva eleito pela tropa.','civil indicado pelo Secretário da Segurança.','oficial do Exército indicado pela União.'],'Art. 148, parágrafo único.']]}
]);

;
D('dh','Direitos Humanos','especifico',5,[
{t:'Declaração Universal dos Direitos Humanos (1948)',r:`
- Aprovada pela **ONU em 10 de dezembro de 1948**, em Paris, após a Segunda Guerra.
- Tem **30 artigos**. É **resolução** (declaração), não tratado; hoje se reconhece sua força como costume internacional.
- Reúne direitos **civis e políticos** e também **econômicos, sociais e culturais**.

| Artigo | Conteúdo |
|---|---|
| 1º | Todos nascem livres e iguais em dignidade e direitos |
| 2º | Não discriminação |
| 3º | Vida, liberdade e segurança pessoal |
| 4º | Proibição da escravidão |
| 5º | **Proibição da tortura** |
| 9º | Proibição de prisão arbitrária |
| 11 | Presunção de inocência |
| 14 | Direito de asilo |
| 18 e 19 | Pensamento, religião, opinião, expressão |
| 21 | Participação no governo |
| 23 a 26 | Trabalho, repouso, padrão de vida, educação |

**Características dos direitos humanos:** universalidade, indivisibilidade, interdependência, inalienabilidade, historicidade.

> **Asilo (art. 14):** não pode ser invocado em perseguição por **crime de direito comum**.`,
c:[['Data da DUDH','10 de dezembro de 1948'],['A DUDH é tratado?','Não: é resolução da Assembleia Geral da ONU'],['Quantos artigos tem a DUDH?','30']],
q:[
['A Declaração Universal dos Direitos Humanos, de 1948,',['foi proclamada pela Assembleia Geral da ONU e reúne direitos civis, políticos, econômicos, sociais e culturais.','trata exclusivamente de direitos trabalhistas.','é um tratado que só vale para os países europeus.','admite a escravidão em caso de guerra.','foi editada pela Organização dos Estados Americanos.'],'Reúne as duas dimensões de direitos em 30 artigos e tem natureza de declaração.'],
['Segundo a DUDH, o direito de asilo',['não pode ser invocado em caso de perseguição por crime de direito comum.','pode ser invocado por qualquer criminoso.','é restrito a cidadãos europeus.','depende de pagamento ao país de acolhida.','não está previsto.'],'Art. 14: vale para vítimas de perseguição, não para crimes comuns ou atos contrários aos fins da ONU.'],
['A ideia de que os direitos civis e os direitos sociais formam um todo, sem hierarquia, corresponde à característica da',['indivisibilidade.','alienabilidade.','prescritibilidade.','territorialidade.','disponibilidade.'],'Não se garante plenamente uns sem os outros.'],
['De acordo com a DUDH, ninguém será submetido à tortura nem a tratamento cruel, desumano ou degradante. Essa proibição',['não prevê exceção.','é afastada em caso de guerra.','é afastada para obter confissão.','não se aplica a presos condenados.','vale apenas para nacionais.'],'Art. 5º, sem ressalvas.']]},
{t:'Pacto de São José da Costa Rica (1969)',r:`
**Convenção Americana sobre Direitos Humanos**, da **OEA**. Assinada em 1969 e incorporada pelo Brasil em **1992 (Decreto 678)**. Para o STF, tem status **supralegal**: abaixo da Constituição e acima das leis.

| Tema | Regra |
|---|---|
| Vida (art. 4º) | Em geral, **desde a concepção**. Quem aboliu a pena de morte **não pode** restabelecê-la |
| Pena de morte | Vedada a menores de 18, maiores de 70 e **grávidas**, e por delitos políticos |
| Integridade (5º) | Sem tortura; processado separado de condenado; a pena não passa do delinquente |
| Escravidão (6º) | Proibida; serviço militar e em calamidade **não** são trabalho forçado |
| Liberdade (7º) | Preso levado **sem demora** ao juiz (**audiência de custódia**); **dívida:** só pensão alimentícia |
| Garantias (8º) | Defesa, silêncio, **duplo grau**, presunção de inocência |
| Expressão (13) | **Sem censura prévia**; responsabilidade posterior |

**Suspensão de garantias (art. 27):** em guerra ou perigo público. **Não** se suspendem vida, integridade, proibição da escravidão, legalidade, consciência e religião, nome, família, criança, nacionalidade e direitos políticos.

> **Súmula Vinculante 25:** é ilícita a prisão civil do depositário infiel. Resultado direto do Pacto.`,
c:[['Status do Pacto de São José no Brasil','Supralegal, segundo o STF'],['Prisão civil admitida','Só por dívida de pensão alimentícia'],['Base da audiência de custódia','Art. 7º, item 5, do Pacto'],['Decreto que incorporou o Pacto','Decreto 678/1992']],
q:[
['Segundo a Convenção Americana sobre Direitos Humanos, a prisão por dívida é admitida em razão de',['inadimplemento de obrigação alimentar.','depósito infiel.','dívida bancária.','inadimplemento de aluguel.','dívida tributária.'],'Art. 7º, item 7. Por isso o STF afastou a prisão do depositário infiel (SV 25).'],
['Para o Supremo Tribunal Federal, o Pacto de São José da Costa Rica, incorporado em 1992, tem hierarquia',['supralegal.','constitucional originária.','de lei ordinária.','de decreto regulamentar.','de portaria.'],'Só tratados aprovados pelo rito do art. 5º, § 3º, equivalem a emenda constitucional.'],
['O direito da pessoa presa de ser conduzida, sem demora, à presença de um juiz fundamenta',['a audiência de custódia.','a prisão preventiva automática.','o foro privilegiado.','a incomunicabilidade do preso.','o indulto.'],'Art. 7º, item 5, da Convenção.'],
['Conforme a Convenção Americana, os Estados que aboliram a pena de morte',['não podem restabelecê-la.','podem restabelecê-la por decreto.','podem aplicá-la a crimes políticos.','devem aplicá-la a menores de 18 anos.','podem restabelecê-la após consulta popular.'],'Art. 4º, item 3.']]},
{t:'Pacto Internacional dos Direitos Econômicos, Sociais e Culturais',r:`
Adotado pela **ONU em 1966**. Incorporado ao Brasil em **1992 (Decreto 591)**.

**Ideia central:** realização **progressiva**, até o máximo dos recursos disponíveis, sem discriminação.

| Artigo | Direito |
|---|---|
| 1º | Autodeterminação dos povos |
| 3º | Igualdade entre homens e mulheres |
| 6º e 7º | Trabalho e condições justas; salário igual por trabalho igual |
| 8º | Sindicatos e **greve** |
| 9º | Previdência social |
| 10 | Proteção à família, à maternidade e à criança |
| 11 | Nível de vida adequado: alimentação, vestimenta, moradia |
| 12 | Saúde física e mental |
| 13 e 14 | Educação: **primária obrigatória e gratuita** |
| 15 | Vida cultural e progresso científico |

**Compare com o outro pacto de 1966**

| PIDCP (civis e políticos) | PIDESC |
|---|---|
| Aplicação imediata | Aplicação **progressiva** |
| Abstenção do Estado | **Prestação** do Estado |

**Greve (art. 8º):** o Pacto permite que a lei **restrinja** o direito para membros das **forças armadas, da polícia** ou da administração pública.

> Progressivo não é "quando der". O Estado precisa avançar e evitar **retrocesso**.`,
c:[['Como se realizam os direitos do PIDESC?','De forma progressiva, até o máximo dos recursos disponíveis'],['Educação primária no PIDESC','Obrigatória e gratuita para todos'],['O PIDESC permite restringir a greve de quem?','Forças armadas, polícia e administração pública']],
q:[
['Os direitos do Pacto Internacional dos Direitos Econômicos, Sociais e Culturais devem ser implementados pelos Estados de forma',['progressiva, até o máximo de seus recursos disponíveis.','facultativa, sem qualquer obrigação.','restrita aos nacionais do sexo masculino.','condicionada à existência de guerra.','exclusivamente privada.'],'Art. 2º, item 1, do Pacto.'],
['Segundo o PIDESC, a educação primária deverá ser',['obrigatória e acessível gratuitamente a todos.','facultativa e paga.','restrita às áreas urbanas.','oferecida apenas pela rede privada.','obrigatória somente para meninos.'],'Art. 13, item 2, "a".'],
['Quanto ao direito de greve e sindicalização, o PIDESC',['admite que a lei imponha restrições a membros das forças armadas e da polícia.','proíbe a greve a todos os trabalhadores.','proíbe qualquer restrição aos militares.','não trata do assunto.','condiciona a greve à autorização da ONU.'],'Art. 8º, item 2. É compatível com a vedação da Constituição brasileira aos militares.'],
['É direito previsto no PIDESC',['o de toda pessoa a um nível de vida adequado, incluindo alimentação, vestimenta e moradia.','o de não ser preso por dívida.','o de votar e ser votado.','o de habeas corpus.','o de duplo grau de jurisdição.'],'Art. 11. Os demais são direitos civis e políticos.']]},
{t:'Declaração de Pequim (1995)',r:`
Resultado da **Quarta Conferência Mundial sobre as Mulheres**, em Pequim, **1995**. Vem com uma **Plataforma de Ação**. É compromisso político, **não** tratado.

**Lema:** ação para **igualdade, desenvolvimento e paz**.

**Afirmações centrais**
- Os direitos das mulheres **são direitos humanos**.
- **Empoderamento** e participação plena nas decisões são essenciais.
- A igualdade beneficia toda a sociedade.
- Eliminar a violência contra mulheres e **meninas**.
- Igual divisão de responsabilidades familiares.
- Combater a **pobreza**, que atinge mais as mulheres.

**Conceitos que ganharam força**
- **Gênero:** construção social dos papéis de homens e mulheres.
- **Transversalidade de gênero** (*gender mainstreaming*): a perspectiva entra em **todas** as políticas públicas.

**12 áreas críticas:** pobreza, educação, saúde, violência, conflitos armados, economia, poder e decisão, mecanismos institucionais, direitos humanos, mídia, meio ambiente e meninas.

| Conferências da mulher | Ano |
|---|---|
| Cidade do México | 1975 |
| Copenhague | 1980 |
| Nairóbi | 1985 |
| **Pequim** | **1995** |

> Pequim = **P**lataforma de ação + em**P**oderamento.`,
c:[['Pequim: ano e número da conferência','1995, Quarta Conferência Mundial sobre as Mulheres'],['Transversalidade de gênero','Incluir a perspectiva de gênero em todas as políticas públicas'],['Lema da Conferência de Pequim','Igualdade, desenvolvimento e paz']],
q:[
['A Declaração de Pequim foi adotada',['pela Quarta Conferência Mundial sobre as Mulheres, em 1995.','pela Primeira Conferência Mundial sobre as Mulheres, em 1975.','pela Organização dos Estados Americanos, em 1969.','pela Assembleia Geral da ONU, em 1948.','pela Conferência de Durban, em 2001.'],'As anteriores foram na Cidade do México, em Copenhague e em Nairóbi.'],
['Segundo a Declaração de Pequim, os direitos das mulheres',['são direitos humanos.','dependem do reconhecimento por parte da família.','restringem-se ao espaço doméstico.','são subordinados às tradições locais.','aplicam-se somente em tempo de paz.'],'É uma das afirmações centrais do documento.'],
['A inclusão da perspectiva de gênero em todas as políticas e programas públicos é chamada de',['transversalidade de gênero.','neutralidade estatal.','discriminação indireta.','descentralização administrativa.','reserva do possível.'],'Em inglês, "gender mainstreaming".'],
['Entre os objetivos da Declaração de Pequim está',['prevenir e eliminar todas as formas de violência contra mulheres e meninas.','limitar a participação feminina nas decisões econômicas.','substituir as legislações nacionais.','reservar às mulheres o cuidado exclusivo dos filhos.','extinguir organismos internacionais.'],'A Declaração também defende a divisão igual das responsabilidades familiares.']]}
]);

;
D('adm','Direito Administrativo','especifico',5,[
{t:'Administração Pública e seus princípios',r:`
**Sentidos**
- **Subjetivo ou orgânico:** **quem** faz (órgãos, entidades, agentes).
- **Objetivo ou material:** **o que** faz (serviço público, polícia administrativa, fomento, intervenção).

| Administração **direta** | Administração **indireta** |
|---|---|
| União, Estados, DF, Municípios e seus **órgãos** | **Autarquias, fundações, empresas públicas, sociedades de economia mista** |
| Desconcentração: divide em órgãos, mesma pessoa | Descentralização: transfere a outra pessoa |

A **PMBA** é órgão da administração **direta** do Estado.

**Princípios expressos: LIMPE**

| Princípio | Ideia |
|---|---|
| Legalidade | O administrador só faz o que a lei **permite** |
| Impessoalidade | Interesse público, sem promoção pessoal |
| Moralidade | Honestidade e ética |
| Publicidade | Transparência, salvo sigilo legal |
| Eficiência | Melhor resultado com menos custo (EC 19/1998) |

**Implícitos:** supremacia do interesse público, indisponibilidade, razoabilidade, proporcionalidade, **autotutela** (anula ilegais e revoga inconvenientes), motivação, continuidade.

> Des**CON**centração cria órgão **CO**ntido na mesma pessoa. Des**CEN**tralização cria **ENT**idade.`,
c:[['Autotutela','A Administração anula atos ilegais e revoga os inconvenientes'],['Desconcentração x descentralização','Órgãos na mesma pessoa x outra pessoa jurídica'],['A PMBA é administração direta ou indireta?','Direta']],
q:[
['A distribuição interna de competências entre órgãos de uma mesma pessoa jurídica chama-se',['desconcentração.','descentralização.','delegação legislativa.','concessão.','privatização.'],'Na descentralização, a atividade passa a outra pessoa, física ou jurídica.'],
['Colocar o nome e a foto do governante em obra pública viola diretamente o princípio da',['impessoalidade.','eficiência.','continuidade.','autotutela.','hierarquia.'],'Art. 37, § 1º, da CF veda nomes, símbolos ou imagens que caracterizem promoção pessoal.'],
['O poder da Administração de anular seus próprios atos ilegais e revogar os inconvenientes decorre do princípio da',['autotutela.','publicidade.','especialidade.','segurança jurídica.','isonomia.'],'Súmula 473 do STF.']]},
{t:'Poderes e deveres administrativos',r:`
| Poder | O que permite | Palavra-chave |
|---|---|---|
| **Vinculado** | A lei define tudo, sem escolha | "deve" |
| **Discricionário** | Margem de **conveniência e oportunidade** | "pode" |
| **Hierárquico** | Ordenar, fiscalizar, delegar, avocar | chefia |
| **Disciplinar** | Punir servidores e quem tem **vínculo** com a Administração | sanção interna |
| **Regulamentar** | Chefe do Executivo detalha a lei por **decreto** | não cria obrigação nova |
| **De polícia** | Restringir direitos individuais pelo interesse público | particulares em geral |

**Atributos do poder de polícia:** **D**iscricionariedade, **A**utoexecutoriedade, **C**oercibilidade (**DAC**).

**Polícia administrativa x judiciária**

| Administrativa | Judiciária |
|---|---|
| Incide sobre bens, direitos e atividades | Incide sobre pessoas |
| Principalmente **preventiva** | Principalmente **repressiva** (apura crime) |
| Vários órgãos, inclusive a PM no ostensivo | Polícia Civil e Federal |

**Abuso de poder**
- **Excesso de poder:** vai **além da competência**.
- **Desvio de poder (finalidade):** é competente, mas busca **outro fim**.
- Também pode ocorrer por **omissão**.

**Deveres:** agir, eficiência, probidade e **prestar contas**.

> **E**xcesso = **e**xtrapola a competência. **D**esvio = **d**estorce a finalidade.`,
c:[['Excesso x desvio de poder','Excesso: fora da competência. Desvio: finalidade diferente.'],['Atributos do poder de polícia','Discricionariedade, autoexecutoriedade, coercibilidade'],['Multar um motorista: qual poder?','De polícia'],['Punir servidor faltoso: qual poder?','Disciplinar']],
q:[
['O comandante que transfere um subordinado apenas por vingança pessoal pratica',['desvio de poder.','excesso de poder.','ato vinculado.','poder regulamentar.','exercício regular de direito.'],'Ele tem competência para transferir, mas usou o ato com finalidade alheia ao interesse público.'],
['São atributos do poder de polícia:',['discricionariedade, autoexecutoriedade e coercibilidade.','vinculação, hierarquia e disciplina.','legalidade, moralidade e publicidade.','imperatividade, onerosidade e gratuidade.','exclusividade, imunidade e sigilo.'],'Autoexecutoriedade: executar sem ordem judicial prévia. Coercibilidade: impor a medida, com força proporcional.'],
['A aplicação de sanção a servidor por infração funcional decorre do poder',['disciplinar.','de polícia.','regulamentar.','discricionário absoluto.','constituinte.'],'O poder de polícia atinge particulares em geral; o disciplinar exige vínculo específico.'],
['A atuação de um agente fora dos limites de sua competência legal configura',['excesso de poder.','desvio de finalidade.','autotutela.','delegação.','avocação.'],'Excesso e desvio são as duas espécies de abuso de poder.']]},
{t:'Servidores: cargo, emprego e função pública',r:`
| | Cargo | Emprego | Função |
|---|---|---|---|
| Regime | **Estatutário** | **CLT** | Sem cargo próprio |
| Vínculo | Lei | Contrato | Confiança ou temporária |
| Exemplo | Soldado PM | Empregado do Banco do Brasil | Chefia, contratação temporária |

- **Cargo efetivo:** concurso; estabilidade após **3 anos** de efetivo exercício e avaliação.
- **Cargo em comissão:** livre nomeação e exoneração; direção, chefia, assessoramento.
- **Função de confiança:** exclusiva de servidor **efetivo**.

**Servidor civil estável perde o cargo (art. 41):** sentença transitada em julgado, processo administrativo, avaliação periódica de desempenho; e ainda por excesso de despesa (art. 169).

**Formas de provimento**

| Forma | Quando |
|---|---|
| Nomeação | Originária |
| Promoção | Subida na carreira |
| Readaptação | Limitação física ou mental |
| **Reversão** | Volta do aposentado (no Estatuto da PM: volta ao serviço ativo) |
| **Reintegração** | Volta do **demitido** com decisão anulada |
| Recondução | Volta ao cargo anterior |
| Aproveitamento | Volta de quem estava em disponibilidade |

> **Rein**tegração: demissão **in**justa. **Rev**ersão: **ve**lhinho volta.`,
c:[['Emprego público segue qual regime?','CLT'],['Função de confiança é só para','Servidor ocupante de cargo efetivo'],['Reintegração','Retorno do demitido quando a demissão é invalidada'],['Estabilidade','3 anos de efetivo exercício e avaliação']],
q:[
['As funções de confiança são exercidas exclusivamente por',['servidores ocupantes de cargo efetivo.','pessoas sem vínculo com a Administração.','empregados celetistas.','servidores temporários.','militares da reserva.'],'Art. 37, V, da CF. Cargos em comissão podem ter pessoas de fora, respeitado o percentual mínimo de servidores.'],
['O retorno do servidor demitido ao cargo, após invalidação da demissão, chama-se',['reintegração.','reversão.','recondução.','readaptação.','aproveitamento.'],'A reversão é o retorno do inativo ou, no Estatuto da PM, o retorno ao serviço ativo.'],
['O vínculo contratual regido pela CLT com a Administração caracteriza',['emprego público.','cargo efetivo.','cargo em comissão.','função de confiança.','posto militar.'],'O cargo segue estatuto; o emprego segue a CLT.']]},
{t:'Estatuto da PMBA I: hierarquia, ingresso e situações',r:`
**Lei Estadual 7.990/2001, arts. 1º a 34**

**Base institucional:** **hierarquia e disciplina** (art. 3º), que valem em **todas** as circunstâncias da vida.

**Requisitos de ingresso (art. 5º):** brasileiro nato ou naturalizado; **18 a 30 anos**; altura mínima **1,60 m (homem) e 1,55 m (mulher)**; **CNH categoria B**; idoneidade; aptidão física e mental; quitação militar e eleitoral.

**Escala hierárquica (art. 9º)**

| Círculo | Graus, do maior ao menor |
|---|---|
| **Oficiais** | Coronel, Tenente-Coronel, Major, Capitão, 1º Tenente |
| **Praças especiais** | Aspirante-a-Oficial, Aluno-a-Oficial, alunos dos cursos de Sargentos, Cabos e Soldados |
| **Praças** | Subtenente, 1º Sargento, Cabo, Soldado 1ª Classe |

- **Posto:** grau do **oficial**, por ato do **Governador**, em Carta Patente.
- **Graduação:** grau do **praça**, pelo **Comandante-Geral**.

**Provimento (art. 12):** **nomeação, reversão e reintegração**. Já caiu em 2023.

| Situação | Significado |
|---|---|
| **Agregado** | Da ativa, deixa de ocupar vaga e fica **sem número** |
| **Excedente** | Sem vaga por quadro completo |
| **Ausente** | Falta por mais de **24 horas** consecutivas |
| **Desertor** | Conforme a lei penal militar (mais de 8 dias) |
| **Desaparecido** | Paradeiro ignorado em serviço; após **30 dias**, extraviado |
| **Reserva remunerada** | Inativo, pode ser convocado |
| **Reformado** | Dispensado **definitivamente** |

> Provimento na PMBA: **N-R-R**, nomeação, reversão, reintegração. Promoção **não** está na lista do art. 12.`,
c:[['Provimento na PMBA (art. 12)','Nomeação, reversão e reintegração'],['Posto x graduação','Posto: oficial, Governador. Graduação: praça, Comandante-Geral.'],['Ausente na PMBA','Mais de 24 horas consecutivas'],['Altura mínima na PMBA','1,60 m homens; 1,55 m mulheres']],
q:[
['Nos termos do Estatuto dos Policiais Militares da Bahia, são formas de provimento do cargo de policial militar',['nomeação, reversão e reintegração.','nomeação, promoção e readaptação.','nomeação, recondução e aproveitamento.','promoção, reversão e agregação.','reintegração, reforma e agregação.'],'Art. 12 da Lei 7.990/2001. Uma questão sobre isso apareceu na prova de 2023.'],
['O policial militar da ativa que deixa de ocupar vaga na escala hierárquica de seu Quadro, nela permanecendo sem número, encontra-se',['agregado.','reformado.','excedente.','desaparecido.','na reserva remunerada.'],'Art. 21. Excedente é quem fica sem vaga porque o quadro está completo.'],
['Segundo a Lei 7.990/2001, é considerado ausente o policial militar que deixar de comparecer à sua organização, sem comunicar o motivo, por mais de',['24 horas consecutivas.','48 horas consecutivas.','8 dias.','12 horas.','30 dias.'],'Art. 28. A deserção segue a lei penal militar, com prazo de mais de oito dias.'],
['O grau hierárquico do praça, conferido pelo Comandante-Geral da Polícia Militar, denomina-se',['graduação.','posto.','patente.','cargo em comissão.','quadro.'],'Art. 10. Posto é o grau do oficial, conferido pelo Governador e registrado em Carta Patente.']]},
{t:'Estatuto da PMBA II: ética, deveres e disciplina',r:`
**Lei Estadual 7.990/2001, arts. 35 a 59**

**Estabilidade (arts. 35 e 36):** **3 anos** de efetivo exercício e aprovação no estágio probatório de **36 meses**. O tempo de curso de formação **conta** para o estágio.

**Valores (art. 37):** da organização (dignidade do homem, disciplina, hierarquia, ética...) e do profissional (eficiência, bravura, dedicação...). **Solidariedade** aparece nos dois.

**Comércio (art. 40):** ao PM da **ativa** é vedado comerciar ou gerir sociedade, exceto como **acionista ou quotista**.

**Subordinação (art. 43):** as ordens devem ser acatadas, **salvo as manifestamente ilegais**.

**Responsabilidade (art. 50):** civil, penal e administrativa, **independentes e cumuláveis**. A administrativa cai se a absolvição criminal **negar o fato ou a autoria**.

**Sanções disciplinares (art. 52)**

| Sanção | Detalhe | Prescrição | Cancelamento |
|---|---|---|---|
| **Advertência** | Por escrito | 180 dias | 2 anos |
| **Detenção** | Até **30 dias**, em **área livre do quartel** | 3 anos | 4 anos |
| **Demissão** | Casos do art. 57 | 5 anos | |
| **Cassação de proventos** | Inativos | | |

**Afastamento cautelar (art. 59):** 30 dias, para não atrapalhar a apuração.

**Apuração (art. 58):** quem tem ciência de irregularidade é **obrigado** a promover apuração imediata.

> Prescrição sobe com a gravidade: **180 dias, 3 anos, 5 anos**.`,
c:[['Sanções disciplinares da PMBA','Advertência, detenção, demissão e cassação de proventos de inatividade'],['Detenção: prazo máximo e local','30 dias, em área livre do quartel'],['Prescrição da demissão','5 anos'],['Absolvição criminal que elide a punição','A que nega o fato ou a autoria']],
q:[
['São sanções disciplinares previstas no Estatuto dos Policiais Militares da Bahia:',['advertência, detenção, demissão e cassação de proventos de inatividade.','repreensão, prisão, multa e demissão.','advertência, suspensão, multa e expulsão.','censura, detenção, reclusão e exoneração.','advertência, prisão perpétua, demissão e reforma.'],'Art. 52 da Lei 7.990/2001.'],
['A penalidade de detenção, segundo a Lei 7.990/2001,',['não pode exceder trinta dias e é cumprida em área livre do quartel.','pode chegar a noventa dias em cela.','é aplicada apenas a oficiais.','é cumprida em estabelecimento prisional comum.','prescreve em cento e oitenta dias.'],'Art. 55. A prescrição para a detenção é de três anos (art. 50, § 5º).'],
['A responsabilidade administrativa do policial militar será elidida no caso de absolvição criminal que',['negue a existência do fato ou de sua autoria.','se baseie em falta de provas.','reconheça a prescrição penal.','decorra de vício processual.','aplique o princípio da insignificância.'],'Art. 50, § 5º, "a". Nas demais hipóteses, as esferas são independentes.'],
['Quanto às ordens dos superiores, o policial militar deve',['acatá-las plena e prontamente, salvo as manifestamente ilegais.','cumpri-las mesmo se manifestamente ilegais.','cumpri-las apenas se por escrito.','submetê-las à votação da tropa.','cumpri-las somente após parecer jurídico.'],'Art. 43 da Lei 7.990/2001.']]}
]);

;
D('pen','Direito Penal','especifico',5,[
{t:'Do crime: elementos, consumação e tentativa',r:`
**Crime (visão tripartida):** fato **típico** + **ilícito** + **culpável**.

| Elemento | Componentes |
|---|---|
| Fato típico | Conduta, resultado, nexo causal, tipicidade |
| Ilicitude | Contrariedade ao direito |
| Culpabilidade | **Im**putabilidade, **po**tencial consciência da ilicitude, **ex**igibilidade de conduta diversa |

**Dolo:** quis o resultado (direto) ou assumiu o risco (eventual). **Culpa:** imprudência, negligência ou imperícia. O crime culposo só existe se **previsto em lei**.

| Instituto | O que acontece | Efeito |
|---|---|---|
| **Tentativa** (14, II) | Não consuma por motivo **alheio** à vontade | Pena do consumado, **menos 1/3 a 2/3** |
| **Desistência voluntária** (15) | Para **no meio** da execução | Só responde pelos **atos já praticados** |
| **Arrependimento eficaz** (15) | Terminou a execução, mas **impede** o resultado | Idem |
| **Arrependimento posterior** (16) | Repara o dano **após** consumar, até o recebimento da denúncia, **sem violência** | Pena **menos 1/3 a 2/3** |
| **Crime impossível** (17) | Meio **absolutamente** ineficaz ou objeto **absolutamente** impróprio | Não se pune |

**Não admitem tentativa:** crimes culposos, preterdolosos, unissubsistentes, omissivos próprios e **contravenções**.

> Fórmula de Frank. Tentativa: "quero, mas **não posso**". Desistência: "posso, mas **não quero**".`,
c:[['Pena da tentativa','A do crime consumado, reduzida de 1/3 a 2/3'],['Arrependimento posterior: requisitos','Sem violência ou grave ameaça, reparação voluntária até o recebimento da denúncia'],['Crime impossível','Ineficácia absoluta do meio ou impropriedade absoluta do objeto'],['Elementos da culpabilidade','Imputabilidade, potencial consciência da ilicitude, exigibilidade de conduta diversa']],
q:[
['João dispara contra Pedro, erra e, podendo continuar, decide parar e vai embora. Pedro não se fere. Trata-se de',['desistência voluntária.','tentativa de homicídio punível.','arrependimento posterior.','crime impossível.','arrependimento eficaz.'],'Art. 15 do CP. Ele podia prosseguir e não quis; responde só pelos atos já praticados.'],
['O arrependimento posterior, previsto no art. 16 do Código Penal, exige',['reparação do dano ou restituição da coisa até o recebimento da denúncia, em crime sem violência ou grave ameaça à pessoa.','reparação do dano até a sentença, em qualquer crime.','confissão perante o juiz.','que o crime não tenha se consumado.','perdão expresso da vítima.'],'A pena é reduzida de um a dois terços.'],
['Quem, querendo matar, dispara contra pessoa que já estava morta incorre em',['crime impossível.','homicídio consumado.','homicídio tentado.','desistência voluntária.','arrependimento eficaz.'],'Art. 17: o objeto é absolutamente impróprio.'],
['Diz-se tentado o crime quando, iniciada a execução,',['não se consuma por circunstâncias alheias à vontade do agente.','o agente desiste voluntariamente de prosseguir.','o agente impede a produção do resultado.','o resultado ocorre de forma culposa.','o meio empregado é absolutamente ineficaz.'],'Art. 14, II, do CP.']]},
{t:'Excludentes de ilicitude e de culpabilidade; contravenção',r:`
**Excludentes de ilicitude (art. 23)**

| Causa | Requisitos |
|---|---|
| **Legítima defesa** (25) | Agressão **injusta**, atual ou **iminente**; meios necessários; moderação; direito próprio ou alheio |
| **Estado de necessidade** (24) | Perigo **atual** não provocado por vontade; inevitável; sacrifício não exigível |
| **Estrito cumprimento do dever legal** | Dever imposto por lei; típico do agente público |
| **Exercício regular de direito** | Faculdade permitida pelo direito |

- Quem tem o **dever legal de enfrentar o perigo** não pode alegar estado de necessidade (policial, bombeiro).
- **Excesso** doloso ou culposo é punível em todas.
- **Pacote Anticrime:** é legítima defesa o agente de segurança que repele agressão ou risco de agressão a **vítima refém**, presentes os requisitos.

**Excludentes de culpabilidade**
- Inimputabilidade: menor de 18; doença mental com incapacidade total; embriaguez **completa e acidental** (caso fortuito ou força maior).
- Erro de proibição **inevitável**.
- **Coação moral irresistível** e **obediência hierárquica** a ordem **não manifestamente ilegal** (art. 22).

**Não excluem:** emoção, paixão, embriaguez voluntária ou culposa (art. 28).

**Contravenção penal:** "crime anão". Pena de **prisão simples** ou multa; tentativa **não punível**; ação pública **incondicionada**.

> Policial que atira para se defender: **legítima defesa**. A lei não manda matar, então não é "estrito cumprimento".`,
c:[['Legítima defesa: agressão deve ser','Injusta, atual ou iminente'],['Estado de necessidade: o perigo deve ser','Atual'],['Embriaguez voluntária exclui a pena?','Não'],['Tentativa de contravenção','Não é punível']],
q:[
['Policial que, em confronto, dispara para repelir disparos feitos contra ele age em',['legítima defesa.','estrito cumprimento do dever legal.','estado de necessidade.','exercício regular de direito.','coação moral irresistível.'],'Há agressão injusta atual. Nenhuma lei impõe ao policial o dever de matar.'],
['Não pode alegar estado de necessidade quem',['tinha o dever legal de enfrentar o perigo.','protege direito alheio.','age diante de perigo atual.','não provocou o perigo por sua vontade.','não tinha outro modo de evitar o perigo.'],'Art. 24, § 1º, do CP.'],
['A obediência hierárquica afasta a culpabilidade do subordinado quando a ordem do superior',['não for manifestamente ilegal.','for manifestamente ilegal.','for dada por escrito, ainda que criminosa.','partir de particular.','for contrária à Constituição de modo evidente.'],'Art. 22 do CP. Nesse caso, só o autor da ordem é punível.'],
['Assinale a situação que, por si, não exclui a imputabilidade penal.',['Embriaguez voluntária pelo álcool.','Menoridade de 17 anos.','Embriaguez completa por força maior, com incapacidade total.','Doença mental com total incapacidade de entendimento.','Desenvolvimento mental incompleto com total incapacidade.'],'Art. 28, II, do CP.']]},
{t:'Crimes contra a vida, lesão corporal e rixa',r:`
**Homicídio (art. 121):** simples, reclusão de **6 a 20 anos**; qualificado, **12 a 30 anos**.

- **Privilegiado (§ 1º):** relevante valor social ou moral, ou domínio de violenta emoção **logo após** injusta provocação. Reduz de 1/6 a 1/3.
- **Qualificadoras:** paga ou motivo **torpe**; motivo **fútil**; veneno, fogo, tortura, meio cruel; traição, emboscada; para garantir outro crime; contra autoridade ou agente de segurança em razão da função; arma de fogo de uso restrito; vítima **menor de 14 anos**; **em instituição de ensino** (2025).

**Mudanças recentes**

| Crime | Pena | Lei |
|---|---|---|
| **Feminicídio** (121-A) | **20 a 40 anos** | 14.994/2024: virou crime **autônomo** |
| **Vicaricídio** (121-B) | **20 a 40 anos** | 15.384/2026: matar filho, parente ou dependente para atingir a mulher |

**Lesão corporal (art. 129)**

| Tipo | Exemplos de resultado |
|---|---|
| Leve | O que não é grave |
| **Grave** (§ 1º) | Incapacidade para ocupações por **mais de 30 dias**, perigo de vida, **debilidade** permanente, **aceleração** de parto |
| **Gravíssima** (§ 2º) | Incapacidade permanente, enfermidade incurável, **perda ou inutilização**, deformidade permanente, **aborto** |
| Seguida de morte (§ 3º) | Dolo na lesão, culpa na morte |

**Rixa (art. 137):** briga generalizada, a partir de **3 pessoas**. Quem entra só para **separar** não comete o crime.

> **D**ebilidade é grave; **p**erda é gravíssima. Aceleração é grave; aborto é gravíssima.`,
c:[['Pena do feminicídio hoje','Reclusão de 20 a 40 anos (art. 121-A)'],['Vicaricídio','Matar descendente, ascendente, dependente ou enteado para atingir a mulher (art. 121-B, 2026)'],['Debilidade x perda de membro','Lesão grave x gravíssima'],['Rixa exige quantas pessoas?','No mínimo três']],
q:[
['Com a Lei nº 14.994/2024, o feminicídio passou a ser',['crime autônomo, previsto no art. 121-A do Código Penal.','circunstância atenuante genérica.','qualificadora do crime de lesão corporal.','contravenção penal.','causa de diminuição de pena.'],'Antes era qualificadora do homicídio (art. 121, § 2º, VI). A pena passou a ser de 20 a 40 anos.'],
['A lesão corporal da qual resulta perda ou inutilização de membro é classificada pela doutrina como',['gravíssima.','leve.','grave.','culposa.','privilegiada.'],'Art. 129, § 2º, III. A debilidade permanente de membro é lesão grave (§ 1º).'],
['Comete homicídio privilegiado quem mata',['sob o domínio de violenta emoção, logo em seguida a injusta provocação da vítima.','mediante paga ou promessa de recompensa.','por motivo fútil.','com emprego de veneno.','para assegurar a impunidade de outro crime.'],'Art. 121, § 1º. As demais são qualificadoras.'],
['Sobre o crime de rixa, é correto afirmar que',['não responde por ele quem ingressa apenas para separar os contendores.','exige a presença de duas pessoas.','só existe se houver morte.','é sempre culposo.','exige uso de arma.'],'Art. 137 do CP: "salvo para separar os contendores".']]},
{t:'Crimes contra a liberdade pessoal',r:`
| Crime | Conduta | Detalhes |
|---|---|---|
| **Constrangimento ilegal** (146) | Obrigar, com violência ou ameaça, a fazer o que a lei não manda | Pena em dobro: **mais de 3 pessoas** ou armas |
| **Ameaça** (147) | Prometer mal **injusto e grave** | Palavra, escrito, gesto; em regra depende de **representação** |
| **Perseguição, stalking** (147-A) | Perseguir **reiteradamente** | 6 meses a 2 anos; **representação** |
| **Sequestro e cárcere privado** (148) | Privar da liberdade | 1 a 3 anos |

**Ameaça contra a mulher por razões do sexo feminino:** pena **em dobro** e **sem** necessidade de representação (Lei 14.994/2024).

**Stalking: aumento de metade** se contra criança, adolescente ou idoso; contra mulher por razões da condição feminina; com 2 ou mais pessoas ou com arma.

**Sequestro qualificado (2 a 5 anos)**
- ascendente, descendente, cônjuge ou companheiro, ou maior de 60;
- internação em casa de saúde;
- mais de **15 dias**;
- menor de 18;
- fins **libidinosos**.

**Diferencie**

| Situação | Crime |
|---|---|
| Priva da liberdade, sem pedir nada | Sequestro (148) |
| Priva para pedir **resgate** | Extorsão mediante sequestro (159) |

> Um único episódio **não** é stalking. O tipo exige **reiteração**.`,
c:[['Stalking exige','Perseguição reiterada (art. 147-A)'],['Sequestro qualificado pelo tempo','Mais de 15 dias'],['Sequestro com pedido de resgate','Extorsão mediante sequestro (art. 159)']],
q:[
['O crime de perseguição (art. 147-A do Código Penal) pressupõe que a conduta seja',['reiterada.','praticada com arma.','cometida por funcionário público.','única e isolada.','praticada somente pela internet.'],'O tipo diz "reiteradamente e por qualquer meio". Arma é causa de aumento.'],
['Privar alguém de sua liberdade, mantendo-o em local fechado, sem exigir vantagem, configura',['sequestro e cárcere privado.','extorsão mediante sequestro.','constrangimento ilegal.','ameaça.','roubo.'],'Art. 148. O pedido de vantagem como condição de resgate levaria ao art. 159.'],
['A ameaça, em regra, somente se procede mediante representação. A exceção ocorre quando o crime é cometido',['contra a mulher por razões da condição do sexo feminino.','por escrito.','contra pessoa jurídica.','em local público.','por pessoa embriagada.'],'Lei 14.994/2024: a ação é incondicionada e a pena, aplicada em dobro.']]},
{t:'Crimes contra o patrimônio',r:`
**As penas mudaram em 30/04/2026 (Lei 15.397/2026).** Apostilas antigas estão erradas aqui.

| Crime | Conduta | Pena atual |
|---|---|---|
| **Furto** (155) | Subtrair **sem** violência | **1 a 6 anos** |
| Furto qualificado (§ 4º) | Rompimento, abuso de confiança, chave falsa, 2 ou mais pessoas | 2 a 8 anos |
| **Roubo** (157) | Subtrair **com** violência ou grave ameaça | **6 a 10 anos** |
| Roubo com morte (latrocínio) | § 3º, II | **24 a 30 anos** |
| **Extorsão** (158) | **Constranger a vítima** a fazer algo | 4 a 10 anos |
| **Apropriação indébita** (168) | Já tinha a **posse lícita** e não devolve | 1 a 4 anos |
| **Receptação** (180) | Adquirir ou ocultar produto de crime | **2 a 6 anos** |

**Roubo: aumentos**
- **1/3 até metade:** 2 ou mais pessoas, restrição da liberdade, arma **branca**, e agora também **celular ou eletrônico** e subtração de **arma de fogo**.
- **2/3:** emprego de **arma de fogo**. **Dobro:** arma de uso restrito ou proibido.

**Furto noturno (§ 1º):** agora aumenta de **metade** (antes, 1/3).

**Roubo impróprio (§ 1º):** a violência vem **depois** da subtração, para garantir a coisa ou a impunidade.

**Roubo x extorsão:** no roubo, o agente **toma**. Na extorsão, precisa da **colaboração** da vítima, como fornecer a senha.

> Latrocínio é crime contra o **patrimônio**, não contra a vida.`,
c:[['Pena do furto simples hoje','Reclusão de 1 a 6 anos (Lei 15.397/2026)'],['Pena do roubo simples hoje','Reclusão de 6 a 10 anos (Lei 15.397/2026)'],['Roubo x extorsão','Roubo: o agente toma. Extorsão: depende de ato da vítima.'],['Roubo impróprio','Violência logo após a subtração, para assegurar a coisa ou a impunidade'],['Pena da receptação simples hoje','Reclusão de 2 a 6 anos (Lei 15.397/2026)']],
q:[
['Depois de pegar a bolsa sem violência, o agente ameaça a vítima com uma faca para garantir a fuga com o objeto. Há',['roubo impróprio.','furto qualificado.','extorsão.','apropriação indébita.','receptação.'],'Art. 157, § 1º: a grave ameaça ocorre logo depois da subtração.'],
['Quem obriga a vítima, sob ameaça, a informar a senha e fazer uma transferência bancária comete',['extorsão.','furto mediante fraude.','apropriação indébita.','receptação.','estelionato.'],'Art. 158: a colaboração da vítima é indispensável para a vantagem.'],
['Marcos recebeu um notebook emprestado e, depois, decidiu vendê-lo como se fosse seu. Marcos praticou',['apropriação indébita.','furto simples.','roubo.','receptação.','extorsão.'],'Art. 168: ele já tinha a posse lícita quando inverteu o ânimo.'],
['Após a Lei nº 15.397/2026, a pena de reclusão prevista para o furto simples é de',['1 a 6 anos.','1 a 4 anos.','2 a 8 anos.','4 a 10 anos.','6 meses a 2 anos.'],'A redação anterior era de 1 a 4 anos. Lei penal mais grave não retroage aos fatos anteriores.']]},
{t:'Crimes sexuais, corrupção e tortura',r:`
**Crimes contra a dignidade sexual**

| Crime | Marca |
|---|---|
| **Estupro** (213) | Violência ou grave ameaça; conjunção carnal **ou** outro ato libidinoso; 6 a 10 anos |
| **Importunação sexual** (215-A) | Ato libidinoso **sem anuência**, sem violência; 1 a 5 anos |
| **Assédio sexual** (216-A) | Superior **hierárquico** ou ascendência no trabalho; 1 a 2 anos |
| **Estupro de vulnerável** (217-A) | Menor de **14 anos** ou sem resistência; **10 a 18 anos** desde a Lei 15.280/2025 |

Ação penal: **pública incondicionada** (Lei 13.718/2018).

**Corrupção**

| | Quem | Verbo |
|---|---|---|
| **Passiva** (317) | Funcionário público | **Solicitar, receber**, aceitar promessa |
| **Ativa** (333) | Particular | **Oferecer, prometer** |
| Concussão (316) | Funcionário público | **Exigir** |

São crimes **formais**: consumam-se sem o pagamento.

**Tortura (Lei 9.455/1997)**
- **Fins:** obter **confissão** ou informação; provocar ação criminosa; **discriminação racial ou religiosa**; castigo de quem está sob guarda.
- **Novo inciso III (Lei 15.410/2026):** submeter **mulher, reiteradamente**, a intenso sofrimento no contexto doméstico.
- Pena de **2 a 8 anos**. Quem se **omite**, com dever de evitar ou apurar: detenção de **1 a 4 anos**.
- **Agente público:** aumento de 1/6 a 1/3.
- Condenação: **perda do cargo** e interdição pelo **dobro** da pena.
- Inafiançável, sem graça ou anistia. A CF **não** a declara imprescritível.

> **E**xigir é concuss**ão**; **s**olicitar é corrupção pa**ss**iva; **o**ferecer é corrupção ativa.`,
c:[['Exigir x solicitar vantagem','Concussão x corrupção passiva'],['Importunação sexual','Ato libidinoso sem anuência e sem violência (art. 215-A)'],['Perda do cargo na tortura','Com interdição pelo dobro do prazo da pena'],['Omissão diante da tortura','Detenção de 1 a 4 anos para quem devia evitar ou apurar']],
q:[
['Policial que solicita dinheiro para deixar de lavrar uma ocorrência pratica',['corrupção passiva.','corrupção ativa.','concussão.','prevaricação.','peculato.'],'Art. 317 do CP: "solicitar". Se exigisse, seria concussão. Conforme as circunstâncias, pode haver crime militar.'],
['O particular que oferece vantagem indevida a policial para não ser multado comete',['corrupção ativa, ainda que a oferta seja recusada.','corrupção ativa, somente se a oferta for aceita.','corrupção passiva.','concussão.','apenas ilícito administrativo.'],'Art. 333: crime formal, consumado com a oferta.'],
['Praticar ato libidinoso contra alguém, sem sua anuência e sem violência ou grave ameaça, para satisfazer a própria lascívia, configura',['importunação sexual.','estupro.','assédio sexual.','ato obsceno.','constrangimento ilegal.'],'Art. 215-A, comum em transporte público. O assédio exige relação de superioridade no trabalho.'],
['Sobre a Lei nº 9.455/1997, é correto afirmar que',['quem se omite diante da tortura, tendo o dever de evitá-la ou apurá-la, também é punido.','só agentes públicos podem praticar tortura.','a pena é reduzida quando praticada por agente público.','o crime é afiançável.','a tortura psicológica não é punida.'],'Art. 1º, § 2º. A lei alcança sofrimento físico ou mental, e o agente público tem pena aumentada.']]}
]);

;
D('igu','Igualdade Racial e de Gênero','especifico',5,[
{t:'Igualdade nas Constituições Federal e da Bahia',r:`
**Constituição Federal**

| Artigo | Conteúdo |
|---|---|
| 1º, III | Dignidade da pessoa humana |
| 3º, IV | Promover o bem de todos **sem preconceitos** |
| 4º, VIII | **Repúdio** ao terrorismo e ao racismo |
| 5º, I | Homens e mulheres iguais em direitos e obrigações |
| 5º, XLII | Racismo: **inafiançável, imprescritível**, pena de **reclusão** |

**Constituição da Bahia, Capítulo XXIII, "Do Negro" (arts. 286 a 290)**
- **286:** a sociedade baiana é cultural e historicamente marcada pela presença **afro-brasileira**; racismo é inafiançável e imprescritível.
- **287:** com países de **política oficial de discriminação racial**, o Estado não pode admitir empresas em licitações nem manter intercâmbio cultural ou esportivo oficial.
- **288:** ensino estadual e cursos de formação de servidores **civis e militares** terão disciplina que valorize a participação do negro.
- **289:** publicidade estadual com **mais de duas pessoas** deve incluir uma pessoa **negra**.
- **290:** **20 de novembro**, Dia da Consciência Negra.

**Igualdade formal** (perante a lei) x **material** (tratar os desiguais para reduzir a desigualdade). As **ações afirmativas** buscam a material; o STF validou as cotas raciais (ADPF 186).

> Art. 289 da CE: "**mais de duas** pessoas" significa a partir de três.`,
c:[['CE da Bahia, art. 289','Publicidade estadual com mais de duas pessoas deve incluir uma negra'],['CE da Bahia, art. 290','20 de novembro: Dia da Consciência Negra'],['Igualdade material','Tratar desiguais de modo a reduzir a desigualdade; base das ações afirmativas']],
q:[
['Segundo a Constituição do Estado da Bahia, sempre que for veiculada publicidade estadual com mais de duas pessoas,',['será assegurada a inclusão de uma pessoa da raça negra.','será vedada a presença de crianças.','deverá haver igual número de homens e mulheres.','será necessária autorização legislativa.','deverá ser incluído um servidor público.'],'Art. 289 da Constituição da Bahia.'],
['A Constituição baiana determina a inclusão de disciplina que valorize a participação do negro na formação histórica brasileira',['na rede estadual de ensino e nos cursos de formação do servidor civil e militar.','apenas nas universidades federais.','somente nos cursos de História.','exclusivamente nas escolas particulares.','apenas no curso de formação de oficiais.'],'Art. 288 da Constituição da Bahia.'],
['As ações afirmativas têm por fundamento principal a igualdade',['material.','meramente formal.','tributária.','processual.','contratual.'],'Compensam desigualdades concretas. O STF julgou constitucionais as cotas raciais.']]},
{t:'Estatuto da Igualdade Racial (Lei 12.288/2010)',r:`
**Objetivo (art. 1º):** garantir à população negra a **igualdade de oportunidades**, a defesa dos direitos étnicos e o combate à discriminação.

**Conceitos: a parte mais cobrada**

| Termo | Definição |
|---|---|
| **Discriminação racial** | Distinção, exclusão, restrição ou preferência por raça, cor, descendência ou origem que **anule ou restrinja direitos** |
| **Desigualdade racial** | Diferença **injustificada** de acesso a bens, serviços e oportunidades |
| **Desigualdade de gênero e raça** | Distância social entre **mulheres negras** e os demais segmentos |
| **População negra** | Autodeclarados **pretos e pardos** (critério do IBGE) |
| **Políticas públicas** | Ações, iniciativas e programas do **Estado** |
| **Ações afirmativas** | Programas do **Estado e da iniciativa privada** para corrigir desigualdades |

**Direitos previstos:** saúde, educação, cultura, esporte, **liberdade de crença** e livre exercício dos cultos de matriz africana, acesso à terra e moradia, trabalho, meios de comunicação.

- **Capoeira** é reconhecida como desporto de criação nacional.
- **Sinapir (art. 47):** Sistema Nacional de Promoção da Igualdade Racial. Estados, DF e Municípios participam por **adesão**.
- **Ouvidorias Permanentes (art. 51)** recebem denúncias.

> Discriminação é **ato**. Desigualdade é **situação**. A banca troca as duas definições.`,
c:[['População negra no Estatuto','Pessoas que se autodeclaram pretas e pardas'],['Sinapir','Sistema Nacional de Promoção da Igualdade Racial; adesão dos entes'],['Ações afirmativas são adotadas por quem?','Estado e iniciativa privada'],['Discriminação x desigualdade racial','Ato que restringe direitos x situação injustificada de acesso desigual']],
q:[
['Para o Estatuto da Igualdade Racial, população negra é o conjunto de pessoas que se autodeclaram',['pretas e pardas.','apenas pretas.','pretas, pardas e indígenas.','afrodescendentes com comprovação genealógica.','pretas, com laudo antropológico.'],'Art. 1º, parágrafo único, IV, conforme o quesito cor ou raça do IBGE.'],
['"Toda situação injustificada de diferenciação de acesso e fruição de bens, serviços e oportunidades, em virtude de raça, cor, descendência ou origem nacional ou étnica" é a definição legal de',['desigualdade racial.','discriminação racial.','ação afirmativa.','política pública.','injúria racial.'],'Art. 1º, parágrafo único, II. A discriminação envolve distinção, exclusão, restrição ou preferência.'],
['A participação dos Estados, do Distrito Federal e dos Municípios no Sinapir ocorre',['mediante adesão.','por imposição de lei federal.','por decisão judicial.','por sorteio.','somente em caso de calamidade.'],'Art. 47, § 1º, da Lei 12.288/2010.']]},
{t:'Crimes raciais: Lei 7.716/1989, injúria racial e Lei Caó',r:`
**Lei 7.716/1989:** pune discriminação ou preconceito de **raça, cor, etnia, religião ou procedência nacional**.

**Mudança essencial: Lei 14.532/2023**

| Conduta | Onde está | Pena |
|---|---|---|
| **Injúria racial** (ofender **alguém** por raça, cor, etnia ou procedência) | **Lei 7.716, art. 2º-A** (saiu do CP) | **2 a 5 anos** e multa |
| **Racismo** (praticar, induzir ou incitar contra o **grupo**) | Art. 20 | 1 a 3 anos e multa |
| Racismo em **redes sociais** ou meios de comunicação | Art. 20, § 2º | 2 a 5 anos e multa |
| Injúria por **religião, idade ou deficiência** | **Continua** no CP, art. 140, § 3º | 1 a 3 anos e multa |

**Aumentos**
- Injúria racial com **2 ou mais pessoas:** metade.
- **Racismo recreativo** ("piada", diversão): 1/3 até metade (art. 20-A).
- **Funcionário público** no exercício da função: 1/3 até metade (art. 20-B), nos crimes dos arts. 2º-A e 20.

**Efeitos (arts. 16 e 18):** perda do cargo público e suspensão do estabelecimento por até 3 meses; **não são automáticos**, precisam constar da sentença.

**Lei Caó (7.437/1985):** trata como **contravenção** o preconceito de raça, cor, sexo ou estado civil. A Lei 7.716 elevou o racismo a **crime**. A **Lei 9.459/1997** ampliou a 7.716 com etnia, religião e procedência.

**STF:** homofobia e transfobia são enquadradas na Lei 7.716 (ADO 26).

> Injúria racial hoje é **racismo**: inafiançável e **imprescritível**.`,
c:[['Injúria racial está em qual lei?','Lei 7.716/1989, art. 2º-A, desde a Lei 14.532/2023'],['Pena da injúria racial','Reclusão de 2 a 5 anos e multa'],['Lei Caó (7.437/1985)','Contravenção: preconceito de raça, cor, sexo ou estado civil'],['Racismo recreativo','Aumento de 1/3 até metade (art. 20-A)']],
q:[
['Após a Lei nº 14.532/2023, a injúria em razão de raça, cor, etnia ou procedência nacional',['passou a ser tipificada na Lei nº 7.716/1989.','deixou de ser crime.','tornou-se contravenção penal.','permanece no art. 140 do Código Penal, com pena menor.','passou a depender de queixa-crime.'],'Art. 2º-A da Lei 7.716, com reclusão de 2 a 5 anos e multa. A do art. 140, § 3º, ficou para religião, idade e deficiência.'],
['Sobre os efeitos da condenação previstos na Lei nº 7.716/1989, a perda do cargo pelo servidor público',['não é automática e deve ser motivadamente declarada na sentença.','é automática em qualquer caso.','é vedada pela Constituição.','depende de lei estadual.','só atinge ocupantes de cargo em comissão.'],'Arts. 16 e 18 da Lei 7.716/1989.'],
['A Lei nº 7.437/1985, conhecida como Lei Caó, incluiu entre as contravenções penais atos resultantes de preconceito de raça, cor,',['sexo ou estado civil.','religião ou opinião política.','idade ou deficiência.','origem ou profissão.','renda ou escolaridade.'],'A lei deu nova redação à antiga Lei Afonso Arinos.'],
['Os crimes da Lei nº 7.716/1989 têm a pena aumentada quando ocorrem em contexto de descontração, diversão ou recreação. Essa previsão combate o chamado racismo',['recreativo.','ambiental.','institucional.','religioso.','reverso.'],'Art. 20-A, incluído pela Lei 14.532/2023: aumento de um terço até a metade.']]},
{t:'Lei Maria da Penha (Lei 11.340/2006)',r:`
**Contextos (art. 5º):** unidade **doméstica**, **família** ou relação **íntima de afeto**, **independentemente de coabitação** e de orientação sexual.

**Formas de violência (art. 7º): agora são seis**

| Forma | Ideia |
|---|---|
| Física | Integridade ou saúde corporal |
| Psicológica | Dano emocional, controle, humilhação |
| Sexual | Relação não desejada, impedir contracepção |
| Patrimonial | Reter ou destruir bens e documentos |
| Moral | Calúnia, difamação, injúria |
| **Vicária** (nova) | Violência contra **filhos, parentes ou rede de apoio** para atingir a mulher |

**Afastamento imediato do agressor (art. 12-C)**
1. **Juiz.**
2. **Delegado**, se o Município **não for sede de comarca**.
3. **Policial**, se não for sede de comarca **e não houver delegado disponível**.

Nos casos 2 e 3, o juiz é comunicado em até **24 horas**.

**Prazos e regras**
- Juiz decide as medidas protetivas em **48 horas** (art. 18).
- **Descumprir medida protetiva** (24-A): **reclusão de 2 a 5 anos** e multa; em flagrante, só o **juiz** concede fiança.
- Renúncia à representação: só **perante o juiz**, em audiência, antes do recebimento da denúncia (art. 16).
- **Vedada** pena de cesta básica ou só multa (art. 17).
- **Não se aplica a Lei 9.099/1995** (art. 41).
- **Monitoração eletrônica** é medida protetiva (art. 22, VIII).

> O policial **pode** afastar o agressor, mas só com os **dois** requisitos: sem comarca **e** sem delegado.`,
c:[['Policial pode afastar o agressor quando','O Município não é sede de comarca e não há delegado disponível'],['Pena por descumprir medida protetiva','Reclusão de 2 a 5 anos e multa'],['Violência vicária','Contra filhos, parentes ou rede de apoio, para atingir a mulher'],['Prazo do juiz para as medidas protetivas','48 horas']],
q:[
['Conforme a Lei Maria da Penha, o policial poderá determinar o afastamento imediato do agressor do lar quando',['o Município não for sede de comarca e não houver delegado disponível no momento da denúncia.','a vítima autorizar por escrito, em qualquer Município.','o agressor for reincidente, em qualquer comarca.','houver testemunha presencial.','o Ministério Público não se opuser.'],'Art. 12-C, III. O juiz deve ser comunicado em até 24 horas.'],
['Reter os documentos pessoais e destruir os instrumentos de trabalho da mulher caracterizam violência',['patrimonial.','moral.','psicológica.','física.','sexual.'],'Art. 7º, IV.'],
['Para a aplicação da Lei Maria da Penha às relações íntimas de afeto,',['não se exige coabitação entre agressor e ofendida.','exige-se casamento civil.','exige-se convivência mínima de dois anos.','exige-se que residam no mesmo endereço.','exige-se a existência de filhos em comum.'],'Art. 5º, III. No mesmo sentido, a Súmula 600 do STJ.'],
['A violência contra filho da mulher praticada com o fim de atingi-la passou a ser prevista na Lei Maria da Penha como violência',['vicária.','institucional.','simbólica.','moral.','patrimonial.'],'Art. 7º, VI. Desde 2026, o Código Penal também prevê o vicaricídio (art. 121-B).']]},
{t:'Convenções internacionais e órgãos de igualdade',r:`
| Convenção | Decreto | Ponto-chave |
|---|---|---|
| **Eliminação da Discriminação Racial** (ONU, 1965) | **65.810/1969** | Ações afirmativas **temporárias** não são discriminação |
| **CEDAW** (ONU, 1979) | **4.377/2002** | Discriminação contra a mulher |

**CEDAW: o que cai**
- Discriminação contra a mulher é toda distinção, exclusão ou restrição **baseada no sexo** que prejudique direitos, **independentemente do estado civil**.
- **Medidas especiais temporárias** para acelerar a igualdade **não** são discriminação e cessam quando o objetivo é atingido.
- Proteção à **maternidade** também não é discriminatória.
- Os Estados devem modificar padrões socioculturais e eliminar **estereótipos**.
- Comitê CEDAW acompanha o cumprimento.

**Convenção Racial:** os Estados condenam o **apartheid** e punem a difusão de ideias de superioridade racial. É monitorada pelo comitê **CERD**.

**Órgãos**

| Norma | Órgão |
|---|---|
| Lei Estadual **10.549/2006** | **SEPROMI**, na Bahia: igualdade racial e políticas transversais para as mulheres |
| Lei Federal **10.678/2003** | **SEPPIR**, da Presidência da República |

A Lei 12.212/2011 alterou a estrutura baiana e criou a **Secretaria de Políticas para as Mulheres**. A SEPPIR foi extinta em reformas posteriores; hoje o tema cabe ao Ministério da Igualdade Racial.

> **SEPROMI** é estadual (Bahia). **SEPPIR** era federal.`,
c:[['CEDAW: tema e decreto','Discriminação contra a mulher; Decreto 4.377/2002'],['Medidas especiais temporárias são discriminação?','Não; cessam quando a igualdade é alcançada'],['SEPROMI','Secretaria de Promoção da Igualdade da Bahia (Lei 10.549/2006)'],['Decreto 65.810/1969','Convenção sobre a Eliminação de Todas as Formas de Discriminação Racial']],
q:[
['De acordo com a CEDAW, a adoção de medidas especiais de caráter temporário destinadas a acelerar a igualdade de fato entre homem e mulher',['não se considera discriminação.','é vedada aos Estados.','constitui discriminação inversa punível.','deve ser permanente.','depende de autorização da ONU.'],'Art. 4º, item 1. As medidas cessam quando os objetivos são alcançados.'],
['A Convenção Internacional sobre a Eliminação de Todas as Formas de Discriminação Racial foi promulgada no Brasil pelo',['Decreto nº 65.810/1969.','Decreto nº 4.377/2002.','Decreto nº 678/1992.','Decreto nº 591/1992.','Decreto-Lei nº 2.848/1940.'],'4.377 é a CEDAW; 678, o Pacto de São José; 591, o PIDESC; e o DL 2.848 é o Código Penal.'],
['No Estado da Bahia, a Lei nº 10.549/2006 está relacionada à criação da',['Secretaria de Promoção da Igualdade (SEPROMI).','Secretaria de Políticas de Promoção da Igualdade Racial da Presidência (SEPPIR).','Fundação Cultural Palmares.','Defensoria Pública da União.','Comissão Interamericana de Direitos Humanos.'],'A SEPPIR era federal, criada pela Lei 10.678/2003.']]}
]);

;
D('mil','Direito Penal Militar','especifico',5,[
{t:'Crime militar: noção geral',r:`
**Base:** Código Penal Militar (**CPM, Decreto-Lei 1.001/1969**), atualizado pela **Lei 14.688/2023**.

**Crime militar em tempo de paz (art. 9º)**
- **Inciso I:** previstos **só** no CPM ou definidos de modo diferente na lei comum.
- **Inciso II:** previstos no CPM **e na legislação penal comum**, quando praticados nas situações da lei. Exemplos: por militar da ativa contra militar na mesma situação; por militar **em serviço** contra civil.

| | Propriamente militar | Impropriamente militar |
|---|---|---|
| Quem pratica | Só militar | Militar ou civil |
| Exemplos | **Deserção**, abandono de posto, dormir em serviço | Peculato, homicídio, furto |

**Quem julga o PM**
- **Justiça Militar Estadual:** crimes militares dos militares dos Estados. Ela **não julga civil**.
- **Tribunal do Júri:** crime **doloso contra a vida de civil** praticado por militar estadual.

**Superior (art. 24):** quem ocupa posição hierárquica superior **ou** quem, pela **função**, exerce autoridade sobre outro de igual posto ou graduação.

> PM que comete homicídio doloso contra **civil** vai a **júri popular**, na Justiça comum.`,
c:[['Lei que reformou o CPM','Lei 14.688/2023'],['PM que mata civil dolosamente: quem julga?','Tribunal do Júri, na Justiça comum'],['Justiça Militar Estadual julga civil?','Não'],['Exemplo de crime propriamente militar','Deserção']],
q:[
['O homicídio doloso praticado por policial militar em serviço contra civil é julgado',['pelo Tribunal do Júri.','pela Justiça Militar da União.','pelo Comandante-Geral.','pelo Conselho de Disciplina.','pelo Superior Tribunal Militar.'],'Art. 125, § 4º, da CF e art. 9º, § 1º, do CPM.'],
['É exemplo de crime propriamente militar',['a deserção.','o furto.','o homicídio.','o peculato.','a lesão corporal.'],'Só o militar pode desertar. Os demais existem também na lei penal comum.']]},
{t:'Motim, revolta, conspiração e aliciação',r:`
| Crime | Artigo | O que é | Pena |
|---|---|---|---|
| **Motim** | 149 | **Reunirem-se** militares contra ordem, recusando obediência, ocupando quartel... | Reclusão, 4 a 8 anos (1/3 a mais para os cabeças) |
| **Revolta** | 149, p. único | Motim com agentes **armados** | Reclusão, 8 a 20 anos (1/3 a mais para os cabeças) |
| Organização de grupo para violência | 150 | 2 ou mais, com **armamento militar**, praticando violência | Reclusão, 4 a 8 anos |
| Omissão de lealdade militar | 151 | Saber do motim e **não comunicar** | Reclusão, 3 a 5 anos |
| **Conspiração** | 152 | **Concertarem-se** (combinarem) para o motim | Reclusão, 3 a 5 anos |
| **Aliciação** | 154 | **Aliciar** militar para esses crimes | Reclusão, 2 a 4 anos |
| Incitamento | 155 | Incitar à desobediência ou a crime militar | Reclusão, 2 a 4 anos |

**Conspiração: isenção de pena** para quem, **antes da execução** e quando ainda era possível evitar as consequências, **denuncia** o ajuste de que participou.

As penas de motim e revolta somam-se às da **violência** (art. 153).

> **Motim + armas = Revolta.** Só combinou? **Conspiração**. Só convidou? **Aliciação**.`,
c:[['Diferença entre motim e revolta','Na revolta os agentes estão armados'],['Conspiração','Concertarem-se militares para praticar motim ou revolta (art. 152)'],['Isenção de pena na conspiração','Quem denuncia o ajuste antes da execução, quando ainda era possível evitar as consequências'],['Aliciação','Aliciar militar para motim, revolta ou crimes do capítulo (art. 154)']],
q:[
['O que diferencia a revolta do motim, no Código Penal Militar, é',['o fato de os agentes estarem armados.','a participação de civis.','a ocorrência de morte.','a presença de um oficial.','a duração superior a 24 horas.'],'Art. 149, parágrafo único.'],
['Militares que combinam entre si a prática de motim, sem iniciá-lo, cometem',['conspiração.','revolta.','aliciação.','reunião ilícita.','insubordinação.'],'Art. 152: "concertarem-se militares para a prática do crime previsto no art. 149".'],
['No crime de conspiração, é isento de pena aquele que',['denuncia o ajuste de que participou, antes da execução e quando ainda era possível evitar as consequências.','confessa após a execução do motim.','é primário e de bom comportamento.','ocupa graduação inferior à dos demais.','repara o dano até a sentença.'],'Art. 152, parágrafo único, do CPM.']]},
{t:'Violência, desrespeito, insubordinação e reunião ilícita',r:`
| Crime | Artigo | Conduta | Pena |
|---|---|---|---|
| **Violência contra superior** | 157 | Praticar violência | Detenção, 3 meses a 2 anos |
| ...se for **comandante** da unidade ou oficial-general | 157, § 1º | | Reclusão, 3 a 9 anos |
| **Violência contra militar de serviço** | 158 | Oficial de dia, sentinela, vigia, plantão | Reclusão, 3 a 8 anos |
| **Desrespeito a superior** | 160 | **Diante de outro militar** | Detenção, 3 meses a 1 ano |
| **Recusa de obediência** | 163 | Recusar ordem sobre **assunto de serviço** | Detenção, 1 a 2 anos |
| **Reunião ilícita** | 165 | Reunir militares para **discutir ato de superior** ou disciplina | Detenção: 6 meses a 1 ano (promove); 2 a 6 meses (participa) |
| **Publicação ou crítica indevida** | 166 | Publicar documento oficial sem licença ou **criticar publicamente** ato de superior | Detenção, 2 meses a 1 ano |
| **Resistência** | 177 | **Opor-se a ato legal** com ameaça ou violência | Detenção, 6 meses a 2 anos |

**Agravantes da violência contra superior:** com **arma**, mais 1/3; em **serviço**, mais 1/6; se resulta **lesão**, somam-se as penas; se resulta **morte**, reclusão de 12 a 30 anos.

**Resistência com morte:** reclusão de **6 a 20 anos** (§ 1º-A, incluído em 2023).

> **Desrespeito** exige outro militar presente. **Desacato** (art. 298) ofende a dignidade ou deprime a autoridade, e é mais grave.`,
c:[['Desrespeito a superior exige','Que ocorra diante de outro militar (art. 160)'],['Recusa de obediência refere-se a','Ordem sobre assunto de serviço ou dever legal (art. 163)'],['Reunião ilícita','Reunir militares para discutir ato de superior ou assunto de disciplina (art. 165)'],['Violência contra superior com arma','Aumento de um terço']],
q:[
['O crime de desrespeito a superior, no CPM, configura-se quando a conduta ocorre',['diante de outro militar.','em qualquer local, sem testemunhas.','somente em tempo de guerra.','apenas por escrito.','fora da unidade militar.'],'Art. 160: "Desrespeitar superior diante de outro militar".'],
['Militar que se nega a cumprir ordem de superior sobre assunto de serviço pratica',['recusa de obediência.','desacato a superior.','abandono de posto.','motim.','reunião ilícita.'],'Art. 163. No motim há reunião de militares.'],
['Promover reunião de militares para discutir ato de superior ou assunto atinente à disciplina militar é crime de',['reunião ilícita.','conspiração.','aliciação.','revolta.','publicação indevida.'],'Art. 165, com pena maior para quem promove a reunião.'],
['Opor-se à execução de ato legal, mediante ameaça ou violência ao executor, tipifica',['resistência.','desobediência.','desrespeito a superior.','insubordinação.','deserção.'],'Art. 177. Na desobediência (art. 301) não há violência nem ameaça.']]},
{t:'Crimes contra o serviço e o dever militar',r:`
| Crime | Artigo | Conduta | Pena |
|---|---|---|---|
| **Deserção** | 187 | Ausentar-se sem licença por **mais de 8 dias** | Detenção, 6 meses a 2 anos; oficial, agravada |
| Casos assimilados | 188 | Não voltar em 8 dias após trânsito, férias, licença ou pena | Igual |
| **Abandono de posto** | 195 | Deixar o posto ou serviço **antes do fim**, sem ordem | Detenção, 3 meses a 1 ano |
| **Descumprimento de missão** | 196 | Deixar de desempenhar a missão | Detenção, 6 meses a 2 anos |
| **Embriaguez em serviço** | 202 | Embriagar-se em serviço **ou apresentar-se embriagado** | Detenção, 6 meses a 2 anos |
| **Dormir em serviço** | 203 | Em serviço de sentinela, vigia, plantão, ronda... | Detenção, 3 meses a 1 ano |

**Deserção: redução (art. 189)**
- Apresentação voluntária em até **8 dias** após a consumação: **metade**.
- Mais de 8 e até **60 dias:** **um terço**.
- Deserção em fronteira ou país estrangeiro: **aumento** de um terço.

**Descumprimento de missão:** oficial, mais 1/3; função de **comando**, mais metade; admite forma **culposa**.

**Compare os prazos**

| Situação | Prazo | Norma |
|---|---|---|
| Ausente | mais de **24 horas** | Estatuto da PMBA |
| Desertor | mais de **8 dias** | CPM |

> Abandono de posto é **instantâneo**: não há prazo mínimo.`,
c:[['Prazo da deserção','Mais de 8 dias (art. 187)'],['Apresentação voluntária em até 8 dias','Pena reduzida de metade (art. 189)'],['Embriaguez em serviço','Embriagar-se em serviço ou apresentar-se embriagado (art. 202)'],['Abandono de posto tem prazo mínimo?','Não']],
q:[
['Consuma-se a deserção, prevista no art. 187 do CPM, quando o militar se ausenta, sem licença, por mais de',['oito dias.','vinte e quatro horas.','três dias.','quinze dias.','trinta dias.'],'Após 24 horas o PM é considerado ausente pelo Estatuto; a deserção exige mais de oito dias.'],
['O militar que deixa o local de serviço antes de terminá-lo, sem ordem superior, comete',['abandono de posto.','deserção.','descumprimento de missão.','recusa de obediência.','reunião ilícita.'],'Art. 195. Não há prazo mínimo de ausência.'],
['O militar que se apresenta embriagado para prestar serviço',['comete crime militar, ainda que não tenha bebido durante o serviço.','só comete crime se beber durante o serviço.','pratica apenas transgressão disciplinar.','comete contravenção penal comum.','é isento de pena se confessar.'],'Art. 202: "embriagar-se o militar, quando em serviço, ou apresentar-se embriagado para prestá-lo".']]},
{t:'Crimes contra a Administração Militar e o dever funcional',r:`
| Crime | Artigo | Conduta | Pena |
|---|---|---|---|
| **Desacato a superior** | 298 | Ofender **dignidade ou decoro**, ou deprimir a autoridade | Reclusão, até 4 anos |
| **Desacato a militar** | 299 | Militar em função militar ou em razão dela | Detenção, 6 meses a 2 anos |
| **Desobediência** | 301 | Desobedecer **ordem legal** de autoridade militar | Detenção, até 6 meses |
| **Peculato** | 303 | **Apropriar-se** ou **desviar** bem de que tem posse pelo cargo | Reclusão, 3 a 15 anos |
| **Peculato-furto** | 303, § 2º | **Não tem a posse**, mas subtrai valendo-se da função | Igual |
| Peculato culposo | 303, § 3º | Culpa que permite crime de outro | Detenção, 3 meses a 1 ano |
| **Concussão** | 305 | **Exigir** vantagem indevida | Reclusão, 2 a 8 anos |
| **Prevaricação** | 319 | Retardar ou omitir ato de ofício por **interesse ou sentimento pessoal** | Detenção, 6 meses a 2 anos |

**Peculato:** valor superior a **20 salários mínimos** aumenta a pena em 1/3.
**Peculato culposo:** reparar o dano **antes** da sentença irrecorrível **extingue** a punibilidade; **depois**, reduz a pena à metade.

**Não confunda**

| Conduta | Crime |
|---|---|
| Exigir | Concussão |
| Solicitar ou receber | Corrupção passiva |
| Por amizade, raiva ou preguiça | Prevaricação |

> Pre**vari**cação: por interesse **pessoal**, sem vantagem em dinheiro de terceiro.`,
c:[['Peculato x peculato-furto','Tem a posse pelo cargo x não tem a posse, mas usa a facilidade da função'],['Prevaricação','Retardar ou deixar de praticar ato de ofício por interesse ou sentimento pessoal'],['Concussão militar','Exigir vantagem indevida em razão da função (art. 305)'],['Peculato culposo: reparar antes da sentença irrecorrível','Extingue a punibilidade']],
q:[
['Policial militar que, sem ter a posse do bem, o subtrai valendo-se da facilidade proporcionada pela função comete',['peculato-furto.','peculato culposo.','apropriação indébita simples.','concussão.','prevaricação.'],'Art. 303, § 2º, do CPM.'],
['Deixar de praticar ato de ofício para satisfazer sentimento pessoal caracteriza',['prevaricação.','concussão.','peculato.','desobediência.','desacato.'],'Art. 319 do CPM.'],
['Militar que exige dinheiro de comerciante, em razão da função, para não fiscalizá-lo pratica',['concussão.','corrupção ativa.','prevaricação.','peculato.','resistência.'],'Art. 305: o verbo é "exigir". A corrupção ativa é de quem oferece.'],
['Ofender a dignidade ou o decoro de superior, ou procurar deprimir-lhe a autoridade, configura',['desacato a superior.','desrespeito a superior.','desobediência.','recusa de obediência.','crítica indevida.'],'Art. 298. O desrespeito (art. 160) é subsidiário e exige a presença de outro militar.']]}
]);

;
const TEMAS_REDACAO=[
['Segurança pública e participação da comunidade','A Constituição diz que a segurança é dever do Estado e responsabilidade de todos. Como a comunidade pode participar sem substituir o Estado?'],
['Violência contra a mulher: por que ela persiste','A lei ficou mais rígida, mas os casos continuam. O que falta além da punição?'],
['Tecnologia e reconhecimento facial na segurança','A tecnologia ajuda a localizar foragidos, mas pode errar e invadir a privacidade. Como equilibrar?'],
['Racismo estrutural na sociedade brasileira','De que modo as instituições podem reduzir desigualdades raciais?'],
['Desinformação e seus efeitos na vida coletiva','Como a mentira espalhada nas redes afeta a democracia, a saúde e a segurança?'],
['Juventude, educação e prevenção da violência','A escola e o esporte podem competir com o crime pela atenção dos jovens?'],
['Uso excessivo de telas por crianças e adolescentes','A quem cabe impor limites: família, escola, empresas ou Estado?'],
['Saúde mental dos profissionais de segurança','Por que cuidar de quem cuida também é proteger a população?'],
['Mobilidade urbana e qualidade de vida','Como o deslocamento diário reproduz a desigualdade nas cidades?'],
['Mudanças climáticas e desastres urbanos','Enchentes e deslizamentos atingem mais os pobres. O que fazer antes da chuva?'],
['Intolerância religiosa em um país diverso','Como garantir, na prática, a liberdade de crença, em especial das religiões de matriz africana?'],
['Uso progressivo da força pela polícia','Por que a autoridade depende do respeito aos limites legais?'],
['Trabalho por aplicativos e proteção social','É possível conciliar flexibilidade e direitos?'],
['Envelhecimento da população brasileira','O país está preparado para ter mais idosos do que crianças?'],
['Patrimônio cultural baiano e identidade','Por que preservar festas, ofícios e lugares de memória é também investir no futuro?']];
const MUDANCAS=[
['3 dez 2026','EC 142: novo art. 144','Polícia ferroviária federal sai do rol; polícias municipais entram. A PRF passa a atuar também em ferrovias e hidrovias federais. A função da PM não muda.','con-4'],
['2026','EC 141: jornada de trabalho','O art. 7º passa a prever até 40 horas semanais e dois dias de repouso, com regras de transição.','con-1'],
['20 mai 2026','Lei 15.410: tortura','Submeter mulher, reiteradamente, a intenso sofrimento no contexto doméstico entra na Lei de Tortura.','pen-5'],
['30 abr 2026','Lei 15.397: furto, roubo e receptação','Furto simples: 1 a 6 anos. Roubo simples: 6 a 10 anos. Latrocínio: 24 a 30 anos. Receptação: 2 a 6 anos.','pen-4'],
['9 abr 2026','Lei 15.384: vicaricídio','Novo crime (art. 121-B): matar filho, parente ou dependente para atingir a mulher. 20 a 40 anos.','pen-2'],
['5 dez 2025','Lei 15.280: estupro de vulnerável','Pena passa a ser de 10 a 18 anos e multa.','pen-5'],
['9 out 2024','Lei 14.994: feminicídio','Vira crime autônomo (art. 121-A), com pena de 20 a 40 anos. Descumprir medida protetiva: 2 a 5 anos.','pen-2'],
['20 set 2023','Lei 14.688: Código Penal Militar','Atualiza o CPM para alinhá-lo ao Código Penal e à Constituição.','mil-0'],
['11 jan 2023','Lei 14.532: injúria racial','Passa para a Lei do Racismo, com pena de 2 a 5 anos.','igu-2']];
const FONTES=[
['Edital SAEB/05/2022 (FCC)','https://extranet.fcc.org.br/cfa3/arquivos/683/5183.pdf'],
['Estatuto dos PMs da Bahia, Lei 7.990/2001','https://www.legislabahia.ba.gov.br/documentos/lei-no-7990-de-27-de-dezembro-de-2001'],
['Constituição do Estado da Bahia','https://www.legislabahia.ba.gov.br/documentos/constituicao-do-estado-da-bahia-de-05-de-outubro-de-1989'],
['Constituição Federal atualizada','https://www2.camara.leg.br/legin/fed/consti/1988/constituicao-1988-5-outubro-1988-322142-normaatualizada-pl.html'],
['Código Penal atualizado','https://www2.camara.leg.br/legin/fed/declei/1940-1949/decreto-lei-2848-7-dezembro-1940-412868-normaatualizada-pe.html'],
['Código Penal Militar atualizado','https://www2.camara.leg.br/legin/fed/declei/1960-1969/decreto-lei-1001-21-outubro-1969-376258-normaatualizada-pe.html'],
['Lei Maria da Penha','https://www2.camara.leg.br/legin/fed/lei/2006/lei-11340-7-agosto-2006-545133-normaatualizada-pl.html'],
['Estatuto da Igualdade Racial','https://www2.camara.leg.br/legin/fed/lei/2010/lei-12288-20-julho-2010-607324-normaatualizada-pl.html'],
['Provas da FCC (site da banca)','https://www.concursosfcc.com.br'],
['Notícias do próximo concurso (Gran)','https://blog.grancursosonline.com.br/concurso-pm-ba/']];

;
const CHAVE='pmba1',$=s=>document.querySelector(s),tela=$('#tela');
const PADRAO={perfil:null,temas:{},resp:[],sims:[],cards:{},red:[],taf:[],ativ:{},foco:{},grupo:[],sim:null,feitos:{},tema:''};
let st=ler();
function ler(){try{return{...structuredClone(PADRAO),...JSON.parse(localStorage.getItem(CHAVE)||'{}')}}catch(e){return structuredClone(PADRAO)}}
function salvar(){try{localStorage.setItem(CHAVE,JSON.stringify(st))}catch(e){avisar('Não consegui salvar neste aparelho. Confira o espaço livre ou saia da aba anônima.')}}
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(n,c=0)=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:c,maximumFractionDigits:c});
const br=(s,o={day:'2-digit',month:'2-digit'})=>data(s).toLocaleDateString('pt-BR',o);
const pl=(n,s,p)=>num(n)+' '+(n===1?s:p);
let tAv;function avisar(t){const a=$('#aviso');a.textContent=t;a.classList.add('on');clearTimeout(tAv);tAv=setTimeout(()=>a.classList.remove('on'),3800)}
const atividade=(n=1)=>{const d=dia();st.ativ[d]=(st.ativ[d]||0)+n};

/* Texto dos resumos */
function frase(s,it=true){s=h(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/~~(.+?)~~/g,'<s>$1</s>');return it?s.replace(/(^|[^*\w])\*([^\s*][^*]*?[^\s*]|[^\s*])\*(?!\w)/g,'$1<em>$2</em>'):s}
function md(t){const L=t.trim().split('\n');let o='',i=0;const cel=l=>l.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(c=>frase(c.trim().replace(/\\\|/g,'|')));
  while(i<L.length){const l=L[i];
    if(/^\|/.test(l)&&/^\|[\s:|-]+$/.test(L[i+1]||'')){const c=cel(l);i+=2;let b='';while(/^\|/.test(L[i]||''))b+='<tr>'+cel(L[i++]).map(x=>`<td>${x}</td>`).join('')+'</tr>';o+=`<div class="rol" tabindex="0" role="region" aria-label="Tabela"><table><thead><tr>${c.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${b}</tbody></table></div>`;continue}
    if(/^- /.test(l)){o+='<ul>';while(/^- /.test(L[i]||''))o+=`<li>${frase(L[i++].slice(2))}</li>`;o+='</ul>';continue}
    if(/^\d+\. /.test(l)){o+='<ol>';while(/^\d+\. /.test(L[i]||''))o+=`<li>${frase(L[i++].replace(/^\d+\. /,''))}</li>`;o+='</ol>';continue}
    if(/^> /.test(l)){o+=`<blockquote><p>${frase(l.slice(2))}</p></blockquote>`;i++;continue}
    if(l.trim())o+=`<p>${frase(l)}</p>`;i++}
  return o}

/* Dados derivados */
const lidos=()=>Object.fromEntries(Object.entries(st.temas).filter(([,v])=>v.lido).map(([k,v])=>[k,v.lido]));
const vencidos=()=>Object.entries(st.temas).filter(([k,v])=>v.prox&&v.prox<=dia()&&tema(k)).map(([k])=>k);
const cartoes=()=>temas().filter(t=>st.temas[t.k]?.lido).flatMap(t=>t.c.map((c,i)=>({k:t.k+'-c'+i,c,t}))).filter(c=>!st.cards[c.k]||st.cards[c.k].v<=dia());
const plano=()=>planejar({hoje:dia(),horas:st.perfil.horas,dias:st.perfil.dias,prova:st.perfil.prova,lidos:lidos()});
function ultimas(){const u={};st.resp.forEach(r=>{if(questao(r.k))u[r.k]=r.ok});return u}
const erradas=()=>Object.entries(ultimas()).filter(([,ok])=>!ok).map(([k])=>k);
function desempenho(){return MATERIAS.map(m=>{const r=st.resp.filter(x=>x.k.startsWith(m.id+'-'));const ac=r.filter(x=>x.ok).length;return{m,n:r.length,ac,p:r.length?ac/r.length*100:null}})}
function projecao(){const d=desempenho().filter(x=>x.n>=5),peso=d.reduce((s,x)=>s+x.m.peso,0);return{peso,nota:peso?d.reduce((s,x)=>s+x.p*x.m.peso,0)/peso:null}}
function sequencia(){let n=0,d=dia();if(!st.ativ[d])d=mais(d,-1);while(st.ativ[d]){n++;d=mais(d,-1)}return n}
function lerTema(k,on){if(on){st.temas[k]={lido:dia(),rev:0,prox:mais(dia(),1)};atividade()}else delete st.temas[k];salvar()}

/* Navegação */
const ICO={hoje:'<path d="M3 11 12 4l9 7v9H3z"/>',cronograma:'<path d="M4 6h16v14H4zM4 11h16M8 3v5M16 3v5"/>',mat:'<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',tre:'<path d="M3 6l2 2 3-4M3 16l2 2 3-4M12 6h9M12 16h9"/>',simulado:'<path d="M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6"/>',rev:'<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"/>',desempenho:'<path d="M4 20h16M7 16v-5M12 16V5M17 16V9"/>',redacao:'<path d="M4 20l1-5L16 4l4 4L9 19z"/>',taf:'<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>',edital:'<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7"/>',ajustes:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4"/>',mais:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const ICM={'':'hoje',materias:'mat',questoes:'tre',revisao:'rev'};
const CC={by:['CC BY 2.0','https://creativecommons.org/licenses/by/2.0/deed.pt-br'],sa:['CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br']},CM='https://commons.wikimedia.org/wiki/File:';
const FOTOS={viatura:['Viatura da PM da Bahia ao entardecer','Ixocactus','sa','Cambur%C3%A3o_da_PM_da_Bahia,_2023_05.jpg','55% 60%'],
 aereo:['Helicóptero do Grupamento Aéreo da PM da Bahia','Secom Bahia','by','Helic%C3%B3ptero_da_Pol%C3%ADcia_Militar_da_Bahia.jpg','45% 72%'],
 tropa:['Soldados da PM da Bahia em formação','Fotos GOVBA','by','Comemora%C3%A7%C3%A3o_pelos_185_Anos_de_Cria%C3%A7%C3%A3o_da_PM_-_4389966358.jpg','50% 12%'],
 patrulha:['Patrulha noturna da PM em Feira de Santana','Jaques Wagner Governador','by','Opera%C3%A7%C3%A3o_de_Prote%C3%A7%C3%A3o_ao_Cidad%C3%A3o_da_Pol%C3%ADcia_Militar_em_Feira_de_Santana_(4786613132).jpg','50% 12%']};
const capa=(f,corpo,g='')=>`<header class="capa ${g}"><div>${corpo}</div><figure><img src="foto-${f}.webp" alt="${FOTOS[f][0]}" style="object-position:${FOTOS[f][4]}"><figcaption><a href="#/creditos">Foto: ${FOTOS[f][1]}</a></figcaption></figure></header>`;
const MENU=[['','Hoje'],['cronograma','Cronograma'],['materias','Matérias e resumos'],['questoes','Questões'],['simulado','Simulados'],['revisao','Revisão'],['desempenho','Desempenho'],['redacao','Redação'],['taf','Teste físico'],['edital','Edital'],['ajustes','Ajustes']];
const BARRA=[['','Hoje','hoje'],['materias','Matérias','mat'],['questoes','Questões','tre'],['revisao','Revisão','rev'],['mais','Mais','mais']];
const rota=()=>location.hash.replace(/^#\/?/,'').split('/').map(decodeURIComponent);
function menu(r){$('#menu').innerHTML=MENU.map(([u,n])=>`<a href="#/${u}"${r===u?' aria-current="page"':''}>${ic(ICM[u]||u)}${n}</a>`).join('');
  const nb=BARRA.some(b=>b[0]===r)?r:'mais';$('#barra').innerHTML=BARRA.map(([u,n,i])=>`<a href="#/${u}"${nb===u?' aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[i]}</svg>${n}</a>`).join('')}
const topo=(t,s='',ex='',f)=>f?capa(f,`<h1>${t}</h1>${s?`<p>${s}</p>`:''}${ex?`<div class="linha">${ex}</div>`:''}`):`<header class="topo"><div><h1>${t}</h1>${s?`<p>${s}</p>`:''}</div>${ex}</header>`;

/* ---------- Telas ---------- */
const T={};
const DIAS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
function formPerfil(p={}){p={nome:'',horas:3.5,dias:[1,2,3,4,5,6],prova:'',...p};
 return `<form data-form="perfil" class="bloco" style="max-width:620px">
 <label class="campo">Seu nome<input name="nome" required maxlength="30" autocomplete="given-name" value="${h(p.nome)}"></label>
 <label class="campo">Tempo de estudo por dia<select name="horas">${[[1,'1 hora'],[2,'2 horas'],[3.5,'3 a 4 horas'],[5,'5 horas ou mais']].map(([v,n])=>`<option value="${v}"${v==p.horas?' selected':''}>${n}</option>`).join('')}</select></label>
 <fieldset><legend>Dias de estudo</legend><div class="linha dias">${DIAS.map((n,i)=>`<label><input type="checkbox" name="dias" value="${i}"${p.dias.includes(i)?' checked':''}> ${n}</label>`).join('')}</div><small>O último dia marcado da semana vira dia de simulado e redação.</small></fieldset>
 <label class="campo">Data da prova, se já souber<input type="date" name="prova" min="${mais(dia(),1)}" value="${h(p.prova||'')}"><small>O novo edital ainda não saiu. Deixe em branco e preencha depois.</small></label>
 <button class="bt p">Salvar</button></form>`}

T['']=()=>{
 if(!st.perfil)return capa('viatura',`<h1>Sua preparação para Soldado da PM da Bahia</h1><p>Um plano diário com as 12 matérias do último edital, resumos, ${questoes().length} questões comentadas e simulados no formato da prova.</p><div class="linha"><button class="bt p" data-a="montar">Montar meu plano</button></div>`,'g')+`<h2 id="montar" style="margin:8px 0 14px">Seu plano em um minuto</h2><div class="duas">${formPerfil()}<section class="bloco"><h2>Como vai funcionar</h2>${[['cronograma','Todo dia, uma lista pronta','Temas novos, revisão e questões na medida do seu tempo.'],['rev','Revisão na hora certa','Cada tema volta depois de 1, 7 e 30 dias.'],['simulado','Simulado toda semana','80 questões, com cronômetro e corte de 60 pontos.'],['desempenho','Você vê onde perde pontos','Gráficos por matéria mostram o que estudar primeiro.']].map(([i,a,b])=>`<div class="marco ok">${ic(i)}<div><b>${a}</b><small>${b}</small></div></div>`).join('')}</section></div>`;
 const p=plano(),hj=p.dias[0]?.d===dia()?p.dias[0]:null,v=vencidos(),c=cartoes().length,err=erradas().length,L=lidos(),nl=Object.keys(L).filter(tema).length,tt=temas().length,pr=projecao();
 const feitas=st.resp.filter(r=>r.d===dia()).length;
 let tar='';
 if(hj?.tipo==='simulado'){const s=st.sims.some(x=>x.d===dia()),r=st.red.some(x=>x.d===dia());tar+=linhaTar(s,'#/simulado','Fazer o simulado da semana','80 questões, como na prova')+linhaTar(r,'#/redacao','Escrever uma redação','20 a 30 linhas, à mão se puder')}
 else if(hj)tar+=hj.itens.map(k=>tarTema(k,hj.tipo==='reforco')).join('');
 if(v.length)tar+=linhaTar(false,'#/revisao',`Revisar ${pl(v.length,'tema','temas')}`,'Está na hora de rever, antes de esquecer');
 if(c)tar+=linhaTar(false,'#/revisao/cartoes',`Passar ${pl(c,'cartão','cartões')} de memória`,'Leva poucos minutos');
 if(hj?.tipo!=='simulado'){tar+=linhaTar(feitas>=20,'#/questoes','Resolver 20 questões',`${feitas} de 20 respondidas hoje`)}
 const falta=st.perfil.prova?entre(dia(),st.perfil.prova):null;
 const novo=hj?.tipo==='estudo'&&hj.itens.find(k=>!st.temas[k]?.lido);
 const cta=novo?[`#/materias/${tema(novo).mat}/${novo}`,'Estudar agora']:hj?.tipo==='simulado'?['#/simulado','Fazer o simulado']:v.length?['#/revisao','Revisar agora']:['#/questoes','Resolver questões'];
 return capa('viatura',`<h1>Olá, ${h(st.perfil.nome)}</h1><p>${data(dia()).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase())}</p>${falta>0?`<div class="conta"><b>${num(falta)}</b><span>${falta===1?'dia':'dias'} para a prova</span></div>`:falta===0?'<p><strong>A prova é hoje. Boa prova!</strong></p>':''}
 <div class="prog" role="img" aria-label="${nl} de ${tt} temas estudados"><i style="width:${nl/tt*100}%"></i></div><p><strong>${nl} de ${tt}</strong> temas do edital. ${p.sobra?`Nesse ritmo, ${pl(p.sobra,'tema fica','temas ficam')} de fora até a prova.`:p.fim&&nl<tt?`Nesse ritmo, você termina em ${br(p.fim,{day:'numeric',month:'long'})}.`:'Primeira volta concluída.'}</p>
 <div class="linha"><a class="bt p" href="${cta[0]}">${cta[1]}</a><a class="bt" href="#/cronograma">Ver cronograma</a></div>`,'g')
 +(st.sim?`<div class="bloco linha entre"><div><strong>Você tem um simulado em andamento.</strong> O relógio continua contando.</div><a class="bt p" href="#/simulado/prova">Continuar</a></div>`:'')
 +`<div class="duas"><section class="bloco"><h2>${hj?'Para fazer hoje':'Hoje é dia de descanso'}</h2>${tar||'<p class="vazio">Nada pendente.</p>'}</section>
 <div><section class="bloco"><h2>Cronômetro de foco</h2><div class="linha entre"><span class="relogio" id="foco">25:00</span><button class="bt" data-a="foco">Começar</button></div><p style="margin:10px 0 0"><small>${pl(st.foco[dia()]||0,'minuto','minutos')} de foco hoje. Estude 25 e descanse 5.</small></p></section></div></div>
 <div class="faixa"><div><b>${pl(sequencia(),'dia','dias')}</b><span>seguidos de estudo</span></div><div><b>${num(st.resp.length)}</b><span>questões respondidas</span></div><div><b>${num(err)}</b><span>erros para refazer</span></div><div><b>${pr.nota==null?'Sem dados':num(pr.nota,1)}</b><span>nota estimada; corte 60</span></div></div>${marcos(nl,tt)}`};
function maiorSeq(){let m=0,n=0,a=null;for(const d of Object.keys(st.ativ).sort()){n=a&&mais(a,1)===d?n+1:1;a=d;m=Math.max(m,n)}return m}
function marcos(nl,tt){const c=st.sims.filter(s=>s.tipo==='completo'),mx=Math.max(0,...c.map(s=>s.nota)),q=st.resp.length,s=maiorSeq();
 return `<section class="bloco"><h2>Suas conquistas</h2><div class="marcos">${[['Primeiro tema estudado',nl>0,'Comece hoje'],['7 dias seguidos de estudo',s>=7,`Melhor sequência: ${pl(s,'dia','dias')}`],['100 questões respondidas',q>=100,`${num(q)} de 100`],['Primeiro simulado completo',c.length>0,'80 questões'],['Nota 60 no simulado completo',mx>=60,c.length?`Melhor nota: ${num(mx,2)}`:'É o corte da prova'],['Edital inteiro estudado',nl>=tt,`${nl} de ${tt} temas`]].map(([t,o,d])=>`<div class="marco${o?' ok':''}"><svg class="ic" viewBox="0 0 24 24" role="img" aria-label="${o?'Conquistado':'Ainda não'}"><path d="M5 11l7-5 7 5M5 18l7-5 7 5"/></svg><div><b>${t}</b><small>${o?'Conquistado':d}</small></div></div>`).join('')}</div></section>`}
const linhaTar=(f,u,t,s)=>`<div class="tarefa"><span class="marcar" aria-checked="${f}" role="img" aria-label="${f?'Feito':'Pendente'}">✓</span><div><a class="t" href="${u}">${t}</a><small>${s}</small></div></div>`;
function tarTema(k,ref){const t=tema(k),f=ref?!!st.feitos[dia()+k]:!!st.temas[k]?.lido;return `<div class="tarefa"><button class="marcar" role="checkbox" aria-checked="${f}" data-a="${ref?'feito':'lido'}" data-k="${k}" aria-label="Marcar ${h(t.t)} como feito">✓</button><div><a class="t" href="#/materias/${t.mat}/${k}">${h(t.t)}</a><small>${ref?'Reforço: ':''}${h(mat(t.mat).nome)}</small></div></div>`}

T.cronograma=()=>{if(!st.perfil)return irPerfil();const p=plano();let sem=0,o='',ult=null;const semDe=d=>mais(d,-((data(d).getDay()+6)%7));
 const ate=rota()[1]==='tudo'?999:4;
 for(const d of p.dias){const s=semDe(d.d);if(s!==ult){if(sem===ate)break;if(ult)o+='</section>';sem++;ult=s;o+=`<section class="bloco"><h2>Semana ${sem} <small>a partir de ${br(d.d)}</small></h2>`}
  o+=`<div class="dia${d.d===dia()?' hoje':''}"><b>${br(d.d,{weekday:'short',day:'2-digit',month:'2-digit'})}</b><ul>${d.tipo==='simulado'?'<li><a href="#/simulado">Simulado</a> e <a href="#/redacao">redação</a>, com correção dos erros</li>':(d.itens.map(k=>`<li><a href="#/materias/${tema(k).mat}/${k}">${h(tema(k).t)}</a> <small>${h(mat(tema(k).mat).nome)}${d.tipo==='reforco'?', reforço':''}${st.temas[k]?.lido===dia()?', feito':''}</small></li>`).join('')||'<li>Revisão e questões</li>')}</ul></div>`}
 if(ult)o+='</section>';
 return topo('Cronograma',`O plano se refaz todos os dias com o que ainda falta. Se você perder um dia, nada fica para trás.`,'<a class="bt" href="#/ajustes">Mudar horas e dias</a>','tropa')
 +`<div class="faixa"><div><b>${porDia(st.perfil.horas)}</b><span>${porDia(st.perfil.horas)===1?'tema novo':'temas novos'} por dia</span></div><div><b>${st.perfil.dias.length}</b><span>dias por semana</span></div><div><b>${p.fim?br(p.fim):'Fora do prazo'}</b><span>fim da primeira volta</span></div></div>`
 +(p.sobra?`<div class="bloco"><strong>Atenção:</strong> até a prova, ${pl(p.sobra,'tema fica','temas ficam')} sem estudo nesse ritmo.</div>`:'')
 +`<section class="bloco"><h2>Como dividir cada dia</h2>${divisao()}</section>`+o+(ate===4&&p.dias.length>24?'<a class="bt" href="#/cronograma/tudo">Ver todas as semanas</a>':'')};
function divisao(){const H=st.perfil.horas,n=porDia(H),m=H*60;const r=Math.round(m*.15/5)*5,q=Math.round(m*.3/5)*5,e=Math.round((m-r-q)/n/5)*5;return `<div class="rol"><table><thead><tr><th>Etapa</th><th class="n">Tempo</th><th>O que fazer</th></tr></thead><tbody><tr><td>Revisão</td><td class="n">${r} min</td><td>Temas vencidos e cartões de memória</td></tr><tr><td>${n===1?'Tema novo':n+' temas novos'}</td><td class="n">${n>1?n+' × ':''}${e} min</td><td>Ler o resumo, anotar com suas palavras, conferir a lei</td></tr><tr><td>Questões</td><td class="n">${q} min</td><td>20 ou mais, com leitura do comentário</td></tr></tbody></table></div>`}
const irPerfil=()=>topo('Primeiro, monte seu plano','Preencha seus dados para liberar esta parte.')+formPerfil();

T.materias=(id,k)=>{
 if(k&&tema(k))return telaTema(tema(k));const m=id&&mat(id);
 if(m)return topo(h(m.nome),`${pl(m.peso,'questão','questões')} na última prova, ${num(m.peso*1.25,2)} pontos.`,`<a class="bt p" href="#/questoes/treino/${m.id}">Treinar esta matéria</a>`)+`<section class="bloco">${m.temas.map(t=>tarTema(t.k)).join('')}</section>`;
 const g=b=>`<div class="mats">${MATERIAS.filter(m=>m.bloco===b).map(m=>{const n=m.temas.filter(t=>st.temas[t.k]?.lido).length;return `<a href="#/materias/${m.id}"><div class="cab"><h3>${h(m.nome)}</h3><span class="peso">${num(n/m.temas.length*100)}%</span></div><small>${m.peso} questões na prova, ${n} de ${m.temas.length} temas</small><div class="prog" role="img" aria-label="${n} de ${m.temas.length} temas estudados"><i style="width:${n/m.temas.length*100}%"></i></div></a>`}).join('')}</div>`;
 return topo('Matérias e resumos','Resumos escritos a partir do edital, com a legislação conferida em dezembro de 2026.','','tropa')+`<h2 style="margin-bottom:12px">Conhecimentos gerais, 50 questões</h2>${g('geral')}<h2 style="margin-bottom:12px">Conhecimentos específicos, 30 questões</h2>${g('especifico')}`};
function telaTema(t){const m=mat(t.mat),i=m.temas.indexOf(t),pr=m.temas[i+1],f=!!st.temas[t.k]?.lido,mu=MUDANCAS.filter(x=>x[3]===t.k);
 return `<p><a href="#/materias/${m.id}">${h(m.nome)}</a></p>`+topo(h(t.t))+(mu.length?`<div class="bloco"><h3>Mudou depois do edital de 2022</h3><ul>${mu.map(x=>`<li><strong>${h(x[1])}</strong> (${h(x[0])}). ${h(x[2])}</li>`).join('')}</ul></div>`:'')
 +`<article class="bloco resumo">${md(t.r)}</article><section class="bloco"><h2>Teste sua memória</h2>${t.c.map(c=>`<details><summary>${h(c[0])}</summary><p>${h(c[1])}</p></details>`).join('')}</section>
 <div class="linha"><button class="bt${f?'':' p'}" data-a="lido" data-k="${t.k}" aria-pressed="${f}">${f?'Estudado. Desfazer':'Marcar como estudado'}</button><a class="bt${f?' p':''}" href="#/questoes/treino/${t.k}">Resolver ${t.q.length} questões</a>${pr?`<a class="bt" href="#/materias/${m.id}/${pr.k}">Próximo tema</a>`:''}</div>`}

/* Questões */
let tr=null;
T.questoes=(sub,filtro)=>{
 if(sub==='treino'){if(!tr||tr.f!==filtro)tr=novoTreino(filtro);return telaTreino()}
 tr=null;const e=erradas().length,u=ultimas(),nv=questoes().filter(q=>!(q.k in u)).length;
 return topo('Questões',`${questoes().length} questões autorais no formato da prova, com cinco alternativas e comentário.`)
 +`<div class="mats"><a href="#/questoes/treino/mistas"><h3>20 misturadas</h3><small>Todas as matérias, na proporção da prova</small></a><a href="#/questoes/treino/novas"><h3>Só as inéditas</h3><small>${nv?pl(nv,'questão que você não viu','questões que você não viu'):'Você já viu todas'}</small></a><a href="#/questoes/treino/erros"><h3>Caderno de erros</h3><small>${e?pl(e,'questão para refazer','questões para refazer'):'Nenhum erro pendente'}</small></a></div>
 <section class="bloco"><h2>Por matéria</h2>${desempenho().map(({m,n,p})=>`<div class="tarefa"><div><a class="t" href="#/questoes/treino/${m.id}">${h(m.nome)}</a><small>${pl(m.temas.flatMap(t=>t.q).length,'questão','questões')}${n?`, ${num(p)}% de acerto`:''}</small></div></div>`).join('')}</section>
 <p><a href="https://www.concursosfcc.com.br" target="_blank" rel="noopener">Baixar provas anteriores no site da FCC</a></p>`};
function novoTreino(f){let q;const r=Math.random;if(f==='erros')q=embaralhar(erradas(),r).slice(0,30);else if(f==='mistas')q=embaralhar(montarSimulado('rapido',String(r())),r);else if(f==='novas'){const u=ultimas();q=embaralhar(questoes().filter(x=>!(x.k in u)).map(x=>x.k),r).slice(0,20)}else if(mat(f))q=embaralhar(mat(f).temas.flatMap(t=>t.q.map(x=>x.k)),r);else q=tema(f)?.q.map(x=>x.k)||[];return{f,ks:q,i:0,esc:null,conf:false,ac:0}}
function alts(q,esc,conf,acao){return ordemAlts(q).map((o,i)=>{const c=conf?(o===0?' certa':o===esc?' errada':''):o===esc?' sel':'';return `<button class="alt${c}" data-a="${acao}" data-o="${o}"${conf?' disabled':''} aria-pressed="${o===esc}"><b>${'ABCDE'[i]}</b><span>${frase(q.alts[o],false)}</span>${conf&&o===0?'<em>Correta</em>':conf&&o===esc?'<em>Sua resposta</em>':''}</button>`}).join('')}
function telaTreino(){if(!tr.ks.length)return topo('Nada por aqui','Não há questões nesse filtro agora.','<a class="bt p" href="#/questoes">Voltar</a>');
 if(tr.i>=tr.ks.length)return topo('Treino concluído')+`<section class="bloco"><div class="nota">${tr.ac} de ${tr.ks.length}</div><p>${tr.ac/tr.ks.length>=.6?'Acima do corte de 60%. Continue nesse ritmo.':'Abaixo de 60%. Releia o resumo e refaça os erros amanhã.'}</p><div class="linha"><button class="bt p" data-a="denovo">Treinar de novo</button><a class="bt" href="#/questoes/treino/erros">Ver caderno de erros</a><a class="bt" href="#/questoes">Escolher outra</a></div></section>`;
 const q=questao(tr.ks[tr.i]),t=tema(q.tema);
 return `<div class="linha entre"><span><span class="selo">${h(mat(q.mat).nome)}</span> <small>${h(t.t)}</small></span><small>${tr.i+1} de ${tr.ks.length}, ${pl(tr.ac,'acerto','acertos')}</small></div><h1 style="position:absolute;left:-999px">Questão ${tr.i+1}</h1>
 <p class="enun">${frase(q.enun,false)}</p>${alts(q,tr.esc,tr.conf,'esc')}
 ${tr.conf?`<div class="exp" role="status"><strong>${tr.esc===0?'Você acertou.':'Você errou.'}</strong><p>${frase(q.exp,false)}</p></div><div class="linha"><button class="bt p" data-a="prox">${tr.i+1<tr.ks.length?'Próxima questão':'Ver resultado'}</button><a class="bt" href="#/materias/${q.mat}/${q.tema}">Abrir o resumo</a></div>`:`<div class="linha"><button class="bt p" data-a="conf"${tr.esc==null?' disabled':''}>Responder</button><a class="bt" href="#/questoes">Sair</a></div>`}`}

/* Simulado */
T.simulado=(sub,sem)=>{
 if(sub==='prova')return st.sim?telaProva():T.simulado();
 if(sub==='resultado'){const s=st.sims.find(x=>x.id==sem);return s?telaResultado(s):T.simulado()}
 const conv=(sub==='completo'||sub==='rapido')&&sem?{tipo:sub,sem:sem.replace(/[^\w-]/g,'').slice(0,20)}:null;
 return topo('Simulados','O completo repete a última prova: 80 questões, 1,25 ponto cada, corte de 60. As matérias vêm na mesma proporção.','','aereo')
 +(st.sim?'<div class="bloco linha entre"><strong>Há um simulado em andamento.</strong><a class="bt p" href="#/simulado/prova">Continuar</a></div>':'')
 +(conv?`<section class="bloco"><h2>Você recebeu um desafio</h2><p>${FORMATOS[conv.tipo].nome}, código <strong>${h(conv.sem)}</strong>. Todos que abrirem este link respondem às mesmas questões.</p><button class="bt p" data-a="iniciar" data-t="${conv.tipo}" data-s="${h(conv.sem)}">Aceitar e começar</button></section>`:'')
 +`<div class="iguais"><section class="bloco"><h2>Completo</h2><p>80 questões. O relógio marca 4h30, o tempo total da prova, que inclui a redação. Procure fechar as questões em 3h15.</p><button class="bt p" data-a="iniciar" data-t="completo">Começar</button></section><section class="bloco"><h2>Rápido</h2><p>20 questões de todas as matérias, em até 1 hora. Bom para dia corrido.</p><button class="bt" data-a="iniciar" data-t="rapido">Começar</button></section>
 <section class="bloco"><h2>Desafiar os amigos</h2><p>Crie um link: os três fazem a mesma prova e comparam as notas.</p><button class="bt" data-a="desafio">Copiar link do desafio</button></section></div>`
 +placar()
 +`<section class="bloco"><h2>Seus resultados</h2>${st.sims.length?`<div class="rol"><table><thead><tr><th>Data</th><th>Tipo</th><th>Código</th><th class="n">Nota</th><th></th></tr></thead><tbody>${[...st.sims].reverse().map(s=>`<tr><td>${br(s.d)}</td><td>${s.tipo==='completo'?'Completo':'Rápido'}</td><td>${h(s.sem)}</td><td class="n">${num(s.nota,2)}</td><td><a href="#/simulado/resultado/${s.id}">Ver correção</a></td></tr>`).join('')}</tbody></table></div>`:'<p class="vazio">Você ainda não fez simulados. O primeiro serve para saber de onde você está partindo.</p>'}</section>`};
function placar(){const meus=st.sims.map(s=>({n:st.perfil?.nome||'Você',s:s.tipo+s.sem,nota:s.nota,eu:1,r:s.sem}));const g=[...meus,...st.grupo.map(x=>({n:x.n,s:x.t+x.s,nota:x.p,r:x.s}))];const por={};g.forEach(x=>(por[x.s]=por[x.s]||[]).push(x));
 const com=Object.values(por).filter(l=>l.some(x=>!x.eu));
 return `<section class="bloco"><h2>Placar do grupo</h2><p>Depois do simulado, cada um copia o código do resultado e envia aos outros. Cole aqui para comparar.</p><form data-form="grupo" class="linha"><input class="solto" name="c" aria-label="Código do resultado do amigo" placeholder="Cole o código do amigo" required style="flex:1;min-width:200px"><button class="bt">Adicionar</button></form>
 ${com.map(l=>`<h3 style="margin:18px 0 6px">Desafio ${h(l[0].r)}</h3><table><tbody>${l.sort((a,b)=>b.nota-a.nota).map((x,i)=>`<tr><td>${i+1}º</td><td>${h(x.n)}${x.eu?' (você)':''}</td><td class="n">${num(x.nota,2)}</td></tr>`).join('')}</tbody></table>`).join('')}</section>`}
let relog;
const resta=()=>Math.max(0,FORMATOS[st.sim.tipo].min*60-Math.floor((Date.now()-st.sim.ini)/1000));
const hms=s=>[s/3600|0,(s%3600)/60|0,s%60].map((x,i)=>i?String(x).padStart(2,'0'):x).join(':');
function telaProva(){const s=st.sim,q=questao(s.ks[s.i]),resp=s.resp.filter(x=>x!=null).length;
 return `<h1 style="position:absolute;left:-999px">Simulado, questão ${s.i+1}</h1><div class="fixa linha entre"><span class="relogio" id="rel">${hms(resta())}</span><small>${resp} de ${s.ks.length} respondidas</small><button class="bt" data-a="entregar">Entregar</button></div>
 <p><span class="selo">Questão ${s.i+1}</span> <small>${h(mat(q.mat).nome)}</small></p><p class="enun">${frase(q.enun,false)}</p>${alts(q,s.resp[s.i],false,'marca')}
 <div class="linha" style="margin:16px 0 22px"><button class="bt" data-a="ir" data-i="${s.i-1}"${s.i?'':' disabled'}>Anterior</button><button class="bt p" data-a="ir" data-i="${s.i+1}"${s.i+1<s.ks.length?'':' disabled'}>Próxima</button><button class="bt" data-a="duvida" aria-pressed="${!!s.marc[s.i]}">${s.marc[s.i]?'Tirar marca de dúvida':'Marcar dúvida'}</button></div>
 <div class="grade" aria-label="Mapa de questões">${s.ks.map((_,i)=>`<button data-a="ir" data-i="${i}" class="${s.resp[i]!=null?'r':''}${s.marc[i]?' m':''}"${i===s.i?' aria-current="true"':''} aria-label="Questão ${i+1}${s.resp[i]!=null?', respondida':''}${s.marc[i]?', com dúvida':''}">${i+1}</button>`).join('')}</div>`}
function iniciar(tipo,sem){if(st.sim&&!confirm('Há um simulado em andamento. Descartar e começar outro?'))return;sem=sem||String(1000+Math.floor(Math.random()*9000));const ks=montarSimulado(tipo,sem);st.sim={tipo,sem,ks,resp:ks.map(()=>null),marc:{},i:0,ini:Date.now()};salvar();location.hash='#/simulado/prova'}
function entregar(auto){const s=st.sim;if(!s)return;const f=s.resp.filter(x=>x==null).length;if(!auto&&!confirm(f?`Faltam ${pl(f,'questão','questões')}. Entregar mesmo assim?`:'Entregar o simulado?'))return;
 const c=corrigir(s.ks,s.resp),id=Date.now(),d=dia();s.ks.forEach((k,i)=>{if(s.resp[i]!=null)st.resp.push({k,ok:s.resp[i]===0,d})});
 st.sims.push({id,d,tipo:s.tipo,sem:s.sem,nota:c.nota,ac:c.ac,n:c.n,mats:c.mats,resp:s.resp,min:Math.min(FORMATOS[s.tipo].min,Math.round((id-s.ini)/6e4))});st.sim=null;atividade(5);salvar();location.hash='#/simulado/resultado/'+id;if(auto)avisar('O tempo acabou. O simulado foi entregue.')}
const codigo=s=>'PMBA'+btoa(unescape(encodeURIComponent(JSON.stringify({n:st.perfil?.nome||'Amigo',t:s.tipo,s:s.sem,p:s.nota}))));
function telaResultado(s){const ks=montarSimulado(s.tipo,s.sem),ap=s.nota>=60;const bl=b=>MATERIAS.filter(m=>m.bloco===b).reduce((a,m)=>{const x=s.mats[m.id]||{ac:0,n:0};return[a[0]+x.ac,a[1]+x.n]},[0,0]),g=bl('geral'),e=bl('especifico');
 return topo('Resultado do simulado',`${br(s.d)}, código ${h(s.sem)}, ${pl(s.min,'minuto','minutos')}.`)+`<section class="bloco"><div class="nota">${num(s.nota,2)}</div><p><span class="selo ${ap?'g':'v'}">${ap?'Acima do corte de 60':'Abaixo do corte de 60'}</span></p><p>${s.ac} acertos em ${s.n}. Gerais: ${g[0]} de ${g[1]}. Específicas: ${e[0]} de ${e[1]}.${ap?'':` Faltaram ${pl(Math.ceil(s.n*.6)-s.ac,'acerto','acertos')}.`}</p><div class="linha"><button class="bt p" data-a="copiar" data-id="${s.id}">Copiar código para o grupo</button><a class="bt" href="#/questoes/treino/erros">Refazer os erros</a></div></section>
 <section class="bloco"><h2>Por matéria</h2>${barras(MATERIAS.map(m=>({m,n:s.mats[m.id]?.n||0,ac:s.mats[m.id]?.ac||0,p:s.mats[m.id]?.n?s.mats[m.id].ac/s.mats[m.id].n*100:null})))}</section>
 <section class="bloco"><h2>Correção</h2>${ks.map((k,i)=>{const q=questao(k),o=ordemAlts(q),r=s.resp[i];return `<details><summary>${i+1}. ${r===0?'Acertou':r==null?'Em branco':'Errou'} <small>${h(mat(q.mat).nome)}</small></summary><p>${frase(q.enun,false)}</p><p>${r!=null&&r!==0?`Você marcou ${'ABCDE'[o.indexOf(r)]}: ${frase(q.alts[r],false)}<br>`:''}<strong>Correta, ${'ABCDE'[o.indexOf(0)]}:</strong> ${frase(q.alts[0],false)}</p><p>${frase(q.exp,false)} <a href="#/materias/${q.mat}/${q.tema}">Ver resumo</a></p></details>`}).join('')}</section>`}

/* Revisão */
let vira=false;
T.revisao=sub=>{const c=cartoes(),v=vencidos();
 if(sub==='cartoes'){if(!c.length)return topo('Cartões em dia','Os próximos aparecem no dia certo. Novos cartões entram quando você marca um tema como estudado.','<a class="bt p" href="#/revisao">Voltar</a>');const x=c[0];
  return topo('Cartões de memória',`${pl(c.length,'cartão','cartões')} para hoje. Responda em voz alta antes de virar.`)+`<button class="cartao" data-a="virar"><span><small>${h(mat(x.t.mat).nome)}${vira?', resposta':''}</small>${h(vira?x.c[1]:x.c[0])}</span></button>`+(vira?`<div class="linha"><button class="bt" data-a="card" data-k="${x.k}" data-r="0">Não lembrei</button><button class="bt p" data-a="card" data-k="${x.k}" data-r="1">Lembrei</button></div>`:'<button class="bt p" data-a="virar">Mostrar resposta</button>')}
 const px=Object.entries(st.temas).filter(([k,t])=>t.prox>dia()&&tema(k)).sort((a,b)=>a[1].prox<b[1].prox?-1:1).slice(0,8);
 return topo('Revisão','Cada tema volta 1, 7 e 30 dias depois de estudado. É o que segura a matéria até a prova.')
 +`<div class="mats"><a href="#/revisao/cartoes"><h3>Cartões de memória</h3><small>${c.length?pl(c.length,'cartão para hoje','cartões para hoje'):'Em dia'}</small></a><a href="#/questoes/treino/erros"><h3>Caderno de erros</h3><small>${pl(erradas().length,'questão','questões')}</small></a></div>
 <section class="bloco"><h2>Temas para rever hoje</h2>${v.map(k=>`<div class="tarefa"><button class="marcar" role="checkbox" aria-checked="false" data-a="rever" data-k="${k}" aria-label="Marcar ${h(tema(k).t)} como revisto">✓</button><div><a class="t" href="#/materias/${tema(k).mat}/${k}">${h(tema(k).t)}</a><small>${h(mat(tema(k).mat).nome)}, ${st.temas[k].rev+1}ª revisão</small></div></div>`).join('')||'<p class="vazio">Nenhum tema vencido. Marque temas como estudados para a revisão começar.</p>'}</section>
 ${px.length?`<section class="bloco"><h2>Próximas revisões</h2><table><tbody>${px.map(([k,t])=>`<tr><td>${br(t.prox)}</td><td>${h(tema(k).t)}</td></tr>`).join('')}</tbody></table></section>`:''}`};

/* Gráficos */
const CURTO={port:'Português',his:'História',geo:'Geografia',con:'Constitucional',dh:'Dir. Humanos',adm:'Administrativo',pen:'Penal',igu:'Igualdade',mil:'Penal Militar'};const estreito=()=>innerWidth<700;
function barras(ds){const e=estreito(),W=e?360:720,A=34,x0=e?112:220,w=W-x0-(e?46:70),H=ds.length*A+34;const cx=x0+w*.6;
 return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Percentual de acerto por matéria, com corte em 60%">${ds.map((d,i)=>{const y=i*A+26,l=d.p==null?0:d.p/100*w;return `<g data-d="${h(d.m.nome)}: ${d.n?`${d.ac} de ${d.n}, ${num(d.p)}%`:'sem respostas'}"><rect class="alvo" x="0" y="${y-5}" width="${W}" height="${A}"/><text x="${x0-12}" y="${y+16}" text-anchor="end">${h(e?CURTO[d.m.id]||d.m.nome:d.m.nome.replace(' do Brasil e da Bahia',''))}</text><rect class="trilho" x="${x0}" y="${y+3}" width="${w}" height="18" rx="4"/>${l?`<path class="barra" d="M${x0} ${y+3}h${Math.max(0,l-4)}q4 0 4 4v10q0 4-4 4h-${Math.max(0,l-4)}z"/>`:''}<text class="v" x="${x0+w+10}" y="${y+17}">${d.p==null?'–':num(d.p)+'%'}</text></g>`}).join('')}<line class="corte" x1="${cx}" x2="${cx}" y1="22" y2="${H-6}"/><text x="${cx}" y="14" text-anchor="middle">corte 60%</text></svg>`}
function linhaSim(s){const W=estreito()?360:720,H=270,x0=44,w=W-x0-24,y=v=>230-v/100*205,x=i=>s.length===1?x0+w/2:x0+20+i*(w-40)/(s.length-1);
 return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução da nota nos simulados completos">${[0,20,40,60,80,100].map(v=>`<line class="${v===60?'corte':'eixo'}" x1="${x0}" x2="${W-24}" y1="${y(v)}" y2="${y(v)}"/><text x="${x0-10}" y="${y(v)+5}" text-anchor="end">${v}</text>`).join('')}<polyline class="li" points="${s.map((d,i)=>x(i)+','+y(d.nota)).join(' ')}"/>${s.map((d,i)=>`<g data-d="${br(d.d)}: ${num(d.nota,2)} pontos"><circle class="alvo" cx="${x(i)}" cy="${y(d.nota)}" r="20"/><circle class="pt" cx="${x(i)}" cy="${y(d.nota)}" r="5"/></g>${i===0||i===s.length-1?`<text x="${x(i)}" y="254" text-anchor="middle">${br(d.d)}</text>`:''}${i===s.length-1?`<text class="v" x="${x(i)}" y="${y(d.nota)-13}" text-anchor="middle">${num(d.nota,1)}</text>`:''}`).join('')}</svg>`}
function calor(){const c=22,sem=16,ini=mais(dia(),-(sem-1)*7-((data(dia()).getDay()+6)%7));let o='';for(let s=0;s<sem;s++)for(let d=0;d<7;d++){const x=mais(ini,s*7+d);if(x>dia())continue;const n=st.ativ[x]||0;o+=`<rect class="c${n?n<5?1:n<15?2:n<30?3:4:0}" x="${44+s*c}" y="${d*c+4}" width="${c-3}" height="${c-3}" rx="3" data-d="${br(x)}: ${pl(n,'atividade','atividades')}"/>`}
 return `<svg class="graf" viewBox="0 0 ${50+sem*c} ${7*c+8}" style="max-width:560px" role="img" aria-label="Dias de estudo nas últimas 16 semanas">${['Seg','','Qua','','Sex','','Dom'].map((n,i)=>`<text x="0" y="${i*c+19}">${n}</text>`).join('')}${o}</svg><p style="margin:10px 0 0"><small>Quanto mais forte a cor, mais questões, temas e revisões no dia.</small></p>`}
T.desempenho=()=>{const d=desempenho(),pr=projecao(),s=st.sims.filter(x=>x.tipo==='completo'),tot=st.resp.length,ac=st.resp.filter(r=>r.ok).length;
 const fr=d.filter(x=>x.n>=5).map(x=>({...x,perda:(100-x.p)/100*x.m.peso*1.25})).sort((a,b)=>b.perda-a.perda).slice(0,3);
 const pt=temas().map(t=>{const r=st.resp.filter(x=>x.k.startsWith(t.k+'-'));return{t,n:r.length,p:r.length?r.filter(x=>x.ok).length/r.length*100:0}}).filter(x=>x.n>=2&&x.p<60).sort((a,b)=>a.p-b.p).slice(0,8);
 return topo('Desempenho','Onde você está e onde cada hora de estudo rende mais pontos.')
 +`<div class="faixa"><div><b>${pr.nota==null?'Sem dados':num(pr.nota,1)}</b><span>${pr.nota==null?'responda 5 questões por matéria':`nota estimada, sobre ${pr.peso} das 80 questões`}</span></div><div><b>${tot?num(ac/tot*100)+'%':'–'}</b><span>acerto geral</span></div><div><b>${num(tot)}</b><span>respostas</span></div><div><b>${num(Object.values(st.foco).reduce((a,b)=>a+b,0)/60,1)} h</b><span>de foco cronometrado</span></div></div>
 <section class="bloco"><h2>Acerto por matéria</h2>${tot?barras(d)+`<details><summary>Ver em tabela</summary><table><thead><tr><th>Matéria</th><th class="n">Acertos</th><th class="n">Respostas</th><th class="n">%</th></tr></thead><tbody>${d.map(x=>`<tr><td>${h(x.m.nome)}</td><td class="n">${x.ac}</td><td class="n">${x.n}</td><td class="n">${x.p==null?'–':num(x.p)}</td></tr>`).join('')}</tbody></table></details>`:'<p class="vazio">Resolva algumas questões e o gráfico aparece aqui.</p>'}</section>
 <div class="iguais"><section class="bloco"><h2>Onde estão seus pontos</h2>${fr.length?`<p>Matérias que mais tiram pontos de você hoje:</p><ol>${fr.map(x=>`<li><a href="#/materias/${x.m.id}">${h(x.m.nome)}</a>: cerca de ${num(x.perda,1)} pontos perdidos</li>`).join('')}</ol>`:'<p class="vazio">Aparece depois de 5 respostas em uma matéria.</p>'}</section>
 <section class="bloco"><h2>Temas para reforçar</h2>${pt.length?`<ul>${pt.map(x=>`<li><a href="#/materias/${x.t.mat}/${x.t.k}">${h(x.t.t)}</a>, ${num(x.p)}%</li>`).join('')}</ul>`:'<p class="vazio">Nenhum tema abaixo de 60% por enquanto.</p>'}</section></div>
 <section class="bloco"><h2>Evolução nos simulados completos</h2>${s.length?linhaSim(s):'<p class="vazio">Faça o primeiro <a href="#/simulado">simulado completo</a> para começar a linha.</p>'}</section>
 <section class="bloco"><h2>Constância</h2>${calor()}</section>`};

/* Redação */
let red=null;
T.redacao=i=>{
 if(i!=null&&TEMAS_REDACAO[i]){const t=TEMAS_REDACAO[i];red=red?.i==i?red:{i:+i,txt:''};
  return `<p><a href="#/redacao">Redação</a></p>`+topo(h(t[0]),h(t[1]))+`<form data-form="red"><textarea class="folha" name="txt" aria-label="Seu texto" placeholder="Escreva aqui" maxlength="6000">${h(red.txt)}</textarea><p id="cont"><small>${contaRed(red.txt)}</small></p>
  <section class="bloco"><h2>Corrija com os critérios do edital</h2><div class="iguais">${[['c','Conteúdo, até 40',40,'Tema bem tratado, argumentos fortes e coerentes?'],['e','Estrutura, até 30',30,'Gênero respeitado, parágrafos ligados entre si?'],['x','Expressão, até 30',30,'Concordância, pontuação, regência, grafia?']].map(([n,l,m,s])=>`<label class="campo">${l}<input type="number" name="${n}" min="0" max="${m}" required inputmode="numeric"><small>${s}</small></label>`).join('')}</div><button class="bt p">Salvar redação</button></section></form>`}
 return topo('Redação','Texto dissertativo-argumentativo de 20 a 30 linhas. Vale 100 pontos e exige pelo menos 60. Na prova há três temas e você escolhe um.')
 +`<div class="duas"><section class="bloco"><h2>Temas para treinar</h2><p><small>Propostas nossas, sobre assuntos de interesse geral.</small></p>${TEMAS_REDACAO.map((t,j)=>`<div class="tarefa"><div><a class="t" href="#/redacao/${j}">${h(t[0])}</a><small>${st.red.some(r=>r.i===j)?'Já escrita. ':''}${h(t[1])}</small></div></div>`).join('')}</section>
 <div><section class="bloco"><h2>Estrutura segura</h2><ol><li><strong>Introdução, 5 linhas:</strong> apresente o tema e diga sua tese.</li><li><strong>Argumento 1, 7 linhas:</strong> causa, explicação e exemplo.</li><li><strong>Argumento 2, 7 linhas:</strong> consequência ou outro ângulo.</li><li><strong>Conclusão, 5 linhas:</strong> retome a tese e feche com uma saída.</li></ol></section>
 <section class="bloco"><h2>O que zera</h2><ul><li>Fugir do tema ou do gênero.</li><li>Assinar ou deixar marca que identifique você.</li><li>Letra ilegível.</li><li>Texto em branco ou em versos.</li></ul></section>
 <section class="bloco"><h2>Suas redações</h2>${st.red.length?[...st.red].reverse().map(r=>`<details><summary>${h(TEMAS_REDACAO[r.i]?.[0])} <small>${br(r.d)}, ${r.n} pontos</small></summary><p style="white-space:pre-wrap">${h(r.txt)}</p></details>`).join(''):'<p class="vazio">Nenhuma ainda.</p>'}</section></div></div>`};
const contaRed=t=>{const l=t.split('\n').reduce((s,p)=>s+Math.max(p.trim()?1:0,Math.ceil(p.length/75)),0),p=(t.trim().match(/\S+/g)||[]).length;return `Cerca de ${pl(l,'linha','linhas')} manuscritas e ${pl(p,'palavra','palavras')}. ${l<20?'Mínimo: 20 linhas.':l>30?'Passou do máximo de 30 linhas.':'Dentro do limite.'}`};

/* TAF */
T.taf=()=>topo('Teste físico','Comece junto com os livros: condicionamento leva meses. Antes de iniciar, faça uma avaliação médica.','','patrulha')
 +`<section class="bloco"><h2>Índices de referência</h2><div class="rol"><table><thead><tr><th>Prova</th><th>Homens</th><th>Mulheres</th></tr></thead><tbody><tr><td>Barra fixa</td><td>3 repetições</td><td>10 s, isometria</td></tr><tr><td>Corrida de 50 m</td><td>8 s</td><td>9,20 s</td></tr><tr><td>Corrida de 2.400 m</td><td>13 min</td><td>15 min</td></tr></tbody></table></div><p><small>Valores publicados pelo Gran Concursos, não conferidos em documento oficial. O próximo edital pode mudá-los.</small></p></section>
 <div class="iguais"><section class="bloco"><h2>Semana de treino para iniciantes</h2><ul><li><strong>Dia 1:</strong> 30 min alternando 2 min de corrida leve e 1 min andando; barra, 4 séries.</li><li><strong>Dia 2:</strong> 6 tiros de 50 m, com descanso completo; abdominal e flexão.</li><li><strong>Dia 3:</strong> 40 min de corrida contínua leve; barra, 4 séries.</li></ul><p>Não faz nenhuma barra? Treine a descida lenta de 5 segundos e a remada. Aumente o volume cerca de 10% por semana e pare em caso de dor.</p></section>
 <section class="bloco"><h2>Registrar resultado</h2><form data-form="taf"><label class="campo">Prova<select name="p"><option>Barra (repetições ou segundos)</option><option>50 m (segundos)</option><option>2.400 m (minutos)</option></select></label><label class="campo">Resultado<input name="v" type="number" step="0.01" min="0" required inputmode="decimal"></label><button class="bt p">Registrar</button></form></section></div>
 <section class="bloco"><h2>Histórico</h2>${st.taf.length?`<table><tbody>${[...st.taf].reverse().slice(0,30).map(x=>`<tr><td>${br(x.d)}</td><td>${h(x.p)}</td><td class="n">${num(x.v,2)}</td></tr>`).join('')}</tbody></table>`:'<p class="vazio">Nenhum resultado registrado.</p>'}</section>`;

/* Edital */
T.edital=()=>{const nl=temas().filter(t=>st.temas[t.k]?.lido).length;return topo('Edital','Base: SAEB/05/2022, Fundação Carlos Chagas, prova em 22/01/2023. É o último edital de Soldado.','','aereo')
 +`<section class="bloco"><h2>Próximo concurso</h2><p>Estão autorizadas <strong>2.700 vagas</strong>, sendo 2.500 de Soldado e 200 de Oficial. As notícias falam em edital <strong>até fevereiro de 2027</strong>. A banca ainda não foi definida e pode não ser a FCC.</p><p><small>Situação em 27/12/2026, segundo Gran e Estratégia Concursos. Confirme no Diário Oficial da Bahia.</small></p></section>
 <div class="iguais"><section class="bloco"><h2>Como foi a prova</h2><ul><li>80 questões, cinco alternativas, 1,25 ponto cada.</li><li>Corte: 60 pontos, ou 48 acertos, somando tudo.</li><li>Redação no mesmo dia: 20 a 30 linhas, mínimo de 60.</li><li>4h30 para tudo.</li></ul></section><section class="bloco"><h2>Requisitos de ingresso</h2><ul><li>18 a 30 anos.</li><li>Ensino médio completo.</li><li>Altura mínima: 1,60 m para homens e 1,55 m para mulheres.</li><li>CNH categoria B válida.</li><li>Quitação eleitoral e militar, idoneidade e aptidão física e mental.</li></ul></section></div>
 <section class="bloco"><h2>O que mudou na lei desde o último edital</h2><p>Apostilas antigas costumam errar aqui.</p><div class="rol"><table><thead><tr><th>Data</th><th>Norma</th><th>O que muda</th></tr></thead><tbody>${MUDANCAS.map(m=>`<tr><td style="white-space:nowrap">${h(m[0])}</td><td><a href="#/materias/${m[3].split('-')[0]}/${m[3]}">${h(m[1])}</a></td><td>${h(m[2])}</td></tr>`).join('')}</tbody></table></div></section>
 <section class="bloco"><h2>Conteúdo programático <small>${nl} de ${temas().length} estudados</small></h2>${MATERIAS.map(m=>`<details><summary>${h(m.nome)} <small>${m.peso} questões, ${m.temas.filter(t=>st.temas[t.k]?.lido).length} de ${m.temas.length}</small></summary>${m.temas.map(t=>tarTema(t.k)).join('')}</details>`).join('')}</section>
 <section class="bloco"><h2>Fontes oficiais e links</h2><ul>${FONTES.map(f=>`<li><a href="${f[1]}" target="_blank" rel="noopener">${h(f[0])}</a></li>`).join('')}</ul></section>`};

T.ajustes=()=>topo('Ajustes','Tudo fica salvo só neste aparelho e neste navegador.')+formPerfil(st.perfil||{})
 +`<div class="iguais"><section class="bloco"><h2>Levar para outro aparelho</h2><p>Salve um arquivo aqui e abra no outro celular ou computador. Faça isso também como cópia de segurança.</p><div class="linha"><button class="bt" data-a="exportar">Salvar arquivo</button><label class="bt">Abrir arquivo<input type="file" accept=".json,application/json" data-imp hidden></label></div></section>
 <section class="bloco"><h2>Aparência</h2><div class="linha"><button class="bt" data-a="tema" data-v="claro">Claro</button><button class="bt" data-a="tema" data-v="escuro">Escuro</button></div></section>
 <section class="bloco"><h2>Recomeçar</h2><p>Apaga plano, respostas, simulados e redações deste aparelho.</p><button class="bt perigo" data-a="zerar">Apagar meu progresso</button></section></div>`;
T.creditos=()=>topo('Créditos das fotos','Fotos do Wikimedia Commons, com licença de uso livre. Foram recortadas e reduzidas para o site.')+`<section class="bloco">${Object.values(FOTOS).map(f=>`<div class="tarefa"><div><a class="t" href="${CM+f[3]}" target="_blank" rel="noopener">${f[0]}</a><small>${f[1]}, <a href="${CC[f[2]][1]}" target="_blank" rel="noopener">${CC[f[2]][0]}</a></small></div></div>`).join('')}</section><p><small>As fotos não indicam apoio da PMBA nem dos autores a este site.</small></p>`;
T.mais=()=>topo('Mais')+`<section class="bloco">${MENU.filter(m=>!BARRA.some(b=>b[0]===m[0])).map(([u,n])=>`<div class="tarefa"><div><a class="t" href="#/${u}">${n}</a></div></div>`).join('')}</section><p><small>Material de estudo independente, sem vínculo com a PMBA ou com a banca. <a href="#/creditos">Créditos das fotos</a></small></p>`;

/* ---------- Desenho e eventos ---------- */
let ultimaRota='';
function desenhar(manter){const r=rota(),nome=T[r[0]]?r[0]:'';menu(nome);clearInterval(relog);
 const foc=manter&&document.activeElement?.dataset?.a?{a:document.activeElement.dataset.a,k:document.activeElement.dataset.k,o:document.activeElement.dataset.o,i:document.activeElement.dataset.i}:null;
 tela.innerHTML=T[nome](...r.slice(1));
 document.title=(tela.querySelector('h1')?.textContent||'Rota Soldado')+' · Rota Soldado';
 if(!manter){scrollTo(0,0);if(ultimaRota)tela.focus({preventScroll:true})}
 else if(foc)[...tela.querySelectorAll(`[data-a="${foc.a}"]`)].find(e=>e.dataset.k===foc.k&&e.dataset.o===foc.o&&e.dataset.i===foc.i)?.focus({preventScroll:true});
 ultimaRota=location.hash||'#/';
 if(st.sim){if(!resta()){entregar(true);return}relog=setInterval(()=>{if(!st.sim)return clearInterval(relog);const s=resta(),e=$('#rel');if(e)e.textContent=hms(s);if(!s)entregar(true)},1000)}
 mostrarFoco()}
let foco=null;
function mostrarFoco(){const e=$('#foco');if(!e)return;const b=tela.querySelector('[data-a=foco]');if(!foco){e.textContent='25:00';b.textContent='Começar';return}const s=Math.max(0,1500-Math.floor((Date.now()-foco)/1000));e.textContent=String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0');b.textContent='Parar'}
function pararFoco(){const m=Math.min(25,Math.floor((Date.now()-foco)/6e4));foco=null;if(m){st.foco[dia()]=(st.foco[dia()]||0)+m;atividade();salvar()}return m}
setInterval(()=>{if(foco&&Date.now()-foco>=15e5){pararFoco();avisar('25 minutos concluídos. Descanse 5.');if(rota()[0]==='')desenhar(true)}else if(foco)mostrarFoco()},1000);
async function copiar(t,ok){try{await navigator.clipboard.writeText(t);avisar(ok)}catch(e){prompt('Copie o texto:',t)}}

const A={
 montar:()=>{$('#montar').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});tela.querySelector('[name=nome]').focus({preventScroll:true})},
 lido:b=>{const k=b.dataset.k,on=!st.temas[k]?.lido;if(!on&&!confirm('Desfazer? As revisões deste tema serão canceladas.'))return;lerTema(k,on);if(on)avisar('Tema estudado. A primeira revisão será amanhã.');desenhar(true)},
 feito:b=>{const k=dia()+b.dataset.k;if(st.feitos[k])delete st.feitos[k];else{st.feitos[k]=1;atividade()}salvar();desenhar(true)},
 rever:b=>{const t=st.temas[b.dataset.k];t.rev++;t.prox=INTERVALOS[t.rev]?mais(dia(),INTERVALOS[t.rev]):null;atividade();salvar();avisar(t.prox?`Próxima revisão em ${br(t.prox)}.`:'Ciclo de revisões concluído.');desenhar(true)},
 esc:b=>{tr.esc=+b.dataset.o;desenhar(true)},
 conf:()=>{if(tr.esc==null)return;tr.conf=true;const ok=tr.esc===0;if(ok)tr.ac++;st.resp.push({k:tr.ks[tr.i],ok,d:dia()});atividade();salvar();desenhar(true);tela.querySelector('[data-a=prox]')?.focus()},
 prox:()=>{tr.i++;tr.esc=null;tr.conf=false;desenhar()},
 denovo:()=>{tr=novoTreino(tr.f);desenhar()},
 iniciar:b=>iniciar(b.dataset.t,b.dataset.s),
 desafio:()=>{const s=String(1000+Math.floor(Math.random()*9000));copiar(location.origin+location.pathname+'#/simulado/completo/'+s,'Link copiado. Envie aos amigos e abra você também.');location.hash='#/simulado/completo/'+s},
 marca:b=>{const s=st.sim,o=+b.dataset.o;s.resp[s.i]=s.resp[s.i]===o?null:o;salvar();desenhar(true)},
 ir:b=>{const i=+b.dataset.i;if(i>=0&&i<st.sim.ks.length){st.sim.i=i;salvar();desenhar(true);scrollTo(0,0)}},
 duvida:()=>{const s=st.sim;s.marc[s.i]=!s.marc[s.i];salvar();desenhar(true)},
 entregar:()=>entregar(false),
 copiar:b=>copiar(codigo(st.sims.find(s=>s.id==b.dataset.id)),'Código copiado. Cole no grupo de vocês.'),
 virar:()=>{vira=!vira;desenhar(true)},
 card:b=>{const c=st.cards[b.dataset.k]||{cx:0};c.cx=b.dataset.r==='1'?Math.min(5,c.cx+1):0;c.v=mais(dia(),[0,1,3,7,15,30][c.cx]);if(!c.cx)c.v=mais(dia(),1);st.cards[b.dataset.k]=c;vira=false;atividade();salvar();desenhar()},
 foco:()=>{if(foco){const m=pararFoco();avisar(m?`${pl(m,'minuto registrado','minutos registrados')}.`:'Parado antes de 1 minuto.');desenhar(true)}else{foco=Date.now();mostrarFoco()}},
 exportar:()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(st)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=`rota-soldado-${dia()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(u),2e3)},
 tema:b=>{st.tema=b.dataset.v;document.documentElement.dataset.tema=st.tema;salvar()},
 zerar:()=>{if(confirm('Apagar todo o progresso deste aparelho? Não dá para desfazer.')){st=structuredClone(PADRAO);salvar();location.hash='#/';desenhar()}}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a])A[b.dataset.a](b)});
document.addEventListener('input',e=>{if(e.target.name==='txt'&&red){red.txt=e.target.value;$('#cont').innerHTML=`<small>${contaRed(red.txt)}</small>`}});
document.addEventListener('submit',e=>{const f=e.target.dataset.form;if(!f)return;e.preventDefault();const d=new FormData(e.target);
 if(f==='perfil'){const dias=d.getAll('dias').map(Number).sort((a,b)=>(a||7)-(b||7));if(!dias.length)return avisar('Marque pelo menos um dia de estudo.');const novo=!st.perfil;st.perfil={nome:d.get('nome').trim(),horas:+d.get('horas'),dias,prova:d.get('prova')||null,inicio:st.perfil?.inicio||dia()};salvar();avisar('Plano salvo.');novo?desenhar():location.hash='#/cronograma'}
 if(f==='grupo'){try{const x=JSON.parse(decodeURIComponent(escape(atob(d.get('c').trim().replace(/^PMBA/,'')))));if(!FORMATOS[x.t]||typeof x.p!=='number'||x.p<0||x.p>100)throw 0;const y={n:String(x.n).slice(0,30),t:x.t,s:String(x.s).slice(0,20),p:x.p};st.grupo=st.grupo.filter(g=>!(g.n===y.n&&g.s===y.s&&g.t===y.t)).concat(y);salvar();desenhar(true);avisar(`Resultado de ${y.n} adicionado.`)}catch(_){avisar('Código inválido. Peça ao amigo para copiar de novo.')}}
 if(f==='red'){const t=d.get('txt').trim();if(t.length<200)return avisar('Escreva o texto antes de salvar.');const n=+d.get('c')+ +d.get('e')+ +d.get('x');st.red.push({i:red.i,txt:t,n,d:dia()});red=null;atividade(5);salvar();avisar(`Redação salva com ${n} pontos.`);location.hash='#/redacao'}
 if(f==='taf'){st.taf.push({p:d.get('p'),v:+d.get('v'),d:dia()});atividade();salvar();desenhar(true);avisar('Resultado registrado.')}
});
document.addEventListener('change',async e=>{if(!e.target.matches('[data-imp]'))return;try{const x=JSON.parse(await e.target.files[0].text());if(!x||typeof x!=='object'||!Array.isArray(x.resp)||typeof x.temas!=='object')throw 0;if(!confirm('Substituir o progresso deste aparelho pelo do arquivo?'))return;st={...structuredClone(PADRAO),...x};salvar();if(st.tema)document.documentElement.dataset.tema=st.tema;location.hash='#/';desenhar();avisar('Progresso carregado.')}catch(_){avisar('Esse arquivo não é uma cópia do Rota Soldado.')}});
const dica=$('#dica');document.addEventListener('pointermove',e=>{const g=e.target.closest?.('[data-d]');if(!g){dica.hidden=true;return}dica.textContent=g.dataset.d;dica.hidden=false;dica.style.left=Math.max(6,Math.min(e.clientX+14,innerWidth-dica.offsetWidth-8))+'px';dica.style.top=Math.max(6,e.clientY-44)+'px'});
let lg=estreito();addEventListener('resize',()=>{if(lg!==estreito()){lg=estreito();if(['desempenho','simulado'].includes(rota()[0])&&rota()[1]!=='prova')desenhar(true)}});
addEventListener('hashchange',()=>{vira=false;desenhar()});
desenhar();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
