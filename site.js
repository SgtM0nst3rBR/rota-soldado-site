// Lógica pura: dados, sorteio, cronograma e notas. Usada no navegador e nos testes.
const MATERIAS=[];
function D(id,nome,bloco,peso,temas){MATERIAS.push({id,nome,bloco,peso,temas:temas.map((t,i)=>({...t,k:id+'-'+i,mat:id,q:t.q.map((q,j)=>({k:id+'-'+i+'-'+j,mat:id,tema:id+'-'+i,enun:q[0],alts:q[1],exp:q[2]}))}))})}
const qs=(k,l,j0)=>l.map((q,j)=>({k:k+'-'+(j0+j),mat:k.split('-')[0],tema:k,enun:q[0],alts:q[1],exp:q[2]}));
// Aula completa de um tema já criado; as questões entram no fim para não mudar as chaves salvas.
function aula(k,texto,l=[]){const t=tema(k);if(!t)throw Error('Tema inexistente: '+k);t.a=texto;t.q.push(...qs(k,l,t.q.length))}
function novoTema(id,t){const m=mat(id),k=id+'-'+m.temas.length;m.temas.push({...t,k,mat:id,q:qs(k,t.q,0)})}
// Questões adaptadas de provas anteriores: q.o guarda banca, ano e número no caderno.
function provas(b,a,o){for(const k in o){const t=tema(k);if(!t)throw Error('Tema inexistente: '+k);t.q.push(...qs(k,o[k],t.q.length).map((q,i)=>({...q,o:{b,a,n:o[k][i][3]}})))}}
// Matérias 'extra' ficam fora do plano, dos simulados e da contagem do edital.
const noEdital=()=>MATERIAS.filter(m=>m.bloco!=='extra');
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
function trilha(){return noEdital().flatMap((m,mi)=>m.temas.map((t,i)=>({k:t.k,p:(i+.5)/m.temas.length+mi*1e-4}))).sort((a,b)=>a.p-b.p).map(x=>x.k)}
const porDia=h=>h<=2?1:h<4.5?2:3;
const INTERVALOS=[1,7,30];

// Plano a partir de hoje, só com o que falta: atrasou, ele se reorganiza sozinho.
function planejar({hoje,horas,dias,prova,lidos,semanas=26}){
  const n=porDia(horas),fila=trilha().filter(k=>!lidos[k]),feitosHoje=Object.keys(lidos).filter(k=>lidos[k]===hoje&&tema(k)&&mat(tema(k).mat).bloco!=='extra');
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
// semProvas refaz o sorteio de antes das questões de provas, para corrigir simulados salvos naquela época.
function montarSimulado(tipo,semente,semProvas){
  const r=sorteador(tipo+semente),f=FORMATOS[tipo];
  // Percorre os temas em rodízio para o simulado cobrir o máximo do edital.
  return noEdital().flatMap(m=>{const p=embaralhar(m.temas,r).map(t=>embaralhar(semProvas?t.q.filter(q=>!q.o):t.q,r)),s=[];let i=0;while(s.length<f.q(m)){const l=p[i++%p.length];if(l.length)s.push(l.shift().k)}return s});
}
function corrigir(ks,resp){
  const r={ac:0,n:ks.length,mats:{}};
  ks.forEach((k,i)=>{const q=questao(k),m=r.mats[q.mat]=r.mats[q.mat]||{ac:0,n:0};m.n++;if(resp[i]===0){m.ac++;r.ac++}});
  r.nota=Math.round(r.ac/r.n*1e4)/100;return r;
}
if(typeof module!=='undefined'){Object.assign(global,{D,aula,novoTema,provas});module.exports={MATERIAS,noEdital,temas,questoes,questao,ordemAlts,planejar,montarSimulado,corrigir,trilha,mais,entre,data}}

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
['O Golpe da Maioridade, em 1840,',['antecipou a coroação de D. Pedro II e encerrou as Regências.','provocou a abdicação de D. Pedro I e deu início às Regências.','instituiu o Ato Adicional.','proclamou a República.','aboliu o Poder Moderador.'],'D. Pedro II assumiu aos 14 anos, como tentativa de conter as revoltas regenciais.'],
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
['A "política dos governadores", consolidada por Campos Sales, baseava-se',['no apoio recíproco entre o governo federal e as oligarquias estaduais.','na eleição direta com voto secreto.','no controle militar direto do Exército sobre os governos estaduais.','na centralização total do poder na União.','na participação das mulheres nas eleições.'],'O presidente apoiava as oligarquias, que garantiam um Congresso favorável.'],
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
['Contribuiu para a Revolução de 1930',['a ruptura do acordo entre as oligarquias paulista e mineira.','a promulgação da CLT.','a divulgação do Plano Cohen, que denunciava um levante.','a entrada do Brasil na Segunda Guerra.','a criação da Petrobras.'],'Washington Luís apoiou outro paulista e Minas aliou-se ao Rio Grande do Sul e à Paraíba.']]},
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
['O Ato Institucional nº 5, de 1968,',['permitiu o fechamento do Congresso e suspendeu o habeas corpus para crimes políticos.','restabeleceu as eleições diretas para presidente.','concedeu anistia aos perseguidos políticos e restabeleceu a liberdade de imprensa.','criou o pluripartidarismo.','convocou a Assembleia Constituinte.'],'Foi o ato mais duro do regime, editado no governo Costa e Silva.'],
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
['Sobre a Guerra de Canudos, é correto afirmar que',['o arraial resistiu a três expedições antes de ser destruído.','ocorreu durante o Segundo Reinado.','foi liderada por Francisco Sabino, médico de Salvador.','terminou com acordo de paz e anistia.','teve lugar no Recôncavo Baiano.'],'Canudos fica no sertão. O conflito foi de 1896 a 1897, já na República.']]}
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
['As altitudes modestas do relevo brasileiro explicam-se',['pela antiguidade das estruturas e pelo longo desgaste erosivo.','pela formação recente de dobramentos, como os dos Andes.','pela proximidade do limite entre placas.','pela intensa atividade vulcânica atual.','pela ausência de agentes externos.'],'O território está no interior da placa e não tem dobramentos modernos, como os Andes.'],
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
['O Mercosul e o BRICS diferenciam-se porque',['o primeiro é bloco de integração regional e o segundo, um agrupamento de cooperação.','ambos são uniões monetárias, com banco central e moeda comuns.','o segundo tem moeda única em circulação.','o primeiro reúne apenas países europeus.','o Brasil participa apenas do BRICS.'],'O Mercosul tem união aduaneira, ainda imperfeita. O BRICS articula países emergentes sem tarifa comum.']]},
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
['A chamada "uberização" do trabalho refere-se',['à prestação de serviços por plataformas digitais, sem vínculo formal.','à ampliação da estabilidade no emprego para trabalhadores de aplicativos.','ao retorno do trabalho artesanal.','ao fim do setor de serviços.','à estatização dos transportes.'],'Há flexibilidade, mas também transferência de riscos e custos ao trabalhador.'],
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
['De acordo com a Constituição Federal, são imprescritíveis',['o racismo e a ação de grupos armados contra a ordem constitucional.','a tortura, o tráfico de drogas e os crimes definidos como hediondos.','o terrorismo e os crimes hediondos.','o homicídio e o latrocínio.','o racismo e a tortura.'],'Art. 5º, XLII e XLIV. Tortura, tráfico, terrorismo e hediondos são inafiançáveis e insuscetíveis de graça ou anistia.'],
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
['A responsabilidade civil do Estado pelos danos que seus agentes, nessa qualidade, causarem a terceiros é',['objetiva, assegurado o regresso contra o agente em caso de dolo ou culpa.','subjetiva, dependente sempre de prova de culpa do agente pela vítima.','inexistente quando o agente for policial.','objetiva, sem possibilidade de regresso.','exclusiva do agente público.'],'Art. 37, § 6º.'],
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
['De acordo com a Constituição baiana, compete à Polícia Militar, entre outras atividades,',['a instrução e orientação das guardas municipais, onde houver.','a apuração das infrações penais comuns, exceto as militares.','a administração do sistema penal.','a prevenção e o combate a incêndios.','a emissão de carteiras de identidade.'],'Art. 148, III. O combate a incêndio é do Corpo de Bombeiros Militar, separado da PM em 2014.'],
['A Polícia Militar da Bahia será comandada por',['oficial da ativa, do último posto do Quadro de Oficiais, nomeado pelo Governador.','delegado de carreira, bacharel em Direito, nomeado pelo Governador.','oficial da reserva eleito pela tropa.','civil indicado pelo Secretário da Segurança.','oficial do Exército indicado pela União.'],'Art. 148, parágrafo único.']]}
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
['A Declaração Universal dos Direitos Humanos, de 1948,',['foi proclamada pela Assembleia Geral da ONU e reúne direitos civis, políticos, econômicos, sociais e culturais.','é um tratado que trata exclusivamente de direitos civis e políticos, sem mencionar trabalho ou educação.','é um tratado que só vale para os países europeus.','admite a escravidão em caso de guerra.','foi editada pela Organização dos Estados Americanos.'],'Reúne as duas dimensões de direitos em 30 artigos e tem natureza de declaração.'],
['Segundo a DUDH, o direito de asilo',['não pode ser invocado em caso de perseguição por crime de direito comum.','pode ser invocado mesmo por autor de crime comum, sem exceção.','é restrito a cidadãos europeus.','depende de pagamento ao país de acolhida.','não está previsto.'],'Art. 14: vale para vítimas de perseguição, não para crimes comuns ou atos contrários aos fins da ONU.'],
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
['Quanto ao direito de greve e sindicalização, o PIDESC',['admite que a lei imponha restrições a membros das forças armadas e da polícia.','proíbe a greve a todos os servidores públicos, inclusive os civis.','proíbe qualquer restrição aos militares.','não trata do assunto.','condiciona a greve à autorização da ONU.'],'Art. 8º, item 2. É compatível com a vedação da Constituição brasileira aos militares.'],
['É direito previsto no PIDESC',['o de toda pessoa a um nível de vida adequado, incluindo alimentação, vestimenta e moradia.','o de não ser preso por dívida, salvo a de obrigação alimentar.','o de votar e ser votado.','o de habeas corpus.','o de duplo grau de jurisdição.'],'Art. 11. Os demais são direitos civis e políticos.']]},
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

**Requisitos de ingresso (art. 5º):** brasileiro nato ou naturalizado; **18 a 30 anos** (texto do Estatuto; a Lei federal 15.598/2026 fixou o máximo em 35); altura mínima **1,60 m (homem) e 1,55 m (mulher)**; **CNH categoria B**; idoneidade; aptidão física e mental; quitação militar e eleitoral.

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
['O arrependimento posterior, previsto no art. 16 do Código Penal, exige',['reparação do dano ou restituição da coisa até o recebimento da denúncia, em crime sem violência ou grave ameaça à pessoa.','reparação do dano ou restituição da coisa até a sentença, em qualquer crime, inclusive com violência ou grave ameaça.','confissão perante o juiz.','que o crime não tenha se consumado.','perdão expresso da vítima.'],'A pena é reduzida de um a dois terços.'],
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

**Também mudou**
- **Abandono de incapaz** (133) e **maus-tratos** (136): agora **reclusão de 2 a 5 anos**; com morte, **8 a 14** (Lei 15.163/2025).
- Homicídio ou lesão seguida de morte por integrante de **organização criminosa ultraviolenta, grupo paramilitar ou milícia**, no contexto da Lei 15.358/2026: **20 a 40 anos**.

**Rixa (art. 137):** briga generalizada, a partir de **3 pessoas**. Quem entra só para **separar** não comete o crime.

> **D**ebilidade é grave; **p**erda é gravíssima. Aceleração é grave; aborto é gravíssima.`,
c:[['Pena do feminicídio hoje','Reclusão de 20 a 40 anos (art. 121-A)'],['Vicaricídio','Matar descendente, ascendente, dependente ou enteado para atingir a mulher (art. 121-B, 2026)'],['Debilidade x perda de membro','Lesão grave x gravíssima'],['Rixa exige quantas pessoas?','No mínimo três']],
q:[
['Com a Lei nº 14.994/2024, o feminicídio passou a ser',['crime autônomo, previsto no art. 121-A do Código Penal.','circunstância atenuante genérica.','qualificadora do crime de lesão corporal.','contravenção penal.','causa de diminuição de pena.'],'Antes era qualificadora do homicídio (art. 121, § 2º, VI). A pena passou a ser de 20 a 40 anos.'],
['A lesão corporal da qual resulta perda ou inutilização de membro é classificada pela doutrina como',['gravíssima.','leve.','grave.','culposa.','privilegiada.'],'Art. 129, § 2º, III. A debilidade permanente de membro é lesão grave (§ 1º).'],
['Comete homicídio privilegiado quem mata',['sob o domínio de violenta emoção, logo em seguida a injusta provocação da vítima.','mediante paga ou promessa de recompensa.','por motivo fútil, sem dar à vítima chance de defesa.','com emprego de veneno.','para assegurar a impunidade de outro crime.'],'Art. 121, § 1º. As demais são qualificadoras.'],
['Sobre o crime de rixa, é correto afirmar que',['não responde por ele quem ingressa apenas para separar os contendores.','exige a participação de pelo menos duas pessoas em lados opostos.','só existe se houver morte.','é sempre culposo.','exige uso de arma.'],'Art. 137 do CP: "salvo para separar os contendores".']]},
{t:'Crimes contra a liberdade pessoal',r:`
| Crime | Conduta | Detalhes |
|---|---|---|
| **Constrangimento ilegal** (146) | Obrigar, com violência ou ameaça, a fazer o que a lei não manda | Pena em dobro: **mais de 3 pessoas** ou armas |
| **Ameaça** (147) | Prometer mal **injusto e grave** | Palavra, escrito, gesto; em regra depende de **representação** |
| **Perseguição, stalking** (147-A) | Perseguir **reiteradamente** | 6 meses a 2 anos; **representação** |
| **Sequestro e cárcere privado** (148) | Privar da liberdade | 1 a 3 anos |

**Ameaça contra a mulher por razões do sexo feminino:** pena **em dobro** e **sem** necessidade de representação (Lei 14.994/2024).

**Ameaça no contexto do crime organizado (147-C, novo):** reclusão de **1 a 3 anos** (Lei 15.358/2026).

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
| Furto de **celular, computador**, animal ou **arma de fogo** (§§ 6º e 7º) | Mesmo sem violência | **4 a 10 anos** |
| Furto de **fios e cabos** de energia, telefonia ou dados (§ 8º) | | 2 a 8 anos |
| Furto de **combustível** de dutos, tanques e transporte (§ 10) | Lei 15.517/2026 | **4 a 10 anos** |
| **Estelionato** (171) | Obter vantagem **enganando** | 1 a 5 anos; fraude eletrônica, **4 a 8** |
| **Extorsão** (158) | **Constranger a vítima** a fazer algo | 4 a 10 anos |
| **Apropriação indébita** (168) | Já tinha a **posse lícita** e não devolve | 1 a 4 anos |
| **Receptação** (180) | Adquirir ou ocultar produto de crime | **2 a 6 anos** |

**Roubo: aumentos**
- **1/3 até metade:** 2 ou mais pessoas, restrição da liberdade, arma **branca**, e agora também subtração de **celular ou eletrônico**, **arma de fogo**, **fios e cabos** e **combustível**.
- **2/3:** emprego de **arma de fogo**. **Dobro:** arma de uso restrito ou proibido.

**Furto noturno (§ 1º):** agora aumenta de **metade** (antes, 1/3).

**Estelionato:** com a Lei 15.397/2026, a ação é **pública incondicionada**. A regra da representação (§ 5º) foi **revogada**.

**Roubo impróprio (§ 1º):** a violência vem **depois** da subtração, para garantir a coisa ou a impunidade.

**Roubo x extorsão:** no roubo, o agente **toma**. Na extorsão, precisa da **colaboração** da vítima, como fornecer a senha.

> Latrocínio é crime contra o **patrimônio**, não contra a vida.`,
c:[['Pena do furto simples hoje','Reclusão de 1 a 6 anos (Lei 15.397/2026)'],['Pena do roubo simples hoje','Reclusão de 6 a 10 anos (Lei 15.397/2026)'],['Roubo x extorsão','Roubo: o agente toma. Extorsão: depende de ato da vítima.'],['Roubo impróprio','Violência logo após a subtração, para assegurar a coisa ou a impunidade'],['Pena do furto de celular hoje','Reclusão de 4 a 10 anos (art. 155, § 6º, II)'],['Estelionato depende de representação?','Não mais. O § 5º do art. 171 foi revogado pela Lei 15.397/2026'],['Pena da receptação simples hoje','Reclusão de 2 a 6 anos (Lei 15.397/2026)']],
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
['Sobre a Lei nº 9.455/1997, é correto afirmar que',['quem se omite diante da tortura, tendo o dever de evitá-la ou apurá-la, também é punido.','só agentes públicos podem praticar tortura, em qualquer das modalidades da lei.','a pena é reduzida quando praticada por agente público.','o crime é afiançável.','a tortura psicológica não é punida.'],'Art. 1º, § 2º. A lei alcança sofrimento físico ou mental, e o agente público tem pena aumentada.']]}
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
['A Constituição baiana determina a inclusão de disciplina que valorize a participação do negro na formação histórica brasileira',['na rede estadual de ensino e nos cursos de formação do servidor civil e militar.','apenas nas universidades federais e nos cursos de licenciatura em História.','somente nos cursos de História.','exclusivamente nas escolas particulares.','apenas no curso de formação de oficiais.'],'Art. 288 da Constituição da Bahia.'],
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
['Sobre os efeitos da condenação previstos na Lei nº 7.716/1989, a perda do cargo pelo servidor público',['não é automática e deve ser motivadamente declarada na sentença.','é automática, sem necessidade de menção na sentença.','é vedada pela Constituição.','depende de lei estadual.','só atinge ocupantes de cargo em comissão.'],'Arts. 16 e 18 da Lei 7.716/1989.'],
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
- Renúncia à representação: só **perante o juiz**, em audiência, antes do recebimento da denúncia (art. 16). Prazo para **representar**: **12 meses** (art. 16-A, de 2026).
- **Vedada** pena de cesta básica ou só multa (art. 17).
- **Não se aplica a Lei 9.099/1995** (art. 41).
- **Monitoração eletrônica** é medida protetiva (art. 22, VIII). Com risco atual, é **imediata**: juiz ou, sem comarca, **delegado** (art. 12-D).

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
['No crime de conspiração, é isento de pena aquele que',['denuncia o ajuste de que participou, antes da execução e quando ainda era possível evitar as consequências.','confessa espontaneamente a participação, ainda que depois da execução do motim.','é primário e de bom comportamento.','ocupa graduação inferior à dos demais.','repara o dano até a sentença.'],'Art. 152, parágrafo único, do CPM.']]},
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
['O militar que se apresenta embriagado para prestar serviço',['comete crime militar, ainda que não tenha bebido durante o serviço.','só comete crime se a bebida for ingerida durante o serviço.','pratica apenas transgressão disciplinar.','comete contravenção penal comum.','é isento de pena se confessar.'],'Art. 202: "embriagar-se o militar, quando em serviço, ou apresentar-se embriagado para prestá-lo".']]},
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
// Área extra: não estava no edital de 2022, mas caiu em 2017 e 2020. Peso 0 = fora do plano e do simulado.
D('log','Raciocínio Lógico','extra',0,[
{t:'Proposições e conectivos',r:`
**Proposição** é uma frase declarativa que pode ser julgada verdadeira (V) ou falsa (F). Pergunta, ordem, exclamação e frase com incógnita não são proposições.

| Conectivo | Símbolo | Nome |
|---|---|---|
| e | p ∧ q | conjunção |
| ou | p ∨ q | disjunção |
| ou... ou | p ⊻ q | disjunção exclusiva |
| se..., então | p → q | condicional |
| se e somente se | p ↔ q | bicondicional |
| não | ~p | negação |

**Linhas da tabela-verdade:** 2 elevado ao número de proposições simples.

> "Mas" e "porém" valem como **e** na lógica.`,
c:[['O que é proposição?','Frase declarativa que pode ser julgada V ou F'],['Quantas linhas tem a tabela com 3 proposições?','2³ = 8'],['Símbolo da condicional','p → q'],['"Mas" equivale a qual conectivo?','Ao "e" (conjunção)']],
q:[
['Assinale a alternativa que é uma proposição lógica.',['Salvador é a capital da Bahia.','Feche o portão!','Que horas começa a prova?','x + 2 = 5','Boa sorte a todos!'],'É frase declarativa com valor lógico definido. Ordem, pergunta e exclamação não são julgadas V ou F, e "x + 2 = 5" depende do valor de x.'],
['Sendo p: "Ana estuda" e q: "Bia trabalha", a frase "Ana não estuda e Bia trabalha" é escrita como',['~p ∧ q','p ∧ ~q','~p ∨ q','~(p ∧ q)','~p → q'],'O "não" afeta só a primeira parte, e o conectivo é "e".'],
['A tabela-verdade de uma proposição composta por 4 proposições simples distintas tem',['16 linhas.','8 linhas.','4 linhas.','12 linhas.','32 linhas.'],'2 elevado a 4 = 16.'],
['"Ou vou à praia, ou fico em casa, mas não as duas coisas" é um exemplo de',['disjunção exclusiva.','disjunção inclusiva.','conjunção.','condicional.','bicondicional.'],'O "ou... ou" exclui a possibilidade de as duas partes serem verdadeiras.'],
['Na frase "Se chove, então a rua alaga e o trânsito para", a estrutura lógica é',['p → (q ∧ r)','(p → q) ∨ r','(p ∧ q) → r','p ∧ (q → r)','p ↔ (q ∧ r)'],'São três proposições simples. A chuva é a condição, e as duas consequências vêm unidas por "e".']]},
{t:'Tabela-verdade e condicional',r:`
| p | q | p ∧ q | p ∨ q | p ⊻ q | p → q | p ↔ q |
|---|---|---|---|---|---|---|
| V | V | V | V | F | V | V |
| V | F | F | V | V | **F** | F |
| F | V | F | V | V | V | F |
| F | F | F | F | F | V | V |

- **E:** só é V se tudo for V. **Ou:** só é F se tudo for F.
- **Se, então:** só é F quando a primeira é V e a segunda é F.
- **Se e somente se:** V quando os valores são iguais.

Em p → q: **p é suficiente** para q; **q é necessária** para p.

> Decore só o caso falso: **V → F = F**. Todo o resto é V.`,
c:[['Quando p → q é falsa?','Só quando p é V e q é F'],['Quando p ∧ q é verdadeira?','Só quando as duas são V'],['Em p → q, quem é a condição suficiente?','p, a parte do "se"'],['O que é tautologia?','Proposição verdadeira em todas as linhas']],
q:[
['Sendo p verdadeira e q falsa, é verdadeira a proposição',['p ∨ q','p ∧ q','p → q','p ↔ q','~p ∨ q'],'No "ou", basta uma parte verdadeira. Em ~p ∨ q, as duas partes são falsas.'],
['A frase "Se passo na prova, então viajo" só é falsa quando',['passo na prova e não viajo.','não passo na prova e viajo.','não passo na prova e não viajo.','passo na prova e viajo.','deixo de fazer a prova.'],'A condicional só falha no caso V → F: a condição aconteceu e o resultado não.'],
['É uma tautologia:',['p ∨ ~p','p ∧ ~p','p → ~p','p ∨ q','p ↔ ~p'],'Ou p é verdadeira, ou sua negação é. Já p ∧ ~p é sempre falsa: **contradição**.'],
['"Se é soldado, então concluiu o curso de formação." Segundo essa frase, concluir o curso é',['condição necessária para ser soldado.','condição suficiente para ser soldado.','condição necessária e suficiente para ser soldado.','consequência impossível para quem é soldado.','condição sem relação com ser soldado.'],'O que vem depois do "então" é a condição **necessária**. Sem o curso, não é soldado; mas concluir o curso, só por essa frase, não garante ser soldado.'],
['Em quantas linhas da tabela-verdade a proposição (p ∧ q) → r é verdadeira?',['7','1','4','6','8'],'São 8 linhas. Só é falsa quando p ∧ q é V e r é F, o que ocorre em uma única linha.'],
['Se p é V, q é F e r é V, então é verdadeira a proposição',['(p ∧ ~q) → r','(p ∨ q) ∧ ~r','p → (q ∧ r)','(p ∧ r) → q','~p ∨ q'],'p ∧ ~q é V, e V → V = V. Nas outras, sempre aparece V → F ou partes falsas.']]},
{t:'Negação de proposições',r:`
| Frase | Negação |
|---|---|
| p e q | não p **ou** não q |
| p ou q | não p **e** não q |
| se p, então q | p **e** não q |
| p se e somente se q | ou p, ou q |
| Todo A é B | Algum A **não** é B |
| Nenhum A é B | **Algum** A é B |
| Algum A é B | **Nenhum** A é B |
| Algum A não é B | **Todo** A é B |

**Leis de De Morgan:** nega as duas partes e troca o "e" pelo "ou".

> A negação de "Todo" **nunca** é "Nenhum". Foi a pegadinha da prova de 2020.`,
c:[['Negação de "p e q"','não p ou não q'],['Negação de "se p, então q"','p e não q'],['Negação de "Todo A é B"','Algum A não é B'],['Negação de "Nenhum A é B"','Algum A é B'],['Negação de "maior que"','Menor ou igual a']],
q:[
['A negação de "O candidato correu e nadou" é',['O candidato não correu ou não nadou.','O candidato não correu e não nadou.','O candidato correu ou nadou.','O candidato correu e não nadou.','Se o candidato correu, então nadou.'],'De Morgan: nega as duas partes e troca "e" por "ou". Basta ter falhado em uma para a frase original ser falsa.'],
['A negação de "Se estudo, então passo" é',['Estudo e não passo.','Se não estudo, então não passo.','Não estudo e passo.','Se não passo, então não estudo.','Não estudo ou passo.'],'Mantém a primeira, troca por "e" e nega a segunda. A negação da condicional **não** começa com "se".'],
['A negação de "Nenhum candidato faltou" é',['Algum candidato faltou.','Todos os candidatos faltaram.','Algum candidato não faltou.','Nem todos os candidatos faltaram.','Todos os candidatos compareceram.'],'Para desmentir "nenhum", basta um caso.'],
['A negação de "Algum policial está de férias" é',['Nenhum policial está de férias.','Algum policial não está de férias.','Todo policial está de férias.','Nem todo policial está de férias.','Muitos policiais não estão de férias.'],'Se é falso que exista ao menos um, então não existe nenhum.'],
['A negação de "Viajo se e somente se recebo" é',['Ou viajo, ou recebo.','Não viajo se e somente se não recebo.','Não viajo e não recebo.','Se viajo, então recebo.','Viajo e recebo.'],'A bicondicional pede valores iguais; a sua negação pede valores diferentes, que é o "ou... ou".'],
['A negação de "A nota de Rui é maior que 60" é: a nota de Rui é',['menor ou igual a 60.','menor que 60.','igual a 60.','diferente de 60.','maior ou igual a 60.'],'Quem não é maior pode ser menor **ou igual**. Esquecer o "igual" é o erro mais comum.']]},
{t:'Equivalências lógicas',r:`
Duas proposições são **equivalentes** quando têm a mesma tabela-verdade: dizem a mesma coisa de outro jeito.

**As duas da condicional p → q:**

1. **Contrapositiva:** ~q → ~p. Inverte **e** nega as duas.
2. **Nega ou mantém:** ~p ∨ q. Nega a primeira, põe "ou", mantém a segunda.

| Original | Equivalente |
|---|---|
| p ∨ q | ~p → q |
| ~(p ∧ q) | ~p ∨ ~q |
| ~(p ∨ q) | ~p ∧ ~q |
| p ↔ q | (p → q) ∧ (q → p) |

> Só inverter (q → p) ou só negar (~p → ~q) **não** dá equivalência.`,
c:[['Contrapositiva de p → q','~q → ~p'],['p → q com "ou"','~p ∨ q'],['p ∨ q com "se, então"','~p → q'],['q → p equivale a p → q?','Não. É a recíproca']],
q:[
['Equivale a "Se chove, então a pista fecha":',['Se a pista não fecha, então não chove.','Se não chove, então a pista não fecha.','Se a pista fecha, então chove.','Chove e a pista não fecha.','Chove ou a pista fecha.'],'Contrapositiva: inverte a ordem e nega as duas partes. "Chove e a pista não fecha" é a **negação**, e não a equivalência.'],
['Equivale a "Se treino, então melhoro":',['Não treino ou melhoro.','Treino ou não melhoro.','Treino e melhoro.','Não treino e não melhoro.','Se não treino, então não melhoro.'],'Regra do "nega ou mantém": nega a primeira, usa "ou" e mantém a segunda.'],
['Equivale a "Estudo ou trabalho":',['Se não estudo, então trabalho.','Se estudo, então trabalho.','Se trabalho, então estudo.','Não estudo e não trabalho.','Se estudo, então não trabalho.'],'De "ou" para "se, então": nega a primeira e mantém a segunda.'],
['"Não é verdade que João é alto ou forte" equivale a',['João não é alto e não é forte.','João não é alto ou não é forte.','João é alto, mas não é forte.','Se João não é alto, então é forte.','João é baixo ou é fraco.'],'De Morgan: a negação do "ou" vira "e" com as duas partes negadas.'],
['A proposição p ↔ q é equivalente a',['(p → q) ∧ (q → p)','(p → q) ∨ (q → p)','(p ∧ q) → (p ∨ q)','~p ↔ q','(p ∨ q) ∧ ~p'],'Bicondicional é a condicional nos dois sentidos ao mesmo tempo.'],
['Assinale a frase que **não** tem o mesmo sentido de p → q.',['Se q, então p.','Se não q, então não p.','Não p ou q.','p é suficiente para q.','q é necessária para p.'],'q → p é a **recíproca**: tem outra tabela-verdade.']]},
{t:'Argumentos e diagramas lógicos',r:`
**Argumento válido:** aquele em que, aceitas as premissas, a conclusão é obrigatória. Vale a **forma**, não o assunto.

| Forma | Conclusão |
|---|---|
| p → q; ocorreu p | q (válido) |
| p → q; não ocorreu q | não p (válido) |
| p ∨ q; não ocorreu p | q (válido) |
| p → q; q → r | p → r (válido) |
| p → q; ocorreu q | **nada** sobre p |
| p → q; não ocorreu p | **nada** sobre q |

**Diagramas:** "Todo A é B" é um círculo dentro do outro; "Nenhum A é B", círculos separados; "Algum A é B", círculos que se cruzam.

> Se dá para desenhar **um** caso em que a conclusão falha, o argumento é inválido.`,
c:[['p → q e não q. Conclusão?','Não p'],['p → q e q. Conclusão?','Nenhuma sobre p'],['Desenho de "Todo A é B"','Círculo A dentro do círculo B'],['"Todo A é B" permite dizer "Todo B é A"?','Não']],
q:[
['Todo soldado é disciplinado. João é soldado. Logo,',['João é disciplinado.','todo disciplinado é soldado.','só João é disciplinado.','João pode não ser disciplinado.','quem não é soldado não é disciplinado.'],'O círculo dos soldados está dentro do círculo dos disciplinados.'],
['Se a sirene toca, a tropa se reúne. A tropa não se reuniu. Conclui-se que',['a sirene não tocou.','a sirene tocou com atraso.','a tropa estava de folga.','a sirene pode ter tocado.','nada se pode concluir.'],'Negada a consequência, nega-se a condição.'],
['Se estudo, passo. Passei. É correto afirmar que',['nada garante que eu tenha estudado.','estudei, com certeza.','não estudei, com certeza.','só passa quem estuda.','estudar é necessário para passar.'],'Afirmar a consequência não prova a causa: pode haver outro caminho até o resultado.'],
['Se Ana vai, Bia vai. Se Bia vai, Caio não vai. Caio foi. Portanto,',['Ana não foi e Bia não foi.','Ana foi e Bia não foi.','Ana não foi e Bia foi.','Ana foi e Bia foi.','não se sabe se Bia foi.'],'Comece pelo fato certo: Caio foi, logo Bia não foi. Se Bia não foi, Ana não foi.'],
['Nenhum atleta é fumante. Alguns policiais são atletas. Logo,',['alguns policiais não são fumantes.','nenhum policial é fumante.','todos os policiais são atletas.','alguns fumantes são atletas.','todo fumante é policial.'],'Os policiais que são atletas estão fora do grupo dos fumantes. Sobre os demais policiais, nada se sabe.'],
['Todo recruta é jovem. Alguns jovens são músicos. É correto afirmar que',['pode não haver nenhum recruta músico.','algum recruta é músico.','nenhum recruta é músico.','todo músico é jovem.','todo jovem é recruta.'],'Os músicos podem estar na parte dos jovens que não são recrutas. A conclusão "algum recruta é músico" não é obrigatória.'],
['Pedro é cabo ou é sargento. Pedro não é cabo. Logo, Pedro',['é sargento.','não é sargento.','é cabo e sargento.','pode ser soldado.','é oficial.'],'Eliminada uma parte do "ou", a outra tem de ser verdadeira.']]},
{t:'Problemas de raciocínio: sequências, contagem e verdades',r:`
**Roteiro:** anote o que é certo, elimine o impossível e só depois teste hipóteses.

- **Sequência:** veja a diferença entre os termos; depois a multiplicação; depois a mistura das duas.
- **Dias da semana:** divida por 7 e use o **resto**.
- **Contagem:** se a ordem importa, multiplique as opções de cada posição.
- **Probabilidade:** casos favoráveis sobre casos possíveis. "E" multiplica; "ou" soma.
- **Verdade e mentira:** suponha cada caso e veja qual não gera contradição.
- **Pior caso:** em "quantos retirar para **garantir**", imagine o maior azar possível e some 1.

| Dias | Resto por 7 | Se hoje é segunda |
|---|---|---|
| 30 | 2 | quarta |
| 60 | 4 | sexta |
| 100 | 2 | quarta |

> Fração "do que sobrou" muda a base da conta. Releia antes de calcular.`,
c:[['Hoje é domingo. Que dia será daqui a 45 dias?','45 = 6 × 7 + 3: quarta-feira'],['Senha de 3 algarismos diferentes: quantas?','10 × 9 × 8 = 720'],['O que fazer em "para garantir"?','Imaginar o pior caso e somar 1'],['"E" na probabilidade','Multiplica']],
q:[
['Qual é o próximo termo da sequência 2, 5, 11, 23, 47, ...?',['95','94','71','96','59'],'Cada termo é o dobro do anterior mais 1: 2 × 47 + 1 = 95. As diferenças 3, 6, 12, 24 também dobram.'],
['Hoje é segunda-feira. Daqui a 100 dias será',['quarta-feira.','terça-feira.','segunda-feira.','quinta-feira.','domingo.'],'100 = 14 × 7 + 2. Conte 2 dias a partir de segunda.'],
['Só um entre A, B e C quebrou o vidro, e só um deles diz a verdade. A diz: "Foi B". B diz: "Não fui eu". C diz: "Não fui eu". Quem quebrou?',['C','A','B','A ou B, sem definição','Não é possível que tenha sido um deles'],'Se fosse A, B e C diriam a verdade (dois). Se fosse B, A e C diriam a verdade (dois). Sendo **C**, só B diz a verdade.'],
['Uma gaveta tem 10 meias pretas e 10 brancas. No escuro, quantas meias devo tirar, no mínimo, para **garantir** duas da mesma cor?',['3','2','11','10','12'],'No pior caso, as duas primeiras são de cores diferentes. A terceira repete uma delas.'],
['Quantas senhas de 3 algarismos **diferentes** podem ser formadas com os algarismos de 0 a 9?',['720','1.000','120','504','900'],'10 × 9 × 8 = 720. Em senha, o zero pode ficar na primeira posição.'],
['Entre 6 homens e 4 mulheres, dois são sorteados, sem repetição. A probabilidade de serem duas mulheres é',['2/15','4/25','1/3','2/5','1/6'],'4/10 × 3/9 = 12/90 = **2/15**. Sem repetição, o segundo sorteio tem uma pessoa a menos.'],
['Em uma tropa de 120 policiais, 1/3 está em patrulha e metade **dos restantes** está no quartel. Os demais estão de folga. Quantos estão de folga?',['40','20','60','30','80'],'Patrulha: 40. Restam 80. Quartel: 40. Folga: **40**. Usar metade de 120 é o erro típico.'],
['Ana, Bia e Carla são, em alguma ordem, soldado, cabo e sargento. Ana não é cabo nem sargento. Bia não é cabo. A sargento é',['Bia.','Ana.','Carla.','Ana ou Carla.','impossível de determinar.'],'Ana só pode ser soldado. Bia não é cabo, então é sargento. Sobra cabo para Carla.']]}
]);

;
aula('log-0',String.raw`
## O que cai e por que estudar
O IBFC cobrou raciocínio lógico nas provas de Soldado de **2017** e de **2020**. A FCC, em 2023, não cobrou, porque o edital de 2022 não trazia a matéria. A banca do próximo concurso ainda não foi definida. Por isso esta área é extra: comece por ela só depois de adiantar as 12 matérias do edital.

## O que é proposição
É a frase **declarativa** que aceita um, e só um, valor: verdadeiro ou falso. Não precisa ser verdadeira; precisa poder ser julgada.

| Frase | É proposição? | Motivo |
|---|---|---|
| A Bahia fica no Nordeste. | Sim | Declaração verdadeira |
| 2 + 2 = 5 | Sim | Declaração falsa |
| Volte cedo! | Não | Ordem |
| Você estudou? | Não | Pergunta |
| Que calor! | Não | Exclamação |
| x + 3 = 10 | Não | Depende de x (sentença aberta) |
| Ele é soldado. | Não | Não se sabe quem é "ele" |

## Simples e composta
**Simples:** uma única afirmação. "Rui é cabo."
**Composta:** duas ou mais, ligadas por conectivo. "Rui é cabo **e** mora em Ilhéus."

"Rui e Ana são irmãos" é **simples**: o "e" liga pessoas, e não duas afirmações.

## Conectivos disfarçados
| No texto | Vira |
|---|---|
| mas, porém, embora | e |
| nem | e não |
| quando, caso, sempre que | se..., então |
| p somente se q | p → q |
| p é suficiente para q | p → q |
| p é necessária para q | q → p |

**Cuidado com "somente se".** "Ana é engenheira **somente se** Bianca é arquiteta" é p → q, com Ana na frente. Caiu em 2020.

## Passar da frase para o símbolo
**Exemplo.** "Se o soldado não descansa, então erra e se atrasa."
1. Separe: p = descansa; q = erra; r = se atrasa.
2. Ache o conectivo principal: "se, então".
3. Monte: **~p → (q ∧ r)**.

O parêntese importa: (~p → q) ∧ r diria que ele se atrasa em qualquer caso.

## Quantas linhas
Com n proposições simples **diferentes**, a tabela tem 2 elevado a n linhas: 2 → 4, 3 → 8, 4 → 16. Em (p ∧ q) → p há só duas proposições, logo 4 linhas.

> Primeiro ache o conectivo principal. Ele decide o valor da frase inteira.
`);
aula('log-1',String.raw`
## Montar a tabela sem se perder
Com p e q, escreva sempre na mesma ordem: VV, VF, FV, FF. Com três, p recebe VVVVFFFF, q recebe VVFFVVFF e r recebe VFVFVFVF.

Resolva **de dentro para fora**: negações, depois parênteses, por último o conectivo principal.

## Exemplo completo
Valor de (p ∨ q) → ~p:

| p | q | p ∨ q | ~p | (p ∨ q) → ~p |
|---|---|---|---|---|
| V | V | V | F | F |
| V | F | V | F | F |
| F | V | V | V | V |
| F | F | F | V | V |

O resultado mistura V e F: é uma **contingência**.

## A condicional com calma
"Se chover, eu levo guarda-chuva." Quando eu menti? Só se **choveu e eu não levei**. Se não choveu, eu não descumpri nada, levando ou não. Por isso F → V e F → F são verdadeiras.

**Consequência prática:** se a primeira parte é falsa, a condicional já é verdadeira. Se a segunda parte é verdadeira, também.

## Suficiente e necessária
Em p → q:
- **p é suficiente:** basta p para garantir q.
- **q é necessária:** sem q, não existe p.

"Se nasceu em Feira de Santana, então é baiano." Nascer em Feira **basta** para ser baiano. Ser baiano é **necessário** para ter nascido em Feira, mas não basta.

Macete: **S**e = **S**uficiente; e**N**tão = **N**ecessária.

## Conta de matemática com conectivo
Caiu em 2020: a banca troca as frases por contas. Julgue cada conta e depois aplique o conectivo.
**Exemplo.** (3 + 2 = 6) ∨ (4 > 1): F ∨ V = **V**. Já (3 + 2 = 5) ∧ (4 > 7): V ∧ F = **F**.

## Descobrir valores a partir do resultado
"(p ∧ ~q) é verdadeira." Então p é V **e** ~q é V, logo q é F.
"(p → q) é falsa." Então p é V e q é F, sem dúvida.
Esses dois casos dão os valores de graça. Comece por eles.

## Três classificações
- **Tautologia:** só V. Exemplo: p → p.
- **Contradição:** só F. Exemplo: p ∧ ~p.
- **Contingência:** tem V e F.

> Para testar tautologia depressa, tente tornar a frase falsa. Se for impossível, é tautologia.
`);
aula('log-2',String.raw`
## Negar é desmentir
A negação tem **sempre** o valor contrário da frase original. Se as duas puderem ser falsas ao mesmo tempo, não é negação.

**Teste.** "Todos passaram" e "Ninguém passou" podem ser falsas juntas (metade passou). Logo, uma não nega a outra. A negação certa é "**Alguém não passou**".

## Negação do "e" e do "ou"
Regra de De Morgan, em dois passos: **negue cada parte** e **troque o conectivo**.

- "Lia corre **e** nada" → "Lia **não** corre **ou não** nada".
- "Marcelo não gosta de futebol **ou** Bruno não gosta de natação" → "Marcelo **gosta** de futebol **e** Bruno **gosta** de natação". Foi o tipo cobrado em 2020: ao negar um "não", ele some.

## Negação da condicional
**Mantém** a primeira, troca por **e**, **nega** a segunda. Macete: **MANÉ** (mantém e nega).

"Se treino, então passo" → "Treino **e não** passo".

Duas armadilhas:
- Alternativa que começa com "se": descarte. A negação da condicional é um "e".
- "Se não treino, então não passo" não é negação nem equivalência.

## Negação da bicondicional
p ↔ q pede valores iguais. A negação pede valores diferentes. Serve qualquer uma destas formas:
- Ou p, ou q (exclusivo).
- p e não q, **ou** q e não p.
- p se e somente se **não** q.

Na prova de 2020 uma questão assim foi **anulada**, porque duas alternativas diziam a mesma coisa.

## Todo, algum e nenhum
| Original | Negação | Formas iguais |
|---|---|---|
| Todo A é B | Algum A não é B | Pelo menos um A não é B; Existe A que não é B; Nem todo A é B |
| Nenhum A é B | Algum A é B | Existe A que é B; Pelo menos um A é B |
| Algum A é B | Nenhum A é B | Todo A não é B |

Pense em como desmentir alguém. Para derrubar "todo político é rico", você só precisa mostrar **um** que não é.

## Comparações
| Original | Negação |
|---|---|
| maior que | menor ou igual a |
| menor que | maior ou igual a |
| igual a | diferente de |

## Exemplo combinado
Negue "Todo soldado corre e algum cabo descansa".
1. Conectivo principal: "e" → vira "ou".
2. "Todo soldado corre" → "algum soldado não corre".
3. "Algum cabo descansa" → "nenhum cabo descansa".

Resposta: "Algum soldado não corre **ou** nenhum cabo descansa".

> Em prova, elimine primeiro as alternativas com o conectivo errado. Costumam sobrar duas.
`);
aula('log-3',String.raw`
## Equivalência não é negação
| Pedido | O que significa |
|---|---|
| "é equivalente a" | mesma tabela-verdade |
| "a negação de" | tabela-verdade contrária |

Sublinhe o pedido antes de olhar as alternativas. A banca sempre põe a negação entre as opções de uma questão de equivalência, e o contrário.

## As duas equivalências que mais caem
Partindo de "Se o soldado chegou atrasado, então não fez atividade física", o modelo de 2017:

**1. Nega ou mantém** (~p ∨ q): "O soldado **não chegou** atrasado **ou não fez** atividade física". Era o gabarito.

**2. Contrapositiva** (~q → ~p): "Se o soldado **fez** atividade física, então **não chegou** atrasado".

Se nenhuma das duas estiver nas alternativas, refaça: provavelmente você errou uma negação.

## Prova pela tabela
| p | q | p → q | ~p ∨ q | ~q → ~p |
|---|---|---|---|---|
| V | V | V | V | V |
| V | F | F | F | F |
| F | V | V | V | V |
| F | F | V | V | V |

As três últimas colunas são iguais, e isso é ser equivalente.

## As falsas equivalências
Partindo de "Se é baiano, então é brasileiro" (verdadeira):
- Recíproca: "Se é brasileiro, então é baiano". **Falsa.**
- Inversa: "Se não é baiano, então não é brasileiro". **Falsa.**
- Contrapositiva: "Se não é brasileiro, então não é baiano". **Verdadeira.**

Use essa frase como régua sempre que bater a dúvida.

## Do "ou" para o "se, então"
Nega a primeira e mantém a segunda: "Pago à vista **ou** parcelo" ≡ "Se **não** pago à vista, então parcelo".

Também dá para começar pela outra: "Se não parcelo, então pago à vista".

## "Todo" também é condicional
"Todo soldado é militar" ≡ "Se é soldado, então é militar" ≡ "Quem não é militar não é soldado".

## Outras úteis
- p ∧ q ≡ q ∧ p, e p ∨ q ≡ q ∨ p. A condicional **não** pode trocar de lado.
- Negar duas vezes devolve a frase original.
- p ↔ q ≡ (p → q) ∧ (q → p).

> Se a original é "se, então" e a alternativa também é, só vale a que inverte **e** nega. Se a alternativa tem "ou", só vale nega-ou-mantém.
`);
aula('log-4',String.raw`
## Argumento
É um conjunto de **premissas** que leva a uma **conclusão**. Na lógica, aceite as premissas como verdadeiras, mesmo que pareçam absurdas. A pergunta é: a conclusão é **obrigatória**?

"Todo gato voa. Mimi é gato. Logo, Mimi voa." Argumento **válido**, embora a primeira frase seja falsa no mundo real.

## Os quatro casos da condicional
Regra: "Se há blitz, então a rua engarrafa."

| Fato novo | Conclusão |
|---|---|
| Há blitz | A rua engarrafa ✔ |
| A rua não engarrafou | Não há blitz ✔ |
| A rua engarrafou | Nada (pode ter sido um acidente) |
| Não há blitz | Nada (pode engarrafar por outro motivo) |

Os dois últimos são as **falácias** favoritas das bancas.

## Encadear premissas
**Exemplo.** 1) Se Leo é cabo, Mara é soldado. 2) Se Mara é soldado, Nina é sargento. 3) Nina não é sargento.
1. Comece pela frase **sem conectivo**: Nina não é sargento.
2. Pela 2, Mara não é soldado.
3. Pela 1, Leo não é cabo.

Sempre procure a premissa simples. Se não houver, procure uma com "e": ela entrega duas informações.

## Quando não há fato certo
Suponha um valor e siga. Se aparecer contradição, o certo é o contrário.
**Exemplo.** "Rui é culpado ou Sá é culpado" e "Se Rui é culpado, então Sá é culpado". Se Rui é culpado, Sá também é. Se Rui não é, pelo "ou" Sá é. Nos dois casos, **Sá é culpado**.

## Diagramas passo a passo
**Todo A é B:** desenhe A dentro de B. Pode concluir "algum B é A" (se existir algum A), mas não "todo B é A".
**Nenhum A é B:** círculos separados. Vale nos dois sentidos.
**Algum A é B:** círculos que se cruzam. Vale nos dois sentidos, mas não permite dizer "algum A não é B".

**Exemplo.** Todo cabo é militar. Nenhum militar é sindicalizado. Logo, **nenhum cabo é sindicalizado**: o círculo dos cabos está dentro do dos militares, que está separado.

**Exemplo que engana.** Todo A é B. Algum B é C. Conclusão "algum A é C"? **Não.** Desenhe C cruzando B longe de A.

## Combinações que funcionam
| Premissas | Conclusão |
|---|---|
| Todo A é B + Todo B é C | Todo A é C |
| Todo A é B + Nenhum B é C | Nenhum A é C |
| Algum A é B + Todo B é C | Algum A é C |
| Algum A é B + Nenhum B é C | Algum A não é C |
| Algum A é B + Algum B é C | Nada |

> Procure o contraexemplo. Um único desenho possível em que a conclusão falha já derruba a alternativa.
`);
aula('log-5',String.raw`
## Conjuntos, o tipo mais repetido
Some os grupos, tire quem foi contado duas vezes e subtraia do total. **Exemplo.** Em 90 candidatos, 50 fazem corrida, 40 fazem barra e 15 fazem os dois. Alguma atividade: 50 + 40 − 15 = 75. Nenhuma: **15**. Apenas corrida: 50 − 15 = **35**.

## Frações "do resto"
**Exemplo.** Gastei 1/4 do salário com aluguel e 2/3 **do que sobrou** com contas. Restaram R$ 600.
- Sobrou depois do aluguel: 3/4.
- Contas: 2/3 de 3/4 = 1/2. Resta 3/4 − 1/2 = 1/4.
- 1/4 vale 600, então o salário era **R$ 2.400**.

## Sequências
1. Subtraia vizinhos: 3, 7, 11, 15 (soma 4).
2. Se não for constante, veja se a **diferença** tem padrão: 1, 2, 4, 7, 11 (soma 1, 2, 3, 4).
3. Teste multiplicação: 3, −6, 12, −24 (vezes −2). Caiu em 2017.
4. Teste duas sequências alternadas: 1, 10, 2, 20, 3, 30.

**Sequência que se repete.** Na palavra SOLDADO repetida sem parar (7 letras), qual é a 100ª letra? 100 = 14 × 7 + **2**: a 2ª letra, **O**. Se o resto for zero, é a última do bloco.

## Dias da semana
Divida por 7 e ande o resto. Hoje é sexta; daqui a 40 dias: 40 = 5 × 7 + 5, então **quarta**. Para o passado, ande para trás.

## Contagem
- **Ordem importa** (senha, pódio, cargos, livros na prateleira): multiplique as opções.
- **Ordem não importa** (comissão, dupla, grupo): multiplique e divida pelas repetições.

**Exemplo.** Entre 8 soldados, escolher comandante e auxiliar: 8 × 7 = **56**. Escolher apenas uma dupla: 56 ÷ 2 = **28**.

**4 livros em 10 lugares:** 10 × 9 × 8 × 7 = **5.040**. Caiu em 2020.

## Probabilidade
**Um homem e uma mulher, em dois sorteios sem repetição**, com 6 homens e 4 mulheres: são duas ordens possíveis.
- Homem e depois mulher: 6/10 × 4/9 = 24/90.
- Mulher e depois homem: 4/10 × 6/9 = 24/90.
- Total: 48/90 = **8/15**.

Esquecer uma das ordens é o erro clássico.

## Verdades e mentiras
1. Procure duas falas que se **contradizem**: uma é verdadeira e a outra é falsa.
2. Se só uma pessoa diz a verdade, ela está nesse par. As demais mentem.
3. Confirme testando no enunciado.

**Exemplo.** Só um mente. Ana: "Bia mente". Bia: "Eu não menti". Caio: "Ana diz a verdade". Se Bia mente, Ana e Caio dizem a verdade: **serve**. Se Ana mente, Caio também mentiria: não serve.

## Associação de dados
Monte uma tabela com pessoas nas linhas e opções nas colunas. Marque **X** no que é impossível e **OK** no que é certo. Cada OK elimina o resto da linha e da coluna.

## Pior caso
Uma caixa tem 5 canetas azuis, 4 pretas e 3 vermelhas. Quantas tirar para garantir **uma azul**? No azar, saem antes as 7 que não são azuis. Resposta: **8**.

> Leia a última frase primeiro. Saber o que é pedido evita conta inútil e a alternativa "do meio do caminho".
`);

;
// Aulas completas. A(tema, texto, questões extras). Questões novas entram sempre no fim, para não mexer no progresso salvo.
aula('port-0',String.raw`
## Como a banca monta a questão
Primeiro vem um texto longo, quase sempre crônica ou artigo. Depois, de 6 a 8 perguntas sobre ele. Metade é de leitura e metade usa frases do texto para cobrar gramática. Quem lê bem ganha tempo nas duas partes.

## Passo a passo
1. Leia os enunciados e marque o que cada um pede.
2. Leia o texto inteiro uma vez, sem parar em palavra difícil.
3. Volte ao trecho citado e leia também a frase de antes e a de depois.
4. Responda com suas palavras **antes** de olhar as alternativas.
5. Elimine o que exagera, inverte ou fala de algo que não está ali.

## Fala do personagem não é opinião do autor
Em crônica, quem fala importa. Se o chefe de uma repartição diz que o cidadão só pensa em si, a acusação é **do chefe**. O autor pode estar ironizando esse chefe. Pergunte sempre: **quem disse isso, para quem e em que tom?**

**Ironia** é dizer uma coisa para dar a entender o contrário. Pistas: exagero, elogio fora de hora, contraste entre o discurso e o que acontece.

## Expressões que mudam o rumo do texto

| Expressão | O que faz |
|---|---|
| isto é, ou seja, a saber | Explica ou **corrige** o que foi dito antes |
| ou melhor, aliás, digo, minto | **Retifica**: troca a primeira afirmação por outra |
| por exemplo, tal como | Exemplifica |
| em suma, enfim, portanto | Conclui |
| inclusive, até, até mesmo | Acrescenta com força |
| ao passo que, enquanto | Contrasta |

*O guarda ajudou, **ou melhor**, tentou ajudar.* A segunda parte corrige a primeira. A prova pode pedir qual trecho traz uma **retificação**.

## A quem a palavra se refere
**Anáfora** retoma algo já dito: *Ana chegou. **Ela** trouxe o laudo.* **Catáfora** anuncia o que vem: *Quero **isto**: silêncio.*

Para achar o referente, troque o pronome pelo candidato e releia. *Falei com o colega do sargento **que** foi promovido* pode ser o colega ou o sargento: isso é **ambiguidade**.

## Vocabulário no contexto
Não procure o sinônimo do dicionário. Procure o que cabe **naquela frase**. Troque a palavra pela alternativa: se o sentido e o tom continuam, é ela.

> "Infere-se" não autoriza inventar. Se você precisou de uma informação que só está na sua cabeça, a alternativa está errada.
`,[
['Em "O sistema caiu, ou melhor, ficou lento durante toda a tarde", a expressão "ou melhor" serve para',['retificar a informação anterior.','indicar a causa da lentidão.','concluir um raciocínio.','apresentar um exemplo.','expressar uma condição.'],'"Ou melhor" corrige o que acabou de ser dito: o sistema não caiu, apenas ficou lento.'],
['Leia: "O diretor elogiou a pontualidade do rapaz, que chegara com duas horas de atraso." O elogio, nesse contexto, é',['irônico, pois contraria o fato narrado.','sincero, pois confirma o fato narrado.','técnico, pois usa termo jurídico.','neutro, pois não revela opinião.','condicional, pois depende de um fato futuro.'],'Elogiar a pontualidade de quem chegou atrasado cria contraste entre fala e fato, marca da ironia.']]);

aula('port-1',String.raw`
## Tipo e gênero não competem
Todo texto tem um **tipo** (como é construído) e um **gênero** (para que serve na vida real). Um boletim de ocorrência é gênero; dentro dele predomina a narração, com trechos descritivos.

## Como reconhecer cada tipo
**Narrativo.** Procure sequência de fatos e verbos no passado: *entrou, correu, caiu*. Elementos: narrador, personagem, tempo, espaço, conflito.
- **1ª pessoa:** o narrador participa.
- **3ª pessoa:** conta de fora. Se sabe até o pensamento dos personagens, é **onisciente**.

**Descritivo.** É um retrato, sem avanço no tempo. Muito adjetivo, verbos de estado, pretérito imperfeito: *era alto, usava boné, tinha uma cicatriz*.

**Expositivo.** Informa e define. *A dengue é uma doença viral transmitida por mosquito.* Não tenta convencer.

**Argumentativo.** Há uma **tese** e razões para sustentá-la. Pistas: *é preciso, deve-se, portanto*. É o tipo da **sua redação**.

**Injuntivo.** Manda, orienta, ensina a fazer: *lave, aguarde, não ultrapasse*.

## Gêneros que já apareceram ou podem aparecer

| Gênero | Marcas |
|---|---|
| Crônica | Cena do cotidiano, humor ou lirismo, texto curto, final com reflexão |
| Notícia | Lide: o quê, quem, quando, onde, como, por quê |
| Reportagem | Mais longa e investigada do que a notícia |
| Editorial | Opinião do jornal, sem assinatura |
| Artigo de opinião | Opinião assinada |
| Charge | Crítica a um fato **do momento** |
| Cartum | Humor sobre situação **atemporal** |
| Tirinha | Narrativa curta em quadros |
| Fábula | Animais e moral |

## Discurso direto, indireto e indireto livre
- **Direto:** a fala exata, com travessão ou aspas. *— Volte amanhã — disse o servidor.*
- **Indireto:** o narrador conta a fala. *O servidor disse que voltasse no dia seguinte.*
- **Indireto livre:** a fala ou o pensamento se mistura à narração. *Ele olhou o relógio. Ia perder o ônibus de novo.*

Na passagem do direto para o indireto, os tempos mudam: *"Estou cansado"* vira *disse que **estava** cansado*; *amanhã* vira *no dia seguinte*; *aqui* vira *ali*.

> Charge depende do noticiário. Se você não conhece o fato, a piada não funciona. No cartum, funciona sempre.
`,[
['Ao passar para o discurso indireto a frase "O soldado afirmou: — Estou pronto", obtém-se',['O soldado afirmou que estava pronto.','O soldado afirmou que está estando pronto.','O soldado afirmou que estivesse pronto.','O soldado afirmou: que estou pronto.','O soldado afirmara estar pronto amanhã.'],'O presente do discurso direto passa ao pretérito imperfeito no indireto: "estou" vira "estava".'],
['O texto "Em caso de incêndio, não use o elevador e siga pela escada" é predominantemente',['injuntivo.','narrativo.','descritivo.','argumentativo.','lírico.'],'Os verbos orientam o comportamento do leitor, traço do texto injuntivo.']]);

aula('port-2',String.raw`
## Letras que confundem

| Use | Quando | Exemplos |
|---|---|---|
| **s** | Depois de ditongo | coisa, pausa, lousa |
| **s** | Sufixos -ês, -esa, -oso, -isa | português, baronesa, cheiroso, poetisa |
| **z** | Sufixos -ez, -eza de adjetivo | rapidez, beleza, nobreza |
| **x** | Depois de ditongo e de "en" | caixa, peixe, enxada, enxugar |
| **ch** | Exceções ligadas à palavra de origem | encher (cheio), encharcar (charco) |
| **j** | Palavras de origem indígena ou africana e verbos em -jar | pajé, jiló, viajem (verbo) |
| **g** | Substantivos em -agem, -igem, -ugem | viagem, origem, ferrugem |

**Viagem** (substantivo) e **viajem** (verbo): *A **viagem** foi boa. Que eles **viajem** bem.*

## Verbos em -isar e -izar
Se a palavra de origem já tem **s** na última sílaba, mantém: *análise, analisar; aviso, avisar*. Se não tem, usa **-izar**: *atual, atualizar; civil, civilizar*.

## Hífen: a lógica
Pense em duas forças. **Letras iguais se afastam** (hífen): *micro-ondas, inter-regional*. **Letras diferentes se juntam**: *autoestima, hiperativo*.
- Prefixo **sub** antes de **r** ou **b**: *sub-região, sub-base*.
- **co-** e **re-** se juntam mesmo com vogal igual: *cooperar, coordenar, reeleição*.
- **bem** costuma ter hífen: *bem-vindo, bem-estar*. **mal** só antes de vogal, h ou l: *mal-estar, mal-humorado*; mas *malfeito*.
- Não têm mais hífen: *dia a dia, fim de semana, pé de moleque*. Mantêm: *guarda-chuva, segunda-feira, bem-te-vi*.

## Porquês com teste
1. Cabe "por qual motivo"? **Por que**: *Não sei **por que** faltou.*
2. Está colado ao ponto final ou de interrogação? **Por quê**: *Faltou **por quê**?*
3. Cabe "pois"? **Porque**: *Faltou **porque** adoeceu.*
4. Tem "o" ou "um" antes? **Porquê**: *Explique **o porquê**.*

## Outros pares
- **Senão** (caso contrário; defeito) e **se não** (caso não): *Corra, **senão** perde. **Se não** chover, treino.*
- **Acerca de** (sobre), **há cerca de** (tempo passado), **a cerca de** (distância).
- **Ao encontro de** (a favor) e **de encontro a** (contra).
- **Em vez de** (no lugar de) e **ao invés de** (ao contrário de).
- **Afim** (semelhante) e **a fim de** (para).
- **Demais** (muito, os outros) e **de mais** (a mais).

> "A decisão veio **de encontro ao** que eu queria" significa que ela **contrariou** você.
`,[
['Assinale a alternativa em que o emprego do "porquê" está correto.',['Ninguém explicou por que a rua foi fechada.','Ninguém explicou porque a rua foi fechada?','Queria saber o por que da multa.','Ele saiu cedo por quê estava doente.','Você não veio porque?'],'Cabe "por qual motivo": "por que" separado e sem acento. Nas demais, seria "por que", "o porquê", "porque" e "por quê".'],
['Está correta a grafia de todas as palavras em',['autoescola, sub-região, reeleição.','auto-escola, subregião, re-eleição.','autoescola, subregião, reeleição.','auto-escola, sub-região, reeleição.','autoescola, sub-região, re-eleição.'],'Vogais diferentes se juntam; "sub" leva hífen antes de r; "re" se junta mesmo com vogal igual.']]);

aula('port-3',String.raw`
## Primeiro ache a sílaba tônica
A regra depende só de duas coisas: **onde** está a sílaba forte e **como** a palavra termina.
- **Oxítona:** última sílaba. *ca-**FÉ***
- **Paroxítona:** penúltima. ***LÁ**-pis*
- **Proparoxítona:** antepenúltima. ***MÉ**-di-co*

## O atalho
Oxítonas terminadas em **a, e, o, em, ens** têm acento. As paroxítonas com esse mesmo final **não** têm: *casa, mesa, livro, jovem, jovens, hifens*.

Por isso **hífen** tem acento e **hifens** não. O mesmo com **item** e **itens**, que nunca têm.

## Por que cada palavra é acentuada
A prova costuma perguntar qual palavra segue **a mesma regra** de outra. Treine dizendo a regra em voz alta:

| Palavra | Regra |
|---|---|
| público, trânsito, bélico | Proparoxítona |
| polícia, série, relatório | Paroxítona terminada em ditongo |
| órgão, órfã | Paroxítona terminada em ão, ã |
| fácil, possível | Paroxítona terminada em l |
| júri, táxi | Paroxítona terminada em i |
| você, avó, refém | Oxítona terminada em e, o, em |
| saída, ruído, egoísta | Hiato: i ou u tônico |
| três, pó, vê | Monossílabo tônico |
| troféu, herói, anéis | Ditongo aberto em oxítona |

*Inquérito* é proparoxítona: a sílaba forte é a antepenúltima.

## Hiato, com cuidado
O **i** ou **u** recebe acento quando é tônico, está sozinho na sílaba (ou com s) e vem depois de vogal: *sa-**í**-da, ba-**ú**, fa-**ís**-ca*.

Não recebe se:
- vem seguido de **nh**: *rainha, moinho*;
- forma sílaba com outra letra: *ra-**iz**, ju-**iz**, ca-**ir***; mas *ju-**í**-zes*;
- vem depois de ditongo em paroxítona: *feiura, baiuca*. Em oxítona, continua: *Piauí*.

## Acento que diferencia
- **pôr** (verbo) e **por** (preposição).
- **pôde** (ontem) e **pode** (hoje).
- **têm, vêm** (plural) e **tem, vem** (singular).
- **mantém, detém, intervém** no singular; **mantêm, detêm, intervêm** no plural.
- **Fôrma** aceita acento opcional.

> Vê com atenção: *eles **veem*** (de ver, dois "e", sem acento) e *eles **vêm*** (de vir, com acento).
`,[
['As palavras "saída" e "egoísta" recebem acento pela mesma regra que justifica o acento de',['ruído.','polícia.','médico.','herói.','fácil.'],'Todas têm "i" tônico em hiato, sozinho na sílaba ou acompanhado de s.'],
['Está corretamente acentuada a frase:',['Os agentes têm provas e o delegado mantém o sigilo.','Os agentes tem provas e o delegado mantêm o sigilo.','Os agentes têm provas e o delegado mantêm o sigilo.','Os agentes tém provas e o delegado mantem o sigilo.','Os agentes têem provas e o delegado mantém o sigilo.'],'Plural "eles têm"; singular "ele mantém".']]);

aula('port-4',String.raw`
## Como identificar a classe na frase
A classe depende do **papel** que a palavra exerce ali. Faça estas perguntas:

| Classe | Teste |
|---|---|
| Substantivo | Aceita artigo: *o correr* |
| Adjetivo | Caracteriza substantivo e concorda com ele |
| Advérbio | Modifica verbo, adjetivo ou outro advérbio e **não varia** |
| Pronome | Substitui ou acompanha o nome |
| Preposição | Liga termos: *de, a, em, com, por, sob, sobre* |
| Conjunção | Liga orações ou termos iguais |

## Variável ou invariável
A prova de 2023 pediu a palavra **invariável** numa lista. Teste: tente pôr no plural e no feminino. *Única, muita, pronto, meu* mudam. *Aliás, sempre, hoje, para, embora* não mudam.

**Muito, pouco, bastante, meio** são o ponto crítico:
- *Muit**as** viaturas* (acompanha nome: varia).
- *Viaturas **muito** antigas* (intensifica adjetivo: não varia).

## Pronomes
**Pessoais retos** (eu, tu, ele) fazem o sujeito. **Oblíquos** (me, te, o, lhe) completam o verbo.
- **o, a, os, as** substituem objeto **direto**: *Prendeu-**o***.
- **lhe** substitui objeto **indireto**: *Entregou-**lhe** o documento*.
- *para **eu** fazer* (sujeito de fazer); *para **mim*** (sem verbo depois).

**Demonstrativos**
- **este:** perto de quem fala, ou o que ainda será dito.
- **esse:** perto de quem ouve, ou o que já foi dito.
- **aquele:** longe dos dois.

**Relativos** retomam um nome anterior:

| Pronome | Uso |
|---|---|
| que | Pessoa ou coisa: *o agente **que** chegou* |
| quem | Só pessoa, com preposição: *a testemunha a **quem** ouvi* |
| cujo | Posse, sem artigo depois: *o carro **cuja** placa sumiu* |
| onde | Só lugar físico: *a rua **onde** moro* |
| o qual | Desfaz ambiguidade |

Para achar o que o "que" retoma, substitua: *funcionário **que** prometeu* = **o funcionário** prometeu.

## Verbos: tempos e modos
- **Indicativo:** certeza. *Estudo, estudei, estudava, estudarei.*
- **Subjuntivo:** hipótese. *Que eu estude, se eu estudasse, quando eu estudar.*
- **Imperativo:** ordem. *Estude!*
- **Pretérito perfeito** (*fiz*): ação encerrada. **Imperfeito** (*fazia*): hábito ou ação em curso. **Mais-que-perfeito** (*fizera*): passado do passado.

**Verbos traiçoeiros:** *se eu **vir*** (ver), *se eu **vier*** (vir), *se ele **mantiver***, *quando ele **puser***, *ele **interveio***, *ele **reouve***.

## Vozes do verbo: já caiu
| Voz | Exemplo |
|---|---|
| Ativa | O sargento **escalou** os soldados |
| **Passiva analítica** (ser + particípio) | Os soldados **foram escalados** pelo sargento |
| **Passiva sintética** (verbo + se) | **Escalaram-se** os soldados |
| Reflexiva | O soldado **feriu-se** |

Só vai para a passiva o verbo que tem **objeto direto**. O objeto direto da ativa vira **sujeito** da passiva. O tempo verbal é mantido: *escalou* → *foram escalados*; *escalará* → *serão escalados*.

> Nem todo "se" é passivo. *Precisa-**se** de voluntários* tem preposição: sujeito indeterminado, verbo no singular.
`,[
['Observa-se voz passiva em:',['Os candidatos foram convocados ontem.','Os candidatos chegaram cedo.','Os candidatos estavam ansiosos.','Os candidatos vão estudar mais.','Os candidatos tinham treinado bastante.'],'"Foram convocados": verbo ser + particípio, com sujeito que recebe a ação. "Tinham treinado" é tempo composto da voz ativa.'],
['Em "O perito examinou o local que o morador indicou", o pronome "que" retoma',['local.','perito.','morador.','examinou.','indicou.'],'O morador indicou o quê? O local. O pronome relativo retoma o nome anterior.'],
['Assinale a frase em que a palavra destacada é invariável no contexto.',['As ruas estavam **bastante** escuras.','Havia **bastantes** ruas escuras.','**Muitas** ruas foram interditadas.','Restaram **poucas** vagas.','A equipe chegou **inteira**.'],'"Bastante" modifica o adjetivo "escuras", funciona como advérbio e não varia.']]);

aula('port-5',String.raw`
## O que está acontecendo de verdade
Crase não é acento, é **fusão**: um **a** pedido pelo verbo ou nome + um **a** que acompanha a palavra feminina. Precisa dos **dois**.

*Referiu-se* pede **a**. *A lei* aceita **a**. Logo: *Referiu-se **à** lei.*
*Referiu-se* pede **a**. *Leis* (no plural, sem artigo): *Referiu-se **a** leis antigas.*

## Dois testes, sempre
1. **Troque por masculino.** *Graças **à** equipe* → *graças **ao** time*. Virou "ao", tem crase.
2. **Troque por "para a".** *Foi **à** praia* → *foi **para a** praia*.

Exemplo completo, no estilo das lacunas que a FCC cobra:
- *Anos após **a** criação do posto*: "após" já é preposição e não pede outro "a". Troca: *após **o** surgimento*. Sem crase.
- *Graças **à** nova rota*: *graças **ao** novo caminho*. Com crase.
- *O bairro chegou **à** condição de polo*: *chegou **ao** posto*. Com crase.

## Casos obrigatórios
- Hora exata: *às 14h, à meia-noite*. Mas *desde **as** 14h, após **as** 14h, entre **as** 8h e as 10h*, porque já existe outra preposição.
- Locuções femininas: *à noite, às vezes, à toa, à medida que, à procura de, em frente à*.
- *À moda de*, mesmo escondido: *bife **à** milanesa, gol **à** Pelé*.

## Casos proibidos
- Antes de **verbo**: *começou **a** chover*.
- Antes de **masculino**: *andar **a** cavalo*.
- Antes de pronome que recusa artigo: *a ela, a você, a esta, a qualquer, a toda, a quem, a cuja*.
- Antes de **casa** (o próprio lar) e **terra** (chão firme), sem especificação: *voltei **a** casa*. Com especificação, volta: *voltei **à** casa dos meus pais*.
- Antes de numeral que não seja hora: *daqui **a** duas semanas*.
- **A** no singular antes de plural: *a pessoas, a mulheres*.

## Com aquele, aquela, aquilo
Troque por *a este*. Se couber, há crase: *Refiro-me **àquele** caso* (*a este caso*).

## Com pronome relativo
*A cidade **à qual** me refiro* → *o lugar **ao qual** me refiro*. Tem crase. *A cidade **a que** me refiro*: sem crase, porque "que" não tem artigo.

> "Às vezes" (de vez em quando) tem crase. "Fez **as vezes** de comandante" (fez o papel) não tem.
`,[
['Preencha: "Após ___ reforma, o quartel passou ___ atender ___ comunidade vizinha."',['a – a – à','à – a – à','a – à – a','à – à – à','a – a – às'],'Após já é preposição (após o conserto); antes de verbo não há crase; atender admite preposição: atender ao público, à comunidade.'],
['O acento da crase é obrigatório em:',['Refiro-me àquela ocorrência de ontem.','Começou à chover cedo.','Entreguei o relatório à ele.','O posto fica à duas quadras.','Falou à todas as equipes.'],'Refiro-me a + aquela = àquela. As demais trazem verbo, pronome pessoal, numeral e pronome indefinido.']]);

aula('port-6',String.raw`
## Ache o verbo primeiro
Toda análise começa pelo verbo. Depois pergunte **quem?** ou **o que?** antes dele: a resposta é o **sujeito**.

*Chegaram atrasadas as viaturas.* O que chegou? **As viaturas.** O sujeito está **depois** do verbo, e a banca adora isso.

*Estava encerrada a reunião.* O que estava encerrado? **A reunião**: sujeito posposto, não objeto.

## Tipos de sujeito

| Tipo | Exemplo |
|---|---|
| Simples | **O cabo** saiu |
| Composto | **O cabo e o soldado** saíram |
| Oculto | Saímos cedo (**nós**) |
| Indeterminado | Roubar**am** a loja; precisa-**se** de ajuda |
| Inexistente | **Choveu**; **há** vagas; **faz** calor |

Em *Não haverá prova amanhã*, "prova" é **objeto direto** de haver. A oração não tem sujeito.

## Os outros termos

| Termo | Pergunta ou marca | Exemplo |
|---|---|---|
| Objeto direto | verbo + o quê? quem? | Prendeu **o suspeito** |
| Objeto indireto | verbo + de quê? a quem? | Obedeceu **à ordem** |
| Predicativo do sujeito | qualidade por verbo de ligação | A rua está **vazia** |
| Agente da passiva | "por" + quem faz | Foi preso **pela equipe** |
| Adjunto adverbial | tempo, lugar, modo, causa | Saiu **à noite** |
| Aposto | explica o nome | Rui Barbosa, **o jurista** |
| **Vocativo** | chama alguém | **Soldado**, apresente-se |

## Sujeito, objeto, predicativo: exemplo
*Na esquina, dois homens discutiam o preço.*
- *Na esquina*: adjunto adverbial de lugar.
- *dois homens*: sujeito.
- *o preço*: objeto direto.

## Período composto por coordenação
Orações independentes. Podem ser aditivas (*e, nem*), adversativas (*mas, porém*), alternativas (*ou, ora... ora*), conclusivas (*logo, portanto*) e explicativas (*pois, porque*).

## Período composto por subordinação
Uma oração depende da outra.

**Adverbiais mais cobradas**

| Ideia | Conectivo | Exemplo |
|---|---|---|
| Causa | porque, já que, **por + infinitivo** | Faltou **por estar doente** |
| Consequência | tão... que, de modo que | Correu **tanto que caiu** |
| Concessão | embora, mesmo que, **apesar de** | **Embora cansado**, seguiu |
| Condição | se, caso, desde que | **Se chover**, cancele |
| Finalidade | para que, **para + infinitivo** | Estudou **para passar** |
| Proporção | à medida que | Melhora **à medida que treina** |
| Conformidade | conforme, segundo | Agiu **conforme a lei** |

**Orações reduzidas** não têm conjunção e usam infinitivo, gerúndio ou particípio. Desenvolva para descobrir o sentido: *por ter estudado* = *porque estudou* (**causa**).

**Causa ou consequência?** Pergunte o que veio primeiro. *Foi multado **por dirigir sem cinto***: dirigir veio antes; é causa.

> Causa vem **antes** no tempo. Consequência vem **depois**.
`,[
['Em "Ficaram abertas, durante toda a noite, as portas do depósito", o sujeito é',['as portas do depósito.','toda a noite.','abertas.','indeterminado.','inexistente.'],'O que ficou aberto? As portas do depósito. O sujeito está depois do verbo.'],
['Em "A cidade parou por falta de energia ter atingido o centro", o trecho iniciado por "por" exprime',['causa.','finalidade.','concessão.','condição.','comparação.'],'Equivale a "porque a falta de energia atingiu o centro". A falta de energia veio antes e provocou a parada.'],
['O termo destacado é sujeito em:',['Faltaram **dois candidatos** na segunda chamada.','Houve **dois acidentes** na rodovia.','O fiscal chamou **dois candidatos**.','Ele precisava de **dois minutos**.','São João é **uma festa popular**.'],'O que faltou? Dois candidatos. Com "haver" no sentido de existir, a oração não tem sujeito.']]);

aula('port-7',String.raw`
## A regra que resolve metade das questões
A ordem natural é **sujeito + verbo + complemento + adjunto**. Entre esses blocos, na ordem natural, **não há vírgula**. Vírgula aparece quando algo é **deslocado**, **intercalado** ou **omitido**.

- Ordem natural: *A equipe concluiu a ronda às seis.*
- Deslocado: *Às seis, a equipe concluiu a ronda.*
- Intercalado: *A equipe, às seis, concluiu a ronda.*

## Vocativo, aposto e outros isolados
**Vocativo** é o chamamento. Vem sempre isolado por vírgula, esteja onde estiver:
- ***Comandante**, a tropa está pronta.*
- *A tropa, **comandante**, está pronta.*
- *A tropa está pronta, **comandante**.*

Compare: *Vamos comer, gente.* (convite) e *Vamos comer gente.* (canibalismo). A vírgula muda tudo.

Não confunda com:
- **Aposto:** *Salvador, **capital baiana**, é antiga.* (explica)
- **Interjeição:** ***Ah**, que calor!* (emoção)
- **Expressão de desculpa ou ressalva:** *Mas, **perdão**, eu cheguei antes.*
- **Adjunto deslocado:** ***Na hora do jogo**, todos param.*

A FCC coloca os cinco lado a lado e pede só o vocativo. Teste: é **a pessoa com quem se fala**?

## Vírgula antes de "e"
Normalmente não se usa. Usa-se quando:
- os sujeitos são diferentes: *O sinal abriu, **e** o motorista avançou*;
- o "e" se repete: *E chora, e grita, e reclama*;
- o "e" vale "mas": *Estudou, **e** não passou*.

## Vírgula com conjunções
- Antes de *mas, porém, contudo, logo, portanto*: sim.
- Conjunção deslocada fica entre vírgulas: *Ele, **porém**, recusou.*
- Oração adverbial antes da principal: vírgula. *Quando amanheceu, saímos.* Depois da principal, costuma ser opcional.

## Outros sinais
- **Dois-pontos:** anuncia lista, fala, explicação. *Faltou o principal: treino.*
- **Ponto e vírgula:** pausa maior; separa itens de lei e orações longas.
- **Reticências:** hesitação, interrupção, ironia.
- **Travessão duplo** e **parênteses** isolam um comentário e podem substituir as duas vírgulas.
- **Aspas:** citação, palavra em sentido diferente, gíria, estrangeirismo.

> Antes de marcar "pode retirar a vírgula sem mudar o sentido", confira se ela isola uma oração com "que". Quase sempre o sentido muda.
`,[
['A vírgula isola um vocativo em:',['Preste atenção, recruta, ao sinal.','Ontem, o recruta treinou.','O recruta, cansado, dormiu.','Bom, vamos começar.','Treinou, comeu e dormiu.'],'"Recruta" é a pessoa com quem se fala. As outras trazem adjunto, predicativo, interjeição e enumeração.'],
['Está correta a pontuação em:',['Os moradores da rua, assustados, chamaram a polícia.','Os moradores da rua assustados, chamaram a polícia.','Os moradores, da rua assustados chamaram a polícia.','Os moradores da rua, assustados chamaram a polícia.','Os moradores da rua assustados chamaram, a polícia.'],'O termo intercalado fica entre duas vírgulas, sem separar sujeito e verbo com uma só.']]);

aula('port-8',String.raw`
## Método para a concordância verbal
1. Ache o verbo. 2. Ache o sujeito, mesmo que esteja depois. 3. Corte o que fica no meio e leia só o núcleo.

*A **lista** de candidatos aprovados **foi** publicada.* O núcleo é *lista*, não *candidatos*.

## Sujeito composto
- Antes do verbo: plural. *O cabo e o soldado **saíram**.*
- Depois do verbo: plural ou concorda com o mais próximo. ***Saiu** o cabo e o soldado* ou ***Saíram***.
- Com **ou**: singular se um exclui o outro. *Pedro ou João **será** o comandante.* Plural se vale para os dois.
- **Nem um nem outro**: singular, de preferência.

## Haver, fazer, existir
- **Haver** (existir, ocorrer, tempo): impessoal. ***Havia** dez vagas. **Houve** acidentes.*
- O auxiliar também fica no singular: ***Deve haver** vagas. **Vai fazer** dois anos.*
- **Existir, ocorrer, acontecer, faltar, bastar, sobrar** têm sujeito e variam: ***Existem** vagas. **Faltam** dois dias. **Devem existir** provas.*

## Verbo com "se"
- Com objeto direto, é passiva: concorda. ***Alugam-se** salas* (salas são alugadas).
- Com preposição, é sujeito indeterminado: singular. ***Trata-se** de casos graves.*

## Expressões de quantidade
- **Mais de um**: singular. *Mais de um soldado **faltou**.*
- **Cerca de, mais de dois**: concorda com o número. *Cerca de vinte **vieram**.*
- **Um dos que**: plural, de preferência. *Foi um dos que **ajudaram**.*
- **Porcentagem**: concorda com o número ou com o nome. *30% da turma **faltou/faltaram**. 30% dos alunos **faltaram**.*
- **Horas**: *É uma hora. **São** duas horas. **Deram** três horas no relógio.*

## Concordância nominal

| Caso | Exemplo |
|---|---|
| Adjetivo depois de vários nomes | *camisa e boné **pretos*** ou ***preto*** |
| Adjetivo antes | concorda com o mais próximo: ***nova** camisa e boné* |
| Mesmo, próprio, só (= sozinho) | variam: *elas **mesmas**, elas **sós*** |
| Só (= somente) | não varia: ***só** elas foram* |
| É necessário, é bom, é proibido | variam só com artigo: *água é bom*; ***a** água é bo**a*** |
| Em anexo | não varia: *seguem **em anexo** as fotos* |
| Possível | *o mais claras **possível**; as mais claras **possíveis*** |
| Meio-dia e meia | sempre *meia* (hora) |

> Silepse é concordar com a ideia: *Os brasileiros **somos** otimistas*. É recurso de estilo, não erro.
`,[
['A concordância está correta em:',['Devem existir outras testemunhas do caso.','Devem haver outras testemunhas do caso.','Existe outras testemunhas do caso.','Houveram outras testemunhas do caso.','Fazem dois anos do caso.'],'"Existir" tem sujeito e varia, com o auxiliar. "Haver" (existir) e "fazer" (tempo) são impessoais.'],
['Assinale a frase correta quanto à concordância.',['Mais de um candidato pediu recurso.','Mais de um candidato pediram recurso.','Aluga-se três salas no centro.','Tratam-se de casos urgentes.','Seguem anexo as fotografias.'],'"Mais de um" pede singular. O correto nas demais: alugam-se, trata-se, anexas.']]);

aula('port-9',String.raw`
## O que é regência
É a relação entre um verbo ou nome e o seu complemento, com ou sem **preposição**. A fala do dia a dia erra muito aqui, e a prova cobra a norma-padrão.

## Verbos que a fala muda

| No dia a dia | Norma-padrão |
|---|---|
| Assisti o jogo | Assisti **ao** jogo |
| Cheguei em casa | Cheguei **a** casa |
| Fui no quartel | Fui **ao** quartel |
| Obedeça o sinal | Obedeça **ao** sinal |
| Namoro com Ana | Namoro **Ana** |
| Moro à rua X | Moro **na** rua X |
| Paguei o médico | Paguei **ao** médico |
| Isso implica em multa | Isso implica **multa** |
| Prefiro mais sair do que ficar | Prefiro sair **a** ficar |

## Pagar, perdoar, agradecer
**Coisa** sem preposição, **pessoa** com **a**: *Paguei **a conta** **ao** garçom. Perdoei **a dívida** **ao** amigo.*

## Informar, avisar, comunicar
Dois complementos, um direto e outro indireto:
- *Informei **o comandante** **do** fato.*
- *Informei **ao comandante** **o** fato.*
- Errado: *Informei **ao** comandante **do** fato* (dois indiretos).

## Verbos com dois sentidos

| Verbo | Sentido 1 | Sentido 2 |
|---|---|---|
| Proceder | fazer: proceder **a** (*procedeu à revista*) | ter fundamento: sem complemento |
| Querer | desejar: *quero férias* | estimar: *quero **a** meus pais* |
| Custar | ser difícil: *custou-**me** entender* | ter preço: *custa dez reais* |
| Chamar | convocar: *chamou o soldado* | dar nome: *chamou-**lhe** herói* ou *chamou-o herói* |

## Regência nominal
*Apto **a** ou **para**; ansioso **por** ou **para**; compatível **com**; favorável **a**; alheio **a**; imune **a**; residente **em**; passível **de**; obediência **a**; respeito **a** ou **por**; atentado **contra** ou **a**.*

## Regência com pronome relativo
Descubra a preposição do verbo e ponha antes do pronome:
- Gostar **de**: *o filme **de que** gostei*.
- Confiar **em**: *o colega **em quem** confio*.
- Assistir **a**: *a palestra **a que** assisti*.
- Morar **em**: *a cidade **onde** moro*; ir **a**: *a cidade **aonde** vou*.
- Posse: *o soldado **a cujo** relato me referi*.

> Dois verbos com regências diferentes não dividem o mesmo complemento: *entrei e saí da sala* deve ser *entrei **na** sala e saí **dela***.
`,[
['Respeita a norma-padrão a frase:',['Este é o regulamento a que todos devem obedecer.','Este é o regulamento que todos devem obedecer.','Este é o regulamento de que todos devem obedecer.','Este é o regulamento em que todos devem obedecer.','Este é o regulamento cujo todos devem obedecer.'],'Obedecer pede a preposição "a", que passa para antes do pronome relativo.'],
['Assinale a alternativa correta quanto à regência.',['Informei o capitão da mudança de horário.','Informei ao capitão da mudança de horário.','Informei o capitão a mudança de horário.','Assisti o treinamento inteiro.','O atraso implicou em desconto.'],'Informar pede um objeto direto e um indireto: informar alguém de algo, ou algo a alguém.']]);

aula('port-10',String.raw`
## Questão de vocabulário: como resolver
A pergunta costuma ser: "o termo pode ser substituído, sem prejuízo do sentido, por". O caminho:
1. Volte à frase inteira.
2. Veja com o que a palavra **combina ou contrasta**. *O momento não é de X, é de **união*** indica que X é o oposto de união.
3. Troque por cada alternativa e releia.

## Palavras cultas que aparecem em provas

| Palavra | Sentido |
|---|---|
| dissensão | desavença, divergência |
| lapso | descuido, falha; intervalo de tempo |
| idôneo | adequado, honesto |
| intrínseco | que faz parte da essência |
| prolixo | que fala demais |
| conciso | breve, direto |
| efêmero | passageiro |
| perene | que dura muito |
| incólume | sem ferimento |
| obsoleto | ultrapassado |
| profícuo | proveitoso |
| parcimônia | economia, moderação |
| mitigar | suavizar |
| corroborar | confirmar |
| refutar | contestar com argumentos |
| impelir | empurrar, incitar |
| coibir | impedir, reprimir |
| arbitrário | sem base na lei ou na razão |
| ínfimo | muito pequeno |
| abismal | enorme, profundo |
| precípuo | principal |
| anuência | consentimento |

## Mais parônimos e homônimos
- **absolver** (inocentar) e **absorver** (sugar)
- **comprimento** (extensão) e **cumprimento** (saudação; ato de cumprir)
- **emergir** (vir à tona) e **imergir** (mergulhar)
- **emigrar** (sair do país) e **imigrar** (entrar)
- **delatar** (denunciar) e **dilatar** (alargar)
- **cassar** (anular) e **caçar** (perseguir)
- **concerto** (musical) e **conserto** (reparo)
- **censo** (contagem) e **senso** (juízo)
- **proscrever** (proibir) e **prescrever** (receitar; perder o prazo)
- **tráfego** (trânsito) e **tráfico** (comércio ilegal)
- **vultoso** (de grande volume) e **vultuoso** (inchado)

## Figuras de linguagem mais úteis

| Figura | Exemplo |
|---|---|
| Metáfora | *A cidade é um formigueiro* |
| Comparação | *A cidade é **como** um formigueiro* |
| Metonímia | *Li **Jorge Amado*** (a obra pelo autor) |
| Hipérbole | *Já avisei mil vezes* |
| Eufemismo | *Ele partiu* (morreu) |
| Personificação | *O vento reclamava* |
| Antítese | *Rir e chorar no mesmo dia* |
| Paradoxo | *Silêncio ensurdecedor* |

## Prefixos ajudam a adivinhar
**in-/i-** (negação: ilegal), **ante-** (antes: anteontem), **anti-** (contra: antiaéreo), **hiper-** (excesso), **hipo-** (falta), **inter-** (entre), **intra-** (dentro), **retro-** (para trás).

> **Ratificar** é confirmar; **retificar** é corrigir. Pense em "reto": retificar deixa reto.
`,[
['Em "O pai tentou evitar novas dissensões entre os irmãos", a palavra destacada pelo contexto significa',['desavenças.','despesas.','viagens.','lembranças.','dúvidas.'],'Dissensão é divergência, conflito. O contexto indica algo que se quer evitar entre pessoas.'],
['Completa corretamente a frase "O juiz decidiu ___ o mandato do prefeito e ___ os demais réus":',['cassar – absolver','caçar – absolver','cassar – absorver','caçar – absorver','cassar – dissolver'],'Cassar é anular; absolver é inocentar.']]);

;
aula('mat-0',String.raw`
## Reconhecer o conjunto

| Número | Conjunto mais específico |
|---|---|
| 7 | Natural |
| −3 | Inteiro |
| 0,25 ou 2/5 | Racional |
| 1,333... | Racional (dízima periódica) |
| √5, π | Irracional |
| 2 + 3i | Complexo |

√9 é **natural** (vale 3). Antes de chamar uma raiz de irracional, simplifique.

## Dízima em fração, com exemplo
**Simples:** 0,555... = 5/9. Cada algarismo do período vira um 9.
**Composta:** 0,1666... = (16 − 1)/90 = 15/90 = **1/6**. Um 9 para cada algarismo do período e um 0 para cada algarismo que não se repete.

## Conjuntos com diagrama
**Exemplo.** Em um pelotão de 50 pessoas, 30 praticam corrida, 25 natação e 12 as duas. Quantas não praticam nada?
1. Quem faz alguma: 30 + 25 − 12 = 43.
2. Nenhuma: 50 − 43 = **7**.

**Com três conjuntos**, comece pelo centro (os três) e vá para fora.

## Complexos resolvidos
Some parte real com real e imaginária com imaginária: (2 + 3i) + (4 − i) = **6 + 2i**.

Multiplicação, lembrando que i² = −1:
(1 + 2i)(3 − i) = 3 − i + 6i − 2i² = 3 + 5i + 2 = **5 + 5i**.

Divisão: multiplique em cima e embaixo pelo **conjugado** do denominador.
(3 + i)/(1 − i) = (3 + i)(1 + i)/(1 + 1) = (3 + 3i + i − 1)/2 = (2 + 4i)/2 = **1 + 2i**.

**Módulo de 3 + 4i:** √(9 + 16) = 5.

## Porcentagem, razão e regra de três
O edital não traz esse nome, mas os problemas usam.
- 15% de 240 = 0,15 · 240 = **36**.
- Aumento de 20%: multiplique por 1,20. Desconto de 20%: por 0,80.
- Aumento de 10% seguido de desconto de 10%: 1,1 · 0,9 = 0,99, ou seja, **perda de 1%**.
- **Direta:** as duas crescem juntas. **Inversa:** uma cresce, a outra diminui (mais soldados, menos dias).

> x² + 16 = 0 não tem raiz real, mas tem raízes complexas: x = 4i e x = −4i. A soma delas é zero.
`,[
['As raízes da equação x² + 9 = 0, no conjunto dos números complexos, são',['3i e −3i.','3 e −3.','9i e −9i.','apenas 3i.','inexistentes.'],'x² = −9, logo x = ±√(−9) = ±3i.'],
['Em um grupo de 60 candidatos, 35 estudam Direito, 28 estudam Matemática e 10 estudam as duas. Quantos não estudam nenhuma das duas?',['7','3','10','17','25'],'35 + 28 − 10 = 53 estudam alguma. 60 − 53 = 7.']]);

aula('mat-1',String.raw`
## Reconhecer a sequência
Subtraia vizinhos. Diferença constante: **PA**. Divida vizinhos. Quociente constante: **PG**.
- 4, 7, 10, 13: PA de razão 3.
- 5, 10, 20, 40: PG de razão 2.
- 3, −6, 12, −24: PG de razão −2 (os sinais alternam).

## PA: termo geral
**Exemplo.** Qual o 20º termo de 4, 7, 10...?
a₂₀ = 4 + 19 · 3 = **61**.

**Quantos termos** tem 5, 9, ..., 85? 85 = 5 + (n − 1) · 4 → 80 = 4(n − 1) → n = **21**.

## PA: soma
**Exemplo.** Um atleta corre 2 km no 1º dia e aumenta 1 km por dia. Quanto correu em 10 dias?
- a₁₀ = 2 + 9 = 11.
- S₁₀ = (2 + 11) · 10/2 = **65 km**.

## Figuras com palitos: o tipo que caiu
A questão mostra figuras que crescem e pede o total de uma figura distante. O segredo é descobrir **quanto se acrescenta em cada passo**.

**Caso 1: acréscimo sempre igual.** Triângulos em fila, cada um dividindo um lado com o anterior: 3, 5, 7, 9... A figura n tem 2n + 1 palitos. Na 20ª, 41.

**Caso 2: o acréscimo também cresce.** Figura 1 com 3 palitos; a 2ª ganha uma fila com 2 triângulos novos (+6); a 3ª, uma fila com 3 (+9). Total: 3, 9, 18, 30... É 3 vezes a soma 1 + 2 + ... + n:

**T(n) = 3 · n(n + 1)/2**. Na 4ª figura: 3 · 4 · 5/2 = **30**.

**Caso 3: a pergunta é o total de todas as figuras.** Se a figura 1 tem 4 palitos e cada nova tem 3 a mais, montar **da 1 até a 10** gasta a soma: a₁₀ = 4 + 27 = 31 e S = (4 + 31) · 10/2 = **175**. Na prova de 2023, o gabarito só fecha com esta leitura. Confira sempre se pedem **uma** figura ou **todas**.

Escreva os três primeiros totais, ache a regra e **teste** a regra na figura 3 antes de usar.

## PG
**Exemplo.** 2, 6, 18... Qual o 6º termo? 2 · 3⁵ = 2 · 243 = **486**.

**Soma infinita:** 8 + 4 + 2 + 1 + ... = 8/(1 − 1/2) = **16**.

**Três termos desconhecidos:** em PA use x − r, x, x + r. Em PG use x/q, x, x·q. Muita coisa se cancela.

> Se a soma dos termos de uma PA de três termos é 27, o termo do meio é 27/3 = **9**, sem conta.
`,[
['Uma sequência de figuras tem 4, 7, 10 e 13 palitos nas quatro primeiras figuras. A 30ª figura terá',['91 palitos.','94 palitos.','90 palitos.','120 palitos.','88 palitos.'],'PA de razão 3: a₃₀ = 4 + 29 · 3 = 91.'],
['Na sequência 1, 3, 6, 10, 15, ..., formada pela soma dos primeiros números naturais, o 12º termo é',['78','66','72','91','144'],'O termo n é n(n + 1)/2. Para n = 12: 12 · 13/2 = 78.'],
['A soma dos 15 primeiros termos da PA (3, 5, 7, ...) é',['255','240','270','225','31'],'a₁₅ = 3 + 14 · 2 = 31. S = (3 + 31) · 15/2 = 255.']]);

aula('mat-2',String.raw`
## Do texto para a equação
Boa parte das questões não pede fórmula. Pede para **montar** a equação.

| No texto | Na conta |
|---|---|
| o dobro de x | 2x |
| 30 a menos do que x | x − 30 |
| a metade de x | x/2 |
| x mais 20% | 1,2x |
| a soma de dois consecutivos | x + (x + 1) |

**Exemplo.** 180 kits serão divididos entre três equipes. A 1ª recebe 20 a menos do que a 2ª, e a 3ª recebe a metade da 2ª. Quantos kits a 1ª e a 3ª recebem juntas?
1. Chame de x a parte da **2ª**, porque as outras dependem dela.
2. (x − 20) + x + x/2 = 180.
3. 2,5x = 200 → x = 80.
4. 1ª: 60. 3ª: 40. Juntas: **100**.

Confira: 60 + 80 + 40 = 180. Releia a pergunta: muita gente marca o x.

## Sistema de duas equações
**Exemplo.** 3 cadernos e 2 canetas custam R$ 52. Um caderno e uma caneta custam R$ 20. Quanto custam 2 cadernos e 1 caneta?
- c + k = 20 → k = 20 − c.
- 3c + 2(20 − c) = 52 → c + 40 = 52 → c = **12** e k = **8**.
- 2 · 12 + 8 = **32**.

**Atalho:** (3c + 2k) − (c + k) = 2c + k = 52 − 20 = **32**. Às vezes a subtração já entrega a resposta.

## Equação do 2º grau
**Exemplo.** x² − 5x + 6 = 0. Δ = 25 − 24 = 1. x = (5 ± 1)/2 → **3 e 2**.

**Incompletas**
- x² − 16 = 0 → x = ±4.
- x² − 5x = 0 → x(x − 5) = 0 → x = 0 ou x = 5. Não divida por x: você perderia a raiz zero.

## Produto nulo: caiu em 2023
Se um produto é zero, **algum fator** é zero. Em (x − 2)(x + 5)(x² + 9) = 0:
- x − 2 = 0 → 2;
- x + 5 = 0 → −5;
- x² + 9 = 0 → 3i e −3i, cuja soma é 0.

Soma das raízes: 2 − 5 + 0 = **−3**. Não expanda o produto.

## Polinômios
**Teorema do resto:** o resto de P(x) = x³ − 2x + 5 por (x − 2) é P(2) = 8 − 4 + 5 = **9**.

**Girard no 3º grau** (ax³ + bx² + cx + d = 0): soma = −b/a; soma dos produtos dois a dois = c/a; produto = −d/a.

**Raízes racionais:** teste os divisores do termo independente. Se os coeficientes somam zero, **1 é raiz**.

> Fator x² + número positivo tem raízes imaginárias opostas. Elas **se anulam na soma**.
`,[
['Um lote de 240 coletes será dividido entre três companhias. A primeira receberá 40 a mais do que a segunda, e a terceira receberá o dobro da segunda. A primeira companhia receberá',['90 coletes.','50 coletes.','100 coletes.','80 coletes.','120 coletes.'],'(x + 40) + x + 2x = 240 → 4x = 200 → x = 50. A primeira recebe 50 + 40 = 90.'],
['A soma das raízes da equação (x − 4)(x + 1)(x² + 25) = 0, no conjunto dos números complexos, é',['3','−3','5','13','28'],'Raízes 4, −1, 5i e −5i. As imaginárias se anulam: 4 − 1 = 3.'],
['Quatro apostilas e três canetas custam R$ 95,00. Uma apostila e uma caneta custam R$ 25,00. O preço de uma apostila é',['R$ 20,00','R$ 15,00','R$ 5,00','R$ 18,00','R$ 22,50'],'Triplicando a segunda: 3a + 3c = 75. Subtraindo da primeira: a = 20.']]);

aula('mat-3',String.raw`
## Função do 1º grau na prática
Táxi: bandeirada de R$ 6 e R$ 3 por km. **f(x) = 3x + 6**.
- Quanto custam 8 km? 3 · 8 + 6 = **30**.
- Com R$ 45, quantos km? 45 = 3x + 6 → x = **13**.

**Achar a função por dois pontos.** Passa em (1, 5) e (3, 11): a = (11 − 5)/(3 − 1) = 3; 5 = 3 · 1 + b → b = 2. Logo f(x) = 3x + 2.

**Raiz:** onde corta o eixo x. Em 3x + 6 = 0, x = −2.

## Função do 2º grau
**Exemplo.** O lucro é L(x) = −x² + 20x − 36, com x em unidades. Qual o lucro máximo?
- xᵥ = −20/(2 · (−1)) = **10**.
- L(10) = −100 + 200 − 36 = **64**.

"**Para quantas unidades**" pede xᵥ. "**Qual o maior valor**" pede yᵥ. Leia com atenção.

**Sinal da função** x² − 5x + 6 (raízes 2 e 3, parábola para cima): positiva fora das raízes, negativa entre elas. Logo x² − 5x + 6 < 0 tem solução **2 < x < 3**.

## Modular
|x − 3| = 5 → x − 3 = 5 ou x − 3 = −5 → x = **8** ou x = **−2**.
|x| > 4 → x < −4 ou x > 4.

## Exponencial
**Exemplo.** Uma colônia dobra a cada hora e começa com 50. Em t horas: N = 50 · 2ᵗ. Quando chega a 1.600? 2ᵗ = 32 → t = **5 h**.

Equação com bases diferentes: 4ˣ = 8 → 2²ˣ = 2³ → x = **3/2**.

Na inequação: base maior que 1 mantém o sinal; base entre 0 e 1 **inverte**.

## Logaritmo
Leia "log₂ 8" como "**2 elevado a quanto dá 8?**". Resposta: 3.
- log₁₀ 1.000 = 3; log₅ 1 = 0; log₃ (1/9) = −2.
- Dados log 2 = 0,30 e log 3 = 0,48: log 6 = 0,78; log 5 = log(10/2) = 1 − 0,30 = **0,70**.
- **Mudança de base:** logₐ b = log b / log a.

> log(a + b) **não** é log a + log b. A soma de logaritmos vem do **produto**.
`,[
['Uma empresa cobra R$ 80,00 de taxa fixa mais R$ 25,00 por hora de serviço. Um cliente que pagou R$ 230,00 contratou',['6 horas.','9 horas.','5 horas.','7 horas.','8 horas.'],'230 = 80 + 25h → 25h = 150 → h = 6.'],
['O valor máximo da função f(x) = −x² + 8x − 7 é',['9','4','7','16','−7'],'xᵥ = −8/(−2) = 4. f(4) = −16 + 32 − 7 = 9.']]);

aula('mat-4',String.raw`
## Ler a matriz
aᵢⱼ: **i** é a linha, **j** é a coluna. Se aᵢⱼ = 2i − j em uma 2×2:
- a₁₁ = 1, a₁₂ = 0, a₂₁ = 3, a₂₂ = 2.

## Multiplicar: linha por coluna
Uma loja vendeu 2 camisas e 3 calças. Camisa custa 40 e calça 90. Total: 2 · 40 + 3 · 90 = **350**. Multiplicação de matrizes é isso, feito para várias linhas de uma vez.

Para existir A · B: **colunas de A = linhas de B**. Uma 2×3 por uma 3×4 dá 2×4.

## Determinante 3×3 por Sarrus
Para a matriz de linhas (1, 2, 0), (3, 1, 2), (0, 1, 1):
- Diagonais que descem: 1·1·1 + 2·2·0 + 0·3·1 = 1.
- Diagonais que sobem: 0·1·0 + 1·2·1 + 2·3·1 = 8.
- det = 1 − 8 = **−7**.

**Propriedades que poupam conta**
- Trocar duas linhas: muda o **sinal**.
- Linha com fator comum: põe em evidência.
- Matriz triangular: produto da diagonal principal.
- det(Aᵗ) = det A.

## Sistema 2×2: três métodos
x + y = 10 e 2x − y = 5.
- **Adição:** somando, 3x = 15 → x = 5, y = 5.
- **Substituição:** y = 10 − x → 2x − 10 + x = 5 → x = 5.
- **Cramer:** x = Dx/D, y = Dy/D.

## Sistema 3×3 por escalonamento
x + y + z = 6; x − y + z = 2; 2x + y − z = 1.
1. Primeira menos segunda: 2y = 4 → **y = 2**.
2. Sobra x + z = 4 e 2x − z = −1. Somando: 3x = 3 → **x = 1**, **z = 3**.

## Classificar com parâmetro
Em x + 2y = 3 e 2x + ky = 6: D = k − 4.
- k ≠ 4: uma solução.
- k = 4: a segunda é o dobro da primeira (2, 4, 6): **infinitas**. Se fosse 2x + 4y = 7, seria **impossível**.

> Problema de preço com duas compras é sistema. Procure somar ou subtrair as equações antes de isolar.
`,[
['Dois radinhos e três baterias custam R$ 210,00. Um radinho e três baterias custam R$ 150,00. Uma bateria custa',['R$ 30,00','R$ 60,00','R$ 45,00','R$ 20,00','R$ 50,00'],'Subtraindo as equações, um radinho custa 60. Então 3b = 150 − 60 = 90 e b = 30.'],
['O produto de uma matriz 3×2 por uma matriz 2×5 é uma matriz de ordem',['3×5','2×2','5×3','3×2','2×5'],'Sobram as linhas da primeira e as colunas da segunda.']]);

aula('mat-5',String.raw`
## Comece pelo princípio multiplicativo
Desenhe um tracinho para cada escolha e escreva quantas opções existem em cada um.

**Exemplo.** Senhas de 3 algarismos **distintos**: 10 · 9 · 8 = **720**. Se puder repetir: 10 · 10 · 10 = 1.000.

**Restrição primeiro.** Números pares de 3 algarismos distintos com 1, 2, 3, 4, 5: a unidade só pode ser 2 ou 4 (2 opções); sobram 4 e 3. Total: 2 · 4 · 3 = **24**.

## Permutação
Usar **todos** os elementos e só mudar a ordem.
- 5 pessoas em fila: 5! = **120**.
- Códigos com as letras A, B, C, D sem repetir: 4! = **24**.
- Anagramas de **SOLDADO**: 7 letras, O repete 2 e D repete 2: 7!/(2! · 2!) = 5.040/4 = **1.260**.
- **Juntos:** cole os elementos e trate como um. 5 pessoas com 2 sempre juntas: 4! · 2! = 48.
- **Em círculo:** (n − 1)!. Cinco pessoas à mesa: 24.

## Arranjo ou combinação
Teste: troque dois escolhidos de lugar. **Mudou o resultado?**
- Presidente e vice: mudou. **Arranjo**. Com 8 pessoas: 8 · 7 = 56.
- Dupla de patrulha: não mudou. **Combinação**. Com 8 pessoas: 8 · 7/2 = 28.

**Comissão com condição.** De 6 homens e 4 mulheres, formar equipe com 2 homens e 1 mulher: C(6,2) · C(4,1) = 15 · 4 = **60**.

**Pelo menos uma mulher** em equipe de 3 entre os 10: total C(10,3) = 120; só homens C(6,3) = 20; resposta **100**.

## Somar ou multiplicar
"**E**" (etapas): multiplica. "**OU**" (casos separados): soma.

## Fatorial sem sofrimento
10!/8! = 10 · 9 = **90**. Abra só até cancelar. E 0! = 1.

## Binômio de Newton
Termo geral de (x + 2)⁵: C(5,p) · x⁵⁻ᵖ · 2ᵖ. Coeficiente de x³: p = 2 → 10 · 4 = **40**.

**Triângulo de Pascal:** 1 4 6 4 1 são os coeficientes de (a + b)⁴.

> C(n,p) = C(n,n−p). Escolher 8 entre 10 é o mesmo que escolher os 2 que ficam de fora: 45.
`,[
['Cinco viaturas diferentes serão estacionadas em cinco vagas em linha. O número de maneiras de fazer isso é',['120','25','60','20','10'],'Permutação de 5 elementos: 5! = 120.'],
['De um grupo de 7 soldados, o número de duplas de patrulha que podem ser formadas é',['21','42','14','49','35'],'A ordem não importa: C(7,2) = 7 · 6/2 = 21.']]);

aula('mat-6',String.raw`
## Monte a fração com calma
1. Quantos resultados existem? (embaixo)
2. Quantos interessam? (em cima)
3. Simplifique.

**Exemplo.** De 20 fichas numeradas, sai uma. Chance de ser múltiplo de 3? São 3, 6, 9, 12, 15, 18: seis. 6/20 = **3/10**.

## "Ou" com cuidado
Se os dois podem acontecer juntos, tire a repetição.
**Exemplo.** De 1 a 20, par **ou** múltiplo de 5? Pares: 10. Múltiplos de 5: 4. Os dois (10 e 20): 2. (10 + 4 − 2)/20 = 12/20 = **3/5**.

## "E" em sequência
**Com reposição**, a chance se repete. **Sem reposição**, muda.
**Exemplo.** Urna com 4 azuis e 6 brancas, duas retiradas sem reposição. Duas brancas: 6/10 · 5/9 = 30/90 = **1/3**.

Uma de cada cor, em qualquer ordem: azul-branca **ou** branca-azul: 4/10 · 6/9 + 6/10 · 4/9 = 48/90 = **8/15**. Quem esquece a segunda ordem marca a metade.

## Pelo menos um
Três lançamentos de moeda. Pelo menos uma cara = 1 − (nenhuma cara) = 1 − 1/8 = **7/8**.

## Condicional em tabela

| | Homens | Mulheres | Total |
|---|---|---|---|
| Aprovados | 30 | 20 | 50 |
| Reprovados | 45 | 5 | 50 |
| Total | 75 | 25 | 100 |

- Escolher uma mulher aprovada entre todos: 20/100 = 20%.
- **Sabendo que é mulher**, chance de ser aprovada: 20/25 = **80%**. O total mudou para 25.

## Dados e baralho
- Dois dados: 36 resultados. Soma 7: seis casos, 6/36 = **1/6**. É a soma mais provável.
- Baralho: 52 cartas, 4 naipes de 13, 12 figuras.

## Binomial
Acertar exatamente k em n tentativas: C(n,k) · pᵏ · (1 − p)ⁿ⁻ᵏ.
Exatamente 2 caras em 3 moedas: 3 · (1/2)³ = **3/8**.

> No chute puro, uma questão de cinco alternativas tem 1/5 de chance. Eliminar duas alternativas leva a 1/3.
`,[
['Dois dados comuns são lançados. A probabilidade de a soma ser 7 é',['1/6','1/12','7/36','1/7','5/36'],'Seis pares somam 7 entre 36 possíveis: 6/36 = 1/6.'],
['Uma caixa tem 5 lâmpadas boas e 3 queimadas. Retirando duas ao acaso, sem reposição, a probabilidade de ambas serem boas é',['5/14','25/64','5/8','5/16','3/28'],'5/8 · 4/7 = 20/56 = 5/14.']]);

aula('mat-7',String.raw`
## Área: decomponha a figura
Figura estranha é retângulo **menos** ou **mais** triângulo.

**Exemplo.** Terreno de 50 m por 40 m. Em dois cantos opostos, separam-se triângulos retângulos com catetos de 10 m e 40 m. Quanto sobra?
- Retângulo: 2.000 m².
- Cada triângulo: 10 · 40/2 = 200. Os dois: 400.
- Sobra **1.600 m²**.

Marque na figura **qual lado é a base e qual é a altura** do triângulo. A altura é perpendicular à base.

## Triângulos
- Soma dos ângulos internos: **180°**. Quadrilátero: 360°. Polígono de n lados: (n − 2) · 180°.
- Triângulo existe se cada lado é menor que a soma dos outros dois.
- **Equilátero:** altura L√3/2.
- **Retângulo:** Pitágoras. Escada de 5 m com pé a 3 m da parede alcança **4 m**.

## Semelhança
Sombra de um poste: 6 m. No mesmo instante, uma pessoa de 1,80 m faz sombra de 1,20 m. Altura do poste: h/6 = 1,80/1,20 → h = **9 m**.

**Escala** 1:50.000 em mapa: 4 cm = 200.000 cm = **2 km**.

## Círculo
- Comprimento 2πr; área πr².
- Setor de ângulo α: α/360 da área.
- Coroa: π(R² − r²).

## Volume: comparar sólidos
**Exemplo, no estilo de 2023.** Cubo de aresta L. Pirâmide de base quadrada de lado L e altura 3L. Qual a razão entre os volumes?
- Cubo: L³. Pirâmide: L² · 3L/3 = L³. Razão: **1**.
Trabalhe com letras: o L³ sempre cancela. Não esqueça de **dividir por 3** na pirâmide.

| Sólido | Área total |
|---|---|
| Cubo | 6a² |
| Paralelepípedo | 2(ab + ac + bc) |
| Cilindro | 2πr² + 2πrh |

Diagonal do cubo: a√3. Do quadrado: a√2.

**Relação de Euler:** V + F = A + 2. Cubo: 8 + 6 = 12 + 2.

## Conversões
1 m² = 10.000 cm². 1 hectare = 10.000 m². 1 km² = 100 hectares. 1 L = 1.000 cm³.

**Caixa d'água** de 2 m × 1,5 m × 1 m: 3 m³ = **3.000 litros**.

> Dobrar o lado do quadrado **quadruplica** a área. Dobrar a aresta do cubo multiplica o volume por **8**.
`,[
['Um cubo tem aresta de medida a. Uma pirâmide de base quadrada tem lado da base a e altura 6a. A razão entre o volume da pirâmide e o volume do cubo é',['2','6','3','1/2','1/3'],'Pirâmide: a² · 6a/3 = 2a³. Cubo: a³. Razão 2.'],
['De um pátio retangular de 30 m por 20 m foi separado um triângulo retângulo com catetos de 12 m e 20 m. A área restante, em m², é',['480','360','600','240','540'],'Retângulo: 600. Triângulo: 12 · 20/2 = 120. Restam 480.'],
['Uma escada de 13 m está apoiada em um muro, com a base a 5 m dele. A altura que ela alcança é',['12 m','8 m','18 m','10 m','11 m'],'Terno 5-12-13: 13² − 5² = 144, raiz 12.']]);

aula('mat-8',String.raw`
## Distância e ponto médio
De A(1, 2) a B(4, 6): √(3² + 4²) = **5**. É Pitágoras no plano.
Ponto médio: ((1 + 4)/2, (2 + 6)/2) = **(2,5; 4)**.

## Equação da reta
Por A(1, 2) e B(3, 8): m = (8 − 2)/(3 − 1) = 3.
y − 2 = 3(x − 1) → **y = 3x − 1**.

**Formas da reta**
- Reduzida: y = mx + n. **m** inclina, **n** corta o eixo y.
- Geral: ax + by + c = 0, com m = −a/b.

Corta o eixo x quando y = 0; corta o eixo y quando x = 0.

## Paralela e perpendicular
Paralela a y = 2x + 1 passando por (0, 5): **y = 2x + 5** (mesmo m).
Perpendicular a y = 2x + 1 passando por (0, 5): m = −1/2 → **y = −x/2 + 5** (inverte e troca o sinal).

## Encontro de retas
Iguale: y = x + 1 e y = −x + 5 → x + 1 = −x + 5 → x = 2, y = 3. Ponto **(2, 3)**.

## Alinhamento e área
Três pontos estão alinhados se o determinante D das coordenadas (com coluna de 1) é zero. Se não for, a área do triângulo é **|D|/2**.

## Distância de ponto a reta
De (1, 1) a 3x + 4y − 2 = 0: |3 + 4 − 2|/√(9 + 16) = 5/5 = **1**.

## Circunferência
Centro (2, −1) e raio 3: (x − 2)² + (y + 1)² = 9.

**Da forma aberta para o centro.** x² + y² − 4x + 6y − 3 = 0:
- Centro: metade dos coeficientes, com sinal trocado: **(2, −3)**.
- r² = 2² + (−3)² + 3 = 16 → r = **4**.

**Ponto e circunferência:** compare a distância ao centro com o raio. Menor: dentro. Igual: na linha. Maior: fora.

**Reta e circunferência:** distância do centro à reta menor que r, **secante**; igual, **tangente**; maior, **externa**.

> Desenhe sempre um esboço, mesmo torto. Ele elimina duas alternativas.
`,[
['A reta que passa pelos pontos (0, 2) e (2, 8) tem equação',['y = 3x + 2','y = 2x + 3','y = 3x − 2','y = x + 6','y = −3x + 2'],'m = (8 − 2)/(2 − 0) = 3 e corta o eixo y em 2.'],
['O centro da circunferência x² + y² − 6x + 2y − 6 = 0 é',['(3, −1)','(−3, 1)','(6, −2)','(−6, 2)','(3, 1)'],'Metade dos coeficientes de x e y com sinal trocado: (3, −1).']]);

aula('mat-9',String.raw`
## Rampa, escada, sombra
Sempre que houver **altura, inclinação e comprimento**, desenhe o triângulo retângulo.

**Exemplo, no estilo de 2023.** Uma rampa vence 3 m de altura com inclinação de 30°. Qual o comprimento?
- Altura é o cateto **oposto** ao ângulo. A rampa é a **hipotenusa**.
- sen 30° = 3/c → 1/2 = 3/c → c = **6 m**.

Com 30°, a hipotenusa é sempre o **dobro** da altura.

**Exemplo com tangente.** A 20 m de um prédio, vê-se o topo sob 45°. Altura: tg 45° = h/20 → h = **20 m**. Se fosse 60°: h = 20√3 ≈ 34,6 m.

| Lados envolvidos | Use |
|---|---|
| Oposto e hipotenusa | seno |
| Adjacente e hipotenusa | cosseno |
| Oposto e adjacente | tangente |

## Radianos
180° = π. Então 60° = π/3, 45° = π/4, 30° = π/6, 90° = π/2.

## Círculo trigonométrico: sinais

| Quadrante | sen | cos | tg |
|---|---|---|---|
| 1º | + | + | + |
| 2º | + | − | − |
| 3º | − | − | + |
| 4º | − | + | − |

**Redução:** sen 150° = sen 30° = 1/2. cos 120° = −cos 60° = −1/2. sen 210° = −1/2.

## Relação fundamental
Se sen x = 3/5 e x é do 2º quadrante: cos²x = 1 − 9/25 = 16/25 → cos x = **−4/5** (negativo no 2º).

## Triângulo que não é retângulo
**Cossenos.** Lados 5 e 8 com ângulo de 60° entre eles: a² = 25 + 64 − 2 · 40 · 1/2 = 49 → a = **7**.

**Senos.** Lado 10 oposto a 30°; quanto mede o lado oposto a 45°? 10/(1/2) = x/(√2/2) → x = **10√2**.

**Área** com dois lados e o ângulo: (b · c · sen A)/2.

## Funções
y = a + b·sen(cx): varia de a − |b| até a + |b|; período 2π/|c|.
Em y = 3 + 2·sen(x): máximo **5**, mínimo **1**.

> SOH-CAH-TOA: **s**eno = **o**posto/**h**ipotenusa, **c**osseno = **a**djacente/**h**ipotenusa, **t**angente = **o**posto/**a**djacente.
`,[
['Uma rampa com inclinação de 30° em relação ao solo permite subir a uma altura de 1,8 m. O comprimento da rampa é',['3,6 m','1,8 m','2,7 m','0,9 m','5,4 m'],'sen 30° = 1,8/c → c = 1,8/0,5 = 3,6 m.'],
['O valor máximo da função y = 5 + 3·sen x é',['8','5','3','2','15'],'O seno chega no máximo a 1: 5 + 3 = 8.']]);

;
aula('his-0',String.raw`
## Por que os portugueses chegaram aqui
No século XV, Portugal era um Estado centralizado, com posição favorável no Atlântico e uma burguesia interessada em especiarias. Os turcos dominavam rotas do Mediterrâneo oriental, e chegar às Índias pelo mar virou prioridade.
- **1415:** conquista de Ceuta, no norte da África.
- **1488:** Bartolomeu Dias contorna o Cabo da Boa Esperança.
- **1492:** Colombo chega à América a serviço da Espanha.
- **1498:** Vasco da Gama chega às Índias.

## Os tratados
A **Bula Inter Coetera (1493)** dividiu o mundo a 100 léguas de Cabo Verde, favorecendo a Espanha. Portugal reclamou, e o **Tratado de Tordesilhas (1494)** levou a linha para **370 léguas**. Por isso, parte do litoral brasileiro já era "de Portugal" antes de 1500.

## Os povos que já estavam aqui
Viviam no território milhões de indígenas, de centenas de povos. No litoral predominavam os **tupis**; no interior, os chamados "tapuias", nome genérico dado pelos tupis aos demais. Falar em "descobrimento" adota o ponto de vista europeu: a terra já era habitada.

## Os trinta anos de pouca atenção
Portugal não encontrou metais logo de início e lucrava mais com as Índias. A costa foi arrendada a particulares, como **Fernão de Noronha**, que exploravam o pau-brasil e pagavam à Coroa.

O corte e o transporte eram feitos por **indígenas**, em troca de ferramentas, tecidos e espelhos. Isso é **escambo**. Não havia ainda povoamento organizado.

## Por que mudou em 1530
1. **Ameaça francesa:** a França não reconhecia Tordesilhas e negociava com indígenas no litoral.
2. **Queda do lucro** com as Índias.
3. **Esperança de metais**, após as notícias da América espanhola.

A expedição de **Martim Afonso de Sousa** veio expulsar franceses, explorar e **povoar**. Fundou São Vicente (1532), com engenho de açúcar.

> Pré-colonial não quer dizer "sem portugueses". Quer dizer sem **colonização** sistemática.
`,[
['Entre 1500 e 1530, a Coroa portuguesa não priorizou o povoamento do Brasil principalmente porque',['o comércio com as Índias era mais lucrativo.','não havia indígenas no litoral.','a Espanha controlava todo o litoral.','o pau-brasil havia se esgotado.','a escravidão africana estava proibida.'],'As especiarias do Oriente rendiam mais, e não se acharam metais preciosos logo na chegada.'],
['O Tratado de Tordesilhas, de 1494, teve como efeito',['dividir entre Portugal e Espanha as terras a leste e a oeste de uma linha imaginária.','entregar à França as terras do litoral norte, em troca de apoio contra os holandeses.','criar as capitanias hereditárias e definir quem seriam os doze donatários.','garantir as terras aos povos indígenas.','abolir a Bula Inter Coetera a pedido da Inglaterra.'],'A linha passou a 370 léguas a oeste de Cabo Verde: leste para Portugal, oeste para Espanha.']]);

aula('his-1',String.raw`
## Capitanias: a ideia
A Coroa queria ocupar a terra **sem gastar**. Solução: entregar faixas que iam do litoral até a linha de **Tordesilhas** a homens de posses, que investiriam **recursos próprios** e pagariam tributos. O modelo já tinha sido usado nas **ilhas do Atlântico** (Madeira, Açores). Não era experiência inédita.

O donatário podia:
- fundar vilas, cobrar impostos, aplicar justiça;
- distribuir **sesmarias**;
- escravizar indígenas dentro de limites.

Não podia **vender** a capitania. A terra continuava da Coroa; ele tinha a posse e a transmitia ao herdeiro.

## Por que a maioria fracassou
Falta de dinheiro, distância, isolamento entre elas, resistência indígena, desinteresse de donatários que nem vieram. **Pernambuco** (Duarte Coelho) e **São Vicente** deram certo pelo **açúcar**. Na Bahia, **Francisco Pereira Coutinho** foi morto pelos tupinambás, e a capitania voltou à Coroa. Ali nasceria a sede do Governo-Geral.

## Governo-Geral
Criado pelo Regimento de 1548 para **coordenar** as capitanias, não para substituí-las. Elas só foram extintas no século XVIII, sob o Marquês de Pombal.

| Governador | O que marcou |
|---|---|
| **Tomé de Sousa** (1549–53) | Funda Salvador; chegam os jesuítas com **Manuel da Nóbrega**; primeiro bispado |
| **Duarte da Costa** (1553–58) | Conflitos com o bispo Sardinha; franceses fundam a **França Antártica** no Rio |
| **Mem de Sá** (1558–72) | Expulsa os franceses; Estácio de Sá funda o Rio (1565) |

## Os jesuítas
Vieram catequizar indígenas em **missões** ou aldeamentos e fundaram colégios. Entraram em choque com colonos que queriam escravizar indígenas. Foram **expulsos em 1759** por Pombal.

## União Ibérica e holandeses
De **1580 a 1640**, Portugal e Espanha tiveram o mesmo rei. Inimiga da Espanha, a Holanda atacou:
- **Salvador, 1624–1625:** ocupação breve, expulsa por uma grande esquadra luso-espanhola.
- **Pernambuco, 1630–1654:** governo de **Maurício de Nassau** (1637–44); expulsão na Insurreição Pernambucana.

Depois, os holandeses produziram açúcar nas Antilhas, e o preço do brasileiro caiu.

> Capitania **não** era propriedade do donatário. Era posse hereditária, com deveres.
`,[
['O Governo-Geral, instalado em Salvador em 1549, foi criado para',['centralizar e coordenar a administração, sem extinguir de imediato as capitanias.','extinguir de imediato as capitanias e transformá-las em províncias autônomas.','garantir a autonomia dos donatários diante da Coroa.','administrar apenas o comércio de escravizados.','negociar a paz com os holandeses.'],'O Governo-Geral coordenou a defesa e a administração. As capitanias continuaram existindo.'],
['Sobre as capitanias hereditárias, é correto afirmar que os donatários',['recebiam a posse da terra e deviam investir recursos próprios na colonização.','recebiam a propriedade plena da terra, podendo vendê-la a estrangeiros.','eram funcionários assalariados do rei.','eram escolhidos por eleição nas câmaras.','só podiam atuar na faixa de 10 léguas do litoral.'],'A Coroa transferia custos e posse hereditária, mas conservava a propriedade.']]);

aula('his-2',String.raw`
## O açúcar e a sociedade que ele criou
O engenho reunia **casa-grande**, **senzala**, capela, moenda, canaviais. O sistema de **plantation** tinha quatro traços: grande propriedade, um só produto, trabalho escravizado e venda para fora.

Por que açúcar? Tinha mercado na Europa, o solo de **massapê** e o clima ajudavam, e Portugal já conhecia o cultivo nas ilhas. Capital **holandês** participava do refino e da venda.

A sociedade era **patriarcal**, rural e muito desigual. Havia pouca mobilidade social.

## Atividades complementares
A economia colonial não era só exportação. Coexistiam:
- **mandioca**, base da alimentação;
- **pecuária**, que fornecia carne, couro e força para o engenho;
- **fumo e cachaça**, usados na compra de pessoas na África;
- **algodão**, forte no Maranhão no fim do século XVIII.

## O ouro e as mudanças
Achado no fim do século XVII em Minas Gerais por bandeirantes paulistas. Consequências:
- **Guerra dos Emboabas (1707–09):** paulistas contra forasteiros.
- Corrida populacional, surgimento de **vilas**, comércio, camada média, arte barroca (**Aleijadinho**).
- Eixo econômico muda do Nordeste para o Sudeste; em **1763** a capital vai para o **Rio de Janeiro**.
- Aumento do controle: Intendência das Minas, Casas de Fundição, **capitação** (imposto por escravizado).

**Revolta de Vila Rica (1720):** Filipe dos Santos, contra as Casas de Fundição.
**Inconfidência Mineira (1789):** elite endividada, medo da **derrama**, ideias iluministas; **Tiradentes** foi o único executado.

## Reformas de Pombal (1750–1777)
Expulsou os jesuítas, criou companhias de comércio, extinguiu capitanias hereditárias, reforçou a cobrança de 100 arrobas anuais de ouro.

## Na Bahia
O **Recôncavo** concentrou engenhos e fumo. A **Casa da Torre**, da família Garcia d'Ávila, ocupou enormes áreas de sertão com gado. **Jacobina** e **Rio de Contas** tiveram ouro no século XVIII; **Lençóis** e **Mucugê**, diamantes no XIX.

> **Quinto** é a quinta parte (20%). **Derrama** é a cobrança do que faltou. Não são a mesma coisa.
`,[
['A sociedade mineradora do século XVIII diferenciou-se da açucareira por apresentar',['maior urbanização e presença de camadas médias.','ausência de trabalho escravizado.','menor controle fiscal da Coroa.','predomínio de pequenas propriedades agrícolas exportadoras.','localização restrita ao litoral.'],'As minas geraram vilas, comércio e ofícios urbanos, sem abandonar a escravidão, e com forte fiscalização.'],
['A pecuária, no período colonial, contribuiu sobretudo para',['a ocupação do interior e o abastecimento do mercado interno.','a exportação de carne congelada para os mercados da Europa.','o fim do trabalho nos engenhos.','a expulsão dos holandeses.','a criação das Casas de Fundição.'],'O gado seguiu o rio São Francisco e os sertões, fornecendo alimento, couro e transporte.']]);

aula('his-3',String.raw`
## Quem foi escravizado
Dois povos, em ritmos diferentes:
1. **Indígenas**, desde o começo da lavoura, sobretudo no século XVI e em São Paulo por mais tempo. A lei portuguesa restringia, mas permitia na chamada "**guerra justa**".
2. **Africanos**, trazidos em grande número a partir da **segunda metade do século XVI**.

A escravidão indígena **não acabou de uma vez**. As duas conviveram.

Por que se passou ao africano? O **tráfico dava lucro** à Coroa e aos comerciantes; os indígenas morriam por epidemias e fugiam para matas conhecidas; os jesuítas se opunham à sua escravização. Não é verdade que indígenas "não se adaptaram por preguiça": isso é preconceito.

**A Igreja** condenava a escravização de indígenas, mas tolerou a de africanos, e **ordens religiosas foram donas de escravizados**.

## O tráfico
Vieram cerca de **4,8 milhões** de africanos, o maior número das Américas. **Salvador** foi um dos maiores portos. Dois grandes grupos:
- **Bantos** (Angola, Congo, Moçambique).
- **Sudaneses** (iorubás ou nagôs, jejes, hauçás), muito presentes na **Bahia**.

## Cotidiano e resistência
O escravizado não foi passivo. Negociava, formava família, comprava **alforria**, guardava religião e língua. **Escravos de ganho** vendiam serviços nas ruas de Salvador e entregavam parte ao senhor.

Formas de resistir: trabalho lento, fuga, aborto, suicídio, revolta, **quilombo**, irmandades como a do **Rosário dos Pretos**, terreiros de candomblé.

**Palmares** reuniu milhares de pessoas e resistiu por quase cem anos. Caiu para a expedição de **Domingos Jorge Velho** em 1694.

## O fim em etapas
- **1831:** lei proíbe o tráfico, mas não é cumprida ("para inglês ver").
- **1845:** a Inglaterra aprova o **Bill Aberdeen** e passa a apreender navios.
- **1850:** Lei **Eusébio de Queirós**, agora aplicada.
- **1871 e 1885:** Ventre Livre e Sexagenários, lentas e favoráveis aos senhores.
- **1884:** o **Ceará** se antecipa e abole.
- **13 de maio de 1888:** Lei Áurea.

Abolicionistas: **Luiz Gama**, baiano, que libertou centenas na Justiça; **André Rebouças**, baiano de Cachoeira; José do Patrocínio; Joaquim Nabuco; Castro Alves, poeta baiano.

**Depois da abolição:** nenhuma terra, escola ou indenização aos libertos. É uma raiz da desigualdade racial atual.

## Expansão territorial
Bandeiras de **apresamento** capturavam indígenas; as de **prospecção** buscavam ouro; o **sertanismo de contrato** combatia quilombos. Também empurraram a fronteira a pecuária, as missões e as drogas do sertão.

**Tratados:** Madri (1750), Santo Ildefonso (1777), Badajós (1801). O Acre entrou em 1903, pelo Tratado de Petrópolis.

> A abolição veio em **1888**, ainda no **Império**. Alternativa que leva a escravidão até a República está errada.
`,[
['Sobre a escravidão no Brasil colonial, é correto afirmar que',['indígenas e africanos foram escravizados, e a mão de obra africana cresceu a partir da segunda metade do século XVI.','apenas africanos foram escravizados, pois a lei portuguesa proibiu, desde 1500, qualquer escravização de indígenas.','a escravização de indígenas foi totalmente proibida em 1500.','a Igreja Católica condenou toda forma de escravidão e proibiu suas ordens religiosas de possuir escravizados.','o tráfico atlântico não gerava lucro à Coroa.'],'As duas formas coexistiram. A africana se expandiu com o açúcar e com o lucro do tráfico.'],
['A Lei Eusébio de Queirós, de 1850,',['proibiu a entrada de africanos escravizados no país.','libertou os filhos de mulheres escravizadas.','libertou os maiores de 60 anos.','aboliu a escravidão.','criou os quilombos oficiais.'],'Ela pôs fim ao tráfico atlântico, sob forte pressão inglesa.']]);

aula('his-4',String.raw`
## O contexto mundial
O fim do século XVIII abalou o antigo sistema: **Iluminismo**, **Independência dos EUA (1776)**, **Revolução Francesa (1789)**, **Revolução do Haiti (1791–1804)** e **Revolução Industrial** inglesa, que queria mercados livres.

## Fatores externos e internos: assim cai

| Externos | Internos |
|---|---|
| Invasão de Portugal por Napoleão (1807) | Crescimento das elites locais, que não aceitam voltar a ser colônia |
| Interesse inglês em comércio direto | Imprensa e ideias liberais |
| **Revolução Liberal do Porto (1820)** | Mobilizações em várias províncias |
| Independências na América espanhola | Impostos e crise, como em Pernambuco, 1817 |

A Revolução do Porto é **externa** e foi o estopim: as Cortes queriam constitucionalizar Portugal **e** reduzir o Brasil à condição anterior.

## A Corte no Rio (1808–1821)
- Abertura dos portos (Salvador, 28/01/1808).
- Revogação da proibição de manufaturas.
- **Tratados de 1810** com a Inglaterra: produtos ingleses pagavam 15%, menos que os portugueses (16%).
- Banco do Brasil, Imprensa Régia, Biblioteca Real, Jardim Botânico, Escola de Cirurgia na Bahia.

**Revolução Pernambucana (1817):** contra impostos e privilégios de portugueses; chegou a proclamar uma república.

## 1821 e 1822
As Cortes exigiram a volta de D. Pedro. Um abaixo-assinado pediu que ficasse: **Dia do Fico**. **José Bonifácio** articulou a permanência da unidade e da monarquia. **Leopoldina**, regente interina, presidiu a sessão que aconselhou a separação.

## A independência não foi só o grito
Houve **guerra** na Bahia, no Piauí (Batalha do Jenipapo), no Maranhão, no Pará e na Cisplatina. Portugal só reconheceu em **1825**.

**Continuidades:** escravidão, latifúndio, economia exportadora, poder das elites. **Mudança:** Estado próprio, com capital no Rio.

## Datas que a banca troca de lugar
- **Noite das Garrafadas:** 1831, contra D. Pedro I. É **depois** da independência.
- **Líbero Badaró:** jornalista morto em **1830**. Também depois.
- **Bill Aberdeen:** **1845**.
- **Cortes de Cádiz:** eram **espanholas**. As portuguesas eram as **Cortes de Lisboa**.

> Em alternativa com vários fatos, confira se as **datas** cabem. Um fato de 1830 não explica 1822.
`,[
['Constitui fator externo decisivo para a ruptura entre Brasil e Portugal',['a Revolução Liberal do Porto, de 1820.','a Confederação do Equador, de 1824.','a Noite das Garrafadas, de 1831.','a Guerra do Paraguai.','o Ato Adicional de 1834.'],'As Cortes portuguesas, reunidas após a revolução, tentaram reduzir a autonomia do Brasil. Os outros fatos são posteriores.'],
['A abertura dos portos, em 1808, significou na prática',['o fim do exclusivo comercial da metrópole.','a abolição do tráfico de escravizados.','a proclamação da independência.','a criação do Banco Central.','a proibição de produtos ingleses.'],'O pacto colonial impunha comércio só com Portugal. Com os portos abertos, isso acabou.']]);

aula('his-5',String.raw`
## Primeiro Reinado (1822–1831)
A Constituinte de 1823 queria limitar o imperador. Ele a dissolveu e **outorgou** a Constituição de 1824:
- quatro poderes, com o **Moderador**;
- voto **censitário** (por renda) e indireto;
- **catolicismo** como religião oficial;
- Igreja submetida ao Estado (**padroado**).

**Confederação do Equador (1824):** Pernambuco e vizinhos, republicana e federalista. **Frei Caneca** foi executado.

**Desgaste:** guerra da **Cisplatina** (nasce o Uruguai, 1828), dívida, morte de Líbero Badaró, disputa pelo trono português, **Noite das Garrafadas**. Em 7 de abril de 1831, D. Pedro I **abdica**.

## Regências (1831–1840)
Trina Provisória, Trina Permanente, Una de **Feijó**, Una de **Araújo Lima**.
- **Guarda Nacional (1831):** milícia de cidadãos com renda; origem do título de "**coronel**".
- **Ato Adicional (1834):** Assembleias Provinciais, Regência Una. Avanço **liberal**.
- **Lei de Interpretação (1840):** recuo conservador, volta a centralizar.

**Revoltas: por que tantas?** Miséria, disputa entre elites locais, insatisfação com o poder central.

| Revolta | Local e data | Caráter |
|---|---|---|
| Cabanagem | Pará, 1835–40 | Popular; tomou Belém |
| Farroupilha | RS, 1835–45 | Elite estancieira, imposto do charque; república |
| Malês | Salvador, 1835 | Escravizados muçulmanos |
| Sabinada | Salvador, 1837–38 | Camadas médias; república provisória |
| Balaiada | Maranhão, 1838–41 | Vaqueiros, artesãos, quilombolas |

## Segundo Reinado (1840–1889)
**Política.** Partidos **Liberal** e **Conservador**, parecidos na prática. O imperador nomeava o gabinete e depois "fazia" a eleição: **parlamentarismo às avessas**. **Praieira (1848)**, em Pernambuco, foi a última grande revolta.

**Economia.** **Café** no Vale do Paraíba e depois no Oeste Paulista. **Era Mauá**: ferrovias, bancos, indústria. **Tarifa Alves Branco (1844)** aumentou impostos de importação.

**Terra e trabalho.** **Lei de Terras (1850)**: terra só por **compra**, o que barrou pobres e libertos. Imigração europeia para o café.

**Guerra do Paraguai (1864–70):** Tríplice Aliança (Brasil, Argentina, Uruguai) contra Solano López. Fortaleceu o **Exército**. Muitos negros lutaram; baianos formaram os **zuavos**.

## Queda da monarquia
- **Questão religiosa:** choque com bispos por causa da maçonaria.
- **Questão militar:** oficiais punidos por opinar em público.
- **Abolição:** o Império perdeu o apoio dos donos de escravizados sem indenização.
- **Republicanismo** paulista do café.

**15 de novembro de 1889:** golpe militar liderado por **Deodoro**, sem participação popular.

> **Malês é 1835**, período das **Regências**. A banca já colocou como se fosse Primeiro Reinado.
`,[
['O Ato Adicional de 1834 teve como característica',['ampliar a autonomia das províncias, com a criação das Assembleias Provinciais.','criar o Poder Moderador.','antecipar a maioridade de D. Pedro II, para encerrar as revoltas nas províncias.','extinguir a Guarda Nacional.','proclamar a República na Bahia.'],'Foi uma medida descentralizadora do período regencial.'],
['A Lei de Terras, de 1850, dificultou o acesso à terra por pobres e libertos porque',['tornou a compra a forma legal de aquisição.','proibiu a imigração europeia.','distribuiu lotes apenas a militares.','manteve o regime de sesmarias.','reservou as terras aos indígenas.'],'Sem dinheiro para comprar, posseiros e ex-escravizados ficaram fora da propriedade.']]);

aula('his-6',String.raw`
## Como funcionava a política
O poder estava nas **oligarquias** estaduais, grupos de fazendeiros. A engrenagem tinha três níveis:
1. O **coronel** controlava os votos do município (**voto de cabresto**).
2. O **governador** recebia esses votos e dava ao coronel cargos e verbas.
3. O **presidente** apoiava o governador e recebia bancada favorável no Congresso.

Era a **política dos governadores**. A **Comissão de Verificação** tirava o mandato de quem fosse eleito pela oposição: a "**degola**".

## Economia
Café dominante. Em **1906**, o **Convênio de Taubaté**: governos compram o excedente para segurar o preço. O povo pagava a conta. A **borracha** na Amazônia teve auge até cerca de 1912. A indústria cresceu com a Primeira Guerra.

## Povo nas ruas e no campo

| Movimento | O que foi |
|---|---|
| **Canudos** (BA, 1896–97) | Comunidade sertaneja de Antônio Conselheiro, destruída pelo Exército |
| **Revolta da Vacina** (RJ, 1904) | Contra a vacinação obrigatória e as demolições da reforma urbana |
| **Revolta da Chibata** (RJ, 1910) | Marinheiros, liderados por **João Cândido**, contra castigos físicos |
| **Contestado** (PR/SC, 1912–16) | Camponeses expulsos por ferrovia e madeireira |
| **Cangaço** | Bandos no Nordeste; Lampião morto em 1938 |
| **Greve geral** (SP, 1917) | Operários, com influência anarquista |

## Anos 1920: o sistema racha
- **1922:** Semana de Arte Moderna, fundação do PCB, **18 do Forte**.
- **Tenentismo:** jovens oficiais contra as oligarquias. Queriam **voto secreto, ensino primário, fim da corrupção eleitoral, justiça independente**. Não eram comunistas nem pediam partido único.

## Coluna Prestes
Nasceu da junção dos rebeldes de **São Paulo (1924)** com os do **Rio Grande do Sul**, comandados por **Luís Carlos Prestes** e **Miguel Costa**. Percorreu o interior tentando levantar a população contra o governo de **Artur Bernardes**, passou pela **Bahia** e terminou na **Bolívia**, em 1927.

**Pegadinhas**
- Prestes **ainda não era comunista** durante a Coluna. Aderiu anos depois.
- A Coluna é **anterior** à Revolução de 1930. Vargas não a criou.
- Era formada sobretudo por **militares** rebeldes, não por uma frente camponesa.

> Café com leite não foi revezamento perfeito. Houve presidentes de outros estados, como o gaúcho Hermes da Fonseca e o paraibano Epitácio Pessoa.
`,[
['Entre as reivindicações do movimento tenentista estava',['o voto secreto.','a volta da monarquia.','a manutenção da política dos governadores.','a implantação de partido único.','o retorno do voto censitário.'],'Os tenentes combatiam a fraude eleitoral e o domínio das oligarquias.'],
['A Revolta da Chibata, de 1910, teve como motivação central',['os castigos físicos aplicados a marinheiros.','a vacinação obrigatória.','o preço do café.','a separação entre Igreja e Estado.','a construção de ferrovias no Contestado.'],'Liderados por João Cândido, os marinheiros, em maioria negros, exigiam o fim da chibata.']]);

aula('his-7',String.raw`
## 1930: o que rompeu
Washington Luís (SP) quebrou o acordo e indicou outro paulista, Júlio Prestes. Minas, Rio Grande do Sul e Paraíba formaram a **Aliança Liberal** com Vargas, que perdeu nas urnas fraudadas. O assassinato de **João Pessoa** acendeu a revolta. Em outubro, os militares depuseram o presidente.

## Governo Provisório (1930–34)
Vargas fechou o Congresso e nomeou **interventores**. Na Bahia, **Juracy Magalhães**, cearense e tenente.
- Ministérios do **Trabalho** e da **Educação e Saúde**.
- **Código Eleitoral (1932):** voto secreto, voto feminino, Justiça Eleitoral.
- **Revolução Constitucionalista (1932):** São Paulo pede Constituição e perde nas armas, mas a Constituinte vem.

## Governo Constitucional (1934–37)

| AIB | ANL |
|---|---|
| **Integralistas**, Plínio Salgado | Aliança Nacional Libertadora, Luís Carlos Prestes |
| Inspiração **fascista**, lema "Deus, Pátria e Família" | Frente de esquerda, antifascista |
| Apoiou o golpe e depois foi posta na ilegalidade | Fechada em 1935; tentou levante (**Intentona**) |

## Estado Novo (1937–45): o que marcar como certo
- Começa com golpe e **Constituição outorgada** em 10/11/1937, de inspiração polonesa e fascista.
- **Partidos extintos**, inclusive o integralista. **Não** havia partido do governo.
- Congresso fechado; governo por **decretos-leis**.
- **DIP (1939):** censura e propaganda; programa *Hora do Brasil*; culto a Vargas, o "pai dos pobres".
- **DASP:** organiza o serviço público.
- Repressão pela polícia política. O **DOPS** já existia **antes** do Estado Novo.

**Economia:** Estado investidor. CSN (Volta Redonda), Vale, Hidrelétrica do São Francisco (Chesf, 1945).

**Trabalho:** salário mínimo (1940), Justiça do Trabalho (1941), **CLT (1943)**. Direitos para o trabalhador **urbano**; o do campo e o doméstico ficaram de fora.

## Segunda Guerra
Vargas negociou com os dois lados, mas **não se aliou formalmente ao Eixo**. Obteve dos EUA o financiamento da CSN e cedeu bases em Natal. Após navios afundados, declarou guerra em **agosto de 1942**. A FEB foi à Itália em 1944 (**Monte Castelo**).

## 1945 a 1964 em uma tabela

| Presidente | Marca |
|---|---|
| Dutra (1946–51) | Constituição de **1946**, democrática |
| Vargas (1951–54) | **Petrobras**, crise e suicídio |
| JK (1956–61) | Plano de Metas, "50 anos em 5", **Brasília** |
| Jânio (1961) | Renuncia após sete meses |
| Jango (1961–64) | Parlamentarismo, **reformas de base**, golpe |

> Levante comunista: **1935**, **antes** do Estado Novo. Serviu de pretexto, junto com o falso Plano Cohen.
`,[
['Durante o Estado Novo, o Departamento de Imprensa e Propaganda (DIP) tinha a função de',['censurar os meios de comunicação e promover a imagem do governo.','organizar as eleições diretas e fiscalizar os partidos políticos.','julgar causas trabalhistas.','administrar a siderurgia nacional.','comandar a FEB na Itália.'],'O DIP unia censura e propaganda oficial.'],
['A Consolidação das Leis do Trabalho (CLT), de 1943,',['reuniu a legislação trabalhista e beneficiou sobretudo trabalhadores urbanos.','foi criada na Primeira República.','estendeu de imediato todos os direitos aos trabalhadores rurais.','extinguiu os sindicatos.','instituiu o voto feminino.'],'A CLT consolidou direitos já dispersos. O campo e o trabalho doméstico ficaram à margem.']]);

aula('his-8',String.raw`
## Quem foi eleito pelo voto direto: cobrado em 2023
Esta tabela resolve um tipo inteiro de questão.

| Presidente | Como chegou |
|---|---|
| Castelo Branco, Costa e Silva, Médici, Geisel, Figueiredo | Eleição **indireta**, sob a ditadura |
| Tancredo Neves (1985) | **Indireta**, no Colégio Eleitoral; não tomou posse |
| José Sarney | **Vice** de Tancredo |
| **Fernando Collor** (1989) | **Direta**, a primeira desde 1960 |
| Itamar Franco | **Vice** de Collor |
| **FHC** (1994 e 1998) | Direta, duas vezes |
| **Lula** (2002 e 2006) | Direta, duas vezes |
| **Dilma** (2010 e 2014) | Direta, duas vezes |
| Michel Temer | **Vice** de Dilma |
| **Bolsonaro** (2018) | Direta |
| **Lula** (2022 e 2026) | Direta, terceiro e quarto mandatos |

**Ulysses Guimarães** presidiu a Constituinte, mas **nunca** foi presidente da República.

## 1964: o golpe
Contexto de Guerra Fria. As reformas de base de Jango assustaram empresários, Igreja conservadora e militares. Em 31 de março e 1º de abril, os militares tomaram o poder, com apoio civil e dos EUA.

## Atos Institucionais
- **AI-1:** cassações.
- **AI-2:** eleição indireta para presidente, **bipartidarismo** (ARENA e MDB).
- **AI-3:** eleição indireta para governador.
- **AI-5 (13/12/1968):** fecha o Congresso, suspende o **habeas corpus** em crimes políticos, amplia censura. Durou até 1978.

## Milagre econômico (1968–73)
PIB crescendo cerca de 10% ao ano, com crédito externo, obras (Transamazônica, Itaipu) e arrocho salarial. Concentrou renda e aumentou a **dívida externa**. A **crise do petróleo (1973)** encerrou a fase.

## Abertura
Geisel revoga o AI-5; Figueiredo sanciona a **Anistia (1979)**, que beneficiou perseguidos **e** agentes do Estado. Greves do ABC, novos partidos, **Diretas Já (1984)**: a emenda **Dante de Oliveira** não alcançou os votos.

## Nova República
- **1988:** Constituição Cidadã. SUS, voto do analfabeto, racismo como crime inafiançável.
- **1992:** impeachment de Collor, com os "caras-pintadas".
- **1994:** Plano Real controla a hiperinflação.
- **1997:** emenda da reeleição.
- **2013:** protestos de junho. **2014:** Lava Jato.
- **2016:** impeachment de Dilma, por pedaladas fiscais.
- **2020–22:** pandemia de Covid-19.
- **8 de janeiro de 2023:** invasão das sedes dos três Poderes.
- **2025:** o STF condena Bolsonaro por tentativa de golpe de Estado.
- **25 de outubro de 2026:** Lula é reeleito no segundo turno, com 51,79% dos votos válidos, contra Flávio Bolsonaro.

> Vice que assume **não** foi "eleito para o cargo de presidente". Sarney, Itamar e Temer são os três casos.
`,[
['Assumiram a Presidência da República na condição de vice, por morte ou afastamento do titular:',['José Sarney, Itamar Franco e Michel Temer.','José Sarney, Fernando Collor e Michel Temer.','Itamar Franco, FHC e Dilma Rousseff.','Tancredo Neves, Itamar Franco e Lula.','João Figueiredo, Itamar Franco e Bolsonaro.'],'Sarney no lugar de Tancredo, Itamar após o impeachment de Collor e Temer após o de Dilma.'],
['A emenda Dante de Oliveira, símbolo da campanha das Diretas Já, em 1984,',['não obteve os votos necessários na Câmara, e o presidente seguinte foi escolhido por via indireta.','foi aprovada e permitiu a eleição direta de Tancredo Neves em 1985.','instituiu a anistia ampla, geral e irrestrita aos presos políticos.','criou o AI-5 e fechou o Congresso Nacional.','convocou o plebiscito sobre o parlamentarismo.'],'Sem a emenda, o Colégio Eleitoral escolheu Tancredo Neves. A eleição direta só voltou em 1989.']]);

aula('his-9',String.raw`
## Salvador, capital da colônia
Escolhida pela posição no meio do litoral e pela Baía de Todos-os-Santos, boa para defesa e porto. Tinha **Cidade Alta** (administração, igrejas) e **Cidade Baixa** (comércio). Foi capital por **214 anos** e centro do comércio atlântico.

**Povos originários:** tupinambás no litoral; no sul, tupiniquins, pataxós; no interior, kiriris, tuxás e outros. Os **Pataxó** e **Tupinambá** ainda lutam por terras.

**Caramuru** (Diogo Álvares) e **Catarina Paraguaçu** simbolizam os primeiros contatos.

## A guerra de 1822 e 1823
**Por que a Bahia não aderiu logo?** Salvador tinha forte guarnição portuguesa e comerciantes lusos. O país já era independente no Rio, mas a cidade seguia ocupada.

**Etapas**
1. **Fevereiro de 1822:** Madeira de Melo é nomeado comandante das Armas. Conflitos de rua. Morre **Joana Angélica**, em 19 de fevereiro.
2. **25 de junho de 1822:** a Câmara de **Cachoeira** aclama D. Pedro. Uma canhoneira portuguesa atira na vila. Hoje, todo 25 de junho a sede do governo vai simbolicamente para lá.
3. Formam-se batalhões no Recôncavo: voluntários, libertos, indígenas, sertanejos, como os "**Encourados de Pedrão**".
4. **8 de novembro de 1822:** Batalha de **Pirajá**. Conta-se que o corneteiro **Luís Lopes** tocou "avançar" em vez de "recuar".
5. **Janeiro de 1823:** defesa de **Itaparica**, com destaque para **Maria Felipa** na memória popular.
6. O cerco por terra e a esquadra de **Lord Cochrane** no mar cortam o abastecimento.
7. **2 de julho de 1823:** os portugueses embarcam, e o Exército Libertador entra na cidade.

**Maria Quitéria** alistou-se como "soldado Medeiros", foi condecorada por D. Pedro I e é **patrona** do Quadro Complementar de Oficiais do Exército.

## Depois
- **1832:** Federação do Guanais, revolta federalista em Cachoeira e São Félix.
- **1858:** motim da "Carne sem Osso, Farinha sem Caroço", contra a carestia.
- **1912:** bombardeio de Salvador, na disputa política ligada a J. J. Seabra.
- Século XX: petróleo no **Lobato (1939)**, Refinaria de Mataripe (1950), Polo de **Camaçari (1978)**.

## A Polícia Militar da Bahia
Criada em **17 de fevereiro de 1825**, por decreto de D. Pedro I. Tropas baianas atuaram na **Guerra do Paraguai** e em **Canudos**.

> **7 de setembro** é a proclamação. **2 de julho** é a vitória militar na Bahia. A Constituição estadual dá grande peso à data baiana.
`,[
['A data de 2 de julho é celebrada na Bahia porque marca',['a entrada das tropas brasileiras em Salvador, com a saída dos portugueses, em 1823.','a fundação de Salvador, em 1549.','a derrota de Antônio Conselheiro no arraial de Canudos, pelo Exército, em 1897.','a abolição da escravidão na província.','a chegada da família real, em 1808.'],'Com o cerco por terra e mar, as tropas de Madeira de Melo deixaram a cidade.'],
['Nas lutas pela independência na Bahia, a vila de Cachoeira destacou-se por',['aclamar D. Pedro e articular a resistência do Recôncavo.','apoiar o general Madeira de Melo e abastecer suas tropas.','proclamar uma república muçulmana.','sediar o tribunal da Inconfidência.','receber a Corte portuguesa.'],'Em 25 de junho de 1822, a Câmara de Cachoeira rompeu com o comando português.']]);

aula('his-10',String.raw`
## Conjuração Baiana (1798)
**Causas:** alta de preços, racismo que barrava promoções, impostos, exemplos da **França** e do **Haiti**.

**Como foi:** em 12 de agosto, panfletos colados em Salvador defendiam uma "**República Bahiense**", igualdade entre brancos e negros, aumento do soldo e portos abertos. Membros da elite, ligados à loja Cavaleiros da Luz, recuaram. A repressão recaiu sobre os **pobres e negros**: quatro executados na Praça da Piedade, em 1799.

**Compare**

| | Inconfidência Mineira | Conjuração Baiana |
|---|---|---|
| Ano | 1789 | 1798 |
| Base | Elite | **Popular** |
| Escravidão | Dividida | **Contra** |
| Inspiração | EUA | França e Haiti |

## Revolta dos Malês (1835)
**Quem:** africanos **muçulmanos**, sobretudo **nagôs** (iorubás) e **hauçás**, escravizados e libertos. Muitos eram trabalhadores de ganho, que circulavam pela cidade.

**O nome** vem de *imale*, "muçulmano" em iorubá.

**Quando:** madrugada de 25 de janeiro, fim do **Ramadã**. **Período regencial.**

**Líderes citados:** Pacífico Licutan, Manuel Calafate, Ahuna, Luís Sanim.

**Como acabou:** uma denúncia antecipou o confronto. Foram derrotados em poucas horas, em **Água de Meninos**. Seguiram-se execuções, açoites e **deportação** para a África, além de leis mais duras contra africanos.

**Cuidados**
- A liderança era muçulmana, embora outros africanos tenham participado.
- **Não** teve apoio da Igreja, de irmandades católicas nem de profissionais liberais.
- Não ocorreu no Primeiro Reinado.

## Sabinada (1837–1838)
**Quem:** camadas médias: médicos, advogados, jornalistas, militares. Líder: o médico **Francisco Sabino**.

**Por quê:** centralização das Regências, crise, medo de **recrutamento** para lutar contra os farroupilhas.

**O que propunha:** separar a Bahia em **república até a maioridade** de D. Pedro II. Daí ser chamada de república **provisória**. Prometia liberdade só a escravizados **nascidos no Brasil** que lutassem por ela.

**Fim:** cerco de quatro meses, com apoio dos senhores do Recôncavo ao governo. Mais de mil mortos. Sabino foi degredado para dentro do Brasil (Goiás e Mato Grosso), **não** para a África.

## Canudos (1896–1897)
**Contexto:** seca, latifúndio, cobrança de impostos da República nova.

**Belo Monte**, às margens do rio **Vaza-Barris**, reuniu até cerca de 25 mil pessoas sob **Antônio Conselheiro**. Havia trabalho coletivo e refúgio para pobres e ex-escravizados.

**Por que foi atacada:** fazendeiros perdiam mão de obra, a Igreja perdia fiéis e a imprensa a pintou como **conspiração monarquista**.

**As expedições:** a 1ª e a 2ª foram repelidas; a 3ª, do coronel **Moreira César**, terminou com sua morte; a 4ª destruiu o arraial em **5 de outubro de 1897**.

> Uma palavra por revolta: **Búzios** = igualdade. **Malês** = islã. **Sabinada** = provisória. **Canudos** = sertão.
`,[
['Sobre a Revolta dos Malês, é correto afirmar que',['foi liderada por africanos muçulmanos e ocorreu durante o período regencial.','foi organizada pela Igreja Católica.','ocorreu no Primeiro Reinado, com vitória dos revoltosos.','teve como líder o médico Francisco Sabino.','defendia a volta de D. Pedro I.'],'O levante ocorreu em Salvador, em janeiro de 1835, na Regência.'],
['Diferentemente da Inconfidência Mineira, a Conjuração Baiana de 1798 caracterizou-se',['pela forte participação popular e pela defesa da igualdade racial.','pela liderança de grandes proprietários de minas endividados.','pela ausência de punições.','pela defesa da monarquia absoluta.','por ter ocorrido após a independência.'],'Alfaiates, soldados e negros livres deram ao movimento caráter popular e antiescravista.']]);

;
aula('geo-0',String.raw`
## O processo manda na definição
A banca descreve e pede o nome. Olhe para o que **predomina**:
- Recebe mais sedimento do que perde, área baixa e plana: **planície**.
- Perde mais do que recebe, superfície irregular, altitudes médias ou altas: **planalto**. É a forma **mais comum no Brasil**.
- Área rebaixada entre planaltos, também em erosão: **depressão**.

Planalto não é sinônimo de "lugar plano". Tem serras, chapadas e escarpas.

## Formas dentro dos planaltos

| Forma | Como é | Exemplo |
|---|---|---|
| Serra | Morros em sequência, encostas íngremes | Serra do Mar |
| Chapada | Topo plano, bordas em paredão | **Chapada Diamantina** |
| Tabuleiro | Topo plano, baixa altitude, perto do litoral | Tabuleiros costeiros do sul da Bahia |
| Cuesta | Um lado íngreme, outro suave | Botucatu (SP) |
| Inselberg | Morro isolado na área seca | Sertão baiano e cearense |
| Escarpa | Degrau que separa níveis | Falha de Salvador |

A **Falha de Salvador** separa a Cidade Alta da Cidade Baixa. O Elevador Lacerda vence esse desnível.

## Estrutura geológica
O Brasil tem dois grandes conjuntos:
- **Escudos cristalinos** (cerca de 36%): rochas antigas; minérios metálicos como ferro, ouro e manganês.
- **Bacias sedimentares** (cerca de 64%): camadas de sedimento; **petróleo**, carvão, gás, água subterrânea.

**Não há** dobramentos modernos como os Andes, porque o país está longe da borda da placa. Isso não significa ausência total de tremores: há sismos fracos, inclusive no **Recôncavo baiano**.

## Planícies brasileiras
Amazônica (ao longo dos rios), **Pantanal**, litorânea, do Araguaia. Na classificação de Ross, a planície amazônica é uma faixa estreita, e boa parte da região é depressão.

## Intemperismo e erosão
- **Intemperismo:** a rocha se desmancha no lugar. **Físico**, em área seca, por variação de temperatura. **Químico**, em área úmida, pela água.
- **Erosão:** o material é **transportado**.
- **Sedimentação:** é **depositado**.

Sequência: intemperismo → erosão → sedimentação.

> **Planície ganha, planalto perde.** Quem decora só a altitude erra a questão.
`,[
['Área de baixa altitude, relativamente plana, em que a deposição de materiais supera o desgaste. A descrição corresponde a',['planície.','planalto.','chapada.','serra.','depressão.'],'O processo dominante é a sedimentação, traço da planície.'],
['No relevo brasileiro, a ausência de cadeias montanhosas recentes explica-se',['pela posição do território no interior da Placa Sul-Americana.','pela proximidade com a Cordilheira dos Andes.','pela falta de chuvas.','pela presença de vulcões ativos.','pela predominância de planícies.'],'Dobramentos modernos se formam nas bordas de placas que se chocam.']]);

aula('geo-1',String.raw`
## Como o Brasil se tornou urbano
Até 1950, a maioria vivia no campo. Em trinta anos, inverteu. Dois motores:
- **Expulsão do campo:** mecanização, concentração de terras, seca, falta de direitos.
- **Atração da cidade:** indústria, serviços, escola, saúde.

Foi uma urbanização **rápida e desigual**. A cidade recebeu gente mais depressa do que ofereceu moradia e transporte.

## Rede urbana

| Nível (IBGE) | Exemplo |
|---|---|
| Grande metrópole nacional | São Paulo |
| Metrópole nacional | Rio de Janeiro, Brasília |
| Metrópole | **Salvador**, Recife, Fortaleza |
| Capital regional | **Feira de Santana**, Vitória da Conquista |

- **Metrópole:** cidade que influencia muitas outras.
- **Região metropolitana:** conjunto de municípios criado por lei estadual.
- **Megalópole:** encontro de metrópoles, como o eixo Rio–São Paulo.
- **Cidade global:** comanda fluxos financeiros mundiais.
- **Megacidade:** mais de 10 milhões de habitantes. É só tamanho.

## Cidades com mais de 1 milhão
O Censo de 2022 registrou **15** municípios com mais de um milhão de habitantes. Eles concentram cerca de **um quinto** da população, e não a metade. Reúnem empregos, universidades, serviços e poder: neles se **concentra o dinamismo econômico**. Estão em **todas** as regiões, não só no Sul e no Sudeste.

Hoje, crescem mais as **cidades médias** e as bordas das regiões metropolitanas do que o centro das metrópoles. **Salvador perdeu população** entre 2010 e 2022.

## Transição demográfica
1. Nascem muitos, morrem muitos: crescimento baixo.
2. Mortes caem primeiro: **explosão**.
3. Nascimentos caem: crescimento desacelera.
4. Poucos nascem, poucos morrem: **envelhecimento**.

O Brasil está entre as fases 3 e 4. A taxa de fecundidade, cerca de **1,55 filho por mulher** no Censo 2022, está abaixo da reposição (2,1).

**Crescimento vegetativo** = natalidade − mortalidade. Ele **vem caindo**; não explica sozinho o crescimento das cidades.

## Indicadores
- **Densidade:** habitantes por km². País **populoso** tem muita gente; **povoado** tem muita gente por km². O Brasil é populoso e **pouco povoado** (cerca de 24 hab./km²).
- **IDH:** renda, educação, longevidade.
- **Gini:** desigualdade, de 0 a 1. Quanto maior, pior.
- **PEA:** pessoas trabalhando ou procurando trabalho.

## Migrações
Nordeste para o Sudeste (1950–80); Sul e Nordeste para Centro-Oeste e Norte; hoje, migração de **retorno** ao Nordeste e entre cidades médias. **Transumância:** migração sazonal.

> Alternativa que diz "**mais da metade** da população vive nas maiores metrópoles" é falsa.
`,[
['Sobre a dinâmica demográfica brasileira recente, é correto afirmar que',['a taxa de fecundidade está abaixo do nível de reposição.','a população jovem cresce mais que a idosa.','o crescimento vegetativo está em aceleração.','a maioria da população vive no campo.','o país é um dos mais povoados do mundo, em habitantes por km².'],'O Censo 2022 indicou cerca de 1,55 filho por mulher, abaixo de 2,1.'],
['O processo pelo qual duas cidades vizinhas crescem até suas áreas urbanas se encontrarem chama-se',['conurbação.','gentrificação.','transumância.','desconcentração industrial.','êxodo rural.'],'É a junção física das manchas urbanas, comum em regiões metropolitanas.']]);

aula('geo-2',String.raw`
## A pergunta que mais engana
"Qual a fonte de energia **mais usada** no Brasil?" Muita gente responde hidrelétrica. Depende da palavra:
- Matriz **energética** (tudo, inclusive carros, caminhões, aviões e indústria): **petróleo e seus derivados**, com cerca de um terço do total.
- Matriz **elétrica** (só a tomada): **hidrelétrica**, com pouco mais da metade.

Na matriz energética, depois do petróleo vem a **cana-de-açúcar** (etanol e bagaço), seguida de hidráulica e gás natural. A prova de 2023 perguntou exatamente isso.

## Renovável não é o mesmo que limpa

| Tipo | Fontes |
|---|---|
| Renováveis | Hidráulica, eólica, solar, biomassa, marés, geotérmica |
| Não renováveis | Petróleo, gás natural, carvão mineral, xisto, **nuclear** |

A **nuclear** não emite CO₂ na geração, mas usa urânio, que acaba. A **biomassa** é renovável, mas emite na queima; o replantio reabsorve parte.

## Fonte por fonte
**Petróleo.** Bacias de **Santos** e **Campos**; o **pré-sal** responde pela maior parte da produção. O primeiro poço comercial foi em **Candeias (BA), 1941**; o petróleo apareceu no **Lobato**, em Salvador, em 1939.

**Gás natural.** Menos poluente que carvão e óleo. Move termelétricas que ligam quando falta chuva.

**Carvão mineral.** Sul do país, de baixa qualidade; o de siderurgia é importado.

**Hidrelétrica.** Usinas: Itaipu, Belo Monte, Tucuruí, **complexo de Paulo Afonso**, **Sobradinho**. Usina a **fio d'água** (Belo Monte) alaga menos e guarda menos água.

**Eólica.** O Nordeste concentra a geração pelos **ventos constantes**. A **Bahia** disputa a liderança com o Rio Grande do Norte.

**Solar.** A que mais cresce, com painéis em telhados e grandes parques. O semiárido tem muita insolação.

**Nuclear.** Angra 1 e 2 (RJ). Urânio em **Caetité (BA)**.

**Hidrogênio verde.** Produzido com eletricidade renovável; há projetos em **Camaçari**.

## Problemas atuais
- **Bandeiras tarifárias:** verde, amarela e vermelha. A conta sobe quando se usam termelétricas.
- **Curtailment:** corte da geração eólica e solar quando falta linha para escoar ou sobra energia.
- **Transição energética:** trocar fósseis por fontes de baixo carbono.

> Leia a palavra: **energética** = petróleo. **Elétrica** = água.
`,[
['Na matriz energética brasileira, considerados todos os usos, a fonte de maior participação é',['petróleo e derivados.','energia hidráulica.','energia eólica.','carvão mineral.','energia nuclear.'],'Transportes e indústria fazem do petróleo a maior fonte. A hidráulica lidera a matriz elétrica.'],
['Os parques eólicos se concentram no Nordeste principalmente por causa',['da constância e da velocidade dos ventos.','da grande quantidade de rios.','das reservas de carvão.','da ausência de linhas de transmissão.','da baixa insolação.'],'Os ventos regulares do litoral e do interior nordestino garantem bom aproveitamento.']]);

aula('geo-3',String.raw`
## Os biomas e o que ameaça cada um

| Bioma | Marcas | Principal pressão |
|---|---|---|
| **Amazônia** | Floresta úmida, maior biodiversidade | Pecuária, soja, garimpo, madeira, grilagem |
| **Cerrado** | Savana, árvores tortas, nascentes de grandes rios | **Soja, milho, algodão, pecuária**; mais da metade já alterada |
| **Mata Atlântica** | Floresta úmida do litoral | Urbanização e agricultura; resta pouco mais de 12% de mata madura |
| **Caatinga** | Seca, plantas com espinho, perdem folhas | Lenha, pecuária extensiva, **desertificação** |
| **Pantanal** | Planície que alaga e seca | **Fogo**, pesca e caça predatória, tráfico de animais, poluição que vem do planalto |
| **Pampa** | Campos do Sul | Soja, silvicultura, arenização |

A FCC descreve dois biomas pelos problemas e pede os nomes. **Grãos e metade já devastada: Cerrado. Área alagada, pesca e tráfico de animais: Pantanal.**

**Mata Atlântica** e **Cerrado** são **hotspots**: muita espécie única sob grande ameaça.

## Por que desmatar o Cerrado afeta a água
As raízes profundas levam a chuva ao subsolo. Ali nascem afluentes do **São Francisco**, Tocantins e Paraná e se recarregam aquíferos, como o **Urucuia**, no oeste baiano. Menos cerrado, menos água no rio.

## Problemas urbanos
- **Lixo:** lixão (a céu aberto, sem proteção), aterro controlado (só cobre), **aterro sanitário** (impermeabilizado, trata chorume e gás). A Política Nacional de Resíduos Sólidos (2010) mandou acabar com os lixões.
- **Enchentes:** solo impermeável, ocupação de várzeas, lixo nos bueiros.
- **Deslizamentos:** encosta sem vegetação e chuva forte. Comuns em **Salvador**.
- **Ilha de calor** e **inversão térmica**.

## Problemas do solo e da água
**Lixiviação:** a água leva nutrientes. **Salinização:** irrigação mal feita em área seca deixa sal no solo, como em perímetros do vale do São Francisco. **Assoreamento:** o rio fica raso. **Poluição por agrotóxicos e mercúrio.**

## Na Bahia
- **2019:** manchas de **óleo** no litoral nordestino.
- **2021–22:** enchentes graves no sul do estado.
- Região de **Abaré, Macururé e Rodelas**: aridez crescente.

## Leis e conferências
- **CF, art. 225:** meio ambiente equilibrado é direito de todos, inclusive das **futuras gerações**.
- **Código Florestal (2012):** reserva legal, APP, Cadastro Ambiental Rural.
- **Rio-92:** Agenda 21, convenções do clima e da biodiversidade.
- **Desenvolvimento sustentável:** atender o presente sem comprometer o futuro.

> **Efeito estufa** aquece. **Buraco na camada de ozônio** deixa passar raios ultravioleta. São problemas diferentes.
`,[
['Savana brasileira, berço de nascentes de grandes bacias, pressionada pela expansão de soja e algodão. Trata-se',['do Cerrado.','da Caatinga.','do Pantanal.','do Pampa.','da Mata Atlântica.'],'O Cerrado é o principal alvo da fronteira agrícola e abriga nascentes de vários rios.'],
['O aterro sanitário distingue-se do lixão porque',['impermeabiliza o solo e trata chorume e gases.','queima os resíduos a céu aberto.','recebe apenas lixo hospitalar.','despeja os resíduos em rios.','não exige licenciamento.'],'O lixão não tem proteção alguma do solo ou da água.']]);

aula('geo-4',String.raw`
## Os climas do Brasil pela descrição
A questão dá os números, e você dá o nome. Decore a **marca** de cada um:

| Clima | Chuva | Temperatura | Onde |
|---|---|---|---|
| **Equatorial** | Muita, o ano todo; seca curta ou nenhuma | Alta, pouca variação | Amazônia |
| **Tropical** | **Verão chuvoso, inverno seco** | Média acima de 18 °C | Brasil central, oeste baiano |
| **Tropical litorâneo** | Bem distribuída, mais forte no outono e inverno no Nordeste | Alta | Costa, **Salvador** |
| **Tropical de altitude** | Verão chuvoso | Mais amena, geada possível | Serras do Sudeste |
| **Semiárido** | **Pouca e irregular**, menos de 800 mm | Alta; muita **evaporação**, pouca nuvem | Sertão |
| **Subtropical** | Bem distribuída, sem estação seca | Inverno frio, grande amplitude | Sul |

## Por que o sertão é seco
Não é falta total de chuva: é **irregularidade** com **evaporação** alta. Contribuem:
- massas de ar que chegam sem umidade;
- **Planalto da Borborema** e outras serras, que retêm parte da umidade no litoral;
- **El Niño**, que agrava a seca;
- posição da **Zona de Convergência Intertropical**.

**Seca** é fenômeno natural. **Fome e falta d'água** têm causa política: concentração de terra e água, a "**indústria da seca**".

## Brisa: caiu em 2023
A **terra** aquece e esfria **mais rápido** que a **água**.
- **Dia:** terra mais quente, ar sobe, pressão baixa. O vento vem **do mar para a terra**: brisa **marítima**.
- **Noite:** terra esfria antes, o mar fica mais quente. O vento vai **da terra para o mar**: brisa **terrestre**.

A causa é a **diferença de temperatura** entre as superfícies. As **monções**, na Ásia, seguem a mesma lógica, em escala de estações.

## Massas de ar

| Massa | Origem | Efeito |
|---|---|---|
| mEc | Amazônia | Quente e **úmida**, apesar de continental |
| mEa | Atlântico norte | Quente e úmida, litoral norte |
| mTa | Atlântico sul | Quente e úmida, chuva no litoral |
| mTc | Chaco | Quente e **seca** |
| mPa | Sul do Atlântico | **Fria** e úmida; friagem, geada, chuva no litoral do Nordeste |

**Rios voadores:** umidade da Amazônia levada ao Centro-Sul. Desmatar lá reduz chuva aqui.

## Mudanças climáticas
Gases: **CO₂** (combustível fóssil, desmatamento), **metano** (gado, arroz, lixo), óxido nitroso (fertilizante).
- **Protocolo de Kyoto (1997):** metas só para países ricos.
- **Acordo de Paris (2015):** metas de **todos**, definidas por cada país (NDC).
- **COP30, Belém, novembro de 2025.** **COP31, Antália (Turquia), novembro de 2026**, terminou **sem a decisão política final**, travada por divergências sobre combustíveis fósseis e financiamento.

> **T**empo muda no dia. **C**lima se mede em décadas. "Hoje o clima está frio" está errado: é o **tempo**.
`,[
['Durante a noite, no litoral, a brisa costuma soprar da terra para o mar porque',['a terra perde calor mais rapidamente que a água.','a água perde calor mais rapidamente que a terra.','as marés empurram o ar.','a rotação da Terra cessa à noite.','as ondas aquecem a areia.'],'À noite o ar sobre o mar fica mais quente e sobe; o ar da terra ocupa o lugar.'],
['Clima com verões chuvosos e invernos secos, com médias térmicas elevadas, é o',['tropical.','subtropical.','semiárido.','equatorial.','temperado.'],'A alternância entre estação chuvosa e seca define o tropical típico.']]);

aula('geo-5',String.raw`
## Rios da Bahia: caiu em 2023 com mapa
A questão descreveu dois rios e pediu que fossem localizados. Aprenda **nascente, percurso e foz**.

| Rio | Nascente | Foz | Para reconhecer |
|---|---|---|---|
| **Paraguaçu** | Chapada Diamantina (Barra da Estiva) | Baía de Todos-os-Santos | **Maior rio inteiramente baiano**; barragem **Pedra do Cavalo**, que abastece Salvador e Feira; passa por Cachoeira |
| **de Contas** | Serra da Tromba (Piatã) | **Itacaré** | Corta o sul; Jequié, Costa do Cacau |
| **Itapicuru** | Norte da Chapada | Conde, litoral norte | Semiárido; rio mais ao norte dos três |
| **Jequitinhonha** | Serro (MG) | Belmonte | Vem de Minas |
| **Pardo** | Minas Gerais | Canavieiras | Vizinho do Jequitinhonha |
| **São Francisco** | Serra da Canastra (MG) | Divisa AL/SE | Atravessa o oeste e o norte; Sobradinho |
| **Vaza-Barris** | Uauá | Sergipe | **Canudos** |

**De norte para sul, no litoral:** Itapicuru → Paraguaçu → de Contas → Pardo → Jequitinhonha.

**Rio São Francisco.** O "rio da integração nacional". Afluentes baianos: Grande, Corrente, Paramirim, Verde. A **transposição** leva água a PE, PB, CE e RN.

## Oeste da Bahia: outro favorito
Desde os anos 1980, a soja, o algodão e o milho ocuparam o Cerrado baiano. O que permitiu: **relevo plano**, água, **correção do solo**, tecnologia da Embrapa, terras baratas e migrantes do Sul. É a **expansão da fronteira agrícola**, parte do **Matopiba**.

Cidades: **Barreiras, Luís Eduardo Magalhães, São Desidério, Formosa do Rio Preto**. A Bahia é o **2º maior produtor de algodão** do país.

**Conflitos:** grilagem, disputa por água, pressão sobre comunidades de **fecho de pasto**.

## Outras regiões econômicas
- **Vale do São Francisco (Juazeiro):** manga, uva e vinho por irrigação, com exportação por Petrolina.
- **Sul:** cacau pelo sistema **cabruca**, à sombra da mata. A **vassoura-de-bruxa** arrasou a produção a partir de 1989. Hoje há chocolate fino.
- **Extremo sul:** eucalipto e celulose, Costa do Descobrimento.
- **Recôncavo:** fumo, mandioca, petróleo.
- **Sudoeste:** café em **Vitória da Conquista** e Barra do Choça; magnesita em Brumado.
- **RMS:** Polo de Camaçari, onde a **BYD** instalou fábrica de carros elétricos no lugar da Ford; porto de **Aratu**; refinaria de Mataripe.
- **Mineração:** ouro (Jacobina), cobre (Jaguarari), níquel (Itagibá), vanádio (Maracás), urânio (Caetité), ferro (Caetité).

**Infraestrutura em pauta:** **Fiol**, ferrovia de Integração Oeste-Leste, e **Porto Sul**, em Ilhéus.

## População
- Censo 2022: **14,1 milhões**. Pardos 57,3%, pretos 22,4%: cerca de **80% negra**.
- Maior número de **quilombolas** do país (cerca de 397 mil) e a segunda maior população **indígena**.
- Maiores cidades: Salvador (2,4 milhões), **Feira de Santana**, Vitória da Conquista, Camaçari, Juazeiro.

**27 Territórios de Identidade** orientam o planejamento estadual.

> **Paraguaçu** termina na **Baía de Todos-os-Santos**. **Contas** termina em **Itacaré**. Se a descrição fala em abastecer Salvador, é o Paraguaçu.
`,[
['Rio de curso inteiramente baiano, que nasce na Chapada Diamantina, passa por Cachoeira e deságua na Baía de Todos-os-Santos. Trata-se do rio',['Paraguaçu.','de Contas.','Itapicuru.','Jequitinhonha.','São Francisco.'],'A barragem de Pedra do Cavalo, nesse rio, abastece Salvador e Feira de Santana.'],
['O crescimento da área agrícola do oeste baiano nas últimas décadas está ligado',['ao avanço da produção de grãos e algodão sobre o Cerrado.','à recuperação das lavouras de cacau.','à expansão da cana no Recôncavo.','à pesca industrial.','à vitivinicultura irrigada no litoral.'],'É a fronteira agrícola do Matopiba, com destaque para Barreiras e Luís Eduardo Magalhães.'],
['O rio de Contas deságua no oceano Atlântico na cidade de',['Itacaré.','Belmonte.','Salvador.','Canavieiras.','Conde.'],'Ele nasce na Chapada Diamantina e corta o sul do estado até Itacaré.']]);

aula('atu-0',String.raw`
## Atenção ao que a prova realmente pergunta
O edital fala em globalização, cultura e tecnologia. Em 2023, porém, várias das 8 questões foram sobre **notícias dos meses anteriores**: prêmio musical, compra de rede social, polêmica da Copa, festival em Salvador, refugiados. **Conceito sozinho não basta.** Reserve 10 minutos por dia para notícias e estude o tema "Fatos recentes".

## As fases da globalização
1. **Grandes navegações** (séc. XV–XVI): o comércio liga continentes.
2. **Revoluções industriais** (séc. XVIII–XIX): imperialismo, busca de matéria-prima.
3. **Pós-1945:** ONU, FMI, Banco Mundial, multinacionais.
4. **Pós-1989:** fim da Guerra Fria, internet, capital financeiro.

Desde a pandemia, fala-se em **desglobalização** ou reorganização: países trazem fábricas para perto (*nearshoring*) e aumentam tarifas.

## Tudo circula, inclusive doença
O avião leva uma pessoa a qualquer continente em um dia. Por isso, epidemias se espalham rápido: **Covid-19** (pandemia declarada em março de 2020) e **mpox** (emergência em 2022 e 2024). A causa cobrada é a **mobilidade** global, não a "falta de medicina" nem o tamanho da população. Em maio de 2025, a OMS aprovou o **Acordo de Pandemias**.

## Comércio do Brasil
- **Principais parceiros:** **China**, em primeiro desde 2009, **Estados Unidos** e **Argentina**; em bloco, a **União Europeia**.
- **Vendemos:** soja, petróleo, minério de ferro, carne, café, açúcar, celulose.
- **Compramos:** fertilizantes, máquinas, eletrônicos, combustíveis, remédios.
- Exportar **commodity** e importar tecnologia mostra a posição do país na divisão internacional do trabalho.

## Blocos e grupos

| Sigla | O que é |
|---|---|
| **Mercosul** | União aduaneira: Argentina, Brasil, Paraguai, Uruguai e, desde 2024, **Bolívia**; Venezuela suspensa |
| **União Europeia** | 27 países; mercado comum e, em 21 deles, o **euro** |
| **USMCA** | EUA, México e Canadá |
| **BRICS** | Grupo político: Brasil, Rússia, Índia, China, África do Sul e, desde 2024–25, Egito, Etiópia, Irã, Emirados e Indonésia |
| **G20** | Maiores economias; o Brasil presidiu em 2024 |
| **OTAN** | Aliança **militar** |

**Etapas de integração:** zona de livre comércio → união aduaneira (tarifa externa comum) → mercado comum (circulam pessoas e capital) → união econômica e monetária.

**Acordo Mercosul–União Europeia:** a parte comercial passou a ser aplicada **provisoriamente em 1º de maio de 2026**, com redução gradual de tarifas. A aprovação final europeia ainda dependia do Parlamento e da análise do Tribunal de Justiça do bloco.

## Refugiado não é o mesmo que migrante

| Termo | Quem é |
|---|---|
| **Refugiado** | Sai por **perseguição**, guerra ou violação grave de direitos |
| **Migrante** | Muda por trabalho, estudo, família |
| **Deslocado interno** | Fugiu, mas **não cruzou** a fronteira |
| **Asilado** | Perseguição **política**; decisão do Estado |

- No fim de 2025 havia cerca de **118 milhões** de deslocados à força e **41,6 milhões** de refugiados, segundo o ACNUR.
- A maioria vive em **países vizinhos**, de renda baixa ou média, e não na Europa ou nos EUA.
- Origens principais: Venezuela, Síria, Afeganistão, Ucrânia, Sudão.
- **Brasil:** cerca de **165 mil** refugiados reconhecidos. **Venezuelanos** entram por **Roraima** (Operação Acolhida). O país criou visto humanitário para **afegãos** e **haitianos**.
- Regras europeias mais duras desviam parte do fluxo para países do **Sul**.

> Se a alternativa diz que os fluxos migratórios **diminuíram muito** ou que os países ricos recebem **a maioria** dos refugiados, desconfie.
`,[
['Considera-se refugiada a pessoa que',['deixa seu país por fundado temor de perseguição ou grave violação de direitos.','muda de país em busca de emprego e de melhores salários para a família.','viaja a estudo por tempo determinado.','retorna ao país de origem por vontade própria.','trabalha para empresa multinacional no exterior.'],'O refúgio protege quem foge de perseguição, conflito ou violação generalizada de direitos.'],
['Entre os principais parceiros comerciais do Brasil estão',['China, Estados Unidos e Argentina.','Rússia, Cuba e Bolívia.','Austrália, Noruega e Egito.','Nigéria, Canadá e Peru.','Japão, Haiti e Portugal.'],'A China lidera desde 2009. Estados Unidos e Argentina seguem entre os maiores.'],
['A rápida difusão mundial de novas doenças nas últimas décadas relaciona-se principalmente',['à intensa circulação de pessoas e mercadorias.','ao isolamento comercial entre os países mais ricos.','à redução do transporte aéreo.','ao fim das vacinas.','à imunidade dos países ricos.'],'A globalização encurta distâncias e acelera também a transmissão.']]);

aula('atu-1',String.raw`
## Cultura cobrada como notícia
Em 2023 caíram o **Grammy Latino de Liniker**, primeira artista trans a vencer o prêmio, e o **Afropunk Bahia**, festival de cultura negra em Salvador. Repare no padrão: **representatividade** e **Bahia**. Acompanhe prêmios, festivais e datas nesses dois temas.

## Representatividade
É a presença de grupos antes excluídos em espaços de poder, arte e mídia. Conceitos ligados:
- **Lugar de fala:** reconhecer a partir de que posição social cada um fala.
- **Protagonismo:** contar a própria história.
- **Apropriação cultural:** uso de símbolos de um grupo sem reconhecimento.
- **Colorismo:** discriminação maior contra tons de pele mais escuros.
- **Interseccionalidade:** opressões que se somam, como raça, gênero e classe. Uma **mulher negra** vive as duas.

**Orientação sexual** é por quem se sente atração. **Identidade de gênero** é como a pessoa se reconhece. **Trans** é quem não se identifica com o gênero atribuído ao nascer; **cis**, quem se identifica.

## Patrimônio: material e imaterial

| Tipo | Exemplos na Bahia |
|---|---|
| **Material** | **Centro Histórico de Salvador** (Patrimônio Mundial da Unesco, 1985), Costa do Descobrimento, Cachoeira |
| **Imaterial** | Samba de roda do Recôncavo e **roda de capoeira** (Unesco), ofício das baianas de acarajé, Festa do Bonfim, Bembé do Mercado |

**Tombamento** protege bem material. **Registro** protege bem imaterial. Órgãos: **Iphan** (federal) e **Ipac** (Bahia).

## Cultura negra na Bahia
- **Ilê Aiyê (1974):** primeiro bloco afro do Brasil. **Olodum (1979)**, **Filhos de Gandhy (1949)**.
- **Terreiro da Casa Branca:** primeiro terreiro tombado no país. **Mãe Menininha do Gantois**, **Mãe Stella de Oxóssi**.
- **Afropunk Brasil:** edição de 2026 nos dias 7 e 8 de novembro, no Parque de Exposições de Salvador.
- **Novembro Negro** e o **20 de novembro**, feriado **nacional** desde a Lei 14.759/2023.

## Povos e comunidades tradicionais
Indígenas, quilombolas, ribeirinhos, ciganos, pescadores, povos de terreiro, fundo e fecho de pasto. O Brasil tem 391 etnias e 295 línguas indígenas, segundo o Censo 2022.

**Marco temporal:** tese de que só valeriam terras ocupadas em 5/10/1988. O STF a rejeitou em 2023; o Congresso aprovou lei em sentido contrário, e a disputa prosseguiu.

## Intolerância religiosa
Religiões de matriz africana são as mais atacadas. Impedir culto ou invadir terreiro é **crime** (Lei 7.716, art. 20, § 2º-B). **21 de janeiro** é o Dia Nacional de Combate à Intolerância Religiosa, em memória da baiana **Mãe Gilda**.

> **Tolerar** é aguentar. **Respeitar** é reconhecer o direito do outro. A lei protege o respeito.
`,[
['O registro como patrimônio cultural imaterial aplica-se a bens como',['saberes, celebrações e formas de expressão.','prédios, monumentos e conjuntos urbanos.','obras de arte em museus.','sítios arqueológicos.','moedas e documentos antigos.'],'Bens imateriais são práticas vivas, como a roda de capoeira e o ofício das baianas.'],
['O conceito de interseccionalidade refere-se',['à combinação de formas de discriminação que atingem a mesma pessoa.','à mistura de ritmos musicais.','à fusão das áreas urbanas de duas ou mais cidades vizinhas.','ao cruzamento de dados em redes sociais.','à política de fronteiras abertas.'],'Raça, gênero e classe podem atuar juntos, como no caso de mulheres negras.'],
['Fundado em Salvador em 1974, é considerado o primeiro bloco afro do Brasil:',['Ilê Aiyê.','Olodum.','Filhos de Gandhy.','Timbalada.','Ara Ketu.'],'O Ilê Aiyê nasceu no Curuzu, na Liberdade. Os Filhos de Gandhy são um afoxé, de 1949.']]);

aula('atu-2',String.raw`
## Tecnologia cobrada como comportamento
A prova não pede termo técnico. Pede **efeito social**. Em 2023 caíram o "**telefone burro**" e a **compra do Twitter por Elon Musk**, seguida de demissões em massa.

**Telefone burro** (*dumbphone*): aparelho simples, parecido com os do fim dos anos 1990, que liga, manda SMS e tem poucos recursos. Jovens o adotam para fugir do excesso de telas. Ele **não** serve só para ligação.

## Grandes empresas

| Empresa | Dona de |
|---|---|
| **Alphabet** | Google, YouTube, Android |
| **Meta** | Facebook, Instagram, **WhatsApp** |
| **X** | O antigo Twitter, comprado por Elon Musk em outubro de 2022 |
| **ByteDance** | TikTok (chinesa) |
| **OpenAI** | ChatGPT |
| **Nvidia** | Chips usados em inteligência artificial |

São chamadas de **big techs**. O debate gira em torno de monopólio, dados pessoais e responsabilidade pelo que circula.

## Responsabilidade das plataformas
O **Marco Civil** (art. 19) dizia que a rede só respondia pelo conteúdo do usuário se descumprisse **ordem judicial**. Em **junho de 2025**, o **STF** considerou a regra parcialmente inconstitucional e ampliou a responsabilidade, inclusive após **notificação**, em casos de crime e ato ilícito. Para crimes contra a honra, a regra da ordem judicial foi mantida.

Em 2024, o **X** ficou suspenso no Brasil por mais de um mês por não indicar representante legal.

## Inteligência artificial
- **IA generativa** cria texto, imagem, som e vídeo a partir de dados.
- **Alucinação:** a IA afirma com segurança algo falso.
- **Viés algorítmico:** repete preconceitos dos dados. No reconhecimento facial, erra mais com **pessoas negras**.
- **Riscos:** deepfake em eleição e em golpes, desemprego, direito autoral, consumo de água e energia.
- **Marco legal da IA (PL 2.338/2023):** aprovado no Senado em 2024. Na Câmara, a votação foi **adiada para 2027**. Até dezembro de 2026, **não era lei**.

## Crianças, escola e telas
- **Lei 15.100/2025:** proíbe o uso de celular por estudantes na educação básica durante aula, recreio e intervalos, com exceções pedagógicas, de saúde e acessibilidade.
- **ECA Digital (Lei 15.211/2025):** verificação de idade, supervisão dos pais, limites a conteúdo e publicidade.
- **Cyberbullying** é crime desde a Lei 14.811/2024.

## Crimes digitais e golpes
- **Lei Carolina Dieckmann (12.737/2012):** invasão de dispositivo.
- **Phishing**, falso boleto, clonagem de WhatsApp, falsa central.
- **Pix:** criado pelo Banco Central em 2020; o **MED** é o mecanismo para tentar recuperar valor de fraude.

## Inclusão digital
Quase 9 em cada 10 brasileiros usam internet, mas muitos só pelo **celular** e com pacote limitado. A exclusão pesa mais sobre **idosos, pobres e zona rural**. **5G:** alta velocidade e baixa demora, base para internet das coisas.

> Cuidado com o tempo verbal da questão. "O projeto **prevê**" não é "a lei **determina**".
`,[
['A expressão "bolha de filtro", usada no debate sobre redes sociais, designa',['a tendência de o usuário receber só conteúdos parecidos com suas preferências.','a proteção contra vírus de computador.','o bloqueio de sites considerados perigosos, feito pelo provedor de acesso.','a compressão de imagens para envio.','a rede interna de uma empresa.'],'O algoritmo seleciona o que confirma interesses anteriores e reduz o contato com ideias diferentes.'],
['Assinale o risco diretamente associado ao uso de "deepfakes".',['Divulgação de vídeos falsos com aparência real.','Queda da velocidade da internet.','Perda do sinal de GPS.','Aumento do preço de celulares.','Fim das redes sociais.'],'Deepfake usa IA para simular rosto e voz, o que favorece golpes e desinformação.'],
['A rede social Twitter, comprada em 2022 por Elon Musk, passou a chamar-se',['X.','Meta.','Threads.','Bluesky.','Alphabet.'],'O nome mudou em julho de 2023.']]);

novoTema('atu',{t:'Fatos recentes: Bahia, Brasil e mundo',r:String.raw`
**Por que este tema existe:** em 2023, cinco das oito questões de Atualidades dependiam de notícia dos meses anteriores à prova.

| Quando | Fato |
|---|---|
| Mar/2025 | *Ainda Estou Aqui* ganha o Oscar de filme internacional, o primeiro do Brasil |
| Mai/2025 | **Leão XIV**, nascido nos EUA, é eleito papa |
| Nov/2025 | **COP30** em **Belém** |
| Jan/2026 | EUA atacam a **Venezuela** e capturam Nicolás Maduro |
| Fev/2026 | EUA e Israel entram em guerra com o **Irã**; crise no **Estreito de Ormuz** |
| Mai/2026 | Acordo **Mercosul–União Europeia** passa a ser aplicado provisoriamente |
| Jul/2026 | **Espanha** vence a Copa do Mundo, 1 a 0 na Argentina |
| Out/2026 | **Navi Pillay** recebe o Nobel da Paz; **Lula** é reeleito |
| Nov/2026 | **COP31** em Antália termina sem decisão política final |

**Bahia:** Jerônimo Rodrigues foi reeleito governador no primeiro turno de 2026, com 55,80% dos votos válidos.

> Esta lista foi fechada em **27/12/2026**. A prova cobrará também o que vier depois: acompanhe as notícias até a véspera.
`,c:[
['Quem ganhou a Copa do Mundo de 2026?','A Espanha, com 1 a 0 sobre a Argentina na prorrogação. Foi o segundo título.'],
['Onde foi a COP30?','Em Belém, no Pará, em novembro de 2025.'],
['O que mudou no comércio exterior em 1º de maio de 2026?','Começou a aplicação provisória do acordo comercial entre Mercosul e União Europeia.'],
['Por que o Estreito de Ormuz é estratégico?','Por ali passa grande parte do petróleo exportado pelo Golfo Pérsico.']],q:[
['A COP30, conferência da ONU sobre mudanças climáticas realizada em novembro de 2025, teve como sede a cidade brasileira de',['Belém.','Manaus.','Salvador.','Brasília.','Rio de Janeiro.'],'Foi a primeira COP do clima na Amazônia.'],
['A final da Copa do Mundo de Futebol Masculino de 2026 foi vencida pela seleção da',['Espanha.','Argentina.','França.','Alemanha.','Noruega.'],'A Espanha venceu a Argentina por 1 a 0 na prorrogação, em 19 de julho de 2026.'],
['Em 2026, conflitos no Oriente Médio afetaram a navegação em uma passagem estratégica para o comércio mundial de petróleo, situada entre o Irã e a península Arábica. Trata-se do Estreito de',['Ormuz.','Gibraltar.','Bering.','Magalhães.','Malaca.'],'Ormuz liga o Golfo Pérsico ao Golfo de Omã.'],
['O Prêmio Nobel da Paz de 2026 foi concedido a',['Navi Pillay.','María Corina Machado.','Malala Yousafzai.','Greta Thunberg.','António Guterres.'],'A jurista sul-africana foi alta comissária da ONU para direitos humanos. María Corina Machado venceu em 2025.'],
['Sobre o acordo comercial entre Mercosul e União Europeia, é correto afirmar que, em 2026,',['começou a ser aplicado provisoriamente, com redução gradual de tarifas.','foi cancelado pelos países do Mercosul.','criou uma moeda única entre os blocos.','eliminou todas as tarifas no primeiro dia.','passou a permitir a livre moradia entre os países.'],'A aplicação provisória começou em 1º de maio. A redução é por etapas e trata de comércio, não de moeda ou moradia.']]});
aula('atu-3',String.raw`
## Brasil: política
- **Eleições de 2026:** segundo turno em 25 de outubro. **Lula (PT)** venceu **Flávio Bolsonaro (PL)** por 51,79% a 48,21% dos votos válidos, segundo o TSE. É o quarto mandato, algo inédito. Vice: Geraldo Alckmin.
- **Bolsonaro:** condenado em setembro de 2025 pela Primeira Turma do STF por tentativa de golpe de Estado e crimes ligados.
- **Emendas constitucionais recentes:** EC 141 (jornada de até 40 horas e dois dias de descanso, em etapas) e EC 142 (segurança pública), ambas de 2026. Estão nas matérias de Direito.
- **Congresso e STF:** tensão sobre emendas parlamentares e sobre os limites entre os Poderes.

## Brasil: economia e sociedade
- **Tarifaço:** em 2025, os EUA impuseram sobretaxa a produtos brasileiros; parte foi retirada depois, em negociações.
- **Imposto de Renda:** isenção para quem ganha até **R$ 5 mil** por mês, desde janeiro de 2026.
- **Reforma tributária sobre o consumo:** cria **CBS** (federal) e **IBS** (estados e municípios); a transição vai até 2033.
- **Censo 2022:** 203 milhões de habitantes, mais idosos, pardos como maior grupo.
- **Copa do Mundo Feminina de 2027** será no **Brasil**, e **Salvador** está entre as sedes.

## Bahia
- **Jerônimo Rodrigues (PT)** reeleito; **ACM Neto (União Brasil)** ficou em segundo.
- **BYD** em Camaçari: carros elétricos.
- **Ponte Salvador–Itaparica:** projeto de grande porte em debate há anos.
- **Afropunk Brasil 2026**, em 7 e 8 de novembro.
- **Segurança:** reconhecimento facial, câmeras corporais e letalidade policial são temas constantes.

## Mundo: conflitos

| Conflito | O essencial |
|---|---|
| **Rússia x Ucrânia** | Invasão russa em 24/02/2022; disputa por território e pela aproximação da Ucrânia com o Ocidente |
| **Israel x Hamas** | Ataque do Hamas em 07/10/2023; ofensiva em **Gaza**, crise humanitária; cessar-fogo em outubro de 2025 |
| **EUA e Israel x Irã** | Guerra iniciada em 28/02/2026; trégua em abril, novos ataques até julho, negociações |
| **Venezuela** | Ação militar dos EUA em 03/01/2026, com captura de Maduro; debate sobre **soberania** |
| **Sudão** | Guerra civil desde 2023; uma das maiores crises de deslocamento |

## Por que Ormuz mexe no preço do seu combustível
Pelo estreito passa cerca de um quinto do petróleo consumido no mundo. Se a passagem fecha, a oferta cai, o preço sobe, e o frete encarece alimentos no Brasil.

## Cultura, ciência e esporte
- **Oscar 2026:** *O Agente Secreto*, de Kleber Mendonça Filho, teve quatro indicações e não venceu; o filme internacional foi o norueguês *Valor Sentimental*.
- **Grammy Latino 2026:** Anitta venceu o primeiro da carreira, em álbum de pop contemporâneo em língua portuguesa; Leci Brandão, em samba/pagode; Urias, Criolo e Emicida também foram premiados.
- **Nobel da Paz:** 2025, **María Corina Machado** (Venezuela); 2026, **Navi Pillay** (África do Sul).
- **Copa 2026:** sede tripla (EUA, México e Canadá), 48 seleções. O Brasil caiu nas oitavas para a **Noruega**.

## Como estudar atualidades em 10 minutos por dia
1. Leia a capa de um portal nacional e um baiano.
2. Escolha **um** fato e escreva: o quê, quem, onde, por quê, consequência.
3. Uma vez por semana, releia as sete anotações.
4. Nos três meses antes da prova, dobre o tempo. É a janela que a banca mais usa.

> A banca pergunta o **fato central** da notícia, não o detalhe. Saiba o nome, o lugar e o motivo.
`,[
['A guerra entre Rússia e Ucrânia, iniciada em fevereiro de 2022 com a invasão russa, tem entre seus motivos',['a oposição russa à aproximação da Ucrânia com o Ocidente.','a disputa pelo Canal do Panamá.','a independência da Escócia.','a recusa da Ucrânia em deixar a União Europeia, que integrava.','o controle do Estreito de Ormuz.'],'A Rússia rejeita a expansão da influência da OTAN na região e reivindica territórios ucranianos.'],
['A Copa do Mundo Feminina de Futebol de 2027 terá como país-sede',['o Brasil.','a Austrália.','a França.','os Estados Unidos.','o Japão.'],'O Brasil foi escolhido pela FIFA em 2024, e Salvador está entre as cidades-sede.']]);

;
aula('inf-0',String.raw`
## O que a prova de 2023 cobrou
Uma questão de lista em vários níveis no Writer e uma de atalho no Word. A FCC informa a versão e quer o **caminho exato**. Abra o programa e faça uma vez: ajuda mais que decorar. O LibreOffice é gratuito.

## Listas em vários níveis
Depois de criar a lista (marcadores ou numeração):
- **Enter:** novo item no mesmo nível.
- **Tab:** **desce** um nível (1 → 1.1).
- **Shift + Tab:** **sobe** um nível.
- **Enter** duas vezes: sai da lista.
- **Shift + Enter:** quebra a linha sem criar item.

Vale no Writer e no Word.

## Guias do Word

| Guia | O que tem |
|---|---|
| **Página Inicial** | Fonte, parágrafo, estilos, pincel de formatação, localizar |
| **Inserir** | Tabela, imagem, link, cabeçalho, número de página, símbolo |
| **Design** | Temas, marca-d'água, cor e borda da página |
| **Layout** | Margens, orientação, tamanho, colunas, quebras |
| **Referências** | Sumário, nota de rodapé, citação, legenda, índice |
| **Correspondências** | Mala direta, etiquetas |
| **Revisão** | Ortografia, comentários, controlar alterações, comparar |
| **Exibir** | Modos, régua, zoom, macros |

**Marca-d'água** fica em **Design**, não em Inserir. **Sumário** fica em **Referências**.

## Menus do Writer
O LibreOffice usa **menus**: Arquivo, Editar, Exibir, Inserir, Formatar, Estilos, Tabela, Formulário, Ferramentas.
- **Ferramentas:** ortografia, contagem de palavras, autocorreção.
- **Formatar:** caractere, parágrafo, marcadores e numeração, estilo de página.
- **Arquivo → Exportar como PDF.**

## Atalhos que valem nos dois
**Ctrl + Z** desfaz. **Ctrl + C, X, V.** **Ctrl + Home / End:** início e fim do documento. **F7:** ortografia. **Ctrl + Enter:** nova página. **Alt + F4:** fecha a **janela** do programa. Se já salvou, fecha direto; se não, pergunta.

**Só no Word:** **F12** (Salvar como), **Shift + F3** (alterna maiúsculas e minúsculas), **Ctrl + F4** ou **Ctrl + W** (fecha só o documento).

## Alinhamento e espaçamento
Alinhado à esquerda, centralizado, à direita, **justificado**. Recuo: distância do parágrafo até a margem. Entrelinha: espaço entre linhas. **Quebra de texto** define como a imagem convive com o texto.

## Selecionar com o teclado
**Shift + setas:** letra a letra. **Ctrl + Shift + setas:** palavra a palavra. **Ctrl + clique:** frase inteira, no Word. **Alt + arrastar:** bloco vertical.

> **Tab** desce, **Shift + Tab** sobe. Serve também para andar entre as células de uma tabela. Na última célula, Tab cria **nova linha**.
`,[
['No LibreOffice Writer, com o cursor no início de um item de lista numerada, para voltar um nível deve-se pressionar',['Shift + Tab.','Tab.','Ctrl + Tab.','Alt + Tab.','Enter.'],'Tab rebaixa o item; Shift + Tab o promove.'],
['No Microsoft Word em português, o recurso Sumário Automático encontra-se na guia',['Referências.','Inserir.','Layout.','Revisão.','Exibir.'],'O sumário usa os estilos de título e fica em Referências.']]);

aula('inf-1',String.raw`
## Leia a fórmula em voz alta
**=SOMA(B2:B5)/MÉDIA(C2:C5)** quer dizer: some de B2 **até** B5 e divida pela média de C2 **até** C5.

**Exemplo.** B2 a B5: 10, 20, 30, 40. C2 a C5: 5, 5, 10, 20.
- SOMA = 100. MÉDIA = 40/4 = 10. Resultado: **10**.

Erros que a banca planta:
- ponto e vírgula no lugar de dois-pontos: só usa as duas células;
- vírgula ou dois pontinhos seguidos (..): não formam intervalo no Excel em português;
- SOMA com todos os termos somados à mão: dá certo na SOMA, mas dentro da **MÉDIA** vira média de **um** número.

## Texto para Colunas: caiu em 2023
Se uma célula tem "Ana;Silva;Soldado", você separa em três colunas assim:
1. Selecione a célula ou a coluna.
2. Menu **Dados → Texto para colunas** (Calc e Excel).
3. Escolha o **separador**: vírgula, ponto e vírgula, espaço, tabulação.
4. Confirme.

**No menu Dados** também ficam: **Classificar**, **Filtro** (AutoFiltro), **Validação**, **Subtotais**, **Tabela dinâmica** (no Calc).
**Atingir meta** fica em **Ferramentas** no Calc e em **Dados → Teste de Hipóteses** no Excel. Ele acha o valor de entrada que produz o resultado desejado.

## Referências na prática
Em D2 está **=B2*C2**. Arrastando para baixo, D3 vira =B3*C3.
Se a taxa está em F1, use **=B2*$F$1**. Ao arrastar, F1 não muda. **F4** alterna os cifrões.

| Copiou de D2 para E4 | Vira |
|---|---|
| =A1 | =B3 |
| =$A1 | =$A3 |
| =A$1 | =B$1 |
| =$A$1 | =$A$1 |

## Função SE e companhia
- **=SE(B2>=60;"Apto";"Inapto")**
- **Com duas condições:** =SE(E(B2>=60;C2>=60);"Apto";"Inapto"). **E** exige todas; **OU**, uma.
- **=CONT.SE(B2:B50;">=60")** conta aprovados. O critério vai entre aspas.
- **=PROCV("Ana";A2:C20;3;0):** procura Ana na **primeira** coluna e devolve a 3ª. Zero ou FALSO é busca **exata**.
- **=HOJE()** data; **=AGORA()** data e hora.
- **=ARRED(3,146;2)** dá 3,15.

## Ordem das contas
=2+3*4^2 → 4² = 16; 3·16 = 48; +2 = **50**.
=(2+3)*4 → **20**.

## Alça de preenchimento
É o quadradinho no canto da célula. Com "Jan", arrasta e continua Fev, Mar. Com 1 e 2 selecionados, continua 3, 4. Só com 1, repete 1 no Excel; no **Calc**, já vira 1, 2, 3.

## Mais itens
- **Linha** é número, **coluna** é letra. **Pasta de trabalho** é o arquivo; **planilha**, cada aba.
- **Gráficos:** pizza (partes do todo), coluna (comparar), linha (evolução no tempo).
- **Outra planilha:** Excel **=Plan2!A1**; Calc **=$Planilha2.A1**.
- **#####:** coluna estreita, não é erro de conta.
- **Mesclar e centralizar** junta células e mantém só o conteúdo da primeira.

> **:** é "**até**". **;** é "**e**". Quem domina isso acerta boa parte das questões de planilha.
`,[
['Uma célula do Calc contém "Rua A;120;Centro". Para distribuir cada parte em uma coluna, usa-se',['Dados, opção Texto para colunas.','Formatar, opção Mesclar células.','Ferramentas, opção Atingir meta.','Editar, opção Preencher.','Inserir, opção Função.'],'Depois se escolhe o ponto e vírgula como separador.'],
['A fórmula =B2*$F$1 está na célula C2. Copiada para C5, ela se torna',['=B5*$F$1','=B2*$F$1','=B5*$F$4','=E2*$F$1','=B5*F4'],'B2 é relativa e desce três linhas; $F$1 é absoluta.'],
['As células A1, A2 e A3 contêm 4, 6 e 8. O resultado de =SOMA(A1;A3)/MÉDIA(A1:A3) é',['2','3','1','6','18'],'SOMA(A1;A3) = 4 + 8 = 12. MÉDIA = 6. 12/6 = 2.']]);

aula('inf-2',String.raw`
## Slide mestre: caiu em 2023
É o **modelo** que controla os outros: fundo, fontes, cores, posição dos títulos, logotipo. Mudou no mestre, mudou em **todos** os slides ligados a ele.
- **PowerPoint:** Exibir → **Slide Mestre**.
- **Impress:** Exibir → **Slide mestre**.

A banca oferece nomes inventados em inglês. O termo certo é o do programa em português.

## Guias do PowerPoint

| Guia | O que tem |
|---|---|
| Página Inicial | Novo slide, layout, fonte |
| Inserir | Imagem, forma, vídeo, caixa de texto, número do slide |
| Design | Temas, tamanho do slide |
| **Transições** | Efeito entre slides |
| **Animações** | Efeito nos objetos |
| **Apresentação de Slides** | Iniciar, configurar, ocultar slide, testar intervalos |
| Revisão | Ortografia, comentários |
| Exibir | Modos, mestre, régua |

## Termos que confundem
- **Layout:** disposição de título e conteúdo **naquele** slide.
- **Tema:** conjunto de cores, fontes e efeitos.
- **Modelo (.potx):** arquivo pronto para começar outros.
- **Slide mestre:** a regra por trás de todos.
- **Slide oculto:** está no arquivo, mas não aparece na exibição.

## Durante a apresentação
- **Avançar:** clique, Enter, espaço, seta para a direita ou para baixo.
- **Voltar:** seta para a esquerda, Page Up, Backspace.
- **Ir a um slide:** digite o número e Enter.
- **B** ou **E:** tela preta, conforme o idioma. **W** ou **C:** tela branca.
- **Modo de exibição do apresentador:** quem fala vê anotações e o próximo slide; o público vê só o slide.

## Impress
Extensão **.odp**. Também abre e salva .pptx. **F5** inicia, **Shift + F5** começa do slide atual. Painel lateral com propriedades, transição, animação, **slides mestres**.

## Boas práticas
Pouco texto, letra grande, bom contraste. **Classificador de slides** é o modo para mudar a **ordem** vendo miniaturas.

> **Transição** é a troca de slide. **Animação** é o movimento do objeto. Se a frase fala em "entre um slide e outro", é transição.
`,[
['No PowerPoint, o modo mais indicado para reorganizar a ordem dos slides por miniaturas é',['Classificação de Slides.','Slide Mestre.','Anotações.','Modo de Leitura.','Apresentação de Slides.'],'Ele mostra todos os slides em miniatura, que podem ser arrastados.'],
['Um instrutor quer que cada tópico de um mesmo slide apareça só após um clique. Deve aplicar',['animação.','transição.','slide mestre.','tema.','layout.'],'O efeito é sobre objetos dentro do slide, não na passagem entre slides.']]);

aula('inf-3',String.raw`
## Programa travado: caiu em 2023
Caminhos para o **Gerenciador de Tarefas**:
- **Ctrl + Shift + Esc:** abre direto.
- **Ctrl + Alt + Del:** abre uma tela com opções, entre elas o Gerenciador.
- Botão **direito** no botão Iniciar → Gerenciador de Tarefas.

Depois: selecione o programa e clique em **Finalizar tarefa**. O que não foi salvo se perde.

**Não confunda** com o **Gerenciador de Dispositivos**, que trata de peças e drivers.

## Prompt de Comando do Windows

| Comando | Função |
|---|---|
| **ipconfig** | **Mostra** o endereço IP do computador na rede |
| ipconfig /all | Mostra detalhes, inclusive o MAC |
| ipconfig /release e /renew | Libera e **renova** o IP |
| ping | Testa se outro computador responde |
| dir | Lista arquivos |
| cd | Muda de pasta |
| md ou mkdir | Cria pasta |
| del | Apaga arquivo |
| cls | Limpa a tela |
| tracert | Mostra o caminho até um site |

**ipconfig** sozinho só **mostra**. E mostra o IP da **rede local**, não o público.

## Linux: o par do Windows

| Tarefa | Windows | Linux |
|---|---|---|
| Listar | dir | **ls** |
| Criar pasta | md, mkdir | **mkdir** |
| Remover arquivo | del | **rm** |
| Copiar | copy | **cp** |
| Mover ou renomear | move, ren | **mv** |
| Limpar | cls | **clear** |
| Ver a rede | ipconfig | **ifconfig**, ip addr |

No Linux, **md** não é o comando padrão: a resposta é **mkdir**.

**Outros do Linux:** **cat** (mostra o conteúdo), **grep** (procura texto), **sudo** (executa como administrador), **man** (manual), **pwd** (pasta atual), **chmod** (permissões), **chown** (dono), **kill** (encerra processo), **rm -r** (apaga pasta).

**Permissões:** r (ler) = 4, w (escrever) = 2, x (executar) = 1. **chmod 754:** dono 7 (tudo), grupo 5 (lê e executa), outros 4 (só lê).

## Pastas do Linux
**/** é a raiz. **/home** usuários; **/etc** configurações; **/bin** programas básicos; **/dev** dispositivos; **/tmp** temporários; **/root** casa do administrador; **/var** registros.

**Kernel** é o núcleo do sistema. **Shell** interpreta os comandos. **Distribuição** é o pacote completo.

## Windows 10: ferramentas
- **Configurações** (Win + I) e **Painel de Controle**.
- **Limpeza de Disco:** apaga temporários.
- **Desfragmentar:** reorganiza dados em **HD**; em SSD, o Windows faz otimização diferente.
- **Windows Update**, **Windows Defender** (antivírus), **BitLocker** (criptografa o disco).
- **Restauração do Sistema:** volta configurações, sem apagar documentos pessoais.
- **Win + V:** histórico da área de transferência. **Win + Tab:** áreas de trabalho virtuais. **Win + R:** Executar.

## Hardware e software
**CPU** processa. **RAM** é rápida e **volátil**: apaga ao desligar. **HD e SSD** guardam. **ROM** guarda instruções de fábrica. **Sistema operacional** é software básico; Word é aplicativo.

> **Alt + F4** fecha a janela atual. Na área de trabalho vazia, abre a opção de **desligar**.
`,[
['Para criar uma pasta chamada relatorios em um terminal Linux, digita-se',['mkdir relatorios','md relatorios','newfolder relatorios','cd relatorios','touch -d relatorios'],'mkdir vem de "make directory". O cd apenas muda de pasta.'],
['No Prompt de Comando do Windows, para testar se um computador da rede responde, usa-se o comando',['ping','ipconfig','dir','cls','md'],'O ping envia pacotes e mede a resposta. O ipconfig só exibe a configuração de rede local.'],
['No Windows 10, o atalho que abre diretamente o Gerenciador de Tarefas é',['Ctrl + Shift + Esc','Ctrl + Alt + Tab','Alt + F4','Win + E','Win + L'],'Ctrl + Alt + Del também leva a ele, mas por meio de uma tela com opções.']]);

aula('inf-4',String.raw`
## Explorador de Arquivos
Abre com **Win + E**. Partes: barra de endereço, painel de navegação (à esquerda), acesso rápido, faixa de opções, campo de pesquisa.

**Modos de exibição:** ícones, lista, **detalhes** (nome, data, tipo, tamanho). Em Detalhes, clicar no título da coluna **ordena**.

## Selecionar vários itens
- **Ctrl + clique:** escolhe itens **separados**.
- **Shift + clique:** escolhe **do primeiro ao último**.
- **Ctrl + A:** seleciona tudo (no Explorador é A, mesmo em português).

## Copiar, mover, recortar
**Copiar** mantém o original. **Recortar** só tira da origem **depois** de colar. Se você recorta e não cola, nada se perde.

**Teste.** Arrasto um arquivo de C:\Provas para C:\Notas: **move**, porque é a mesma unidade. De C:\ para o pen drive E:\: **copia**.

## Lixeira em detalhes
- **Delete:** manda para a Lixeira.
- **Shift + Delete:** apaga direto.
- **Restaurar:** volta para o lugar de **origem**, não para a área de trabalho.
- Tem tamanho máximo; quando enche, os itens mais **antigos** saem.
- Não dá para abrir um arquivo dentro da Lixeira: primeiro restaure.

## Nomes, caminhos e extensões
**C:\Users\Ana\Documentos\edital.pdf:** unidade C:, pastas, nome *edital*, extensão *.pdf*.
- Pode ter espaço e acento. Não pode ter barra, dois-pontos, asterisco, interrogação, aspas, < , > nem barra vertical.
- Até 260 caracteres no caminho, por padrão.
- Mudar a extensão no nome **não converte** o arquivo.

| Tipo | Extensões |
|---|---|
| Texto | .txt, .docx, .odt, .pdf |
| Planilha | .xlsx, .ods, .csv |
| Imagem | .jpg, .png, .gif, .bmp |
| Áudio | .mp3, .wav |
| Vídeo | .mp4, .avi, .mkv |
| Compactado | .zip, .rar, .7z |
| Executável | .exe, .msi, .bat |

## Curingas na busca
O **asterisco** vale qualquer sequência: asterisco seguido de .pdf acha todos os PDF. A **interrogação** vale um caractere: prova?.docx acha prova1 e prova2.

## Área de trabalho e barra de tarefas
**Área de transferência:** onde fica o que foi copiado. **Barra de tarefas:** programas abertos e fixados. **Área de notificação:** relógio, rede, som.

**Print Screen** copia a tela toda; **Alt + Print Screen**, só a janela ativa.

## Tamanhos
1 byte = 8 bits. KB → MB → GB → TB, sempre 1.024 vezes. Internet é medida em **bits** (Mbps); arquivo, em **bytes** (MB). 80 Mbps baixam cerca de 10 MB por segundo.

> **Ctrl** escolhe a dedo. **Shift** pega em sequência.
`,[
['No Explorador de Arquivos, para selecionar arquivos não consecutivos, deve-se clicar neles com a tecla',['Ctrl pressionada.','Shift pressionada.','Alt pressionada.','Tab pressionada.','F2 pressionada.'],'Shift seleciona um intervalo contínuo.'],
['Ao restaurar um arquivo da Lixeira do Windows, ele volta para',['a pasta em que estava antes de ser excluído.','a área de trabalho.','a pasta Documentos do usuário conectado.','a pasta Downloads.','o pen drive conectado.'],'A Lixeira guarda o local de origem de cada item.']]);

aula('inf-5',String.raw`
## Internet, intranet, extranet
As três usam os mesmos protocolos (**TCP/IP**). Muda **quem acessa**:
- **Internet:** todo mundo.
- **Intranet:** só a organização. O funcionário pode acessar de casa por **VPN**.
- **Extranet:** a organização e parceiros autorizados.

Falsa ideia comum: intranet **não** precisa de internet para funcionar.

## Endereço de um site
**https://www.exemplo.ba.gov.br/concursos/edital.html**
- **https:** protocolo com criptografia.
- **exemplo.ba.gov.br:** domínio. **.gov** governo, **.br** Brasil, **.org** organizações, **.edu** ensino.
- **/concursos/edital.html:** caminho.

## IP e MAC
**IP** identifica o aparelho na rede e pode mudar. **IPv4** (192.168.0.10) tem 32 bits; **IPv6**, 128. **DHCP** distribui IP automaticamente. **MAC** é o endereço de fábrica da placa.

## Equipamentos
**Modem** conecta ao provedor. **Roteador** liga redes e distribui o sinal. **Switch** liga computadores da mesma rede.

**Tamanho da rede:** PAN (pessoal), LAN (local), MAN (cidade), WAN (longa distância). **Wi-Fi** é rede local sem fio.

## Ameaças: a diferença que cai

| Nome | Marca |
|---|---|
| **Vírus** | Precisa de um arquivo e de **execução** |
| **Worm** | Copia-se **sozinho** pela rede |
| **Trojan** | Disfarce de programa útil |
| **Ransomware** | Criptografa e cobra resgate |
| **Spyware** | Espiona |
| **Keylogger** | Registra o que é digitado |
| **Adware** | Anúncios |
| **Rootkit** | Esconde o invasor |
| **Botnet** | Rede de máquinas controladas |
| **Phishing** | Engana a **pessoa**, com mensagem falsa |
| **Pharming** | Desvia para site falso, mesmo com endereço certo |

**Engenharia social:** explora a confiança. **DDoS:** derruba um serviço com excesso de acessos.

## Proteção
- **Antivírus** detecta programas maliciosos e precisa de atualização.
- **Firewall** controla o que entra e sai.
- **Backup:** completo; **incremental** (o que mudou desde o último backup de qualquer tipo); **diferencial** (desde o último completo).
- **Regra 3-2-1:** três cópias, dois tipos de mídia, uma fora do local.
- **Senha forte + segundo fator.**

## Pilares da segurança
**CIDA:** **C**onfidencialidade (só quem pode vê), **I**ntegridade (não foi alterado), **D**isponibilidade (está acessível), **A**utenticidade (veio de quem diz).

**Criptografia simétrica:** a mesma chave. **Assimétrica:** chave **pública** cifra, **privada** decifra. **Assinatura digital** garante autoria e integridade, não sigilo.

## Navegador
**Cache:** cópias de páginas para abrir mais rápido. **Cookies:** preferências e login. **Histórico**, **favoritos** (Ctrl + D), **downloads** (Ctrl + J). **Ctrl + Shift + Del:** limpa dados.

> O cadeado no navegador diz que a **conexão** é criptografada. **Não** garante que o site seja honesto.
`,[
['Código malicioso que se propaga automaticamente pela rede, sem precisar de arquivo hospedeiro, é o',['worm.','vírus.','trojan.','cookie.','firewall.'],'O vírus depende de um arquivo e de ser executado.'],
['Rede privada de uma organização que usa as tecnologias da internet, com acesso restrito aos seus integrantes, é a',['intranet.','extranet.','internet.','WAN pública.','nuvem pública.'],'A extranet estende esse acesso a parceiros externos.'],
['O backup que copia apenas o que mudou desde o último backup completo é o',['diferencial.','incremental.','completo.','espelhado em tempo real.','temporário.'],'O incremental considera o último backup de qualquer tipo.']]);

aula('inf-6',String.raw`
## Anatomia do e-mail
**nome@provedor.com.br:** antes do @, o usuário; depois, o domínio. Não tem espaço e não diferencia maiúsculas na prática.

**Situação de prova.** Você manda para Ana (Para), Beto (Cc) e Caio (Cco).
- Ana e Beto **não sabem** de Caio.
- Caio vê Ana e Beto.
- Ana clica em **Responder a todos**: vai para você e Beto. **Caio não recebe.**

## Pastas
**Entrada**, **Saída** (esperando envio), **Enviados**, **Rascunhos**, **Spam** ou Lixo eletrônico, **Lixeira**.

Cuidado: **Caixa de Saída** é o que **ainda não foi**. Itens enviados é o que já foi.

## Webmail ou programa
- **Webmail:** pelo navegador, como Gmail e Outlook.com.
- **Cliente de e-mail:** programa instalado, como **Outlook** e **Thunderbird**. Usa SMTP para enviar e POP3 ou IMAP para receber.

**Portas:** SMTP 587, POP3 110 (995 com segurança), IMAP 143 (993 com segurança).

## Anexos com cuidado
Há limite de tamanho (25 MB no Gmail; acima, vira link do Drive). Desconfie de **.exe, .bat, .js, .scr** e de documento que pede para ativar **macros**.

## Nuvem: quem cuida de quê

| Modelo | Você cuida | O provedor cuida |
|---|---|---|
| **IaaS** | Sistema, programas, dados | Máquinas e rede |
| **PaaS** | Seu aplicativo e dados | Máquinas, sistema, ferramentas |
| **SaaS** | Só o uso | Quase tudo |

**Frase para decorar:** IaaS é o terreno, PaaS é a cozinha montada, SaaS é o prato pronto.

## Tipos de nuvem
**Pública** (aberta a clientes), **privada** (uma organização), **híbrida** (as duas), **comunitária** (grupo com interesse comum).

## Vantagens e riscos
Acesso de qualquer lugar, cresce conforme a necessidade (**elasticidade**), paga pelo uso, edição **simultânea**. Riscos: depende da internet, privacidade, dependência do fornecedor.

**Sincronizar não é fazer backup.** Se você apaga o arquivo sincronizado, ele some em **todos** os aparelhos. A lixeira do serviço guarda por tempo limitado.

## Google e Microsoft

| Uso | Google | Microsoft |
|---|---|---|
| Texto | Docs | Word |
| Planilha | Planilhas | Excel |
| Slides | Apresentações | PowerPoint |
| Arquivos | Drive | OneDrive |
| Reunião | Meet | Teams |

**Compartilhar:** leitor, comentador, editor. **"Qualquer pessoa com o link"** dispensa conta.

> **Cco** protege os endereços dos outros. Ao escrever para muita gente que não se conhece, use sempre.
`,[
['Uma mensagem foi enviada com Ana em "Para", Beto em "Cc" e Caio em "Cco". Se Ana usar "Responder a todos", a resposta chegará',['ao remetente e a Beto.','a todos, inclusive Caio.','somente ao remetente.','somente a Caio.','a Beto e Caio, mas não ao remetente.'],'O destinatário oculto não aparece para Ana, então não recebe a resposta.'],
['Na computação em nuvem, a capacidade de aumentar ou reduzir recursos conforme a demanda chama-se',['elasticidade.','criptografia.','sincronização.','virtualização de desktop.','indexação.'],'É uma das características essenciais da nuvem, junto com o uso medido.']]);

;
aula('con-0',String.raw`
## Como a banca monta a pegadinha
Ela pega o texto da Constituição e **troca uma palavra**. Aprenda o texto certo ao lado da troca mais comum:

| Texto da Constituição (art. 3º) | Troca comum, errada |
|---|---|
| **Construir** sociedade livre, justa e solidária | "manter", "assegurar" |
| **Garantir** o desenvolvimento **nacional** | "nacional e internacional" |
| **Erradicar** a pobreza e a **marginalização** e **reduzir** as desigualdades sociais e regionais | inverter: "reduzir a pobreza", "erradicar as desigualdades" |
| **Promover** o bem de todos, sem preconceitos de origem, raça, sexo, cor, idade | limitar: "o bem dos brasileiros" |

Pobreza se **erradica**. Desigualdade se **reduz**. A prova de 2023 usou as duas inversões.

## Fundamento, objetivo ou relação internacional?

| Frase | É |
|---|---|
| Pluralismo político | **Fundamento** (art. 1º) |
| Dignidade da pessoa humana | **Fundamento** |
| Reduzir desigualdades regionais | **Objetivo** (art. 3º) |
| Defesa da paz | **Relações internacionais** (art. 4º) |
| Prevalência dos direitos humanos | **Relações internacionais** |
| **Cooperação entre os povos** para o progresso da humanidade | **Relações internacionais**, não objetivo |
| Concessão de asilo político | **Relações internacionais** |

**Soberania** é fundamento; **independência nacional** é relação internacional. Parecem iguais, mas ficam em artigos diferentes.

## O que significa cada fundamento
- **Soberania:** o Estado decide sem submissão a outro.
- **Cidadania:** participação e direitos.
- **Dignidade:** ninguém pode ser tratado como coisa. Base da proibição da tortura.
- **Valores sociais do trabalho e da livre iniciativa:** proteger quem trabalha **e** quem empreende.
- **Pluralismo político:** respeito a ideias diferentes. É mais amplo que **pluripartidarismo**.

## Parágrafo único do art. 1º
Todo o poder emana do **povo**, que o exerce por representantes **eleitos** ou **diretamente**. É a democracia **semidireta**. Exemplos de exercício direto: **plebiscito** (consulta antes), **referendo** (consulta depois) e iniciativa popular.

## Art. 2º
Poderes **independentes e harmônicos**. Cada um tem função típica e também atípicas: o Legislativo julga o presidente em crime de responsabilidade; o Executivo edita medida provisória. O controle mútuo se chama **freios e contrapesos**.

**Cláusulas pétreas (art. 60, § 4º):** forma federativa, voto direto, secreto, universal e periódico, separação dos Poderes, direitos e garantias individuais. Emenda não pode **aboli-las**.

> **Forma** de Estado: federação. **Forma** de governo: república. **Sistema**: presidencialismo. A banca troca os rótulos.
`,[
['Constitui princípio que rege o Brasil em suas relações internacionais',['a autodeterminação dos povos.','a cidadania.','o pluralismo político.','a construção de uma sociedade solidária.','a redução das desigualdades regionais.'],'Está no art. 4º. Cidadania e pluralismo são fundamentos; as outras são objetivos.'],
['A consulta popular convocada após a edição de um ato legislativo, para ratificá-lo ou rejeitá-lo, denomina-se',['referendo.','plebiscito.','iniciativa popular.','ação popular.','sufrágio censitário.'],'O plebiscito é anterior ao ato; o referendo é posterior.']]);

aula('con-1',String.raw`
## Casa: três perguntas
1. O morador deixou? Pode entrar.
2. É **flagrante, desastre ou socorro**? Pode entrar **a qualquer hora**.
3. Tem **ordem judicial**? Só **durante o dia**.

"Casa" inclui quarto de hotel **ocupado**, trailer, escritório fechado ao público. Para o STF, entrada sem mandado em flagrante exige **fundadas razões** anteriores, justificáveis depois. Denúncia anônima sozinha não basta.

## Prisão: o que caiu em 2023
**Prisão civil por dívida é proibida.** A Constituição (LXVII) abre exceção para quem **não paga pensão alimentícia** por vontade própria e **sem desculpa aceitável** (inadimplemento **voluntário e inescusável**). O depositário infiel aparece no texto, mas a **Súmula Vinculante 25** impede essa prisão.

Não importa o **valor** da dívida comum. Não há limite de reais que autorize prisão.

**Direitos do preso**
- Comunicação **imediata** ao juiz e à família (LXII).
- Direito ao **silêncio** e a advogado (LXIII).
- **Identificação** de quem o prendeu (LXIV).
- Prisão ilegal: o juiz **relaxa** (LXV).
- Uso de **algemas**: só com resistência, risco de fuga ou perigo, justificado por escrito (SV 11).

## Penas
**Proibidas:** morte (salvo guerra declarada), perpétua, trabalho forçado, banimento, cruéis.
**Permitidas:** privação ou restrição da liberdade, perda de bens, multa, prestação social alternativa, suspensão ou interdição de direitos.
A pena **não passa da pessoa** do condenado; a obrigação de reparar o dano alcança os herdeiros até o valor da herança.

## Igualdade, expressão, associação
- **IV:** livre manifestação do pensamento, **vedado o anonimato**.
- **V:** direito de resposta e indenização.
- **IX:** expressão artística e jornalística **sem censura**.
- **XVII:** livre associação, **vedada a paramilitar**.
- **XX:** ninguém é obrigado a se associar.
- **XIX:** associação só é **dissolvida** por decisão judicial **transitada em julgado**; suspensa, por decisão judicial.

## Remédios constitucionais

| Remédio | Protege | Custa? |
|---|---|---|
| **Habeas corpus** | Liberdade de locomoção | Gratuito; qualquer pessoa, sem advogado |
| **Habeas data** | Informação sobre **a própria pessoa**, em banco público | Gratuito |
| **Mandado de segurança** | Direito **líquido e certo** não coberto pelos anteriores | Pago; prazo de 120 dias |
| **Mandado de injunção** | Falta de norma que impede exercer direito | |
| **Ação popular** | Patrimônio público, moralidade, meio ambiente | Autor: **cidadão**; isento, salvo má-fé |

Não cabe habeas corpus contra o **mérito** de punição disciplinar militar (art. 142, § 2º); a **legalidade** pode ser examinada.

## Nacionalidade (art. 12)
**Nato:** nascido no Brasil, **mesmo de pais estrangeiros**, desde que eles não estejam **a serviço do seu país**. Filho de turistas é nato.
**Naturalizado:** países de língua portuguesa, 1 ano ininterrupto e idoneidade; demais, mais de **15 anos** e sem condenação penal.

**Cargos só de nato:** Presidente e Vice, Presidentes da Câmara e do Senado, Ministro do **STF**, carreira **diplomática**, **oficial das Forças Armadas**, Ministro da **Defesa**. Soldado ou oficial da **PM não** está na lista.

## Direitos políticos (art. 14)
**Idade mínima:** 35 Presidente, Vice e Senador; 30 Governador; 21 Deputado, Prefeito, juiz de paz; **18 Vereador**.
**Inelegíveis:** inalistáveis e **analfabetos**. O analfabeto pode **votar**, mas não ser eleito.

> Dívida de cartão, aluguel ou empréstimo **nunca** leva à prisão civil. Só pensão, e só se a falta for voluntária e sem justificativa.
`,[
['Segundo a Constituição Federal e a jurisprudência do STF, a prisão civil é cabível',['no inadimplemento voluntário e inescusável de obrigação alimentícia.','em qualquer dívida acima de um salário mínimo.','no atraso de aluguel.','em dívida bancária reconhecida em juízo.','no caso do depositário infiel, sem exceção.'],'Art. 5º, LXVII. A prisão do depositário infiel é ilícita pela Súmula Vinculante 25.'],
['Criança nascida em Salvador, filha de turistas estrangeiros em férias no país, é considerada',['brasileira nata.','brasileira naturalizada.','estrangeira.','apátrida.','brasileira apenas aos 18 anos.'],'Quem nasce no Brasil é nato, salvo se os pais estrangeiros estiverem a serviço do país deles.'],
['É cargo privativo de brasileiro nato o de',['Ministro do Supremo Tribunal Federal.','Soldado da Polícia Militar.','Deputado Federal.','Governador de Estado.','Senador.'],'Art. 12, § 3º. Senador pode ser naturalizado; só a presidência do Senado exige nato.']]);

aula('con-2',String.raw`
## Quem é quem na Federação
**União, Estados, DF e Municípios** têm autonomia: se organizam, elegem governo, arrecadam e legislam nos limites da Constituição. **Não há hierarquia** entre eles. **Brasília** é a capital federal; o **DF** não se divide em municípios e acumula competências estaduais e municipais.

**Forma federativa** é cláusula pétrea, e **não existe direito de secessão**: a união é **indissolúvel**.

## Criar ou dividir

| | Como |
|---|---|
| **Estado** | Plebiscito com a população diretamente interessada + **lei complementar federal** |
| **Município** | Estudo de viabilidade + plebiscito + **lei estadual**, dentro do período fixado em lei complementar federal |

## Competência: método
1. O verbo é de **fazer** (emitir, manter, explorar)? Material: art. **21** (só União) ou **23** (todos).
2. O verbo é **legislar**? Art. **22** (só União) ou **24** (União, Estados e DF).

**Art. 22, privativa da União:** direito civil, comercial, **penal**, processual, eleitoral, agrário, marítimo, aeronáutico, espacial e do trabalho: a sigla **CAPACETE DE PM** ajuda. Também **trânsito e transporte**, e **normas gerais** sobre organização, efetivos, material bélico, inatividades e pensões das **polícias militares** (inciso XXI, com a redação da EC 103/2019).

**Art. 24, concorrente:** tributário, **penitenciário**, econômico, urbanístico, educação, saúde, meio ambiente e, desde a EC 142, segurança pública e defesa social. O **Município não está no art. 24**, embora possa suplementar no que couber (art. 30, II).

**Se a União não fez a norma geral:** o Estado legisla plenamente. Se a União legislar depois, a lei estadual fica **suspensa** no que contrariar; não é revogada.

## Intervenção
Exceção à autonomia. A **federal** (art. 34) serve para manter a integridade nacional, repelir invasão, **pôr termo a grave comprometimento da ordem pública**, reorganizar finanças, garantir os Poderes. É decretada pelo **Presidente** e examinada pelo Congresso em 24 horas. Durante a intervenção, a Constituição **não pode ser emendada**.

## Conselho da República e Conselho de Defesa Nacional
A questão 55 de 2023 pediu os membros do **Conselho de Defesa Nacional** e acabou **anulada**. O tema pode voltar:

| Conselho de Defesa Nacional (art. 91) | Conselho da República (art. 89) |
|---|---|
| Soberania nacional e defesa do Estado | Intervenção, estado de defesa, estado de sítio, estabilidade das instituições |
| Vice-Presidente; Presidentes da Câmara e do Senado; Ministros da **Justiça**, **Defesa**, **Relações Exteriores** e **Planejamento**; **Comandantes** das três Forças | Vice-Presidente; Presidentes da Câmara e do Senado; **líderes** da maioria e da minoria nas duas Casas; Ministro da Justiça; **seis cidadãos** natos |

Os dois são órgãos de **consulta**: opinam, não decidem. **Governador e prefeito não participam de nenhum.**

## Estado de defesa e estado de sítio

| | Defesa | Sítio |
|---|---|---|
| Situação | Grave instabilidade ou calamidade em local restrito | Comoção nacional grave, guerra |
| Congresso | Aprova **depois** | Autoriza **antes** |
| Prazo | 30 dias + 30 | 30 dias, prorrogável; guerra, o tempo dela |

> Comandantes militares e Ministro da Defesa estão no **Conselho de Defesa**. Líderes e cidadãos, no **da República**.
`,[
['Integra, como membro nato, o Conselho de Defesa Nacional',['o Ministro das Relações Exteriores.','o Governador do Estado mais populoso.','o líder da minoria no Senado.','o Presidente do STF.','um cidadão indicado pela sociedade civil.'],'Art. 91, VI. Os líderes da maioria e da minoria integram o Conselho da República.'],
['Em matéria de competência concorrente, se a União não editar a lei de normas gerais, os Estados',['exercerão a competência legislativa plena, para atender a suas peculiaridades.','ficarão impedidos de legislar até que o Congresso Nacional edite a norma.','deverão pedir autorização ao Supremo Tribunal Federal para legislar.','transferirão a competência aos Municípios, por decreto.','aplicarão obrigatoriamente a lei do Estado mais populoso.'],'Art. 24, § 3º. Se a lei federal vier depois, ela suspende a estadual no que for contrária.']]);

aula('con-3',String.raw`
## Os cinco princípios em situações

| Situação | Princípio violado |
|---|---|
| Prefeito põe o próprio nome e foto na obra | **Impessoalidade** |
| Agente cobra documento que a lei não exige | **Legalidade** |
| Contratar parente para cargo de confiança administrativo | **Moralidade** (e impessoalidade); **Súmula Vinculante 13** |
| Esconder contrato público sem motivo de sigilo | **Publicidade** |
| Processo parado por anos sem razão | **Eficiência** |

A banca mistura princípios com **atributos** do ato ou do poder de polícia: *autoexecutoriedade, imperatividade, tipicidade* **não** são princípios do art. 37.

## Regras do art. 37 que mais aparecem
- **I:** cargos acessíveis a brasileiros e a estrangeiros, na forma da lei.
- **II:** concurso de **provas** ou de **provas e títulos**; exceção para comissão.
- **III:** validade de **até dois anos**, prorrogável **uma vez**, por igual período.
- **VIII:** reserva de vagas para **pessoas com deficiência**.
- **IX:** contratação por tempo **determinado**, para necessidade temporária de excepcional interesse público.
- **XVI:** acumulação proibida, salvo exceções e com horário compatível.

**Aprovado dentro das vagas** tem direito à nomeação durante a validade (STF).

## Responsabilidade do Estado (§ 6º)
A viatura bate em carro estacionado. O Estado indeniza **sem precisar provar culpa**: responsabilidade **objetiva**, pela teoria do **risco administrativo**. Basta **conduta + dano + ligação** entre os dois.

Depois, o Estado cobra do policial, em **ação regressiva**, se ele agiu com **dolo ou culpa**: aí é responsabilidade **subjetiva**.

Reduzem ou excluem: culpa da vítima, força maior, fato de terceiro. A vítima processa o **Estado**, não o agente diretamente (STF, Tema 940).

## Improbidade: Lei 8.429/1992, alterada em 2021
Três grupos: **enriquecimento ilícito**, **prejuízo ao erário** e **violação de princípios**. Desde 2021, todos exigem **dolo**. Não é crime: a ação é civil, sem prejuízo da penal.

## Militares dos Estados

| Pergunta | Resposta |
|---|---|
| Pode fazer greve? | **Não** (art. 142, § 3º, IV) |
| Pode ter sindicato? | **Não**; associação, sim |
| Pode se filiar a partido? | **Não**, em serviço ativo |
| Pode ser candidato? | **Sim**, se alistável |
| Quem dá a patente? | Governador |
| Justiça de quem? | **Justiça Militar estadual** para crime militar; **júri** se a vítima do crime doloso contra a vida é civil |

O STF estendeu a proibição de greve a **todas** as polícias que atuam na segurança pública (Tema 541).

> A responsabilidade do **Estado** é **objetiva**; a do **agente** é **subjetiva**. Invertidas, a alternativa está errada.
`,[
['Durante perseguição, uma viatura policial danificou um muro particular. Nos termos da Constituição, o Estado',['responde objetivamente pelo dano, com direito de regresso contra o agente em caso de dolo ou culpa.','só responde se o proprietário provar que o policial agiu com culpa grave e em desacordo com ordens superiores.','não responde, por se tratar de atividade policial.','responde apenas se houver condenação criminal.','transfere a responsabilidade ao Município.'],'Art. 37, § 6º: teoria do risco administrativo.'],
['Ao utilizar sua imagem pessoal em campanha paga com dinheiro público, a autoridade viola principalmente o princípio da',['impessoalidade.','eficiência.','tipicidade.','autoexecutoriedade.','continuidade.'],'O art. 37, § 1º, proíbe promoção pessoal na publicidade oficial.']]);

aula('con-4',String.raw`
## Dois cuidados antes de estudar
1. Este artigo **mudou em dezembro de 2026**. Questões antigas e apostilas podem ter gabarito que hoje estaria errado.
2. O edital novo dirá qual texto vale. Se ele adotar a legislação vigente na publicação, vale o **novo**.

Para comparar: em 2023, a resposta certa indicava "polícias militares e corpos de bombeiros militares" como órgãos do art. 144. Isso **continua certo**. Já a **polícia ferroviária federal**, que estava no rol, **saiu**.

## Quem não está no rol
- **Segurança privada.**
- **Bombeiro civil** (é militar o do art. 144).
- **Forças Armadas:** atuam em garantia da lei e da ordem de forma excepcional (art. 142).
- **Guarda municipal:** aparece em parágrafo próprio. O STF (Tema 656) reconheceu que pode fazer policiamento **ostensivo e comunitário**, sem investigar.
- **Polícia legislativa:** está em outros artigos.

## Ostensiva ou judiciária?

| Atividade | Quem |
|---|---|
| Patrulhar rua, fardado | **PM** |
| Investigar homicídio entre civis | **Polícia Civil** |
| Apurar crime **militar** de PM | A própria PM, por **IPM** |
| Investigar tráfico internacional | **Polícia Federal** |
| Escoltar preso e vigiar presídio | **Polícia Penal** |
| Fiscalizar BR | **PRF** |
| Incêndio, salvamento, defesa civil | **Bombeiro Militar** |

**Polícia ostensiva** é a identificada de imediato pela farda, viatura e equipamento. Age para **prevenir**. **Preservar a ordem pública** é mais amplo: inclui restaurá-la quando rompida.

**Polícia judiciária** auxilia a Justiça; **investigação** apura o crime. A Polícia Civil faz as duas, **ressalvada a competência da União** e as infrações militares.

## Subordinação
Polícias Militares, Bombeiros, Civis e Penais estaduais: **Governador**. PM e Bombeiros são, ao mesmo tempo, **reserva do Exército**. "Reserva do Exército" não quer dizer que o Exército comande a PM no dia a dia.

## Segurança viária (§ 10)
Educação, engenharia e **fiscalização de trânsito** para a mobilidade eficiente. Cabe a Estados, DF e Municípios, por seus órgãos e agentes de trânsito.

## Remuneração (§ 9º)
Policiais recebem por **subsídio**, parcela única.

## O rol é fechado?
Para o STF, os Estados não podem criar órgão de segurança fora do modelo da Constituição Federal. Por isso, qualquer novidade, como a polícia municipal, precisou de **emenda**.

> **"Dever do Estado, direito e responsabilidade de todos."** A banca troca por "dever de todos" ou "direito do Estado".
`,[
['A apuração de infrações penais comuns, sem natureza militar e sem interesse da União, cabe',['à Polícia Civil.','à Polícia Militar.','à Polícia Penal.','ao Corpo de Bombeiros Militar.','à Polícia Rodoviária Federal.'],'Art. 144, § 4º: polícia judiciária e apuração, exceto as militares.'],
['As Polícias Militares, segundo a Constituição Federal,',['são forças auxiliares e reserva do Exército e subordinam-se aos Governadores.','subordinam-se ao Ministro da Defesa.','integram as Forças Armadas em tempo de paz.','exercem com exclusividade as funções de polícia judiciária dos Estados.','são facultativas para os Estados.'],'A condição de reserva do Exército não retira a subordinação ao Governador.']]);

aula('con-5',String.raw`
## Como o assunto aparece
A banca costuma perguntar **quem faz o quê**: quem confere o posto, quem comanda, qual atividade é da PM. As respostas estão em poucos artigos.

## Servidores militares (art. 46)
Integram a PM **e** o Corpo de Bombeiros Militar. Os oficiais têm patentes asseguradas em plenitude, na ativa, na reserva ou reformados. **Títulos, postos e uniformes** são privativos deles.

| Ato | Autoridade |
|---|---|
| Posto e patente de **oficial** | **Governador** |
| Graduação de **praça** da PM | **Comandante-Geral da PM** |
| Graduação de praça bombeiro | Comandante-Geral dos **Bombeiros** |

## Vencimentos e estatuto (arts. 47 e 48)
- O **soldo** nunca será inferior ao **salário mínimo**.
- Direitos, deveres, ingresso, jornada e inatividade ficam em **estatuto próprio**, de iniciativa do **Governador**. É a **Lei 7.990/2001**.

## Segurança pública (arts. 146 a 148)
**Polícia Civil (147):** dirigida por **delegado de carreira**, bacharel em Direito, com concurso. Polícia judiciária e apuração, menos as militares.

**Polícia Militar (148):** força pública estadual, **permanente**, com base em hierarquia e disciplina. Atividades:
1. polícia ostensiva de segurança, **trânsito urbano e rodoviário**, **florestas e mananciais**, prevenção criminal, preservação e **restauração** da ordem;
2. **instrução e orientação das guardas municipais**, onde houver;
3. **polícia judiciária militar**, em relação a seus integrantes;
4. **garantia do poder de polícia** de outros órgãos: fazenda, saúde, meio ambiente, uso do solo, patrimônio cultural.

**O que saiu da PM em 2014:** defesa civil, combate a incêndio, busca e salvamento. Tudo foi para o Corpo de Bombeiros Militar, pela **Emenda 20/2014**. Apostila antiga ainda traz o texto velho.

## Exemplos para fixar
- Fiscal sanitário é impedido de fechar um matadouro irregular: a PM **garante** a ação dele. Quem interdita é o fiscal.
- PM comete crime militar: a apuração inicial é da própria corporação, por inquérito policial militar.
- Incêndio em mata: combate é dos Bombeiros; a fiscalização ostensiva de crime ambiental é da PM.

## Princípios e a questão racial
A Constituição baiana tem capítulo próprio, "**Do Negro**" (arts. 286 a 290), que também cai em Igualdade Racial. Publicidade estadual com **mais de duas pessoas** deve incluir uma da raça negra.

## Datas e símbolos
**2 de Julho** é a data magna do Estado. A capital é **Salvador**. O governador é eleito para quatro anos, com uma reeleição seguida.

> Incêndio e salvamento **não** são mais da PM da Bahia. São do Corpo de Bombeiros Militar.
`,[
['Segundo a Constituição do Estado da Bahia, a graduação dos praças da Polícia Militar é conferida',['pelo Comandante-Geral da Polícia Militar.','pelo Governador do Estado.','pelo Secretário da Segurança Pública.','pela Assembleia Legislativa.','pelo Comandante do Exército na região.'],'O Governador confere posto e patente aos oficiais. A graduação dos praças cabe ao Comandante-Geral.'],
['Conforme a Constituição do Estado da Bahia, o soldo do militar estadual',['nunca será inferior ao salário mínimo.','será fixado pelo Município de lotação.','será igual para oficiais e praças.','será definido por decreto do Comandante-Geral.','não poderá ser alterado por lei.'],'Art. 47, § 1º.']]);

aula('dh-0',String.raw`
## O texto é curto: conheça os artigos
A Declaração aparece em **todas** as provas recentes da PMBA que analisamos (2017, 2020 e 2023). A cobrança é quase literal: a alternativa errada acrescenta uma **exceção que não existe**.

| Artigo | O que garante | Exceção falsa que a banca inventa |
|---|---|---|
| 2º | Direitos sem distinção, **inclusive** pela condição política ou jurídica do país | "salvo pela condição política do país" |
| 4º | Ninguém será escravo ou servo | "salvo em guerra" |
| 5º | Ninguém será torturado | "salvo em guerra declarada" |
| 9º | Ninguém será preso, detido ou **exilado** arbitrariamente | "salvo ordem administrativa" |
| 11 | Inocente até prova em **julgamento público**, com defesa | "até a denúncia" |
| 11, 2 | Sem crime sem lei anterior; pena **não** pode ser mais grave que a da época | "admite-se pena mais grave" |
| 13 | Circular e residir; **sair** de qualquer país, inclusive o próprio, e **voltar** | "exceto do próprio país" |

**Nas proibições da escravidão e da tortura, não há exceção.**

## Asilo (art. 14)
Direito de procurar e gozar asilo em caso de **perseguição**. **Não** vale se a perseguição é legitimamente motivada por **crime de direito comum** ou por atos contrários aos propósitos da ONU. Aqui a exceção **existe**.

## Família e casamento (art. 16)
- Homens e mulheres **de maior idade** podem casar, sem restrição de raça, nacionalidade ou religião.
- Direitos iguais no casamento, **durante** e na **dissolução**.
- Só com **livre e pleno consentimento** dos noivos.
- A família é o núcleo natural da sociedade e tem proteção **da sociedade e do Estado**.

## Outros pontos
- **15:** direito a uma nacionalidade e a **mudar** de nacionalidade.
- **17:** propriedade, só ou em sociedade.
- **18:** religião, inclusive **mudar** de crença e manifestá-la em público.
- **20:** ninguém é obrigado a se associar.
- **21:** voto secreto, eleições periódicas, acesso igual ao **serviço público**.
- **23:** trabalho, salário igual por trabalho igual, sindicatos.
- **24:** repouso, lazer e **férias remuneradas**.
- **25:** cuidados especiais à maternidade e à infância; crianças nascidas **dentro ou fora** do casamento têm a mesma proteção.
- **26:** instrução **elementar obrigatória e gratuita**; a superior, baseada no **mérito**. Os **pais** escolhem o gênero de instrução.
- **29:** todos têm **deveres** com a comunidade; limites só por **lei**.

## Natureza jurídica
Nasceu como **resolução** da Assembleia Geral da ONU: orienta, não é tratado. Com os dois Pactos de 1966, forma a **Carta Internacional dos Direitos Humanos**.

## Gerações ou dimensões
1. **Liberdade:** civis e políticos. O Estado se abstém.
2. **Igualdade:** sociais, econômicos e culturais. O Estado presta.
3. **Fraternidade:** meio ambiente, paz, desenvolvimento.

O termo **dimensão** é preferido, porque uma não substitui a outra.

> Viu "**salvo**" ou "**exceto**" numa alternativa da Declaração? Desconfie. A exceção verdadeira mais cobrada é a do **asilo**.
`,[
['Segundo a Declaração Universal dos Direitos Humanos, todo ser humano tem direito de',['deixar qualquer país, inclusive o próprio, e a ele regressar.','deixar qualquer país, exceto o próprio.','circular apenas com autorização administrativa.','residir em qualquer país, sem observar leis.','sair do país somente em tempo de paz.'],'Art. 13, item 2.'],
['De acordo com a Declaração Universal, o casamento',['não será válido senão com o livre e pleno consentimento dos nubentes.','pode ser imposto pela família em caso de costume local.','depende de igual nacionalidade.','garante direitos maiores ao homem na dissolução.','é restrito a pessoas da mesma religião.'],'Art. 16, item 2.'],
['Sobre a proibição da tortura na Declaração Universal, é correto afirmar que',['não admite exceção.','é suspensa em caso de guerra.','não alcança presos condenados.','depende de lei nacional.','vale apenas para nacionais.'],'Art. 5º: ninguém será submetido à tortura.']]);

aula('dh-1',String.raw`
## Convenção Americana, artigo por artigo no que cai

**Criança (art. 19).** Toda criança tem direito às medidas de proteção que sua condição de menor exige, por parte da **família, da sociedade e do Estado**. É o mesmo trio do art. 227 da Constituição. Caiu em 2023. Cuidado: a frase sobre crianças nascidas "dentro ou fora do matrimônio" gozarem da mesma **proteção social** é da **Declaração Universal**, não do Pacto.

**Circulação e residência (art. 22).** Também caiu em 2023.
- Quem está **legalmente** no país circula e reside livremente.
- Pode sair de qualquer país, **inclusive do próprio**.
- Restrição só por **lei**, na medida indispensável em sociedade democrática, para prevenir infrações penais ou proteger segurança, ordem, **moral ou saúde públicas** e direitos dos outros.
- Em **zonas determinadas**, a lei pode restringir por interesse público.
- O **nacional** não pode ser expulso nem impedido de entrar.
- O estrangeiro em situação legal só sai por **decisão conforme a lei**.
- **Expulsão coletiva de estrangeiros: proibida**, sem exceção.
- Ninguém é entregue a país, **seja ou não o de origem**, onde sua vida ou liberdade corra risco por raça, religião, nacionalidade, condição social ou opinião política (**não devolução**).

**Asilo.** Por delitos **políticos** ou comuns conexos com políticos, **de acordo com** a lei de cada Estado e as convenções.

**Reunião e associação (15 e 16).** Pacíficas e sem armas. A lei pode restringir, e até **proibir**, a associação para **Forças Armadas e polícia**.

**Família (17).** Casamento com consentimento livre; iguais direitos dos cônjuges; filhos **dentro e fora** do casamento com iguais direitos.

**Propriedade (21).** Uso pode ser subordinado ao **interesse social**; desapropriação com **indenização justa**.

## Integridade e liberdade
- Presos **processados** separados dos **condenados**.
- Menores separados dos adultos e levados a tribunal especializado.
- A pena privativa busca a **reforma e a readaptação social**.
- Preso é informado das razões da detenção e levado **sem demora** a um juiz.

## Garantias judiciais (art. 8º)
Presunção de inocência; tradutor gratuito; comunicação prévia e detalhada da acusação; tempo e meios para defesa; não ser obrigado a depor contra si; **recorrer a juiz ou tribunal superior**. Processo penal **público**, em regra. Absolvido não é julgado de novo pelos **mesmos fatos**.

## Quem fiscaliza

| Comissão Interamericana | Corte Interamericana |
|---|---|
| **Washington** | **San José, Costa Rica** |
| 7 membros | 7 juízes |
| Recebe **petição de pessoas**, grupos e ONGs | Só **Estados** e a **Comissão** podem levar caso |
| Recomenda | **Julga**; sentença definitiva e inapelável |

Antes da petição, é preciso **esgotar os recursos internos**, salvo demora injustificada. Prazo: **6 meses** da decisão final. A Lei Maria da Penha nasceu de caso levado à **Comissão**.

> Vítima **não** aciona a Corte diretamente. Ela vai à **Comissão**.
`,[
['Segundo a Convenção Americana sobre Direitos Humanos, a expulsão coletiva de estrangeiros é',['proibida.','permitida em caso de crise econômica.','permitida por decreto presidencial.','permitida apenas em tempo de guerra.','permitida para quem está ilegal.'],'Art. 22, item 9, sem ressalvas.'],
['Podem submeter um caso à decisão da Corte Interamericana de Direitos Humanos',['somente os Estados-Partes e a Comissão.','qualquer pessoa, diretamente.','apenas organizações não governamentais.','os Municípios.','os sindicatos de cada país.'],'A pessoa apresenta petição à Comissão, que pode levar o caso à Corte.'],
['Conforme o Pacto de São José, o exercício do direito de circulação pode ser restringido',['em virtude de lei, na medida indispensável, para proteger, por exemplo, a saúde pública.','por simples ordem verbal da autoridade policial, sempre que ela julgar conveniente.','em razão da opinião política da pessoa.','por decisão de empresa privada.','somente para brasileiros naturalizados.'],'Art. 22, item 3: exige lei, necessidade e finalidade legítima.']]);

aula('dh-2',String.raw`
## Aprenda pelo conteúdo, não só pelo número
Em 2023, a banca copiou trechos sobre **educação e cultura** e perguntou o que estava certo. Tudo estava. Leia as ideias centrais de cada artigo.

**Trabalho (6º e 7º).** Direito de ganhar a vida com trabalho **livremente escolhido**. Condições: salário **equitativo**, igual por trabalho de igual valor, **mulheres com condições não inferiores às dos homens**; segurança e higiene; igual oportunidade de promoção; descanso, férias remuneradas.

**Sindicatos e greve (8º).** Fundar e filiar-se livremente. Greve **conforme as leis de cada país**. Pode haver restrição legal para Forças Armadas, **polícia** e administração.

**Família (10).** Proteção especial às mães antes e depois do parto, com licença remunerada. Crianças protegidas da exploração; idade mínima para o trabalho.

**Nível de vida (11).** Alimentação, vestimenta e moradia adequadas; **estar livre da fome**; melhoria **contínua**.

**Saúde (12).** O mais alto nível possível de saúde **física e mental**. Reduzir mortalidade infantil, melhorar higiene do trabalho e do ambiente, prevenir epidemias.

## Educação (13): detalhe a detalhe
A educação deve visar ao **pleno desenvolvimento da personalidade** e do sentido de dignidade, preparar para uma **sociedade livre**, favorecer a tolerância entre nações e grupos **raciais, étnicos ou religiosos**.

| Nível | Regra |
|---|---|
| **Primária** | **Obrigatória** e acessível **gratuitamente** a todos |
| **Secundária** | Generalizada e acessível; gratuidade **progressiva** |
| **Superior** | Acessível conforme a **capacidade**; gratuidade **progressiva** |

- Os **pais** podem escolher escola distinta da pública.
- **Indivíduos e entidades** podem criar e dirigir escolas, se respeitarem os princípios do Pacto e os **padrões mínimos** do Estado.
- Quem ainda não garante a primária gratuita deve elaborar, em **dois anos**, plano para implantá-la (art. 14).

## Cultura e ciência (15)
Cada indivíduo pode **participar da vida cultural**, **desfrutar do progresso científico** e ter protegidos os interesses **morais e materiais** de suas obras. Sem idade mínima. O Estado respeita a **liberdade de pesquisa e criação**.

## Obrigações do Estado
- Agir até o **máximo dos recursos** disponíveis, de forma **progressiva**.
- Não discriminar: isso é **imediato**.
- Enviar **relatórios** sobre os avanços.
- Limitações, só por **lei** e para o bem-estar geral em sociedade democrática (art. 4º).

> Primária: obrigatória **e** gratuita. Superior: gratuidade **progressiva** e acesso por **capacidade**. A troca é clássica.
`,[
['Segundo o Pacto Internacional dos Direitos Econômicos, Sociais e Culturais, a educação primária deve ser',['obrigatória e acessível gratuitamente a todos.','facultativa e paga.','gratuita apenas para órfãos.','acessível conforme a capacidade de cada um.','oferecida somente por entidades privadas.'],'Art. 13. O critério da capacidade vale para o ensino superior.'],
['Sobre o direito de greve no Pacto Internacional dos Direitos Econômicos, Sociais e Culturais, é correto afirmar que',['a lei pode restringi-lo para membros das forças armadas e da polícia.','é proibido em todos os países.','é garantido a todos, sem que a lei possa fixar qualquer limite.','só existe para servidores públicos.','depende de autorização da ONU.'],'O art. 8º admite restrições legais a essas categorias.']]);

aula('dh-3',String.raw`
## O tipo de questão que caiu
A banca listou compromissos e pediu **de qual documento** cada um saiu. Para acertar, reconheça o **estilo**:

| Se o texto fala em | É provável que seja |
|---|---|
| "**Estamos determinados a**", empoderamento, meninas, participação dos homens na igualdade, pobreza e gênero | **Declaração de Pequim** |
| "**Os Estados Partes reconhecem**", salário equitativo, sindicatos, nível de vida | **PIDESC** |
| "**Todo ser humano**", "ninguém será" | **Declaração Universal** |
| "**Toda pessoa**", Comissão, Corte, asilo por delito político | **Pacto de São José** |
| "**Discriminação contra a mulher**" com deveres do Estado e comitê | **CEDAW** |

## Compromissos de Pequim com outras palavras
- **Encorajar os homens** a participar das ações pela igualdade.
- Promover a **independência econômica** das mulheres, inclusive pelo emprego.
- Desenvolvimento **centrado na pessoa**, com educação básica, educação permanente, alfabetização, capacitação e **atenção primária à saúde** de meninas e mulheres.
- Prevenir e eliminar **toda violência** contra mulheres e meninas.
- Garantir acesso igual a **recursos**, terra, crédito, ciência, tecnologia, informação.
- Reconhecer o direito das mulheres de controlar sua **saúde**, em especial a **fertilidade**.
- Adotar a **perspectiva de gênero** em políticas e programas.
- Reconhecer barreiras múltiplas: raça, idade, idioma, etnia, deficiência, origem indígena.

## O que Pequim não faz
- **Não** cria tribunal nem crime.
- **Não** é tratado ratificado por decreto.
- **Não** trata de salário com a fórmula "salário equitativo e remuneração igual por trabalho de igual valor": essa redação é do **PIDESC**, art. 7º.

## Linha do tempo dos direitos das mulheres no Brasil

| Ano | Marco |
|---|---|
| 1932 | Voto feminino |
| 1962 | Estatuto da Mulher Casada: fim da autorização do marido para trabalhar |
| 1977 | Divórcio |
| 1985 | Primeira Delegacia da Mulher |
| 1988 | Constituição: igualdade em direitos e obrigações |
| 1996 | Convenção de **Belém do Pará** promulgada (Decreto 1.973) |
| 2002 | CEDAW com novo decreto (4.377) |
| 2006 | Lei Maria da Penha |
| 2015 | Feminicídio como qualificadora |
| 2024 | Feminicídio como crime autônomo |

**Convenção de Belém do Pará (1994)** é da **OEA** e trata da violência contra a mulher na esfera pública e privada. Não confunda com **Pequim**, da **ONU**, mais ampla.

> Pequim: **ONU, 1995, declaração**. Belém do Pará: **OEA, 1994, tratado**.
`,[
['Encorajar os homens a participar plenamente das ações voltadas à igualdade é compromisso expresso',['da Declaração de Pequim.','da Constituição da Bahia.','do Pacto de São José da Costa Rica.','da Convenção contra a Tortura.','do Código Penal Militar.'],'A Declaração de 1995 envolve os homens como parte da solução.'],
['A Declaração de Pequim, de 1995, é documento',['resultante de conferência da ONU, com compromissos políticos sobre igualdade de gênero.','da OEA, com tribunal próprio para julgar os Estados que o descumprirem.','que tipifica o crime de feminicídio no Brasil.','que criou a Lei Maria da Penha.','restrito aos direitos trabalhistas.'],'Não é tratado e não cria crimes; orienta políticas públicas.']]);

aula('adm-0',String.raw`
## Para que existe a Administração
Para realizar o **interesse público**, por quatro atividades:

| Atividade | Exemplo |
|---|---|
| **Serviço público** | Escola, hospital, transporte |
| **Polícia administrativa** | Alvará, fiscalização sanitária |
| **Fomento** | Incentivo à cultura, bolsa, crédito |
| **Intervenção** | Desapropriação, regulação de mercado |

A questão de 2023 pediu a alternativa que resumia esse objetivo. As erradas diziam que a Administração só cuida de segurança, que não se envolve com cultura ou que o **costume** pode vencer a **lei**. Costume **não** se sobrepõe à lei.

**Interesse público primário:** da coletividade. **Secundário:** do Estado como pessoa, como arrecadar. O primeiro prevalece.

## Legalidade: particular e administrador

| Particular | Administrador |
|---|---|
| Faz tudo o que a lei **não proíbe** | Só faz o que a lei **autoriza** |

Agir licitamente é agir **conforme o ordenamento**. Vontade pessoal, bom motivo ou justificativa escrita não substituem a lei.

## Órgão e entidade

| Órgão | Entidade |
|---|---|
| **Não** tem personalidade jurídica | **Tem** personalidade jurídica |
| Nasce por **desconcentração** | Nasce por **descentralização** |
| PM, Secretaria de Segurança | Detran-BA, UNEB, Banco do Brasil |

**Autarquia:** criada **por lei**, direito público (INSS, Detran). **Empresa pública:** autorizada por lei, direito privado, capital **todo** público (Caixa). **Sociedade de economia mista:** capital misto, sempre **S.A.** (Petrobras). **Fundação pública:** patrimônio com finalidade social.

A entidade não é **subordinada** ao ente que a criou: sofre **tutela** ou controle de finalidade.

## Princípios implícitos em situações
- **Supremacia do interesse público:** desapropriar para fazer uma escola.
- **Indisponibilidade:** o agente não pode "perdoar" multa por amizade.
- **Razoabilidade e proporcionalidade:** meio adequado, necessário e na medida.
- **Autotutela (Súmula 473 do STF):** a Administração **anula** ato ilegal e **revoga** ato legal inconveniente.
- **Motivação:** dizer o porquê do ato.
- **Segurança jurídica:** respeitar situações consolidadas.
- **Continuidade:** serviço essencial não para.

## Ato administrativo em meia página
**Requisitos (COFIFOMOB):** **co**mpetência, **fi**nalidade, **fo**rma, **mo**tivo, **ob**jeto.
**Atributos (PATI):** **p**resunção de legitimidade, **a**utoexecutoriedade, **t**ipicidade, **i**mperatividade.

| | Anulação | Revogação |
|---|---|---|
| Motivo | **Ilegalidade** | Conveniência |
| Quem | Administração ou Judiciário | Só a Administração |
| Efeito | Retroage (*ex tunc*) | Daí em diante (*ex nunc*) |

Este tema caiu em **2017** e pode voltar.

> Judiciário **anula**, mas não **revoga** ato de outro Poder.
`,[
['A Administração Pública pode rever seus próprios atos, anulando os ilegais e revogando os inconvenientes. Trata-se do princípio da',['autotutela.','impessoalidade.','especialidade.','publicidade.','continuidade.'],'Súmula 473 do STF.'],
['O atributo do ato administrativo pelo qual se consideram verdadeiros, até prova em contrário, os fatos alegados pela Administração é a',['presunção de legitimidade e veracidade.','autoexecutoriedade.','imperatividade.','tipicidade.','discricionariedade.'],'A presunção é relativa: admite prova em contrário.'],
['Criada por lei específica, com personalidade jurídica de direito público, para exercer atividade típica do Estado, a entidade é',['autarquia.','sociedade de economia mista.','empresa pública.','órgão autônomo.','organização social.'],'Empresa pública e sociedade de economia mista têm personalidade de direito privado.']]);

aula('adm-1',String.raw`
## Poder de polícia: definição que caiu
É a atividade do Estado que **limita ou disciplina direitos** em benefício do **interesse público**. Está no art. 78 do Código Tributário Nacional.

A banca inverte: "limita o interesse público em favor do indivíduo" é **falso**.

**Ciclo de polícia**
1. **Ordem:** a lei proíbe ou condiciona.
2. **Consentimento:** licença ou autorização.
3. **Fiscalização.**
4. **Sanção:** multa, interdição, apreensão.

## Polícia administrativa ou judiciária: casos

| Situação | Qual |
|---|---|
| Interditar bar sem alvará | Administrativa |
| Blitz para fiscalizar habilitação | Administrativa |
| Investigar quem matou | **Judiciária** |
| Patrulhamento preventivo da PM | Administrativa, de segurança (ostensiva) |
| Cumprir mandado de prisão | Judiciária |

A administrativa trata de **ilícito administrativo**; a judiciária, de **ilícito penal**. "A polícia administrativa atua quando há ilícito penal" foi alternativa **errada**.

## Vinculado e discricionário
- **Licença** para construir, com requisitos cumpridos: **vinculada**.
- **Autorização** para fechar a rua em festa: **discricionária**.

Discricionariedade não é arbitrariedade. Existe **dentro da lei**; o Judiciário controla a legalidade e a razoabilidade.

## Abuso de poder: identifique

| Caso | Tipo |
|---|---|
| Soldado aplica sanção que só o comandante pode aplicar | **Excesso** (competência) |
| Comandante transfere desafeto para puni-lo | **Desvio** (finalidade) |
| Autoridade deixa de decidir por capricho | **Omissão** |

Toda conduta fora dos limites da lei que produz resultado ilegítimo é **abuso de poder**. Exercício **regular** de direito é o contrário disso.

**Crime de abuso de autoridade:** Lei 13.869/2019. Exige finalidade específica de prejudicar, beneficiar, ou agir por mero capricho ou satisfação pessoal. Divergência na interpretação da lei **não** configura abuso.

## Hierárquico e disciplinar
**Hierárquico:** dar ordens, fiscalizar, rever atos, **delegar** (passar atribuição) e **avocar** (chamar para si, temporariamente).
**Não se delega (Lei 9.784/1999):** ato **normativo**, decisão de **recurso** e competência **exclusiva**. Regra: **NO-R-EX**.

**Disciplinar:** pune **servidores** e particulares com **vínculo especial**, como contratado, aluno de escola pública, preso. Multar motorista comum é poder de **polícia**, não disciplinar.

## Regulamentar
O chefe do Executivo detalha a lei por **decreto**. Não cria direito nem obrigação nova. **Decreto autônomo** (art. 84, VI): organizar a administração sem aumentar despesa nem criar órgão, e extinguir cargo **vago**.

## Uso da força pela PM
**Lei 13.060/2014:** prioridade a instrumentos de menor potencial ofensivo. **Não** é legítimo usar arma de fogo contra pessoa em fuga **desarmada** que não represente risco, nem contra veículo que fura bloqueio, **salvo** risco de morte ou lesão.

> Punir quem **trabalha** para o Estado: disciplinar. Multar **qualquer um**: polícia.
`,[
['Autoridade competente que remove servidor com o fim de prejudicá-lo, e não de atender ao serviço, pratica',['desvio de poder.','excesso de poder.','exercício regular de direito.','ato vinculado válido.','delegação de competência.'],'A autoridade é competente, mas busca finalidade diversa do interesse público.'],
['A multa aplicada pela vigilância sanitária a um restaurante particular decorre do poder',['de polícia.','disciplinar.','hierárquico.','regulamentar.','constituinte.'],'O restaurante não tem vínculo especial com a Administração. É limitação geral imposta a particulares.']]);

aula('adm-2',String.raw`
## Agentes públicos: o gênero

| Espécie | Exemplo |
|---|---|
| **Agentes políticos** | Governador, deputado, secretário |
| **Servidores estatutários** | Professor efetivo, delegado |
| **Empregados públicos** | Funcionário da Caixa |
| **Temporários** | Recenseador do IBGE |
| **Militares** | PM, bombeiro, Forças Armadas |
| **Particulares em colaboração** | Jurado, mesário |

O policial militar é **militar do Estado**, com estatuto próprio. Não é servidor civil.

## Cargo, emprego, função: teste
- Tem **lei** e **estatuto**? Cargo.
- Tem **carteira assinada** com concurso? Emprego.
- É só **conjunto de tarefas**, sem cargo próprio? Função.

Todo cargo tem função. Nem toda função tem cargo.

## Comissão ou confiança

| Cargo em comissão | Função de confiança |
|---|---|
| Servidor ou **pessoa de fora**, com percentual mínimo de efetivos fixado em lei | **Só** servidor **efetivo** |
| Livre nomeação e **exoneração** | Livre designação e dispensa |
| **Direção, chefia, assessoramento** | **Direção, chefia, assessoramento** |

Nenhum dos dois serve para tarefa técnica comum.

## Do concurso à estabilidade
**Nomeação** (provimento) → **posse** (investidura) → **exercício** → **estágio probatório** (36 meses) → **estabilidade** (3 anos + avaliação).

Reprovado no estágio é **exonerado**, com direito de defesa. Não é punição.

**Exoneração** não é castigo. **Demissão** é **punição**.

## Provimento derivado: histórias
- João foi demitido, provou inocência e voltou: **reintegração**.
- Quem ocupava a vaga de João e era estável volta ao cargo antigo: **recondução**.
- Maria estava aposentada por doença e sarou: **reversão**.
- Pedro perdeu parte da visão e foi para cargo compatível: **readaptação**.
- O cargo de Ana foi extinto, ela ficou em **disponibilidade** com salário proporcional e depois voltou: **aproveitamento**.

**Remoção não é provimento:** é deslocamento de lotação. **Transferência** e **ascensão** foram consideradas inconstitucionais como provimento. Em 2023, a banca pôs remoção e transferência nas alternativas erradas.

## Vacância
Exoneração, demissão, promoção, readaptação, aposentadoria, posse em cargo inacumulável, falecimento.

## Remuneração
**Vencimento:** valor básico. **Remuneração:** vencimento mais vantagens. **Subsídio:** parcela **única**, usada para policiais. **Teto:** subsídio dos ministros do **STF**.

> **Exonerar** não pune. **Demitir** pune. Marque essa diferença.
`,[
['O retorno à ativa do servidor estável cuja demissão foi invalidada por decisão administrativa ou judicial denomina-se',['reintegração.','reversão.','recondução.','readaptação.','remoção.'],'Reversão é o retorno do aposentado; recondução, a volta ao cargo anterior.'],
['As funções de confiança, segundo a Constituição, são exercidas',['exclusivamente por servidores ocupantes de cargo efetivo.','por qualquer cidadão.','por empregados terceirizados.','apenas por militares.','por pessoas aprovadas em processo seletivo simplificado.'],'Art. 37, V. Destinam-se a direção, chefia e assessoramento.']]);

aula('adm-3',String.raw`
## Onde a banca procura questões
Na primeira parte do Estatuto, as cobranças de 2017, 2019 e 2023 foram **ingresso**, **escala hierárquica** e **provimento**. Domine essas três listas.

## Hierarquia e disciplina: a definição
- **Hierarquia:** organização da autoridade em **níveis diferentes**, com respeito à sequência de autoridade.
- **Disciplina:** rigorosa observância e **acatamento integral** de leis, regulamentos, normas e disposições.

A banca troca uma pela outra. **Hierarquia = níveis. Disciplina = cumprimento.** As duas valem entre policiais da ativa, da reserva e reformados.

## Ingresso (arts. 5º e 6º)

| Requisito | Detalhe |
|---|---|
| Nacionalidade | Brasileiro **nato ou naturalizado** |
| Idade | **18 a 30** anos |
| Altura | **1,60 m** homens; **1,55 m** mulheres |
| Habilitação | **CNH B** |
| Quitação | Militar e eleitoral |
| Conduta | Idoneidade moral, por folha corrida |
| Saúde | Exames médicos, físicos e **psicológicos** |

Ingressa por **concurso público**, de provas ou provas e títulos, com **matrícula em curso** de formação. Troca clássica: exigir brasileiro **nato** está errado.

> Confira no edital novo se idade, altura e habilitação foram mantidas. A lei pode ter sido alterada até lá.

## Escala e antiguidade
**Posto** é de oficial; **graduação**, de praça. Entre iguais, vale a **antiguidade**, contada da data da promoção ou nomeação. Aspirante-a-Oficial e alunos são **praças especiais**, não oficiais.

**Ordem dos oficiais:** Coronel > Tenente-Coronel > Major > Capitão > 1º Tenente.
**Ordem dos praças:** Subtenente > 1º Sargento > Cabo > Soldado.

## Provimento (arts. 12 a 14)
- **Nomeação:** permanente, para carreira; temporária, para cargo de livre nomeação.
- **Reversão:** volta ao **serviço ativo**, por exemplo quando acaba o motivo da agregação.
- **Reintegração:** volta após demissão invalidada.

A resposta de 2023 foi **nomeação e reintegração**. As erradas traziam **remoção** e **transferência**.

## Agregação
O policial continua na ativa, mas **deixa de ocupar vaga** e fica **sem número**. Exemplos:
- cargo policial-militar fora do quadro da PM;
- espera de transferência para a reserva;
- incapacidade temporária; mais de **12 meses** de licença para tratar da própria saúde;
- licença para interesse particular ou para acompanhar cônjuge.

O agregado **segue sujeito** à disciplina. **Quem agrega:** Governador, os oficiais; Comandante-Geral, os praças.

## Excedente
Situação **transitória** e **automática**: por exemplo, reverteu ao quadro completo ou foi promovido por **bravura** sem vaga. Diferente do agregado, ele **mantém número** e direitos, à espera da vaga.

## Compromisso
Depois de ingressar, o policial presta **compromisso de honra**, com aceitação consciente dos deveres.

> **Agregado** sai da vaga. **Excedente** não achou vaga.
`,[
['Segundo a Lei Estadual nº 7.990/2001, a organização em carreira da autoridade em níveis diferentes, dentro da estrutura da Polícia Militar, corresponde ao conceito de',['hierarquia.','disciplina.','antiguidade.','agregação.','subordinação funcional civil.'],'Art. 3º, § 1º. Disciplina é o acatamento das leis e regulamentos.'],
['É requisito de ingresso na PMBA, conforme o Estatuto,',['ser brasileiro nato ou naturalizado.','ser brasileiro nato.','ter no mínimo 21 anos.','possuir habilitação na categoria D.','ter estatura mínima de 1,65 m para ambos os sexos.'],'Art. 5º, I. No texto do Estatuto, a idade vai de 18 a 30 anos (a Lei federal 15.598/2026 fixou o máximo em 35), e a habilitação exigida é a categoria B.'],
['O policial militar da ativa que deixa de ocupar vaga na escala hierárquica do seu Quadro, nela permanecendo sem número, está na situação de',['agregado.','excedente.','desertor.','reformado.','desaparecido.'],'Art. 21 do Estatuto.']]);

aula('adm-4',String.raw`
## Valores: decore por exclusão (art. 37)

| Da organização | Do profissional |
|---|---|
| Dignidade do homem, disciplina, hierarquia, credibilidade, ética, efetividade, **solidariedade**, capacitação profissional, doutrina, tradição | Eficiência e eficácia, espírito profissional, aparência pessoal, autoestima, profissionalismo, bravura, **solidariedade**, dedicação |

Pense: o que **eu** demonstro (bravura, aparência, dedicação) é do **profissional**. O que sustenta a **instituição** (hierarquia, doutrina, tradição) é da **organização**.

## Ética policial (art. 39)
Conduta irrepreensível **em serviço e fora dele**. Alguns preceitos:
- amar a **verdade** e a responsabilidade;
- respeitar a **dignidade da pessoa humana**;
- cumprir ordens, **exceto as manifestamente ilegais**;
- ser justo e imparcial;
- praticar a solidariedade;
- ser discreto e **não tratar de matéria sigilosa** fora do lugar próprio;
- **não** usar o posto ou a graduação para obter **vantagem pessoal**.

## Ordem ilegal
Ordem **manifestamente ilegal** não obriga. Se o soldado cumpre ordem que qualquer pessoa veria como criminosa, ele **também responde**. Se a ilegalidade não era evidente, responde só o superior (art. 22 do Código Penal).

## Comércio (art. 40)
PM da ativa **não pode** administrar, gerenciar empresa ou comerciar. **Pode** ser **acionista ou quotista**. Oficiais do Quadro Complementar podem exercer a profissão técnica no meio civil, se compatível.

## Transgressões (art. 51): exemplos
Não levar ao superior falta que presenciou; retardar ordem sem justificativa; **simular doença**; faltar ou atrasar sem justificativa; **permutar serviço** sem permissão; abandonar serviço; portar arma sem registro; usar insígnia não regulamentar.

## Sanções: qual cabe

| Caso | Sanção |
|---|---|
| Descumprir dever funcional leve | **Advertência**, sempre **por escrito** |
| **Reincidir** em falta punida com advertência | **Detenção**, até 30 dias, em **área livre do quartel** |
| Tortura, corrupção, tráfico, deserção, improbidade, homicídio qualificado | **Demissão** |
| Inativo que praticou falta grave | **Cassação de proventos** |

**"Censura", "suspensão" e "prisão disciplinar"** não estão na lista do art. 52. A banca costuma inserir uma delas.

A violência ou tortura contra cidadão leva à demissão **mesmo fora do serviço**. **Deixar de punir** transgressor nos casos de demissão também gera demissão.

**Dosagem (art. 53):** natureza e gravidade, antecedentes, danos, agravantes e atenuantes.

## Três responsabilidades ao mesmo tempo
Um policial agride um cidadão sem motivo. Pode sofrer **processo criminal**, **sanção disciplinar** e **cobrança** do que o Estado indenizou. São independentes.

Só a absolvição que **nega o fato** ou **nega a autoria** derruba a punição administrativa. Absolvição por **falta de provas** **não** derruba.

Desconto por prejuízo ao erário: parcelas de até **um terço** da remuneração.

## Apuração
- Autoridade ciente é **obrigada** a apurar.
- **Sindicância** (art. 60) pode levar a arquivamento, processo disciplinar, inquérito policial militar.
- **Processo administrativo disciplinar:** contraditório e **ampla defesa**.
- **Afastamento preventivo:** cautela, não punição.

> Absolvido por **falta de provas** ainda pode ser punido na esfera administrativa.
`,[
['Não está entre as sanções disciplinares previstas no art. 52 do Estatuto dos Policiais Militares da Bahia',['a suspensão por noventa dias.','a advertência.','a detenção.','a demissão.','a cassação de proventos de inatividade.'],'O rol traz advertência, detenção, demissão e cassação de proventos.'],
['Policial militar foi absolvido no processo criminal por falta de provas. Quanto à responsabilidade administrativa pelo mesmo fato,',['ela pode subsistir, pois a absolvição não negou o fato nem a autoria.','ela fica automaticamente afastada.','ela só existiria se houvesse condenação criminal.','ela é convertida em multa.','ela passa ao Ministério Público.'],'Apenas a negativa do fato ou da autoria vincula a esfera administrativa.']]);

;
aula('pen-0',String.raw`
## Roteiro para qualquer caso
A FCC conta uma história e pede o enquadramento. Siga a ordem:
1. **O que a pessoa queria?** Dolo ou culpa.
2. **O resultado aconteceu?** Consumado ou não.
3. **Se não, por quê?** Impedida por fora (tentativa) ou porque **desistiu**.
4. **Reparou o dano?** Quando?
5. **Agiu protegida** por alguma excludente?

## Caminho do crime
**Cogitação** (só pensar: não se pune) → **preparação** (em regra não se pune) → **execução** → **consumação**. O exaurimento vem depois e não muda a consumação.

## Quatro institutos, uma história
Rui quer matar Beto a tiros.
- Atira, erra, e a polícia o segura: **tentativa** (branca ou incruenta, se não feriu).
- Atira uma vez, tem mais balas e **para porque quis**: **desistência voluntária**. Responde pela lesão, se houve.
- Acerta, se arrepende, leva ao hospital e **salva**: **arrependimento eficaz**. Se Beto morre mesmo assim, é homicídio consumado.
- Atira em quem **já estava morto**: **crime impossível**.

## Arrependimento posterior: caiu em 2023
**Requisitos (art. 16)**
1. Crime **sem violência ou grave ameaça à pessoa** (furto, estelionato, apropriação).
2. Reparar o dano ou restituir a coisa.
3. Até o **recebimento** da denúncia ou queixa.
4. **Ato voluntário** do agente.

**Oferecimento não é recebimento.** O promotor **oferece**; o juiz **recebe**. Se a denúncia foi oferecida, mas o juiz ainda não a examinou, **ainda dá tempo**.

**E o comparsa?** Se um dos autores do furto devolve o bem, a redução **alcança também o outro**, mesmo que ele não soubesse. A restituição é circunstância **objetiva**, e circunstâncias objetivas se comunicam. Era esse o centro da questão.

| | Quando | Efeito |
|---|---|---|
| Arrependimento **eficaz** | Antes da consumação | Responde só pelos atos já praticados |
| Arrependimento **posterior** | Depois da consumação, até o recebimento | Pena reduzida de 1/3 a 2/3 |
| Reparação **depois** do recebimento | Até o julgamento | Só **atenuante** |

## Concurso de pessoas (arts. 29 a 31)
**Requisitos:** mais de uma pessoa, conduta relevante de cada uma, **vínculo** entre elas, mesmo crime.
- **Coautor:** executa. **Partícipe:** instiga ou ajuda.
- **Participação de menor importância:** reduz de 1/6 a 1/3.
- **Cooperação dolosamente distinta:** quem quis crime menos grave responde por ele; aumenta até metade se o pior era previsível.
- Circunstância **pessoal** não se comunica, **salvo se elementar** do crime. O particular que ajuda servidor no peculato, sabendo da função, responde por **peculato**.

## Dolo eventual ou culpa consciente
Nos dois, a pessoa **prevê** o resultado.
- **Dolo eventual:** "se acontecer, tanto faz".
- **Culpa consciente:** "vai dar certo, eu consigo evitar".

**Crime preterdoloso:** dolo no começo, culpa no resultado mais grave. Ex.: lesão seguida de morte.

## Lei penal no tempo (caiu em 2017)
Lei nova que **beneficia** retroage, até após a condenação. Lei que **piora** não retroage. *Abolitio criminis*: o fato deixa de ser crime. Lei **temporária** e **excepcional** continuam valendo para fatos da sua vigência.
**Tempo do crime:** momento da **ação** (atividade). **Lugar:** onde agiu ou onde se deu o resultado (ubiquidade). **LUTA:** **L**ugar **U**biquidade, **T**empo **A**tividade.

> Denúncia **oferecida** e não recebida: o arrependimento posterior **ainda cabe**.
`,[
['Lia e Téo furtaram uma bicicleta. Antes de o juiz receber a denúncia, Téo devolveu o bem, por vontade própria, sem avisar Lia. A redução de pena pelo arrependimento posterior',['alcança os dois agentes.','alcança somente Téo.','não alcança ninguém, pois já havia inquérito.','alcança somente Lia.','só caberia se o crime tivesse violência.'],'A restituição é circunstância objetiva e se comunica aos demais. O limite é o recebimento da denúncia.'],
['Após iniciar a execução de um furto, o agente, podendo prosseguir, decide por conta própria ir embora sem levar nada. Houve',['desistência voluntária.','tentativa.','arrependimento posterior.','crime impossível.','furto consumado.'],'Ele podia continuar e não quis. Responde só pelos atos já praticados, se forem crime.'],
['Lei nova que reduz a pena de um crime aplica-se',['também aos fatos anteriores, mesmo após condenação definitiva.','somente aos fatos futuros.','somente aos processos que ainda não tenham sentença de mérito.','apenas se o réu for primário.','apenas com autorização da vítima.'],'A lei penal mais benéfica retroage: CF, art. 5º, XL, e CP, art. 2º, parágrafo único.']]);

aula('pen-1',String.raw`
## Legítima defesa: caso resolvido
Um policial de folga é assaltado. O ladrão foge. **Uma hora depois**, o policial o encontra a quilômetros dali e **atira**, matando-o. É legítima defesa?

**Não.** A agressão **já tinha acabado**: não era atual nem iminente. Foi vingança, ou seja, **homicídio doloso**. Também não é:
- **excesso** de legítima defesa, porque ela nem começou;
- **estrito cumprimento do dever legal**, porque nenhuma lei manda atirar em quem foge sem oferecer risco;
- **inexigibilidade de conduta diversa**, porque ele podia prender.

Foi exatamente a armadilha de 2023. O tempo é o ponto-chave.

| Momento da agressão | Cabe legítima defesa? |
|---|---|
| Vai acontecer agora (**iminente**) | Sim |
| Está acontecendo (**atual**) | Sim |
| **Já acabou** | **Não** |
| Talvez aconteça outro dia (futura) | **Não** |

## Requisitos, um a um
1. **Injusta:** contrária ao direito. Quem resiste a prisão **legal** não está em legítima defesa.
2. **Meio necessário:** o menos lesivo entre os disponíveis e suficientes.
3. **Uso moderado:** parar quando a agressão cessa.
4. **Direito próprio ou alheio.**

**Tipos**
- **Sucessiva:** o agressor inicial reage ao **excesso** da vítima. Cabe.
- **Putativa:** a pessoa **imagina** a agressão. É erro, tratado à parte.
- **Recíproca** real: **não** existe, porque as duas agressões não podem ser justas ao mesmo tempo.
- **Honra:** a tese da "legítima defesa da honra" é **inconstitucional** (STF, ADPF 779).

## Legítima defesa e estado de necessidade

| Legítima defesa | Estado de necessidade |
|---|---|
| **Agressão humana** injusta | **Perigo** (animal, fogo, naufrágio) |
| Atual ou **iminente** | **Atual** |
| Pode reagir mesmo podendo fugir | Só se não havia **outro modo** |

Cão ataca sozinho: estado de necessidade. Cão **atiçado** pelo dono: legítima defesa, porque o animal é a arma.

**Dever legal de enfrentar o perigo:** o bombeiro não pode abandonar a vítima só porque há risco.

## Culpabilidade
**Imputabilidade.** Menor de 18 responde pelo **ECA**. Doença mental: precisa ser **inteiramente** incapaz ao tempo do fato para isentar; incapacidade **parcial** reduz de 1/3 a 2/3 (semi-imputável).

**Embriaguez**

| Tipo | Efeito |
|---|---|
| Voluntária ou culposa | **Não** isenta |
| Acidental **completa** | Isenta |
| Acidental incompleta | Reduz |
| Preordenada (bebeu para cometer) | **Agrava** |

**Coação moral irresistível:** culpável é quem coage. **Coação física** irresistível: não há sequer conduta.

**Desconhecer a lei** não desculpa. Erro sobre a ilicitude **inevitável** isenta; **evitável** reduz de 1/6 a 1/3.

## Contravenção
Decreto-Lei 3.688/1941. Exemplos: **jogo do bicho**, **vias de fato** (empurrão sem lesão), perturbação do sossego, exercício irregular de profissão. Prisão simples de até **5 anos**; julgada em regra no Juizado, sempre na Justiça **Estadual**, salvo foro.

> Fuga do agressor **encerra** a legítima defesa. Dali em diante, o caso é de prisão.
`,[
['Rex, cão sem dono, avança contra uma criança. Um homem mata o animal para salvá-la, sem outro meio disponível. Sua conduta está amparada',['pelo estado de necessidade.','pela legítima defesa.','pelo estrito cumprimento do dever legal.','pela coação irresistível.','pela obediência hierárquica.'],'Animal agindo sozinho gera perigo, não agressão humana injusta.'],
['Após ser roubado, Caio encontra o autor no dia seguinte, desarmado, e o agride até causar lesões. Caio',['responde pelo crime, pois a agressão sofrida não era atual nem iminente.','age em legítima defesa, pois apenas reagiu a um crime anterior.','age em estado de necessidade.','age no exercício regular de direito.','fica isento por coação moral.'],'Reagir a agressão encerrada é vingança, não defesa.']]);

aula('pen-2',String.raw`
## Homicídio: classificar em três perguntas
1. Houve **dolo**? Se não, culposo (detenção, 1 a 3 anos).
2. Há motivo que **diminui**? Privilegiado.
3. Há motivo ou meio que **piora**? Qualificado.

## Torpe ou fútil

| Torpe | Fútil |
|---|---|
| Repugnante, vil | Pequeno demais, desproporcional |
| Matar por herança, por dinheiro, por preconceito | Matar por causa de som alto, por uma cerveja |

**Ausência de motivo** não se confunde com motivo fútil, segundo entendimento majoritário.

## Privilégio e qualificadora juntos
Pode, se a qualificadora é **objetiva** (meio ou modo). Ex.: pai mata com veneno o estuprador da filha. O homicídio **privilegiado-qualificado** **não é hediondo**.

**Atenção à emoção:** no privilégio, é "**domínio** de violenta emoção, **logo após** injusta provocação da vítima". Só **influência** da emoção é atenuante.

## Feminicídio (art. 121-A)
Matar mulher **por razões da condição do sexo feminino**: violência doméstica e familiar **ou** menosprezo ou discriminação à condição de mulher. Pena de **20 a 40 anos**.
**Aumento de 1/3 até metade:** gestação ou três meses após o parto; vítima menor de 14, maior de 60 ou com deficiência; na presença de pais ou filhos; descumprindo **medida protetiva**.

Nem todo homicídio de mulher é feminicídio. Mulher morta em assalto comum: **latrocínio**.

## Induzimento ao suicídio ou à automutilação (122)
Induzir, instigar ou auxiliar. A vítima menor de 14 ou sem discernimento que morre leva ao **homicídio**.

## Infanticídio e aborto
**Infanticídio (123):** a **mãe**, sob influência do estado **puerperal**, mata o filho durante o parto ou logo após. **Aborto (124 a 128):** permitido se não há outro meio de salvar a gestante, em gravidez de **estupro**; e, pelo STF, em **anencefalia**.

## Lesão corporal: exemplos

| Caso | Grau |
|---|---|
| Olho roxo que some em dias | Leve |
| Braço quebrado, **40 dias** sem trabalhar | **Grave** |
| Perdeu **parte** da visão de um olho | Grave (debilidade) |
| **Perdeu** a visão de um olho | Grave: o outro mantém o **sentido** da visão |
| Cegou dos **dois** olhos | **Gravíssima** (perda do sentido) |
| Cicatriz profunda permanente no rosto | **Gravíssima** (deformidade) |

A incapacidade é para **ocupações habituais**, não só trabalho.

**Violência doméstica (§ 9º):** pena de 2 a 5 anos. **Contra mulher por razões do sexo feminino (§ 13):** também 2 a 5 anos. Lesão leve ou culposa comum depende de **representação**; contra a mulher em violência doméstica, a ação é **incondicionada** (Súmula 542 do STJ).

## Homicídio e latrocínio

| Queria | Crime |
|---|---|
| Matar | Homicídio, **Tribunal do Júri** |
| Roubar, e matou por causa do roubo | **Latrocínio**, juiz comum (Súmula 603 do STF) |

Latrocínio se consuma com a **morte**, mesmo sem levar o bem (Súmula 610).

## Rixa
Mínimo de **três**, com agressões **recíprocas** e confusas. Se dois grupos definidos brigam, não é rixa. Morte ou lesão grave: rixa **qualificada**, para todos que participaram.

> Perder **um** olho é lesão **grave**. Perder **a visão** é **gravíssima**.
`,[
['Em discussão por causa de uma vaga de estacionamento, um motorista mata o outro. A qualificadora aplicável é o motivo',['fútil.','torpe.','de relevante valor moral.','de violenta emoção.','político.'],'O motivo é insignificante e desproporcional. Torpe é o motivo repugnante, como matar por dinheiro.'],
['Da agressão resultou à vítima incapacidade para as ocupações habituais por 35 dias. A lesão corporal é',['grave.','leve.','gravíssima.','culposa.','seguida de morte.'],'Art. 129, § 1º, I: incapacidade por mais de 30 dias.']]);

aula('pen-3',String.raw`
## Constrangimento ilegal ou outro crime
O 146 é **subsidiário**: só vale se não houver crime mais específico.

| O agente obriga a vítima a | Crime |
|---|---|
| Entregar dinheiro ou senha | **Extorsão** (158) |
| Praticar ato sexual | **Estupro** (213) |
| Confessar, com sofrimento intenso | **Tortura** |
| Sair de uma praça pública, sem direito de exigir | **Constrangimento ilegal** |
| Ficar presa em um cômodo | **Cárcere privado** (148) |

**Não é constrangimento ilegal:** intervenção médica sem consentimento em **iminente perigo de vida** e coação para **impedir suicídio**.

"**Mais de três pessoas**" significa no mínimo **quatro**. Pena em dobro **e** cumulativa também com uso de **armas**. Responde ainda pela violência.

## Ameaça
**Requisitos:** mal **injusto** (contra o direito) e **grave** (capaz de intimidar).
- "Vou te processar": **não** é ameaça, é direito.
- "Que um raio te parta": não depende de quem fala, não é ameaça.
- "Vou te matar", por áudio: é ameaça.

É crime **formal**: consuma-se quando a vítima toma conhecimento, mesmo que não se assuste.

**Ação:** pública **condicionada à representação**. Prazo de **6 meses** a partir de quando se sabe quem é o autor; em **violência doméstica contra a mulher**, **12 meses** (Lei 15.438/2026). **Exceção:** contra mulher por razões do sexo feminino: **incondicionada** e pena em **dobro**.

## Perseguição
Exige **reiteração** mais um destes efeitos: ameaça à integridade, restrição da locomoção ou invasão da privacidade. Vale **por qualquer meio**, inclusive redes sociais. Pena: reclusão de 6 meses a 2 anos e multa. Aumenta **metade** contra criança, adolescente, idoso, mulher pela condição feminina, com concurso de pessoas ou arma.

**Violência psicológica contra a mulher (147-B):** causar dano emocional por ameaça, humilhação, isolamento, chantagem. Reclusão de 6 meses a 2 anos e multa. Pode ser um só ato, desde que cause o **dano**. Com **inteligência artificial** ou recurso que altere imagem ou som da vítima, aumenta de **metade** (Lei 15.123/2025).

## Sequestro e cárcere privado
- **Sequestro:** a vítima tem algum espaço (um sítio). **Cárcere privado:** espaço reduzido (um quarto).
- É crime **permanente**: enquanto dura, há **flagrante** a qualquer momento, e a polícia pode entrar na casa.
- Se resulta grave sofrimento físico ou moral por maus-tratos: **2 a 8 anos**.

## Redução a condição análoga à de escravo (149)
Trabalho forçado, **jornada exaustiva**, condições **degradantes** ou restrição da locomoção por **dívida**. Basta **uma** das situações. Pena de 2 a 8 anos.

## Tráfico de pessoas (149-A)
Agenciar, recrutar, transportar com ameaça, violência, fraude ou abuso, para remover órgãos, trabalho escravo, servidão, adoção ilegal ou exploração sexual. Pena de 4 a 8 anos.

> Reter alguém para **pedir resgate** é crime contra o **patrimônio** (159). Sem pedido de vantagem, é contra a **liberdade** (148).
`,[
['Um homem mantém a ex-companheira trancada em um quarto por dois dias, sem exigir nada em troca. O crime é, em tese,',['sequestro e cárcere privado.','extorsão mediante sequestro.','ameaça.','constrangimento ilegal.','perseguição.'],'Há privação da liberdade sem finalidade de resgate. O fato de ser ex-companheira pode qualificar ou agravar.'],
['O crime de sequestro e cárcere privado, quanto à consumação, é classificado como',['permanente.','instantâneo.','culposo.','de menor potencial ofensivo em qualquer caso.','impossível.'],'A consumação se prolonga enquanto dura a privação, o que autoriza a prisão em flagrante nesse período.']]);

aula('pen-4',String.raw`
## Três perguntas para achar o crime
1. O agente **já tinha a coisa** de forma lícita? Apropriação indébita.
2. Usou **violência ou ameaça**? Roubo ou extorsão.
3. Usou **engano**? Estelionato ou furto mediante fraude.

## Comparações que caem

| Situação | Crime |
|---|---|
| Puxa a carteira do bolso sem a vítima notar | **Furto** (destreza) |
| Puxa a bolsa com força e derruba a vítima | **Roubo** |
| Aponta estilete e toma o dinheiro | **Roubo** com arma branca |
| Ameaça para a vítima **fazer um Pix** | **Extorsão** |
| Alugou o carro e não devolveu | **Apropriação indébita** |
| Vítima, enganada, **entrega** o bem | **Estelionato** |
| Agente engana para **distrair** e pegar | **Furto mediante fraude** |
| Leva o celular da mesa sem ninguém ver | **Furto**, com pena de **4 a 10 anos** |
| Compra celular sabendo que é roubado | **Receptação** |

## Furto em detalhes
**Consumação:** com a **posse** da coisa, ainda que por pouco tempo e com perseguição imediata (Súmula 582 do STJ, para o roubo; mesma lógica no furto).

**Privilegiado (§ 2º):** réu **primário** e coisa de **pequeno valor**. O juiz pode trocar reclusão por detenção, reduzir de 1/3 a 2/3 ou aplicar só multa.

**Princípio da insignificância:** mínima ofensividade, nenhuma periculosidade, reduzido grau de reprovação, lesão inexpressiva. Não é automático e **não se aplica ao roubo**.

**Furto que já começa em 4 a 10 anos:** explosivo usado no crime; fraude por meio eletrônico; veículo levado a outro Estado ou ao exterior; animal; **celular, computador ou semelhante**; explosivos ou **arma de fogo**; **combustível** de dutos, tanques e transporte.
**2 a 8 anos:** fios, cabos e equipamentos de energia, telefonia ou dados, e bens cuja falta comprometa **serviço essencial**.

**Energia elétrica** equivale a coisa móvel. "**Gato**" de energia é furto.
**Furto de uso** (pega e devolve logo, intacto, sem intenção de ficar): fato **atípico** no Código Penal comum. No **CPM**, é crime (art. 241).

## Roubo
- **Próprio:** violência **antes ou durante**.
- **Impróprio:** violência **logo depois**, para garantir a coisa ou a fuga.
- **Arma de brinquedo:** serve como ameaça, configura roubo, mas **não** aumenta a pena por arma.
- **Roubo com lesão grave:** § 3º, I. **Com morte:** latrocínio, **hediondo**.

## Extorsão
- **Comum (158):** depende da colaboração da vítima. **Formal**: consuma-se com o constrangimento, mesmo sem receber (Súmula 96 do STJ).
- **Sequestro-relâmpago (§ 3º):** restringe a liberdade para obter a vantagem.
- **Mediante sequestro (159):** priva da liberdade para pedir **resgate**. Hediondo. **Delação** que facilita a libertação reduz de 1/3 a 2/3.

## Apropriação e estelionato
Na **apropriação**, a má intenção nasce **depois** da posse. No **estelionato** (171), já existe **antes**, e a fraude serve para obter o bem. Há forma qualificada por **fraude eletrônica**: 4 a 8 anos.

**Mudou em 2026 (Lei 15.397):**
- O estelionato **não depende mais de representação**. Entre 2019 e abril de 2026, dependia em regra; questão antiga pode trazer o gabarito contrário.
- **Conta laranja (§ 2º, VII):** ceder conta bancária, de graça ou por dinheiro, para circular recurso de atividade criminosa é punido com as penas do estelionato.

## Imunidades (181 a 183)
**Isento de pena** quem comete contra **cônjuge** na constância do casamento, ascendente ou descendente. **Não vale** com violência ou ameaça, para o estranho que participa, nem contra vítima com **60 anos ou mais**.

> Levou **sem** a vítima agir: roubo. Precisou que a vítima **agisse**: extorsão.
`,[
['Após a Lei nº 15.397/2026, a ação penal no crime de estelionato é, em regra,',['pública incondicionada.','pública condicionada à representação.','privada.','pública condicionada à requisição do Ministro da Justiça.','privada subsidiária da pública.'],'A lei revogou o § 5º do art. 171, que exigia representação.'],
['O agente subtrai, sem violência, o celular que a vítima deixou sobre a mesa. Conforme a redação de 2026 do art. 155 do Código Penal, a pena de reclusão é de',['4 a 10 anos.','1 a 4 anos.','1 a 6 anos.','2 a 8 anos.','6 a 10 anos.'],'Art. 155, § 6º, II, com redação da Lei 15.397/2026. O furto simples tem pena de 1 a 6 anos.'],
['Agente rende a vítima e a obriga, sob grave ameaça, a digitar a senha e transferir dinheiro pelo celular. O enquadramento mais adequado é',['extorsão.','furto qualificado.','estelionato.','apropriação indébita.','receptação.'],'A vantagem dependia da colaboração da vítima. Se houver restrição relevante da liberdade, incide a forma qualificada.'],
['Quem recebe licitamente um notebook emprestado e depois decide vendê-lo como se fosse seu comete',['apropriação indébita.','furto.','roubo.','receptação.','extorsão.'],'A posse inicial era lícita. O dolo surgiu depois.'],
['Logo após subtrair um celular sem ser notado, o agente é alcançado pelo dono e o agride para fugir com o aparelho. Trata-se de',['roubo impróprio.','furto simples.','roubo próprio.','extorsão.','lesão corporal apenas.'],'A violência foi empregada depois da subtração, para assegurar a posse ou a impunidade: art. 157, § 1º.']]);

aula('pen-5',String.raw`
## Importunação, assédio ou estupro
A história de 2023: alguém passa a mão no corpo da vítima, na rua, e foge. Use esta chave:

| Pergunta | Se sim |
|---|---|
| Houve **violência ou grave ameaça**? | **Estupro** (213) |
| Vítima **menor de 14** ou incapaz de consentir ou resistir? | **Estupro de vulnerável** (217-A) |
| Agente é **superior** no trabalho e usa isso? | **Assédio sexual** (216-A) |
| Ato libidinoso **sem consentimento** e nada disso? | **Importunação sexual** (215-A) |

- Beijo roubado, toque em ônibus, masturbação diante de alguém: importunação.
- Contato com menor de 14 é estupro de vulnerável **ainda que ela "consinta"** e mesmo com namoro (Súmula 593 do STJ). Desde a Lei 15.353/2026, o Código diz que a presunção é **absoluta** (§ 4º-A).
- Assédio exige constranger para obter **vantagem ou favorecimento sexual**. Cantada entre colegas do mesmo nível não é assédio do art. 216-A.
- "Estupro privilegiado" **não existe**.

**Divulgar cena íntima sem consentimento (218-C):** reclusão de **4 a 10 anos** e multa. **Registrar** sem autorização é o crime do art. 216-B.

## Corrupção: olhe o verbo e a pessoa

| Cena | Particular | Servidor |
|---|---|---|
| Particular **oferece**, servidor **aceita** | Corrupção **ativa** | Corrupção **passiva** |
| Particular oferece, servidor **recusa** e prende | Corrupção ativa | Nenhum crime |
| Servidor **solicita**, particular dá | Em regra, **nenhum** por só entregar | Corrupção passiva |
| Servidor **exige** | **Vítima** | **Concussão** |

**Corrupção passiva privilegiada (317, § 2º):** o servidor cede a **pedido ou influência**, sem vantagem. Ex.: deixar de multar porque um amigo pediu. Pena menor.

**Prevaricação (319):** age por **interesse ou sentimento pessoal**: amizade, raiva, preguiça. Ninguém pediu.

**Condescendência criminosa (320):** chefe, por **indulgência**, não pune subordinado nem comunica quem pode punir.

Policial que recebe para não apreender máquinas de jogo: **passiva**. O dono das máquinas: **ativa**, e ainda responde pela contravenção.

## Particular contra a Administração
- **Resistência (329):** oposição a ato **legal** com violência ou ameaça.
- **Desobediência (330):** não cumpre ordem legal, **sem** violência.
- **Desacato (331):** humilha o servidor no exercício ou em razão da função.

Fugir correndo, sem agredir, **não** é resistência.

## Tortura, inciso por inciso
**Quem comete:** qualquer pessoa, nas modalidades de constrangimento; quem tem **guarda, poder ou autoridade**, no castigo.

| Resultado ou causa | Pena |
|---|---|
| Básica | 2 a 8 anos |
| Lesão grave ou gravíssima | **4 a 10** |
| Morte | **8 a 16** |
| Agente público; vítima criança, gestante, pessoa com deficiência, adolescente, maior de 60; mediante **sequestro** | **+1/6 a 1/3** |
| **Omissão** de quem devia evitar ou apurar | **Detenção**, 1 a 4 |

**Trocas da banca**
- "Aumenta **até o dobro** se mediante sequestro": falso, é **1/6 a 1/3**.
- "Cumprimento **integralmente** em regime fechado": falso. A lei diz que **iniciará** em regime fechado, e admite progressão. O STF ainda afasta a obrigatoriedade do regime inicial fechado em casos hediondos.
- A **perda do cargo** é efeito **automático** da condenação, e a interdição é pelo **dobro** da pena.
- A lei vale para fato **fora do Brasil**, se a vítima é brasileira ou o agente está sob jurisdição brasileira.

**Tortura ou maus-tratos (136)?** Maus-tratos: abuso de meio de correção que **expõe a perigo**. Tortura: **intenso sofrimento** como castigo. Os maus-tratos hoje têm **reclusão de 2 a 5 anos** (Lei 15.163/2025).

> Racismo prescreve? **Não**. Tortura prescreve? A Constituição **não** a incluiu entre os imprescritíveis.
`,[
['Em um ônibus lotado, um homem encosta-se propositalmente em uma passageira, com fim libidinoso e sem consentimento, sem usar violência ou ameaça. Trata-se, em tese, de',['importunação sexual.','estupro.','assédio sexual.','estupro de vulnerável.','ameaça.'],'Art. 215-A: ato libidinoso sem anuência, sem violência ou grave ameaça.'],
['Conforme a Lei nº 9.455/1997, se da tortura resulta morte, a pena é de reclusão de',['8 a 16 anos.','4 a 10 anos.','2 a 8 anos.','12 a 30 anos.','20 a 40 anos.'],'Art. 1º, § 3º. Com lesão grave ou gravíssima, a pena é de 4 a 10 anos.'],
['Servidor que deixa de praticar ato de ofício para satisfazer sentimento pessoal, sem pedido de ninguém e sem vantagem, comete',['prevaricação.','corrupção passiva.','concussão.','peculato.','desobediência.'],'Art. 319. Se cedesse a pedido de outrem, seria corrupção passiva privilegiada.']]);

aula('igu-0',String.raw`
## Por que essa matéria soma pontos fáceis
Parte dela **repete Constitucional**. Em 2023, uma das cinco questões pedia os **objetivos** da República, com a inclusão falsa de "permitido o anonimato". Quem sabe o art. 3º e o art. 5º, IV, já responde.

## Discriminação que a Constituição proíbe

| Artigo | Regra |
|---|---|
| 3º, IV | Origem, raça, sexo, cor, idade e **quaisquer outras formas** de discriminação |
| 5º, XLI | A lei punirá discriminação que atente contra direitos |
| 7º, XX | Proteção do mercado de trabalho da **mulher** |
| 7º, XXX | Proibida diferença de salário, função ou admissão por **sexo, idade, cor ou estado civil** |
| 7º, XXXI | Proibida discriminação do trabalhador com **deficiência** |
| 226, § 5º | Direitos iguais do homem e da mulher na sociedade conjugal |
| 226, § 8º | O Estado coíbe a **violência** no âmbito da família |
| 215, § 1º | Protege culturas populares, indígenas e **afro-brasileiras** |
| 216, § 5º | **Tombados** documentos e sítios de antigos **quilombos** |
| ADCT, 68 | Propriedade definitiva aos **remanescentes de quilombos** |

## Crimes e fiança: tabela que resolve
"É afiançável o crime de..." Risque os inafiançáveis da Constituição:
- **racismo**;
- **grupos armados** contra a ordem constitucional;
- **tortura, tráfico, terrorismo e hediondos**.

O que sobrar é, em princípio, **afiançável**. A **ameaça** em contexto doméstico admite fiança. Na prova de 2023, foi a resposta. O **descumprimento de medida protetiva** também admite, mas só concedida pelo **juiz**.

## Igualdade formal e material
- **Formal:** a mesma regra para todos.
- **Material:** regra diferente para situação diferente.

**Exemplos de igualdade material:** vagas reservadas em concurso (**Lei 15.142/2025**, que elevou para **30%** a cota federal para negros, indígenas e quilombolas), licença-maternidade, teste físico com índices distintos.

A distinção é válida se tiver **motivo razoável** ligado à finalidade. Altura mínima para policial, por exemplo, precisa estar em **lei** e ser justificada pela função.

## Constituição da Bahia: detalhes que viram questão
- **286:** racismo é inafiançável e imprescritível, com pena de reclusão.
- **287:** vedadas **licitação** e intercâmbio cultural ou desportivo **oficial** com países de política oficial de discriminação racial.
- **288:** disciplina sobre a participação do **negro** na formação histórica, na rede estadual **e** nos cursos de formação do servidor **civil e militar**. O **seu** curso de formação está incluído.
- **289:** publicidade com **mais de duas pessoas** inclui uma da raça negra. Caiu em 2017.
- **290:** 20 de novembro.

> "Livre manifestação do pensamento, **vedado** o anonimato." Trocar por "permitido" foi pegadinha de prova.
`,[
['Nos termos da Constituição Federal, é vedada diferença de salários, de exercício de funções e de critério de admissão por motivo de',['sexo, idade, cor ou estado civil.','qualificação técnica.','tempo de serviço.','carga horária.','escolaridade exigida em lei.'],'Art. 7º, XXX.'],
['Entre os crimes abaixo, admite fiança, segundo a Constituição Federal,',['o furto simples.','o racismo.','a tortura.','o tráfico ilícito de entorpecentes.','a ação de grupos armados contra a ordem constitucional.'],'Os outros quatro são inafiançáveis: art. 5º, XLII, XLIII e XLIV.']]);

aula('igu-1',String.raw`
## Educação: caiu em 2023
**Art. 11:** nos estabelecimentos de ensino **fundamental e médio**, **públicos e privados**, é **obrigatório** o estudo da **história geral da África** e da **história da população negra no Brasil**.
- O conteúdo entra em **todo o currículo**, não numa disciplina isolada.
- O Poder Executivo fomenta a **formação de professores** e material didático.

As alternativas erradas trocaram "obrigatório" por "facultativo" ou limitaram a **escola pública** ou ao **ensino médio**.

## Treine os conceitos com exemplos

| Exemplo | Conceito |
|---|---|
| Loja impede a entrada de pessoa negra | **Discriminação racial** |
| Negros têm renda média menor sem justificativa | **Desigualdade racial** |
| Mulheres negras ganham menos que os demais grupos | **Desigualdade de gênero e raça** |
| Reserva de vagas em universidade | **Ação afirmativa** |
| Programa estadual de saúde para doença falciforme | **Política pública** |

**Autodeclaração** é a base para definir população negra: **pretos e pardos**, conforme o IBGE.

## Direitos: o essencial de cada capítulo
**Saúde.** Acesso universal e igualitário ao SUS; participação de movimentos negros no controle social; dados por **cor**.

**Cultura.** Reconhecimento de clubes e sociedades negras; comemoração de personalidades; proteção à **capoeira**, que pode ser ensinada em escola pública e privada por **mestres reconhecidos**.

**Religião (arts. 23 a 26).** Inviolável a liberdade de crença. Compreende culto, festas, objetos religiosos, publicação, doações e **denúncia** de violações. Há direito a **assistência religiosa** em hospitais e unidades de internação, **inclusive** para quem cumpre pena. O poder público combate a **intolerância**, inclusive a difusão de ódio na mídia.

**Terra e moradia.** Remanescentes de **quilombos** que ocupam suas terras têm **propriedade definitiva**, com títulos emitidos pelo Estado.

**Trabalho.** Igualdade de oportunidades é responsabilidade do **poder público**, com incentivo ao setor privado. Pode haver critérios para ampliar a participação negra em **cargos em comissão**.

**Comunicação.** Filmes e programas devem dar oportunidade a atores e técnicos negros; vedada discriminação.

**Segurança.** O Estado adota medidas para coibir a **violência policial** incidente sobre a população negra (art. 53). Tema direto para a sua profissão.

## Sinapir e ouvidorias
- **Sinapir:** organiza as políticas contra as desigualdades étnicas. Estados, DF e Municípios entram por **adesão**; a iniciativa privada é incentivada.
- **Ouvidorias Permanentes:** no Legislativo e no Executivo federais.
- As vítimas têm acesso à Ouvidoria, à **Defensoria**, ao **Ministério Público** e ao Judiciário.

O Estatuto **não** criou cotas numéricas para universidades. Isso veio na **Lei 12.711/2012**.

> **Obrigatório, fundamental e médio, público e privado.** Quatro palavras que resolvem o art. 11.
`,[
['Segundo o Estatuto da Igualdade Racial, os conteúdos referentes à história da população negra no Brasil serão ministrados',['no âmbito de todo o currículo escolar.','apenas em disciplina optativa.','somente na semana de 20 de novembro.','só no ensino superior.','apenas em escolas públicas.'],'Art. 11, § 1º.'],
['Toda situação injustificada de diferenciação de acesso e fruição de bens, serviços e oportunidades, em virtude de raça, cor, descendência ou origem, corresponde ao conceito legal de',['desigualdade racial.','discriminação racial.','ação afirmativa.','política pública.','população negra.'],'A discriminação é a distinção ou exclusão; a desigualdade é a situação resultante.']]);

aula('igu-2',String.raw`
## Racismo ou injúria racial: ainda importa?
Sim. As duas estão na mesma lei e são inafiançáveis e imprescritíveis, mas o **artigo** muda.

| | Injúria racial (2º-A) | Racismo (20) |
|---|---|---|
| Alvo | **Pessoa determinada** | **Grupo**, coletividade |
| Exemplo | Xingar um torcedor pela cor | Post dizendo que negros são inferiores |
| Pena | 2 a 5 anos | 1 a 3; em rede social, **2 a 5** |

**Origem:** a injúria racial ficava no Código Penal (140, § 3º). Desde **11/01/2023**, está na Lei 7.716. Questão antiga pode dizer que ela depende de representação: hoje, a ação é **pública incondicionada**.

## Condutas dos arts. 3º a 14
A lei pune **impedir, negar, recusar ou obstar** acesso por preconceito:

| Lugar | Pena |
|---|---|
| Cargo público (3º); emprego em empresa privada (4º) | 2 a 5 anos |
| Estabelecimento comercial (5º) | 1 a 3 |
| **Escola** (6º) | **3 a 5**; +1/3 se vítima menor de 18 |
| Hotel, pensão (7º) | 3 a 5 |
| Restaurante, bar (8º); clube e casa de diversão (9º); salão, barbearia (10) | 1 a 3 |
| Entrada social e **elevador** (11); transporte público (12) | 1 a 3 |
| Ingresso nas **Forças Armadas** (13) | **2 a 4** |
| Casamento e convivência familiar (14) | 2 a 4 |

As maiores penas mínimas estão em **escola** e **hospedagem**.

## Art. 20 completo
- **Caput:** praticar, induzir ou incitar.
- **§ 1º:** fabricar ou divulgar a **suástica** para propaganda nazista: 2 a 5 anos.
- **§ 2º:** por meio de comunicação ou **redes sociais**: 2 a 5 anos.
- **§ 2º-A:** em atividades **esportivas, religiosas, artísticas ou culturais** destinadas ao público: 2 a 5 anos **e proibição de frequentar** esses locais por **3 anos**.
- **§ 2º-B:** impedir ou usar violência contra **manifestação ou prática religiosa**.

## Como o juiz interpreta (20-C)
É discriminatório o tratamento que cause **constrangimento, humilhação, vergonha, medo ou exposição indevida** e que normalmente não se daria a outros grupos. A vítima tem direito a **advogado ou defensor** em todos os atos (20-D).

## Lei Caó
**Lei 7.437/1985:** contravenções por preconceito de **raça, cor, sexo ou estado civil**. O nome homenageia o deputado **Carlos Alberto Caó**, baiano. A Constituição de 1988 tornou o racismo **crime**; a Lei 7.716/1989 o regulou. A Lei Caó continua citada em edital, sobretudo em razão de **sexo e estado civil**.

## Genocídio (Lei 2.889/1956)
Caiu em 2017. Intenção de **destruir, no todo ou em parte**, grupo **nacional, étnico, racial ou religioso**, por: matar membros; causar lesão grave; impor condições de existência destrutivas; **impedir nascimentos**; **transferir crianças** à força. Não exige que o grupo inteiro seja destruído. **Hediondo**.

## Exemplo profissional
Você atende ocorrência em que o gerente impediu a entrada de um cliente negro. É crime do **art. 5º**. Cabe **prisão em flagrante**, condução e preservação de testemunhas e imagens. Não cabe fiança.

> Perda do cargo público pela Lei 7.716: **não automática**. Pela Lei de Tortura: **automática**.
`,[
['Postar em rede social mensagem que afirma a inferioridade de um grupo por sua cor configura, em tese,',['crime do art. 20 da Lei nº 7.716/1989, na forma mais grave prevista para redes sociais.','contravenção penal prevista na Lei Caó, punida com prisão simples e multa.','mero ilícito civil.','injúria comum do Código Penal.','fato atípico, pela liberdade de expressão.'],'A ofensa é ao grupo e foi feita em rede social: § 2º, com pena de 2 a 5 anos.'],
['Matar membros de um grupo religioso com a intenção de destruí-lo, no todo ou em parte, configura crime de',['genocídio.','injúria racial.','motim.','rixa qualificada.','terrorismo, necessariamente.'],'Lei nº 2.889/1956: o traço decisivo é a intenção de destruir o grupo nacional, étnico, racial ou religioso.']]);

aula('igu-3',String.raw`
## Como ouvir a vítima: caiu em 2023
**Art. 10-A.** Atendimento policial e pericial **especializado, ininterrupto**, prestado **preferencialmente** por servidoras previamente capacitadas.

**Diretrizes da inquirição**
1. Proteger a integridade física, psíquica e emocional da mulher.
2. **Em nenhuma hipótese** contato direto dela, de familiares ou testemunhas com investigados ou suspeitos.
3. **Não revitimizar:** evitar perguntas **repetidas** sobre o mesmo fato em esferas diferentes e perguntas sobre a **vida privada**.

**Procedimento preferencial:** recinto adequado; profissional especializado, quando for o caso; depoimento **registrado em meio eletrônico ou magnético**.

A banca inverteu dois desses pontos: disse que **não** se pode registrar em meio eletrônico e que ela pode ser ouvida **sucessivas vezes**.

"**Preferencialmente** do sexo feminino" não é "exclusivamente".

## O que a polícia deve fazer (art. 11)
- Garantir proteção, comunicando de imediato ao **Ministério Público e ao Judiciário**.
- Encaminhar ao hospital e ao **IML**.
- Fornecer **transporte** para abrigo, se houver risco de vida.
- **Acompanhar** a retirada de pertences.
- Informar direitos e serviços, inclusive assistência judiciária.

## Quem é protegida
**Mulher**, incluindo **trans** (STJ). O agressor pode ser homem **ou mulher**. Exemplos: marido, namorado, ex, filho, irmão, sogro, **companheira**, patrão da empregada doméstica no âmbito doméstico.

Não precisa morar junto. Não precisa ser casada. Namoro já basta.

## Medidas protetivas

| Contra o agressor (art. 22) | Para a mulher (arts. 23 e 24) |
|---|---|
| Suspender posse ou restringir porte de **arma** | Abrigo, programa de proteção |
| **Afastamento** do lar | Retorno ao lar após o afastamento dele |
| Proibição de **aproximação** e contato | Separação de corpos |
| Restrição de **visitas** aos filhos | Matrícula dos dependentes em escola próxima |
| Alimentos provisórios | Restituição de bens |
| Reeducação e acompanhamento | **Auxílio-aluguel** por até 6 meses |
| **Monitoração eletrônica** | |

- Podem ser dadas **de imediato**, sem ouvir o agressor nem o Ministério Público, que é comunicado depois.
- **Não dependem** de inquérito, boletim de ocorrência ou ação penal, e duram **enquanto houver risco** (art. 19, §§ 5º e 6º).
- Pedem: a **ofendida** ou o **Ministério Público**.

## Trabalho
O juiz pode garantir a **manutenção do vínculo** por até **seis meses** de afastamento e **remoção prioritária** à servidora pública.

## Descumprimento (24-A)
2 a 5 anos. Vale mesmo se a medida veio de **juiz cível**. Com violação da área da tornozeleira ou do aparelho, aumenta de **1/3 até metade**.

## Novidades de 2026
- **Monitoração eletrônica imediata (12-D):** havendo risco à vida ou à integridade, quem determina é o **juiz** ou, se o Município não for sede de comarca, o **delegado**. Aqui o **policial não está na lista**, diferente do afastamento do lar (12-C).
- **Afastamento do lar (12-C):** o risco agora inclui também a integridade **sexual, moral e patrimonial**.
- **Audiência do art. 16:** serve para confirmar a **retratação**, e só é marcada se a vítima **pedir para se retratar** antes do recebimento da denúncia.
- **Prazo para representar (16-A):** **12 meses**, e não 6.
- **Alerta:** se o agressor romper a área proibida, a tornozeleira avisa **a vítima e a polícia** ao mesmo tempo.

## Violência moral e patrimonial: caiu em 2017
**Moral:** calúnia, difamação, injúria. **Patrimonial:** reter, subtrair, **destruir** objetos, documentos, instrumentos de trabalho, bens. Quebrar o celular dela é violência **patrimonial**.

**Patrulha Maria da Penha:** na Bahia, a **Ronda Maria da Penha** da PM existe desde **2015** e acompanha mulheres com medida protetiva.

> Perguntar de novo o que ela já contou, ou sobre sua vida íntima, é **revitimizar**. A lei manda evitar.
`,[
['Na inquirição de mulher em situação de violência doméstica, a Lei Maria da Penha determina',['que seja evitada a repetição de perguntas sobre o mesmo fato em diferentes âmbitos.','que ela seja ouvida na presença do investigado, para confronto das versões.','que o depoimento não seja gravado.','que se pergunte sobre sua vida privada.','que ela seja ouvida apenas por juiz.'],'Art. 10-A, § 1º, III: não revitimização.'],
['Nos crimes de violência doméstica e familiar contra a mulher que dependem de representação, o prazo para a ofendida exercê-la, contado de quando soube quem é o autor, é de',['doze meses.','seis meses.','três meses.','trinta dias.','vinte e quatro meses.'],'Art. 16-A da Lei Maria da Penha, incluído pela Lei 15.438/2026. Na regra geral do Código Penal são seis meses.'],
['O marido quebra o celular e rasga os documentos da esposa durante uma discussão. A conduta caracteriza violência',['patrimonial.','moral.','sexual.','física.','institucional.'],'Art. 7º, IV: destruição de objetos e documentos.'],
['As medidas protetivas de urgência da Lei Maria da Penha',['podem ser concedidas de imediato, sem audiência das partes.','exigem inquérito policial concluído e relatado.','só valem entre pessoas casadas.','duram sempre 30 dias.','dependem de concordância do agressor.'],'Art. 19, § 1º. O Ministério Público é comunicado em seguida.']]);

aula('igu-4',String.raw`
## CEDAW: os compromissos dos Estados (art. 2º)
Caiu em 2023. Os Estados se obrigam a:
1. pôr a **igualdade** na Constituição ou em lei;
2. adotar medidas **legislativas**, com **sanções**, que proíbam a discriminação;
3. garantir **proteção jurídica** por tribunais;
4. **abster-se** de discriminar e zelar para que órgãos públicos façam o mesmo;
5. eliminar a discriminação praticada por **qualquer pessoa, organização ou empresa**;
6. modificar ou derrogar **leis, regulamentos, usos e práticas** discriminatórios;
7. derrogar **disposições penais** discriminatórias.

A assertiva falsa dizia "**mas não em relação às empresas**". O texto **inclui** as empresas.

## O que não é discriminação
- **Medidas especiais temporárias** para acelerar a igualdade, como cotas de candidatura. Cessam quando o objetivo é alcançado.
- Medidas de proteção à **maternidade**.

## Direitos tratados
Política e vida pública; nacionalidade (casar **não** muda automaticamente a da mulher); educação; emprego, com proibição de **demissão por gravidez**; saúde; crédito; **mulher rural**; capacidade jurídica; casamento e família, inclusive decidir o **número de filhos**.

Compromisso de suprimir o **tráfico de mulheres** e a exploração da prostituição.

**Protocolo Facultativo (1999):** permite que mulheres ou grupos levem **queixas** ao Comitê.

## Convenção contra a Discriminação Racial
**Definição:** distinção, exclusão, restrição ou **preferência** por raça, cor, descendência ou origem nacional ou étnica, que anule ou restrinja direitos em igualdade de condição.
- **Não** se aplica a distinções entre **cidadãos e não cidadãos**.
- Ações afirmativas são válidas se não criarem direitos **separados** permanentes.
- Os Estados devem **punir** a difusão de ideias de superioridade racial e **proibir** organizações racistas.

## Convenção Interamericana contra o Racismo (2013)
Promulgada pelo **Decreto 10.932/2022**, com **status de emenda constitucional**, porque foi aprovada pelo rito do art. 5º, § 3º. Define discriminação **indireta** e **múltipla**. Não estava no edital anterior, mas pode entrar no próximo.

## Quadro para não trocar

| Documento | Organização | Ano | Tema |
|---|---|---|---|
| Convenção Racial | ONU | 1965 | Raça |
| CEDAW | ONU | 1979 | Discriminação contra a mulher |
| **Belém do Pará** | **OEA** | 1994 | **Violência** contra a mulher |
| Pequim | ONU | 1995 | Igualdade; não é tratado |

## Órgãos na Bahia
**SEPROMI:** planeja e executa políticas de igualdade racial. **Secretaria de Políticas para as Mulheres.** **Conselho de Desenvolvimento da Comunidade Negra (CDCN)**. **Centro de Referência de Combate ao Racismo e à Intolerância Religiosa Nelson Mandela**, em Salvador, recebe denúncias.

> CEDAW fala em **discriminação**. Belém do Pará fala em **violência**.
`,[
['Pela Convenção sobre a Eliminação de Todas as Formas de Discriminação contra a Mulher, os Estados devem combater a discriminação praticada',['por qualquer pessoa, organização ou empresa.','somente por órgãos públicos.','apenas no ambiente familiar.','somente por empresas estatais.','apenas em tempo de paz.'],'Art. 2º, alínea "e".'],
['Medidas especiais de caráter temporário destinadas a acelerar a igualdade de fato entre homens e mulheres, segundo a CEDAW,',['não são consideradas discriminação.','são proibidas.','devem ser permanentes.','dependem de autorização da OEA.','valem apenas para cargos militares.'],'Art. 4º: cessam quando os objetivos forem alcançados.']]);

aula('mil-0',String.raw`
## É crime militar? Três perguntas
1. **Quem** praticou? Militar da ativa, da reserva, civil?
2. O fato está no **CPM** ou na lei comum?
3. **Em que situação?** Em serviço, em lugar sob administração militar, contra outro militar?

**Exemplos**

| Fato | É militar? |
|---|---|
| Dois PMs da ativa brigam no alojamento | **Sim** (militar contra militar) |
| PM **em serviço** agride civil sem motivo | **Sim** (art. 9º, II, "c") |
| PM **de folga**, em festa, agride civil por motivo particular | **Não**, crime comum |
| PM abandona o posto | **Sim** (só existe no CPM) |
| Civil furta arma de quartel da PM | Justiça **comum**: a Justiça Militar **estadual** não julga civil |

Desde a **Lei 13.491/2017**, também são militares os crimes previstos **só na lei comum**, se praticados nas situações do art. 9º, II. Ex.: abuso de autoridade e tortura em serviço.

## Quem julga

| Caso | Competência |
|---|---|
| Crime militar de PM contra **civil**, não doloso contra a vida | **Juiz de direito** do juízo militar, **sozinho** |
| Demais crimes militares de PM | **Conselho de Justiça**, presidido por juiz de direito |
| Crime **doloso contra a vida de civil** | **Tribunal do Júri** |
| Crime militar de integrante das **Forças Armadas** | Justiça Militar da **União** |

Se a vítima do homicídio é **outro militar**, em situação do art. 9º, a competência é da Justiça **Militar**.

## Propriamente militar: por que importa
A Constituição permite prisão **sem flagrante e sem ordem judicial** na transgressão e no crime **propriamente** militar (art. 5º, LXI). E esses crimes não geram **reincidência** para a lei comum (CP, art. 64, II).

## Superior e assemelhado
Superior é quem tem **posto ou graduação maior**, ou autoridade **em razão da função** sobre alguém de igual grau. A figura do **assemelhado** saiu do CPM com a reforma de 2023.

## Diferenças do CPM para o Código Penal

| Ponto | CPM | Código Penal |
|---|---|---|
| Multa | **Não prevê** como pena principal | Prevê |
| Tentativa | Pode aplicar a pena do **consumado** em caso de excepcional gravidade | Em regra, sempre reduz |
| Furto de uso | **Crime** | Atípico |
| Pena de morte | Só em **guerra declarada**, por fuzilamento | Não |

## Penas principais do CPM
Morte, reclusão, detenção, **prisão**, **impedimento**. A reforma de 2023 **retirou** a suspensão do exercício do posto e a **reforma** como penas principais.

> Vítima **civil** + crime **doloso** + contra a **vida** = júri. Falta um dos três? Justiça Militar, se for crime militar.
`,[
['Policial militar em serviço, em abordagem, agride dolosamente um civil e causa lesão leve. O crime é, em tese,',['militar, julgado pela Justiça Militar estadual.','comum, julgado pelo Tribunal do Júri.','militar, julgado pela Justiça Militar da União.','mera contravenção.','comum, julgado pela Justiça Federal.'],'Art. 9º, II, "c". Não é crime doloso contra a vida, logo não vai a júri; julga o juiz de direito do juízo militar.'],
['A Justiça Militar estadual, segundo a Constituição, tem competência para julgar',['militares dos Estados nos crimes militares definidos em lei.','civis que furtam bens de quartel estadual.','militares das Forças Armadas.','qualquer crime cometido por policial.','crimes eleitorais de militares.'],'Art. 125, § 4º. Ela não julga civis.']]);

aula('mil-1',String.raw`
## Motim: as quatro formas (art. 149)
**Reunirem-se** militares:
1. agindo **contra a ordem** recebida de superior ou **negando-se** a cumpri-la;
2. **recusando obediência** a superior, quando agem sem ordem ou praticam violência;
3. assentindo em recusa conjunta de obediência, ou em **resistência ou violência**, em comum, contra superior;
4. **ocupando** quartel, estabelecimento, aeronave, navio ou viatura, ou usando-os para ação militar ou violência, contra ordem superior ou em prejuízo da ordem ou da disciplina.

Com os agentes **armados**: **revolta**. A pergunta mais repetida, em 2017 inclusive, é essa.

Exige **mais de um** militar. Um soldado sozinho que desobedece comete **recusa de obediência**.

**Cabeças** (art. 53, §§ 4º e 5º): quem dirige, provoca, instiga ou excita a ação. Quando há **oficiais** entre os autores, eles são considerados cabeças, assim como os inferiores que exercem função de oficial.

## Situações

| Situação | Crime |
|---|---|
| Dez soldados, desarmados, ocupam o pátio e recusam a ordem de formar | **Motim** |
| Os mesmos, com fuzis | **Revolta** |
| Quatro militares **combinam**, por mensagem, um motim para amanhã | **Conspiração** |
| Um cabo chama colegas para aderir | **Aliciação** |
| Militar faz discurso para a tropa desobedecer | **Incitamento** |
| Sargento sabe do plano e **não conta** | **Omissão de lealdade militar** |
| Dois PMs, com armamento da corporação, saem praticando violência | **Organização de grupo para a prática de violência** |

## Conspiração (152)
Consuma-se com o **acordo**, ainda que o motim **não aconteça**. Se acontece, prevalece o crime de motim.

**Isenção de pena:** quem **denuncia** o ajuste **antes** da execução e quando ainda se podem evitar as consequências.

## Aliciação e incitamento
- **Aliciação (154):** convidar, atrair **militar** para motim, revolta e crimes do capítulo.
- **Incitamento (155):** incitar à **desobediência**, à **indisciplina** ou à prática de crime militar. Vale também para quem **introduz ou distribui**, em lugar sob administração militar, material impresso ou gravação com esse conteúdo.

**Apologia** (156): elogiar fato que a lei militar considera crime, ou seu autor, em lugar sujeito à administração militar.

## Greve de policiais
Movimento **paredista** de militares pode configurar motim ou revolta. A Constituição proíbe greve. Houve leis de **anistia** para paralisações anteriores, inclusive a da Bahia em **2012**.

## Penas em ordem

| Crime | Reclusão |
|---|---|
| Aliciação, incitamento | 2 a 4 |
| Conspiração, omissão de lealdade | 3 a 5 |
| Motim, grupo armado (150) | 4 a 8 |
| **Revolta** | **8 a 20** |

> **C**onspirar = **c**ombinar. **A**liciar = **a**trair. **I**ncitar = **i**nflamar.
`,[
['Três militares combinam, em reunião, um motim que acaba não acontecendo. Em tese, eles respondem por',['conspiração.','motim tentado.','revolta.','deserção.','nenhum crime, pois o motim não ocorreu.'],'Art. 152: o crime se consuma com o ajuste, ainda que o motim não se realize.'],
['Sargento toma conhecimento de que colegas preparam um motim e não leva o fato à autoridade superior. Comete, em tese,',['omissão de lealdade militar.','conspiração.','aliciação.','insubmissão.','prevaricação.'],'Art. 151 do CPM.'],
['Oito militares armados recusam, em conjunto, obediência a superior e ocupam o quartel. O crime é de',['revolta.','motim.','conspiração.','reunião ilícita.','deserção.'],'É o motim qualificado pelo fato de os agentes estarem armados.']]);

aula('mil-2',String.raw`
## Violência contra superior: decore os números
Em 2023 a banca trocou **todas** as frações. Texto do art. 157:

| Situação | Consequência |
|---|---|
| Simples | Detenção, 3 meses a 2 anos |
| Superior é **comandante** da unidade ou **oficial-general** | **Reclusão, 3 a 9 anos** (não é aumento de fração) |
| Com **arma** | + **1/3** |
| Resulta **lesão** | **Soma** a pena do crime contra a pessoa |
| Resulta **morte** | Reclusão, **12 a 30 anos** (não é "pena em dobro") |
| Em **serviço** | + **1/6** |

**Arma, um terço. Serviço, um sexto.**

## Recusa, resistência ou desobediência

| Crime | Quem desobedece | O que caracteriza |
|---|---|---|
| **Recusa de obediência** (163) | Subordinado | Ordem do **superior** sobre assunto de **serviço** ou dever legal |
| **Desobediência** (301) | Militar ou civil, em regra | Ordem **legal** de autoridade militar |
| **Resistência** (177) | Qualquer um | **Ameaça ou violência** contra quem **executa** ato legal, ou quem o auxilia |
| **Oposição a ordem de sentinela** (164) | Qualquer um | Opor-se às ordens da **sentinela** |

O nome do art. 177 é "**Resistência mediante ameaça ou violência**". Basta a **ameaça**; não precisa das duas. Alcança também quem **ajuda** o executor.

Se o ato **não se executa** por causa da resistência: reclusão de 2 a 4 anos.

## Desrespeito ou desacato

| Desrespeito (160) | Desacato a superior (298) |
|---|---|
| Falta de consideração, **diante de outro militar** | Ofende **dignidade ou decoro**, ou deprime a autoridade |
| Detenção, 3 meses a 1 ano | **Reclusão**, até 4 anos |
| Crime **subsidiário** | Mais grave |

Contra comandante, oficial-general ou oficial de serviço, a pena do desrespeito aumenta de **metade**.

## Violência contra militar de serviço (158)
Alvo: **oficial de dia, de serviço ou de quarto, sentinela, vigia ou plantão**. Não importa a graduação da vítima: importa a **função**. Reclusão de 3 a 8 anos.

## Violência contra inferior (175)
O superior também comete crime se agride o subordinado. **Ofensa aviltante a inferior (176):** violência que, pela natureza ou pelo meio, é humilhante.

## Reunião ilícita e crítica indevida
**Reunião ilícita (165):** discutir **ato de superior** ou assunto de **disciplina**. Pena maior para quem **promove**. Reunião para tratar de churrasco não é crime.

**Publicação ou crítica indevida (166):** publicar, sem licença, documento oficial, ou criticar **publicamente** ato de superior, assunto de disciplina ou resolução do Governo. O STF analisou a norma e a manteve (ADPF 475). Rede social é meio público.

## Insubordinação no Estatuto
Além do crime, os arts. 163 a 166 podem levar à **demissão** (art. 57, VII, do Estatuto).

> Um **só** militar que recusa ordem: **recusa de obediência**. **Vários reunidos**: **motim**.
`,[
['No crime de violência contra superior, se a violência é praticada com arma, a pena é',['aumentada de um terço.','aumentada da sexta parte.','aplicada em dobro.','reduzida de um terço.','substituída por reforma.'],'Art. 157, § 2º. O aumento de um sexto vale para o crime em serviço.'],
['Soldado, sozinho, recusa-se a cumprir ordem legítima de seu superior sobre assunto de serviço, sem violência ou ameaça. O crime é de',['recusa de obediência.','motim.','resistência.','conspiração.','desacato.'],'Art. 163. O motim exige reunião de militares.'],
['Ofender a dignidade de superior, procurando deprimir-lhe a autoridade, configura',['desacato a superior.','desrespeito a superior.','publicação indevida.','resistência.','reunião ilícita.'],'Art. 298. O desrespeito é menos grave e exige a presença de outro militar.']]);

aula('mil-3',String.raw`
## Deserção: conte os dias
**Mais de oito dias.** O oitavo dia ainda não basta.
**Exemplo.** O soldado devia se apresentar no dia 1º, à zero hora, e não veio. Os oito dias de graça se completam, e a deserção se consuma quando passa o oitavo dia. Antes disso, é **ausente** e responde na esfera **disciplinar**.

É crime **propriamente militar** e **permanente**: o desertor pode ser preso a qualquer momento enquanto não volta.

**Casos assimilados (188):** mesma pena para quem
- não se apresenta, em 8 dias, findo o prazo de **trânsito ou férias**;
- não se apresenta, em 8 dias, quando termina ou é **cassada a licença** ou agregação;
- cumprida a **pena**, não se apresenta em 8 dias;
- consegue **exclusão** do serviço ou inatividade criando ou **simulando incapacidade**. Aqui não há prazo.

**Deserção especial (190):** não se apresentar na hora da **partida** ou do **deslocamento** da unidade ou força em que serve. A pena cresce conforme a demora em se apresentar.

## Prazos de redução e aumento (189)

| Situação | Efeito |
|---|---|
| Volta por conta própria até **8 dias** após a consumação | − **metade** |
| Mais de 8 até **60 dias** | − **um terço** |
| Em **fronteira** ou país estrangeiro | + **um terço** |

## Abandono, descumprimento ou dormir

| Cena | Crime |
|---|---|
| Sai do posto uma hora antes do fim para ver um amigo | **Abandono de posto** (195) |
| Recebe missão de escoltar e não escolta | **Descumprimento de missão** (196) |
| Vigia dorme na guarita | **Dormir em serviço** (203) |
| Chega bêbado para assumir | **Embriaguez em serviço** (202) |
| Assume e bebe depois | **Embriaguez em serviço** |
| Deixa a viatura aberta e a chave no contato, e ela é furtada | **Peculato culposo** |

**Abandono de posto:** consuma-se **no momento** em que sai sem ordem. Não precisa haver dano. Três verbos do texto: abandonar o **posto**, o **lugar** de serviço ou o **serviço**.

**Dormir em serviço:** exige dolo. Quem é vencido pelo sono, sem intenção, por exaustão, pode não responder pelo crime.

**Embriaguez:** o crime é estar embriagado **em serviço** ou se **apresentar** assim para prestá-lo. Beber de folga não é crime militar.

**Descumprimento de missão** é o único desse grupo com forma **culposa** expressa.

## Penas para comparar

| Crime | Detenção |
|---|---|
| Deserção | 6 meses a 2 anos |
| Descumprimento de missão | 6 meses a 2 anos |
| Embriaguez em serviço | 6 meses a 2 anos |
| **Abandono de posto** | **3 meses a 1 ano** |
| **Dormir em serviço** | **3 meses a 1 ano** |

> Três meses a um ano: **abandonar** e **dormir**. Os outros: seis meses a dois anos.
`,[
['Militar ausenta-se sem licença da unidade em que serve por cinco dias e se apresenta. Quanto ao crime de deserção,',['não se consumou, pois a ausência não ultrapassou oito dias.','consumou-se em 24 horas.','consumou-se no primeiro dia.','é punível na forma culposa.','transforma-se em abandono de posto qualificado.'],'O art. 187 exige mais de oito dias. A falta pode ser punida na esfera disciplinar.'],
['Policial escalado como sentinela deixa o local antes do término do serviço, sem ordem superior, e nada de grave acontece. Ele',['praticou abandono de posto, crime que independe de dano.','não praticou crime, pois não houve prejuízo.','praticou deserção.','praticou motim.','praticou peculato culposo.'],'Art. 195: o crime se consuma com a saída.']]);

aula('mil-4',String.raw`
## A viatura furtada: caiu em 2023
O policial estaciona, **deixa a chave no veículo**, vai lanchar, e alguém leva a viatura. Ele não quis o furto, mas sua **negligência permitiu** o crime de outro. É **peculato culposo**.

- Não é **peculato-furto**: ele não subtraiu nem ajudou de propósito.
- "Desobediência culposa" **não existe**.

**Reparou o dano?**

| Quando | Efeito |
|---|---|
| **Antes** da sentença irrecorrível | **Extingue** a punibilidade |
| **Depois** | Reduz a pena de **metade** |

Vale **só** para o peculato **culposo**.

## Os peculatos lado a lado

| Forma | Marca | Exemplo |
|---|---|---|
| Apropriação | **Tem a posse** pelo cargo e fica com o bem | Fica com dinheiro apreendido |
| Desvio | Tem a posse e dá **outro destino** | Usa combustível oficial em carro de parente |
| **Furto** (§ 2º) | **Não tem a posse**, usa a facilidade | Tira peça do almoxarifado de outro setor |
| **Culposo** (§ 3º) | Descuido que permite crime alheio | A viatura aberta |
| Por erro de outrem (304) | Recebeu por engano e não devolve | Depósito errado |

O bem pode ser **público ou particular**, desde que esteja sob guarda da administração em razão do cargo.

## Prevaricação: também caiu
O policial vê colegas embriagados em serviço e **não comunica por amizade**. Deixou de praticar **ato de ofício** por **sentimento pessoal**: **prevaricação** (319). Não é "mera infração administrativa", nem desobediência.

**Condescendência criminosa (322):** o **superior** que, por indulgência, deixa de responsabilizar o **subordinado** ou de levar o fato a quem pode punir. Se o autor é o chefe, pense nela; se é colega de mesmo nível, em prevaricação.

## Desacato: superior, militar, servidor

| | Superior (298) | Militar (299) | Servidor (300) |
|---|---|---|---|
| Vítima | Superior | Militar **em função** ou em razão dela | Servidor público, em lugar sob administração militar |
| Pena | **Reclusão, até 4 anos** | **Detenção, 6 meses a 2 anos** | Detenção |
| Agravada | Se **oficial-general** ou **comandante** da unidade | | |

As penas de 298 e 299 **não são iguais**. A banca afirmou que eram.

**Desobediência (301):** só existe diante de ordem **legal**. Ordem ilegal não gera o crime.

## Corrupção e concussão no CPM

| Crime | Verbo | Pena |
|---|---|---|
| **Concussão** (305) | **Exigir** | 2 a 8 anos |
| **Corrupção passiva** (308) | Solicitar, receber, aceitar | **2 a 12 anos** desde 2023 |
| **Corrupção ativa** (309) | Dar, oferecer, prometer | até 8 anos |

Diferença do Código Penal: na ativa do CPM, também se pune quem **dá**.

## Outros do capítulo
**Extravio, sonegação ou inutilização de documento** (321), **inobservância de lei** (324), **violação de sigilo** (326), **ingresso clandestino** (302).

> Agiu por **amizade**: prevaricação. Recebeu **vantagem**: corrupção. **Exigiu**: concussão. **Descuidou** do bem: peculato culposo.
`,[
['No peculato culposo do Código Penal Militar, a reparação do dano antes da sentença irrecorrível',['extingue a punibilidade.','reduz a pena de um terço.','não produz efeito.','converte a pena em advertência.','aumenta a pena.'],'Art. 303, § 4º. Se posterior, reduz a pena de metade.'],
['Policial militar, por amizade, deixa de comunicar ao comando que um colega de mesma graduação furtou combustível da corporação. Comete, em tese,',['prevaricação.','peculato-furto.','corrupção passiva.','desacato.','motim.'],'Deixou de praticar ato de ofício para satisfazer sentimento pessoal.'],
['Militar que, sem ter a posse do bem, vale-se da facilidade do cargo para subtraí-lo comete',['peculato-furto.','peculato culposo.','peculato por erro de outrem.','furto de uso.','concussão.'],'Art. 303, § 2º do CPM.']]);

;
// Questões adaptadas das três últimas provas de Soldado da PMBA, reescritas com palavras próprias.
// [enunciado, alternativas (a correta é a primeira), comentário, número da questão no caderno original]
provas('IBFC',2017,{
'log-1':[
['Se a proposição p é verdadeira e a proposição q é falsa, então é falsa a',['conjunção entre p e q.','disjunção entre p e q.','disjunção exclusiva entre p e q.','condicional de q para p.','negação de q.'],'O "e" exige as duas verdadeiras. O "ou" fica V com uma só, e q → p é F → V, que é V.',14]],
'log-3':[
['"Se o soldado chegou atrasado, então não fez atividade física" é equivalente a',['O soldado não chegou atrasado ou não fez atividade física.','O soldado chegou atrasado e não fez atividade física.','O soldado chegou atrasado e fez atividade física.','O soldado chegou atrasado ou fez atividade física.','O soldado não chegou atrasado e fez atividade física.'],'Nega a primeira, põe "ou" e mantém a segunda. "Chegou atrasado **e** fez atividade física" é a **negação** da frase.',15]],
'port-0':[
['Leia: "O rapaz fechou a porta sem se despedir. (Teria aprendido isso com o pai?) A avó voltou para a cozinha." O trecho entre parênteses',['traz um comentário do narrador que convida o leitor a refletir.','reproduz uma fala do rapaz dirigida à avó.','apresenta a causa comprovada da atitude do rapaz com a avó.','corrige uma informação errada dada antes.','indica a resposta da avó ao rapaz.'],'A pergunta não é dita por nenhum personagem. É uma observação acessória do narrador, que sugere uma ligação e deixa a conclusão para o leitor.',5]],
'port-9':[
['Na frase "Os alunos chegaram no quartel antes das sete", a norma-padrão aponta um desvio de',['regência verbal.','concordância verbal.','concordância nominal.','acentuação gráfica.','ortografia.'],'O verbo "chegar" pede a preposição "a": chegaram **ao** quartel. O uso de "em" é comum na fala, mas a banca cobra a norma-padrão.',2]],
'port-5':[
['Em "O uniforme dela é igual à farda antiga", a crase deixaria de ser possível se "a farda antiga" fosse trocada por',['todas.','camisa nova.','blusa da irmã.','roupa de gala.','peça original.'],'Não há crase antes de pronome indefinido como "todas", porque ele não aceita artigo: "é igual a todas". As outras opções são substantivos femininos com artigo.',4]],
'port-4':[
['Em "Talvez ele quisesse que o irmão ligasse", as formas "quisesse" e "ligasse" indicam',['uma possibilidade situada no passado.','um fato certo e já concluído.','uma ordem dada ao irmão.','um costume antigo que foi abandonado.','uma ação que começa agora e segue no futuro.'],'As duas formas estão no pretérito imperfeito do subjuntivo, modo da hipótese. Com "talvez", expressam possibilidade em relação ao passado.',6],
['A frase "Nossas escolhas são guiadas pelos hábitos", na voz ativa, fica:',['Os hábitos guiam nossas escolhas.','Os hábitos guiarão nossas escolhas.','Guiam-se nossas escolhas por hábitos.','Os hábitos podem guiar nossas escolhas.','Nossas escolhas serão guiadas pelos hábitos.'],'O agente da passiva ("pelos hábitos") vira sujeito e o verbo mantém o tempo: "são guiadas" (presente) passa a "guiam" (presente).',7],
['Assinale a alternativa em que a palavra destacada foi classificada de forma **incorreta**.',['"Faça **o** que achar melhor": pronome pessoal oblíquo.','"**Você** conhece o edital": pronome de tratamento.','"**Nossos** planos mudaram": pronome possessivo.','"O livro **que** comprei chegou": pronome relativo.','"Eles **me** chamaram cedo": pronome pessoal oblíquo.'],'Em "faça o que achar melhor", o "o" equivale a "aquilo": é pronome demonstrativo.',8]],
'mat-0':[
['Em uma companhia com 80 soldados, 37 praticam natação, 25 praticam futebol e 8 praticam os dois esportes. Quantos não praticam nenhum deles?',['26','18','34','10','54'],'Praticam ao menos um: 37 + 25 - 8 = 54. Não praticam nenhum: 80 - 54 = **26**. A alternativa 54 é a pegadinha de quem para no meio da conta.',11]],
'mat-2':[
['Antônio gastou metade de dois quintos do dinheiro que tinha e ficou com R$ 160,00. Quanto ele gastou?',['R$ 40,00','R$ 60,00','R$ 80,00','R$ 160,00','R$ 200,00'],'Metade de 2/5 é 1/5. Sobraram 4/5, que valem R$ 160; então 1/5 vale **R$ 40** e o total era R$ 200.',12]],
'mat-1':[
['O número de inscritos em uma seleção é o nono termo da sequência 3, -6, 12, -24, ... Se 210 foram aprovados, quantos foram reprovados?',['558','768','174','978','1.326'],'É uma PG de razão -2. O nono termo é 3 x (-2)^8 = 3 x 256 = 768. Reprovados: 768 - 210 = **558**.',13]],
'his-2':[
['Sobre a economia colonial na América portuguesa, analise: I. Baseou-se em trabalho escravizado, latifúndio, produtos tropicais e exploração de metais. II. Outras atividades existiram ao lado das que interessavam ao comércio da metrópole. III. O café tomou o lugar do açúcar como prioridade já no início da colonização. Está correto o que se afirma em',['I e II, apenas.','I e III, apenas.','II e III, apenas.','III, apenas.','I, II e III.'],'O item III erra a época: o açúcar dominou o começo da colônia, e o café só ganhou peso no século XIX. Pecuária, tabaco e mandioca são exemplos do item II.',16]],
'his-3':[
['Muitos senhores tratavam os cativos como objetos e usavam a força para mantê-los assim. Apesar disso, no mundo colonial, os escravizados, os libertos e seus descendentes',['agiram e transformaram a sociedade do seu tempo.','aceitaram sem reação as imposições dos senhores.','ficaram à margem da cultura e da religião da colônia.','só passaram a resistir depois da Lei Áurea.','atuaram apenas para conservar a ordem escravista.'],'Fugas, quilombos, irmandades, negociações e revoltas mostram que eles foram agentes históricos, e não figuras passivas.',17]],
'his-10':[
['Sobre a Guerra de Canudos (1896 a 1897), assinale a alternativa **incorreta**.',['O governo baiano derrotou o arraial sozinho, sem recorrer a tropas federais.','Seca, fome e abandono político ajudam a explicar a adesão ao movimento.','Antônio Conselheiro era a liderança religiosa do arraial.','O Conselheiro criticava medidas da República, como o casamento civil.','O conflito ocorreu no sertão da Bahia.'],'O Estado não conseguiu conter o arraial e pediu apoio ao governo federal. Foram quatro expedições até a destruição de Canudos, em outubro de 1897.',19]],
'his-9':[
['A mistura de elementos do catolicismo com tradições religiosas africanas, visível em festas como a Lavagem do Bonfim, é chamada de',['sincretismo religioso.','fanatismo religioso.','laicidade do Estado.','messianismo.','ecumenismo oficial.'],'Sincretismo é a fusão de tradições diferentes. Foi também forma de resistência: os escravizados preservaram suas crenças associando orixás a santos. A prova trocava esse nome por "fanatismo".',20]],
'atu-1':[
['Uma canção brasileira brinca com nomes que juntam vários povos para dizer que somos "inclassificáveis". O processo de formação da população a que ela se refere é a',['miscigenação.','europeização.','segregação oficial.','hegemonia de um só povo.','migração pendular.'],'A letra trata da mistura entre indígenas, africanos, europeus e outros povos, base cultural da população brasileira.',21]],
'geo-0':[
['Na classificação de Jurandyr Ross, relacione: I. áreas rebaixadas pela erosão, comuns nas bordas das bacias sedimentares; II. áreas formadas por depósito recente de sedimentos de mar, lago ou rio; III. relevos mais altos, que resistiram mais ao desgaste e são cercados por áreas rebaixadas. Correspondem, na ordem, a',['depressões, planícies e planaltos.','planícies, planaltos e depressões.','planaltos, planícies e depressões.','planícies, depressões e planaltos.','depressões, planaltos e planícies.'],'Sedimento acumulado é planície. Desgaste que rebaixa forma depressão. O planalto é o relevo residual, que sobra mais alto.',22]],
'geo-3':[
['A chamada Revolução Verde, difundida na segunda metade do século XX, caracterizou-se por',['mecanização e uso intenso de fertilizantes químicos e agrotóxicos.','uso exclusivo de adubação orgânica e de força animal no preparo do solo.','volta da população urbana ao campo.','abandono da produção em grande escala.','proibição de sementes melhoradas.'],'O pacote buscava aumentar a produtividade com máquinas, insumos químicos e sementes selecionadas. Trouxe também contaminação do solo e da água e concentração de terras.',23]],
'geo-1':[
['Sobre a industrialização brasileira, analise: I. Entre 1930 e 1956, o Estado criou empresas em setores de base e infraestrutura. II. O Plano de Metas, de Juscelino Kubitschek, priorizou rodovias e concentrou indústrias no Sudeste. III. A SUDENE foi criada pelo regime militar em 1970. Está correto o que se afirma em',['I e II, apenas.','I, apenas.','I e III, apenas.','II e III, apenas.','I, II e III.'],'A SUDENE é de **1959**, do governo Juscelino Kubitschek, justamente para enfrentar o atraso regional do Nordeste.',24]],
'geo-2':[
['Quando o Brasil adotava o horário de verão, Norte e Nordeste em geral ficavam de fora. A principal razão física é que, perto da linha do Equador,',['a duração do dia varia pouco ao longo do ano.','não há consumo relevante de energia.','os dias de verão são muito mais longos que no Sul.','a energia solar atende toda a demanda.','o fuso horário é o mesmo de Greenwich.'],'Quanto mais longe do Equador, maior o ganho de luz no verão. O horário de verão foi extinto em 2019, mas a relação entre latitude e luminosidade continua cobrável.',25]],
'atu-0':[
['A crise política e econômica da Venezuela levou muitos venezuelanos a migrar para o Brasil. O estado que é a principal porta de entrada por terra é',['Roraima.','Acre.','Amapá.','Rondônia.','Amazonas.'],'A travessia mais usada é por Pacaraima (RR), na fronteira. De lá, muitos seguem para Boa Vista e outros estados.',27]],
'atu-3':[
['Em 2017, o Brasil enfrentou um grande surto de febre amarela silvestre. A doença é causada por',['vírus, transmitido por mosquitos.','bactéria, transmitida pela água.','protozoário, transmitido por barbeiros.','fungo, transmitido pelo ar.','verme, transmitido por alimentos crus.'],'É uma arbovirose, com vacina. No ciclo silvestre, os transmissores são mosquitos *Haemagogus* e *Sabethes*. O macaco não transmite a doença: ele adoece e serve de alerta.',28]],
'con-1':[
['O poder que inaugura uma nova ordem jurídica ao elaborar uma Constituição chama-se poder constituinte',['originário.','derivado reformador.','derivado decorrente.','regulamentar.','delegado.'],'O originário cria a Constituição e é inicial e ilimitado juridicamente. O derivado apenas a reforma ou organiza os Estados, dentro dos limites dela.',31],
['Direito líquido e certo violado por ato ilegal de autoridade, sem que caibam habeas corpus nem habeas data, é protegido por',['mandado de segurança.','ação popular.','mandado de injunção.','novo habeas corpus.','direito de petição, somente.'],'Art. 5º, LXIX. O ato pode ser de autoridade pública ou de agente de pessoa jurídica **no exercício de atribuições do Poder Público**.',32],
['Um casal de turistas estrangeiros tem uma filha durante férias em Salvador. Pela Constituição, a criança é',['brasileira nata.','brasileira naturalizada.','estrangeira residente.','apátrida até a maioridade.','brasileira só se os pais fizerem a opção.'],'Art. 12, I, "a": quem nasce no Brasil é nato, mesmo com pais estrangeiros, desde que eles não estejam **a serviço do seu país**. Turista não está a serviço.',33],
['Quanto à idade mínima para se candidatar, a Constituição exige',['35 anos para Senador e 18 para Vereador.','35 anos para Presidente e 18 para Deputado Federal.','30 anos para Senador e 21 para Vereador.','30 anos para Deputado Federal e 25 para Vereador.','21 anos para Presidente e 18 para Vereador.'],'Art. 14, § 3º, VI. Presidente, Vice e Senador: 35. Governador: 30. Deputados, Prefeito e juiz de paz: 21. Vereador: 18.',34]],
'con-3':[
['Pela Constituição, os atos de improbidade administrativa importam suspensão dos direitos políticos, perda da função pública, indisponibilidade dos bens e ressarcimento ao erário,',['sem prejuízo da ação penal cabível.','ficando afastada qualquer ação penal.','e cassação definitiva dos direitos políticos.','desde que haja condenação criminal anterior.','salvo se o agente pedir exoneração.'],'Art. 37, § 4º. As esferas são independentes: a punição por improbidade não impede a ação penal. E o texto fala em **suspensão**, nunca em cassação.',35],
['O servidor nomeado para cargo efetivo por concurso adquire estabilidade após',['3 anos de efetivo exercício, e pode perder o cargo, entre outros casos, por sentença transitada em julgado.','5 anos de efetivo exercício, e só perde o cargo por sentença transitada em julgado.','3 anos de efetivo exercício, e só perde o cargo por processo administrativo com ampla defesa.','2 anos de efetivo exercício, e não perde mais o cargo.','5 anos de efetivo exercício, e só perde o cargo por avaliação de desempenho.'],'Art. 41. São três hipóteses de perda: sentença transitada em julgado, processo administrativo com ampla defesa e avaliação periódica de desempenho. Desconfie do "só".',36]],
'con-4':[
['Segundo a Constituição, a Polícia Federal é órgão',['permanente, organizado e mantido pela União e estruturado em carreira.','provisório, organizado e mantido pela União.','permanente, mantido pela União com os Estados e estruturado em carreira.','permanente, sem estrutura de carreira.','provisório, mantido por União, Estados e Municípios.'],'Art. 144, § 1º. Guarde os três traços: permanente, da União, em carreira.',37]],
'con-5':[
['Pela Constituição da Bahia, o Defensor Público-Geral é nomeado pelo',['Governador, a partir de lista tríplice de integrantes da carreira.','Presidente do Tribunal de Justiça, por ordem de classificação.','Presidente da OAB, com votos de advogados.','Governador, entre quaisquer advogados do Estado.','Procurador-Geral de Justiça, por indicação livre.'],'A lista tríplice é formada pelos mais votados pelos próprios defensores, e o escolhido precisa ter mais de 35 anos. A nomeação está entre as competências do Governador (art. 105, VI).',38]],
'dh-0':[
['O preâmbulo da Declaração Universal de 1948 afirma que o desprezo e o desrespeito pelos direitos humanos resultaram em',['atos bárbaros que ultrajaram a consciência da humanidade.','atos políticos justificáveis pelo contexto da guerra.','atos aceitáveis conforme a cultura de cada povo.','atos inevitáveis, próprios da natureza humana.','atos isolados, sem importância para o direito.'],'A frase é uma resposta aos horrores da Segunda Guerra. Qualquer alternativa que suavize ou justifique esses atos contraria o texto.',39],
['Pela Declaração Universal, a condição política, jurídica ou internacional do país a que a pessoa pertence',['não autoriza nenhuma distinção no gozo dos direitos.','autoriza distinção se o território estiver sob tutela.','autoriza distinção apenas de natureza política.','autoriza distinção se o país não tiver governo próprio.','autoriza distinção quando houver limite de soberania.'],'Artigo 2º: a proibição de distinção vale também para territórios sem governo próprio, sob tutela ou com soberania limitada.',40],
['A presunção de inocência, na Declaração Universal, vale para',['todo ser humano acusado, até prova da culpa conforme a lei, em julgamento público.','todo nacional acusado, até a primeira decisão.','quem tem residência legal, em julgamento público ou secreto.','todo ser humano acusado, até prova da culpa, em julgamento público ou secreto.','quem ainda não foi preso, até a denúncia.'],'Artigo 11. Três marcas: vale para **todo ser humano**, o julgamento é **público** e devem ser asseguradas as garantias de defesa.',41],
['Segundo a Declaração Universal, dentro das fronteiras de cada Estado, a liberdade de locomoção e de residência é de',['todo ser humano.','quem é nacional do Estado, somente.','quem é estrangeiro, somente.','quem é maior de idade, somente.','quem tem emprego, somente.'],'Artigo 13. O direito é das duas coisas juntas, locomoção **e** residência, sem exigir nacionalidade.',42],
['Pela Declaração Universal, homens e mulheres têm o direito de contrair matrimônio',['quando atingem a maioridade, sem restrição de raça, nacionalidade ou religião.','a partir dos 16 anos, com autorização judicial.','a partir dos 21 anos, sem restrição de raça, nacionalidade ou religião.','em qualquer idade, se os pais consentirem.','a partir dos 25 anos, com a mesma religião.'],'Artigo 16. O texto fala em "maior idade" e não fixa um número. As alternativas com idade exata são a pegadinha.',43]],
'dh-2':[
['O Pacto Internacional dos Direitos Econômicos, Sociais e Culturais garante salário equitativo e remuneração igual por trabalho de igual valor a',['todos os trabalhadores, sem qualquer distinção.','todos os trabalhadores com registro formal.','todos os trabalhadores, salvo distinção de gênero.','todos os trabalhadores nacionais.','todos os servidores públicos.'],'Artigo 7º. O Pacto não limita o direito a quem tem registro. A banca acrescentava "registrados" para invalidar a frase.',44],
['Quanto à cultura e à ciência, o Pacto de Direitos Econômicos, Sociais e Culturais reconhece a cada indivíduo o direito de',['participar da vida cultural e desfrutar do progresso científico.','participar da vida cultural, mas só depois dos 21 anos.','desfrutar da ciência, sem direito à vida cultural.','participar da vida cultural, se for maior de idade.','usar a ciência, desde que contribua com impostos.'],'Artigo 15. São direitos de **cada indivíduo**, sem requisito de idade.',45],
['O Estado que entra no Pacto de Direitos Econômicos, Sociais e Culturais sem garantir educação primária obrigatória e gratuita deve elaborar um plano de ação no prazo de',['dois anos.','seis meses.','um ano.','cinco anos.','quinze anos.'],'Artigo 14. Dois anos para **elaborar e adotar o plano**; a implementação depois é progressiva, em número razoável de anos.',46]],
'adm-0':[
['A atividade que a Administração executa, direta ou indiretamente, para satisfazer necessidade coletiva, sob regime predominantemente público, chama-se',['serviço público.','intervenção na propriedade.','polícia judiciária.','polícia administrativa.','fomento privado.'],'Repare na diferença: o serviço público **oferece** utilidade à população, e a polícia administrativa **limita** direitos em favor do interesse público.',47]],
'adm-1':[
['Certidões e declarações da Administração são tidas como verdadeiras até prova em contrário. O atributo do ato administrativo que explica isso é a presunção de',['veracidade.','economicidade.','gratuidade.','exclusividade.','definitividade.'],'Veracidade refere-se aos **fatos**; legitimidade, à conformidade com a **lei**. As duas são relativas e admitem prova em contrário.',48],
['Quando a Administração pratica atos em igualdade com o particular, para conservar seu patrimônio e gerir seus serviços, esses atos são chamados de atos de',['gestão.','império.','polícia.','jurisdição.','governo.'],'Quanto às prerrogativas, os atos são de **império** (com supremacia, como a interdição) ou de **gestão** (em igualdade, como um aluguel).',49]],
'adm-3':[
['Pelo Estatuto dos Policiais Militares da Bahia, os integrantes da PM formam',['categoria especial de servidores públicos militares estaduais.','categoria geral de servidores públicos civis do Estado.','categoria de empregados públicos celetistas.','quadro de agentes políticos do Estado.','categoria especial de militares federais.'],'Lei 7.990/2001. A carreira tem cargos técnicos estruturados hierarquicamente, e a base institucional é a **hierarquia e a disciplina**.',50],
['São requisitos de nacionalidade e idade para ingressar na PMBA, pelo Estatuto,',['ser brasileiro nato ou naturalizado e ter de 18 a 30 anos.','ser brasileiro nato e ter de 18 a 35 anos.','ser brasileiro ou estrangeiro residente e ter de 18 a 30 anos.','ser brasileiro nato ou naturalizado e ter de 21 a 30 anos.','ser brasileiro nato e ter de 20 a 45 anos.'],'Art. 5º da Lei 7.990/2001. Em dezembro de 2026, a Lei federal 15.598 fixou o máximo em 35 anos na data do edital; o texto do Estatuto ainda diz 30. O naturalizado pode ingressar; o estrangeiro, não. Confira a idade no edital novo quando ele sair.',51],
['Quanto à escala hierárquica da PMBA, é correto afirmar que',['posto é o grau do Oficial e graduação é o grau da Praça.','posto é o grau da Praça e graduação é o grau do Oficial.','posto e graduação são graus do Oficial.','a graduação é conferida pelo Governador em Carta Patente.','o posto é conferido pelo Comandante-Geral.'],'O **posto** é conferido pelo Governador e registrado em Carta Patente. A **graduação** é conferida pelo Comandante-Geral.',52]],
'pen-0':[
['Em razão do princípio da anterioridade penal, uma conduta só é crime se',['houver lei anterior que a defina como tal.','a lei for criada antes do julgamento.','a lei for criada antes da prisão do agente.','a sociedade a considerar reprovável.','o juiz a equiparar a outro crime.'],'Não há crime sem lei **anterior** que o defina (art. 1º do Código Penal e art. 5º, XXXIX, da Constituição). O marco é o momento da conduta.',55],
['Sobre a aplicação da lei penal no espaço, assinale a alternativa **incorreta**.',['A lei brasileira afasta tratados e convenções nos crimes cometidos no Brasil.','A lei brasileira se aplica ao crime cometido no território nacional.','Tratados e regras de direito internacional são ressalvados.','O lugar do crime pode ser o da ação ou omissão.','O lugar do crime pode ser o do resultado.'],'O art. 5º do Código Penal aplica a lei brasileira **sem prejuízo** de convenções, tratados e regras internacionais. O art. 6º adota a teoria da ubiquidade: ação ou resultado.',56],
['O crime é tentado quando, iniciada a execução,',['não se consuma por circunstâncias alheias à vontade do agente.','não se consuma porque o agente desistiu por vontade própria.','o agente repara o dano antes da denúncia.','reúne todos os elementos da definição legal.','o meio usado é absolutamente ineficaz.'],'Art. 14, II. Se o agente para por vontade própria, é desistência voluntária. Se o meio é absolutamente ineficaz, é crime impossível.',57],
['O agente que, por vontade própria, desiste de prosseguir na execução ou impede que o resultado aconteça responde',['só pelos atos já praticados.','pelo crime consumado.','pela tentativa, com pena reduzida.','pelo crime, com pena pela metade.','por nada, em qualquer caso.'],'Art. 15: desistência voluntária e arrependimento eficaz. É a chamada "ponte de ouro". Se os atos já feitos forem crime, como uma lesão, ele responde por eles.',58],
['Não se pune a tentativa quando o meio é absolutamente ineficaz ou o objeto é absolutamente impróprio. Trata-se de crime',['impossível.','famélico.','culposo.','continuado.','putativo por erro de tipo.'],'Art. 17. A palavra-chave é **absoluta**. Se a ineficácia for relativa, como a arma que falha às vezes, há tentativa.',60]],
'pen-1':[
['Quem, por doença mental, era ao tempo do fato **inteiramente** incapaz de entender o caráter ilícito da conduta',['é isento de pena.','tem a pena reduzida de um a dois terços.','tem a pena reduzida à metade.','responde normalmente pelo crime.','tem a pena aumentada.'],'Art. 26. Inteiramente incapaz: isento de pena, com medida de segurança. Se **não era inteiramente** capaz, a pena é reduzida de 1/3 a 2/3.',59]],
'pen-5':[
['Constranger alguém com violência, causando-lhe sofrimento físico, para obter confissão, é tortura punida com',['reclusão, de 2 a 8 anos.','detenção, de 2 a 8 anos.','reclusão, de 4 a 10 anos.','detenção, de 1 a 4 anos.','reclusão, de 8 a 16 anos.'],'Lei 9.455/1997, art. 1º. As faixas maiores são de resultado: 4 a 10 anos na lesão grave e 8 a 16 na morte. A detenção de 1 a 4 é de quem se omite.',61],
['Segundo o texto da Lei 9.455/1997, assinale a alternativa **incorreta** sobre a tortura.',['O condenado, em qualquer caso, inicia a pena em regime fechado.','O crime é inafiançável.','O crime não admite graça nem anistia.','A condenação acarreta a perda do cargo público.','A interdição para exercer o cargo dura o dobro do prazo da pena.'],'O § 7º ressalva quem responde por **omissão** (§ 2º), punido com detenção. Por isso "em qualquer caso" está errado.',62]],
'igu-2':[
['Pela Lei Caó (7.437/1985), havendo reincidência em estabelecimento **particular**, o juiz pode suspender o funcionamento por até',['3 meses.','4 meses.','6 meses.','9 meses.','12 meses.'],'A pena adicional é facultativa ("poderá") e limitada a três meses.',63],
['Impedir o acesso de alguém a uma loja, negando-se a atendê-lo por preconceito de raça ou de cor, é crime punido com',['reclusão.','detenção.','prisão simples.','somente multa.','somente prestação de serviços.'],'Lei 7.716/1989, art. 5º: reclusão de 1 a 3 anos. A Constituição já determina que o racismo seja punido com reclusão.',66],
['Na injúria simples do Código Penal, se o ofendido provocou diretamente a ofensa, de forma reprovável, o juiz',['pode deixar de aplicar a pena.','deve aplicar a pena em dobro.','deve absolver por legítima defesa.','deve converter a pena em reclusão.','fica impedido de julgar.'],'Art. 140, § 1º: perdão judicial, também cabível na retorsão imediata. A pena da injúria simples é detenção de 1 a 6 meses ou multa.',68],
['Assinale a conduta que, sozinha, **não** configura genocídio pela Lei 2.889/1956, mesmo com a intenção de destruir um grupo étnico.',['Ofender verbalmente um membro do grupo.','Matar membros do grupo.','Causar lesão grave a membros do grupo.','Adotar medidas para impedir nascimentos no grupo.','Impor ao grupo condições de vida que levem à sua destruição.'],'A lei lista atos de destruição física ou biológica do grupo, além da transferência forçada de crianças. A ofensa verbal pode ser injúria racial ou racismo.',69],
['A pena da incitação ao genocídio, quando cometida pela imprensa, é',['aumentada de um terço.','aumentada de dois terços.','aumentada da metade.','diminuída de um terço.','aplicada em dobro.'],'Lei 2.889/1956, art. 3º, § 2º. O alcance da imprensa torna a incitação mais grave.',70]],
'igu-0':[
['A Constituição da Bahia exige a inclusão de ao menos uma pessoa negra na publicidade estadual quando a peça tiver',['mais de duas pessoas.','ao menos uma pessoa.','exatamente duas pessoas.','mais de cinco pessoas.','mais de dez pessoas.'],'Art. 289. Com uma ou duas pessoas na peça, a regra não obriga.',64]],
'igu-3':[
['Destruir objetos da mulher e caluniá-la são, respectivamente, formas de violência',['patrimonial e moral.','física e psicológica.','moral e psicológica.','psicológica e moral.','patrimonial e física.'],'Lei Maria da Penha, art. 7º. Bens, documentos e dinheiro: patrimonial. Calúnia, difamação e injúria: moral.',67]],
'mil-1':[
['Militares se reúnem e, em conjunto, recusam obediência ao superior. O fato passa de motim a revolta se eles',['estiverem armados.','forem mais de dez.','estiverem de folga.','ocuparem o quartel.','forem todos praças.'],'Art. 149 do CPM. As condutas são as mesmas, inclusive ocupar quartel; a **arma** é o que transforma o motim em revolta (parágrafo único).',71],
['No Código Penal Militar, há conspiração quando',['militares combinam a prática do crime de motim.','civis combinam a invasão de um quartel.','um militar critica o superior em público.','militares armados se recusam a cumprir ordem.','um militar convence outro a desertar.'],'Art. 152. A lei mudou depois da prova: em 2017 o texto dizia "militares ou assemelhados"; a Lei 14.688/2023 deixou só **militares**.',72],
['Aliciar militar para a prática de motim ou revolta é punido com',['reclusão, de 2 a 4 anos.','reclusão, de 3 a 5 anos.','detenção, de 2 a 4 anos.','reclusão, de 4 a 8 anos.','detenção, de 6 meses a 1 ano.'],'Art. 154 do CPM. Compare: conspiração, 3 a 5 anos; motim, 4 a 8; revolta, 8 a 20.',73]],
'mil-2':[
['Comete o crime de violência contra militar de serviço quem pratica violência contra',['sentinela, vigia ou plantão.','qualquer militar de folga.','comandante da unidade, em qualquer situação.','oficial-general, por causa do posto.','militar da reserva em sua residência.'],'Art. 158 do CPM: oficial de dia, de serviço ou de quarto, sentinela, vigia ou plantão. O que conta é a **função**, e não o posto.',74],
['O militar que não cumpre ordem do superior sobre assunto de serviço comete',['recusa de obediência.','oposição a ordem de sentinela.','reunião ilícita.','desacato a superior.','abandono de posto.'],'Art. 163 do CPM. Vale também para dever imposto em lei, regulamento ou instrução.',75],
['No crime militar de resistência, a ameaça ou violência pode ser dirigida',['ao executor do ato legal ou a quem o auxilia.','ao executor, somente.','a quem auxilia, somente.','ao superior ausente, somente.','a qualquer pessoa que passe pelo local.'],'Art. 177 do CPM. Basta ameaça **ou** violência, e o ato executado precisa ser legal.',76]],
'mil-3':[
['Consuma-se a deserção quando o militar se ausenta, sem licença, da unidade em que serve por mais de',['8 dias.','2 dias.','5 dias.','10 dias.','15 dias.'],'Art. 187 do CPM. É um dos números mais cobrados: **mais de oito dias**.',77],
['O militar que deixa, sem ordem superior, o posto que lhe foi designado antes de terminar o serviço está sujeito a',['detenção, de 3 meses a 1 ano.','reclusão, de 1 a 2 anos.','detenção, de 6 meses a 2 anos.','reclusão, de 2 a 4 anos.','prisão simples, até 30 dias.'],'Art. 195 do CPM. A detenção de 6 meses a 2 anos é da deserção.',78]],
'mil-4':[
['No desacato a superior, a pena é agravada quando o ofendido é',['oficial-general ou comandante da unidade do agente.','qualquer oficial da ativa.','militar mais antigo, de mesmo posto ou graduação.','militar da reserva.','instrutor em curso de formação.'],'Art. 298, parágrafo único, do CPM. O crime envolve ofender a dignidade ou o decoro, ou procurar deprimir a autoridade do superior.',79],
['No peculato do Código Penal Militar, o bem apropriado pelo militar que tem a posse em razão do cargo',['pode ser público ou particular.','tem de ser público.','tem de ser particular.','tem de ser dinheiro em espécie.','tem de ser imóvel.'],'Art. 303 do CPM: dinheiro, valor ou outro bem **móvel**, público ou particular, de que tenha posse **ou** detenção.',80]]
});

provas('IBFC',2020,{
'log-2':[
['A negação de "Marcos não gosta de vôlei ou Breno não gosta de judô" é',['Marcos gosta de vôlei e Breno gosta de judô.','Marcos gosta de vôlei ou Breno gosta de judô.','Marcos não gosta de vôlei e Breno não gosta de judô.','Marcos gosta de vôlei e Breno não gosta de judô.','Ou Marcos gosta de vôlei, ou Breno gosta de judô.'],'De Morgan: "ou" vira "e", e cada "não" some ao ser negado.',11],
['Assinale a frase que **não** é negação de "Todo pesquisador é estudioso".',['Nenhum pesquisador é estudioso.','Algum pesquisador não é estudioso.','Pelo menos um pesquisador não é estudioso.','Existe pesquisador que não é estudioso.','Nem todo pesquisador é estudioso.'],'"Todo" e "nenhum" podem ser falsos ao mesmo tempo, então um não nega o outro. As demais dizem todas a mesma coisa.',14]],
'log-0':[
['"Ana é engenheira somente se Bianca é arquiteta." Segundo essa frase, Ana ser engenheira é',['condição suficiente para Bianca ser arquiteta.','condição necessária para Bianca ser arquiteta.','condição necessária e suficiente para Bianca ser arquiteta.','incompatível com Bianca ser arquiteta.','independente de Bianca ser arquiteta.'],'"p somente se q" é p → q. A primeira parte é a **suficiente**, e Bianca ser arquiteta é a necessária.',16]],
'log-1':[
['Sobre a conjunção "P e Q", é correto afirmar que ela é',['falsa quando P é verdadeira e Q é falsa.','falsa quando P e Q são verdadeiras.','verdadeira quando P e Q são falsas.','verdadeira quando só Q é verdadeira.','verdadeira apenas quando P e Q são falsas.'],'A conjunção só é verdadeira com as duas partes verdadeiras. Basta uma falsa para derrubá-la.',17],
['Julgue: I. (7 − 2 − 2 = 5) ou (3 > 2). II. (3 + 2 = 4) se e somente se (1 > 3). III. (4 × 4 + 3 = 19) e (9 − 2 = 7). São verdadeiras',['I, II e III.','I e III, apenas.','III, apenas.','I e II, apenas.','II e III, apenas.'],'I: F ou V = V. II: F ↔ F = V, pois os valores são iguais. III: V e V = V. O item II é o que mais engana.',18]],
'port-0':[
['Uma crônica chamada "Sossego" conta a mudança de uma família para uma rua que, a cada página, fica mais barulhenta. Entre o título e a história há uma relação de',['ironia, porque os fatos desmentem o que o título promete.','resumo, porque o título antecipa o desfecho.','causa, porque o título explica o barulho.','definição, porque o título é um conceito técnico.','neutralidade, porque o título não tem ligação com os fatos.'],'Na prova, um título que sugeria proteção era contrariado pelo próprio texto. Comparar título e desenvolvimento é um caminho rápido para achar a ironia.',7]],
'port-1':[
['Texto curto, publicado em jornal, que parte de uma cena do cotidiano para fazer crítica com humor é, em geral, uma',['crônica.','fábula.','bula.','ata.','resenha técnica.'],'Crônica é **gênero**; narração é **tipo textual**. A banca coloca os dois nas alternativas para confundir.',2]],
'port-3':[
['Analise: I. "Domínio" leva acento por ser oxítona terminada em ditongo. II. Toda proparoxítona recebe acento circunflexo. III. "Incrível" leva acento por ser paroxítona terminada em L. Está correto o que se afirma em',['III, apenas.','I, apenas.','I e III, apenas.','II e III, apenas.','I, II e III.'],'"Domínio" é paroxítona terminada em ditongo. Toda proparoxítona é acentuada, mas o acento pode ser **agudo ou circunflexo**.',3]],
'port-7':[
['Assinale a justificativa **incorreta** para o uso da vírgula.',['Em "Se chover, ficaremos", ela separa verbos de tempos diferentes.','Em "Comprou lápis, papel, tinta", ela separa itens de uma lista.','Em "Hoje, vou estudar", ela é facultativa após adjunto curto.','Em "Correu, mas perdeu o ônibus", ela separa oração adversativa.','Em "Quando ele chegou, saímos", ela isola a oração adverbial anteposta.'],'Em "Se chover, ficaremos", a vírgula existe porque a oração condicional veio **antes** da principal. O tempo dos verbos não é motivo de vírgula.',4]],
'port-4':[
['Em "Não veio o pai nem a mãe", a palavra "nem" é conjunção coordenativa',['aditiva.','adversativa.','explicativa.','conclusiva.','alternativa.'],'"Nem" equivale a "e não": soma duas negações, por isso é aditiva.',5],
['Em "Reforçaram a guarda, mas os furtos continuaram", o "mas" estabelece ideia de',['oposição.','causa.','adição.','explicação.','consequência.'],'É conjunção adversativa: o segundo fato contraria o que se esperava do primeiro.',6]],
'port-5':[
['Assinale a alternativa em que o acento grave está correto.',['Fomos à formatura do meu irmão.','Vou à pé para o curso.','Atende de 1 à 5.','Entregou o convite à todas as turmas.','Espero desde às oito horas.'],'"Ir a" + "a formatura" = à. Não há crase antes de masculino ("a pé"), de "todas", nem depois da preposição "desde".',8]],
'port-2':[
['Assinale a palavra grafada em **desacordo** com o Acordo Ortográfico.',['cara-de-pau','super-homem','contra-atacar','micro-ônibus','pingue-pongue'],'Locuções com elemento de ligação perderam o hífen: **cara de pau**, dia a dia, fim de semana. Nas demais, há hífen por letra igual, por H ou por repetição.',9],
['Com o Acordo Ortográfico, "lingüiça" e "auto-escola" passaram a "linguiça" e "autoescola". Mudou, respectivamente, o uso',['do trema e do hífen.','do acento agudo e do trema.','do til e do hífen.','da cedilha e do travessão.','do hífen e do trema.'],'O trema saiu das palavras portuguesas (ficou em nomes estrangeiros, como Müller). O hífen caiu quando o prefixo termina em vogal e a palavra seguinte começa por vogal diferente.',10]],
'mat-5':[
['De quantas maneiras 4 livros diferentes podem ser colocados em uma prateleira com 10 lugares, um livro por lugar?',['5.040','210','24','10.000','151.200'],'A ordem importa: 10 x 9 x 8 x 7 = **5.040** (arranjo). Quem usa combinação chega a 210.',12]],
'his-0':[
['Sobre o contato entre portugueses e indígenas, assinale a alternativa **incorreta**.',['A convivência foi cordial durante os primeiros séculos, pois os interesses eram comuns.','O escambo marcou o início do contato.','Doenças trazidas da Europa mataram muitos indígenas.','A perda de terras e os confrontos armados reduziram a população nativa.','A violência contra os povos indígenas continuou no Império e na República.'],'A fase de trocas foi curta. Com a ocupação das terras e a escravização, o conflito se instalou ainda no século XVI.',19]],
'his-8':[
['O chamado Milagre Econômico (1968 a 1973) combinou forte crescimento da economia com',['concentração de renda e aumento da desigualdade.','distribuição igualitária da riqueza.','fim da dívida externa.','queda da presença de capital estrangeiro.','redução da renda dos mais ricos.'],'A parcela dos 5% mais ricos na renda cresceu nos anos 1970, e a dos 50% mais pobres diminuiu. O período coincide com o governo Médici.',20]],
'his-2':[
['Sobre os engenhos de açúcar no Brasil colonial, é correto afirmar que',['Pernambuco e Bahia foram os principais produtores.','o primeiro engenho foi instalado em Minas Gerais.','a cana era nativa e já cultivada pelos indígenas.','os engenhos ficavam longe das matas e dos portos.','eram pequenas propriedades de trabalho familiar.'],'As mudas vieram da ilha da Madeira, e Martim Afonso de Sousa montou engenho em São Vicente. O litoral nordestino, com boa terra e portos, tomou a frente. O engenho reunia casa-grande, senzala, capela, matas e canaviais.',21],
['A Guerra dos Emboabas (1707 a 1709) teve como causa principal a disputa',['pelo controle das minas de ouro entre paulistas e forasteiros.','pelas lavouras de café entre mineiros e fluminenses.','pelo comércio de açúcar entre Olinda e Recife.','pela liberdade dos indígenas entre jesuítas e colonos.','pelo gado do sertão entre baianos e pernambucanos.'],'Os paulistas, que descobriram o ouro, queriam exclusividade. "Emboaba" era o apelido dado aos de fora. O episódio mais lembrado é o Capão da Traição.',22],
['Nas áreas de mineração, as "negras de tabuleiro" eram mulheres que',['vendiam comida e bebida nas vilas e nas lavras.','fiscalizavam a cobrança do quinto.','administravam as casas de fundição.','comandavam expedições de busca de ouro.','trabalhavam apenas nas lavouras de cana do litoral.'],'Livres ou escravizadas, circulavam por vilas e arraiais e atendiam gente de todas as condições. A Coroa tentou restringir esse comércio.',23]],
'his-10':[
['A Guerra de Canudos pode ser entendida como movimento de',['resistência sertaneja à estrutura latifundiária e à repressão oficial.','fazendeiros contra a abolição da escravidão.','militares monarquistas em defesa da volta de D. Pedro II ao trono.','operários por direitos trabalhistas em Salvador.','comerciantes contra os impostos portugueses.'],'O arraial ficava no interior da **Bahia**, em área de latifúndio, seca e desemprego. Uma das alternativas da prova o colocava em Pernambuco.',24],
['Sobre a Conjuração Baiana (1798), assinale a alternativa **incorreta**.',['Foi dirigida só pela alta burguesia, sem participação popular.','Teve participação de alfaiates e soldados.','Defendia a separação de Portugal e a República.','Terminou com a execução de réus pobres, em 1799.','Contou com forte presença de setores populares.'],'As ideias vinham da **Revolução Francesa** e do Iluminismo, e o caráter popular é o traço que a diferencia da Inconfidência Mineira.',25]],
'his-6':[
['A Primeira República é chamada de "República das Oligarquias" porque',['o poder ficou nas mãos de grandes proprietários rurais.','o voto secreto garantiu ampla participação popular.','os militares governaram durante todo o período.','os operários controlavam o Congresso.','a monarquia continuou a nomear os governadores.'],'Voto aberto, coronelismo e acordos entre elites estaduais mantiveram o poder com a aristocracia rural. Não havia projeto de república igualitária.',26]],
'geo-5':[
['Os biomas presentes no território da Bahia são',['Cerrado, Caatinga e Mata Atlântica.','Amazônia, Caatinga e Pampa.','Amazônia, Cerrado e Mata Atlântica.','Caatinga, Pantanal e Pampa.','Cerrado, Pantanal e Mata Atlântica.'],'Cerrado no oeste, Caatinga no sertão (a maior área) e Mata Atlântica na faixa litorânea.',27],
['Sobre os aspectos físicos da Bahia, é correto afirmar que',['grande parte do território pertence à bacia do São Francisco.','as maiores altitudes ficam no Recôncavo Baiano.','Salvador está na bacia do Jequitinhonha.','Feira de Santana está na bacia do Paraná.','o relevo do estado não passa de 630 metros de altitude.'],'As maiores altitudes estão na **Chapada Diamantina**, onde o Pico do Barbado passa de 2.000 metros.',28],
['Nos censos do IBGE, a cor ou raça mais declarada pela população da Bahia é a',['parda.','preta.','branca.','indígena.','amarela.'],'Parda em 2010 e também em 2022. A Bahia se destaca pela proporção de pretos, mas o maior grupo é o dos pardos.',33]],
'geo-4':[
['O clima que marca o interior do Nordeste, com chuvas escassas e irregulares, é o',['semiárido.','subtropical.','equatorial úmido.','temperado.','tropical de altitude.'],'O litoral oriental é úmido e o oeste tem clima tropical, com verão chuvoso. O subtropical é típico do Sul do país.',29],
['Assinale a atitude que **não** ajuda a reduzir a emissão de gases do efeito estufa.',['Evitar produtos fabricados de forma sustentável.','Usar transporte público.','Produzir menos lixo.','Queimar menos combustíveis fósseis.','Reduzir o consumo de carne bovina no dia a dia.'],'O caminho é preferir produtos sustentáveis. O gado libera metano, e o lixo em decomposição também.',37]],
'geo-2':[
['Assinale o que **não** é impacto típico da construção de grandes hidrelétricas, como Sobradinho.',['Contaminação radioativa do rio.','Deslocamento da população ribeirinha.','Alagamento de terras agricultáveis.','Alteração da dinâmica natural do rio.','Perda de tradições das comunidades atingidas.'],'Risco radioativo é tema de usina **nuclear**. Sobradinho, no São Francisco, alagou cidades e obrigou milhares de pessoas a sair.',30]],
'geo-3':[
['Em 2019, manchas de óleo atingiram praias do Nordeste. São consequências diretas desse tipo de desastre:',['morte de animais marinhos e água imprópria para banho.','formação de voçorocas nos manguezais.','queda do gás carbônico na atmosfera.','aumento da oferta de pescado.','salinização das nascentes dos rios do sertão baiano.'],'O óleo sufoca e intoxica a fauna, prejudica a pesca e o turismo e é difícil de remover do mangue.',31]],
'atu-1':[
['Ilê Aiyê, Olodum e Didá são exemplos de entidades do Carnaval baiano conhecidas como',['blocos afro, símbolos de resistência e valorização negra.','trios elétricos, palcos móveis de artistas.','escolas de samba, ligadas ao desfile competitivo.','grupos de frevo, vindos de Pernambuco.','ternos de reis, ligados ao Natal.'],'O Ilê Aiyê, de 1974, é apontado como o primeiro bloco afro do Brasil. O frevo é pernambucano.',32],
['A aversão ou discriminação contra estrangeiros, relatada por brasileiros que vivem em outros países, chama-se',['xenofobia.','homofobia.','claustrofobia.','acrofobia.','misoginia.'],'Do grego *xenos*, estrangeiro. No Brasil, a discriminação por procedência nacional é crime da Lei 7.716/1989.',42]],
'atu-0':[
['Assinale a alternativa que **não** caracteriza a globalização.',['Redução da concorrência entre empresas no mercado mundial.','Formação de blocos econômicos.','Rapidez na circulação de informações.','Avanço das tecnologias de comunicação e de transporte.','Maior integração entre economias.'],'A abertura de mercados **aumenta** a concorrência e a busca por competitividade.',35],
['A saída do Reino Unido da União Europeia, decidida em plebiscito de 2016, ficou conhecida como',['Brexit.','Ukexit.','Grexit.','Eurexit.','Britout.'],'Junção de *Britain* e *exit*. A saída foi concluída em 31 de janeiro de 2020, dias depois da prova.',36],
['O enriquecimento de urânio pelo Irã preocupa outros países porque, em níveis altos, o material pode ser usado para fabricar',['bombas atômicas.','armas biológicas.','gás lacrimogêneo.','tanques de guerra.','combustível de avião.'],'Em nível baixo, o urânio serve para usinas. O enriquecimento a cerca de 90% permite a bomba. O tema voltou às notícias várias vezes desde 2019.',40]],
'atu-2':[
['Para acompanhar manchas de óleo no mar, pesquisadores usaram sensoriamento remoto. O produto desse tipo de tecnologia é a imagem de',['satélite.','teodolito.','termômetro.','pluviômetro.','barômetro.'],'Sensoriamento remoto capta dados à distância, por satélites, aviões ou drones. O teodolito mede ângulos em terra, e o pluviômetro mede chuva.',39]],
'igu-2':[
['Em 2019, o STF decidiu que a discriminação por orientação sexual ou identidade de gênero deve ser punida, até haver lei própria, com base na',['Lei do Racismo (7.716/1989).','Lei Maria da Penha.','Lei dos Crimes Hediondos.','Lei de Execução Penal.','Lei Menino Bernardo.'],'Decisão na ADO 26 e no MI 4.733, em junho de 2019.',41],
['Sobre a injúria racial, de acordo com a lei **atual**, é correto afirmar que o crime',['é inafiançável e tem pena de reclusão de 2 a 5 anos.','admite fiança e tem pena de detenção de 1 a 6 meses.','prescreve em 3 anos por ser crime contra a honra.','depende de queixa da vítima.','está previsto só no Código Penal Militar.'],'A lei mudou depois da prova. Em 2020 o gabarito aceitou que cabia fiança. O STF equiparou a injúria racial ao racismo em 2021, e a Lei 14.532/2023 a levou para a Lei 7.716/1989, art. 2º-A.',75]],
'inf-1':[
['No Excel, a função que arredonda um número para uma quantidade definida de casas é',['ARRED','ARRUMAR','ARREDONDE','SOMASE','INTEIRO'],'=ARRED(3,14159;2) resulta em 3,14. ARRUMAR remove espaços extras de um texto.',43],
['Para somar, no intervalo A1 a A5 do Excel, só os valores maiores que 20, usa-se',['=SOMASE(A1:A5;">20")','=SOMASE(A1:A5;>20)','=SOMA(A1:A5>20)','=SE(A1:A5>20;SOMA)','=SOMASE(A1^A5;">20")'],'O critério com operador vai **entre aspas**. Sem elas, o Excel aponta erro.',44],
['No Excel, o recurso Congelar Painéis, que mantém linhas ou colunas visíveis durante a rolagem, fica na guia',['Exibir (ou Exibição).','Dados.','Fórmulas.','Revisão.','Layout da Página.'],'O nome da guia muda conforme a versão. Congelar altera a **visualização**, e não os dados. Por isso está na guia de exibição.',47]],
'inf-3':[
['O suporte pediu a um usuário do Windows 10 o endereço IP da máquina. No prompt de comando, ele deve digitar',['ipconfig','ifconfig','getip','ipaddress','netstart'],'**ipconfig** é do Windows. **ifconfig** é de Linux, e a troca de uma letra é a pegadinha.',45]],
'inf-4':[
['Assinale a opção que **não** é uma ferramenta da Lixeira do Windows 10.',['Compactar Lixeira','Esvaziar Lixeira','Propriedades da Lixeira','Restaurar todos os itens','Restaurar os itens selecionados'],'A Lixeira permite esvaziar, restaurar e ajustar propriedades, como o tamanho máximo. Não há opção de compactar.',46]],
'inf-5':[
['Intranet é',['uma rede de uso interno de uma instituição.','o mesmo que internet.','uma rede pública sem restrição de acesso.','uma rede social de empresas.','um provedor de acesso à internet.'],'Usa as mesmas tecnologias da internet, mas com acesso restrito a quem é da organização.',48]],
'inf-6':[
['Para enviar um e-mail a várias pessoas sem que uma veja o endereço das outras, os destinatários devem ser colocados no campo',['Cco','Cc','Para','Assunto','Anexo'],'Cco é "com cópia oculta" (Bcc, em inglês). No campo Cc, todos veem os endereços.',49],
['São serviços de armazenamento de arquivos em nuvem:',['Dropbox e Google Drive.','Dropbox e Google Chrome.','Firefox e Mozilla.','TeamViewer e Firefox.','Google Chrome e Edge.'],'Chrome, Firefox e Edge são navegadores. TeamViewer é acesso remoto. OneDrive e iCloud também são nuvem.',50]],
'con-1':[
['Sobre os destinatários dos direitos fundamentais, é correto afirmar que',['alcançam brasileiros, estrangeiros, apátridas e, no que couber, pessoas jurídicas.','alcançam brasileiros e estrangeiros residentes, mas não o estrangeiro de passagem.','não alcançam pessoas jurídicas em nenhuma hipótese.','só obrigam o Estado, nunca os particulares.','não alcançam os apátridas.'],'O STF estende a proteção também ao estrangeiro em trânsito. E os direitos valem nas relações entre particulares: é a **eficácia horizontal**.',51],
['Sobre a Ordem Social na Constituição, assinale a alternativa correta.',['O Estado protege as manifestações das culturas populares, indígenas e afro-brasileiras.','A educação é dever exclusivo do Estado.','O SUS é organizado de forma centralizada.','O dinheiro público do esporte deve ir, com prioridade, para o alto rendimento.','É proibido indicar faixa etária de espetáculos.'],'Art. 215, § 1º. A educação é dever do Estado **e da família**, o SUS é **descentralizado** e a prioridade no esporte é o **educacional**.',52]],
'con-4':[
['Assinale a alternativa que **não** traz órgão do rol de segurança pública do art. 144 da Constituição, na redação atual.',['Forças Armadas.','Polícia Federal.','Polícia Rodoviária Federal.','Polícias civis.','Polícias militares e corpos de bombeiros militares.'],'A lei mudou depois da prova. Em 2020 a resposta era "guardas municipais". A EC 142/2026 colocou as **polícias municipais** no rol e tirou a polícia ferroviária federal. Por isso a alternativa foi trocada.',53],
['Entre as atribuições da Polícia Federal está',['apurar infrações com repercussão interestadual que exijam repressão uniforme.','fazer o policiamento ostensivo nas cidades e preservar a ordem pública.','executar atividades de defesa civil.','patrulhar as rodovias federais.','apurar crimes militares estaduais.'],'Art. 144, § 1º. O ostensivo é da PM, a defesa civil é dos bombeiros e as rodovias são da PRF, que desde a EC 142/2026 cuida também de ferrovias e hidrovias federais.',54]],
'con-5':[
['Pela Constituição da Bahia, exercer o comando supremo da Polícia Militar e do Corpo de Bombeiros Militar compete',['privativamente ao Governador do Estado.','ao Comandante-Geral da PM.','ao Secretário da Segurança Pública.','ao Presidente da Assembleia Legislativa.','ao Presidente da República.'],'Art. 105. Também são privativos do Governador a direção superior da administração, a intervenção em Município e a decretação de calamidade pública.',55]],
'dh-0':[
['Sobre a Declaração Universal de 1948, assinale a alternativa correta.',['O acusado é presumido inocente até prova da culpa em julgamento público.','O exílio arbitrário é aceito em situações especiais.','A lei penal pode retroagir para prejudicar o réu.','O voto pode ser censitário, conforme a renda.','O reconhecimento como pessoa perante a lei depende da nacionalidade.'],'Artigo 11. As demais contrariam os artigos 9º (exílio arbitrário), 11.2 (irretroatividade), 21 (sufrágio universal) e 6º (reconhecimento como pessoa).',56]],
'dh-1':[
['Sobre o Pacto de San José da Costa Rica, é correto afirmar que',['toda pessoa tem deveres para com a família, a comunidade e a humanidade.','não guarda relação com a Declaração Universal.','permite excluir direitos inerentes ao ser humano.','só protege contra atos de particulares.','limita o recurso à Justiça a quem é nacional do Estado que o assinou.'],'Artigo 32. O Pacto cita a Declaração Universal no preâmbulo e garante recurso simples e rápido (art. 25) mesmo contra atos de agentes públicos.',57]],
'dh-2':[
['Assinale a alternativa **incorreta** sobre o Pacto dos Direitos Econômicos, Sociais e Culturais.',['O Estado pode limitar a escolha do trabalho conforme a falta de profissionais.','A greve é reconhecida como direito, exercida conforme as leis de cada país.','A previdência social é reconhecida como direito.','Os pais podem escolher escola diferente da pública.','A educação primária deve ser obrigatória e gratuita.'],'Artigo 6º: o trabalho deve ser **livremente escolhido ou aceito**. As demais estão nos artigos 8º, 9º e 13.',58]],
'dh-3':[
['Sobre a Declaração de Pequim (1995), assinale a alternativa **incorreta**.',['Proíbe expressamente o aborto em todos os países.','Reafirma o direito das mulheres de controlar a própria saúde.','Trata os direitos humanos como inalienáveis e indivisíveis.','Defende políticas com enfoque de gênero.','Prevê cooperação para países com economia em transição.'],'O texto reafirma o controle das mulheres sobre a saúde e, em particular, sobre a própria fertilidade, sem a ressalva que a banca acrescentou.',60]],
'adm-0':[
['A Constituição proíbe que a publicidade dos órgãos públicos tenha nomes ou imagens que promovam autoridades. A regra concretiza o princípio da',['impessoalidade.','especialidade.','tutela.','hierarquia.','continuidade.'],'Art. 37, § 1º. A obra é do órgão, e não do governante. A publicidade deve ser educativa, informativa ou de orientação social.',61]],
'adm-1':[
['Sobre os atributos do ato administrativo, é correto afirmar que',['a autoexecutoriedade dispensa autorização prévia do Judiciário.','a imperatividade não é atributo do ato administrativo.','a legitimidade só é presumida após decisão judicial.','a presunção de legitimidade é absoluta.','todo ato precisa ser confirmado pelo Legislativo.'],'O ato nasce presumidamente legítimo, sem precisar de confirmação. Quem discorda é que tem de provar o vício.',62],
['Analise: I. A polícia administrativa incide sobre bens, direitos e atividades. II. São atributos do poder de polícia a discricionariedade, a autoexecutoriedade e a coercibilidade. III. A polícia judiciária incide sobre pessoas e se rege pelo processo penal. Está correto o que se afirma em',['I, II e III.','I e II, apenas.','II e III, apenas.','I, apenas.','II, apenas.'],'As três frases resumem bem o tema. Vale decorar o trio de atributos.',63],
['Sobre a discricionariedade administrativa, é correto afirmar que',['costuma recair sobre o motivo e o objeto do ato.','é sinônimo de arbitrariedade.','autoriza o agente a agir contra a lei.','existe em todos os elementos do ato, até na competência.','impede qualquer controle do Judiciário.'],'Discricionariedade é escolha **dentro** da lei; arbitrariedade é agir fora dela. Competência, forma e finalidade são, em regra, vinculadas.',65]],
'adm-2':[
['Sobre os servidores na Constituição, assinale a alternativa **incorreta**.',['O teto de remuneração não alcança membros de Poder nem mandatos eletivos.','Brasileiros e também estrangeiros podem ocupar cargos públicos, na forma da lei.','O servidor civil tem direito à livre associação sindical.','Cargo em comissão é de livre nomeação e exoneração.','A lei reserva vagas para pessoas com deficiência.'],'Art. 37, XI: o teto alcança também membros dos Poderes, detentores de mandato e demais agentes políticos. Atenção: a sindicalização é proibida ao **militar**.',64]],
'pen-0':[
['A Lei de Drogas de 2006 deixou de prever prisão para o porte destinado a consumo pessoal, sem revogar a infração. Em relação à lei anterior, é exemplo de',['lei nova mais benéfica (novatio legis in mellius).','abolição do crime (abolitio criminis).','lei nova mais severa (novatio legis in pejus).','lei nova incriminadora.','lei excepcional.'],'A conduta continuou prevista (art. 28), mas com sanções mais leves, por isso a lei retroage. Em 2024, o STF decidiu que o porte de **maconha** para uso pessoal não é infração penal.',66],
['No Código Penal, a associação criminosa exige',['3 ou mais pessoas reunidas para o fim específico de cometer crimes.','2 ou mais pessoas reunidas para cometer um crime.','4 ou mais pessoas, com estrutura ordenada e divisão de tarefas.','mais de 5 pessoas armadas.','qualquer número, se houver reincidente.'],'Art. 288. A pena aumenta até a **metade** se houver arma ou participação de criança ou adolescente. Quatro ou mais, com estrutura e divisão de tarefas, é **organização** criminosa (Lei 12.850/2013).',67]],
'pen-1':[
['Assinale a alternativa que traz uma excludente de **ilicitude**.',['Exercício regular de direito.','Inimputabilidade.','Coação moral irresistível.','Obediência hierárquica.','Erro inevitável sobre a ilicitude do fato.'],'Art. 23: estado de necessidade, legítima defesa, estrito cumprimento do dever legal e exercício regular de direito. As outras opções excluem a **culpabilidade**.',68],
['É contravenção penal, e não crime,',['recusar à autoridade dados sobre a própria identidade, quando pedidos com justificativa.','receber coisa que sabe ser roubada.','destruir coisa alheia.','ficar, como se fosse dono, com coisa alheia móvel de que já tem a posse.','obter vantagem enganando a vítima.'],'Lei das Contravenções Penais, art. 68. As demais são receptação, dano, apropriação indébita e estelionato.',70]],
'pen-5':[
['Praticar ato libidinoso contra alguém, sem a sua anuência, para satisfazer a própria lascívia, sem violência ou grave ameaça, é crime de',['importunação sexual.','estupro.','assédio sexual.','violação sexual mediante fraude.','corrupção de menores.'],'Art. 215-A, com reclusão de 1 a 5 anos. Com violência ou grave ameaça é estupro. Com abuso de superioridade no trabalho é assédio.',69]],
'igu-0':[
['**Não** está entre os princípios que regem o Brasil nas relações internacionais:',['pluralismo político.','prevalência dos direitos humanos.','repúdio ao terrorismo e ao racismo.','cooperação entre os povos.','concessão de asilo político.'],'Pluralismo político é **fundamento** da República (art. 1º, V). Os princípios internacionais estão no art. 4º.',71]],
'igu-1':[
['O Estatuto da Igualdade Racial define como "desigualdade de gênero e raça"',['a assimetria que aumenta a distância social entre mulheres negras e os demais segmentos.','o conjunto de pessoas que se declaram pretas e pardas.','toda restrição baseada em cor que anule direitos.','a diferença injustificada de acesso a bens e serviços por motivo de raça ou de cor.','os programas do Estado para corrigir desigualdades.'],'Art. 1º, parágrafo único. As outras definem, na ordem, população negra, discriminação racial, desigualdade racial e ações afirmativas.',73]],
'igu-4':[
['Pela Convenção contra a discriminação racial, assinale a alternativa **incorreta** sobre os Estados Partes.',['Estão dispensados de rever leis que criem discriminação.','Não devem apoiar discriminação praticada por particulares.','Devem garantir que autoridades locais não discriminem.','Devem proibir a discriminação praticada por grupos.','Devem favorecer movimentos que eliminem barreiras entre raças.'],'O artigo 2º obriga o Estado a rever suas políticas e a modificar ou anular normas que criem ou mantenham a discriminação.',74]],
'mil-1':[
['Sem portar armas, um grupo de militares se reúne e se nega a cumprir ordem recebida do superior. O crime é de',['motim.','revolta.','conspiração.','reunião ilícita.','deserção.'],'Art. 149, I, do CPM. A ausência de armas afasta a revolta. A conspiração é a fase anterior, do ajuste.',76]],
'mil-2':[
['Recusar-se a obedecer a dever imposto em regulamento ou instrução, no Código Penal Militar, configura',['recusa de obediência.','desrespeito a superior.','reunião ilícita.','despojamento desprezível.','desrespeito a símbolo nacional.'],'Art. 163. O desrespeito (art. 160) é diante de outro militar, e a reunião ilícita (art. 165) é para discutir ato de superior ou assunto de disciplina.',77]],
'mil-4':[
['Deixar de praticar ato de ofício, indevidamente, para satisfazer interesse ou sentimento pessoal é crime militar de',['prevaricação.','condescendência criminosa.','peculato culposo.','corrupção passiva.','inobservância de lei.'],'Art. 319 do CPM. A marca é o **interesse ou sentimento pessoal**. Na condescendência, o superior deixa de responsabilizar o subordinado.',78],
['A ofensa "à dignidade ou ao decoro" aparece de forma expressa na definição do crime militar de',['desacato a superior.','desacato a militar.','desobediência.','ingresso clandestino.','desacato a servidor público.'],'Art. 298 do CPM. No desacato a militar (art. 299), o texto diz só "desacatar militar no exercício de função".',80]]
});

provas('FCC',2023,{
'port-0':[
['Em um conto, o atendente diz ao cidadão que insiste no próprio documento: "O país em festa e o senhor pensando só no seu papelzinho!" Com essa fala, ele acusa o cidadão de ser',['egoísta.','preguiçoso.','mentiroso.','conformado.','vingativo.'],'O contraste entre "o país" e "só no seu" mostra a acusação de colocar o interesse individual acima do coletivo. O diminutivo reforça o desprezo.',1],
['Assinale a frase em que uma expressão **corrige** o que acabou de ser dito.',['Terminou o relatório, ou melhor, terminou a primeira parte.','Terminou o relatório, porque o prazo acabava.','Terminou o relatório, e o chefe agradeceu.','Terminou o relatório quando anoitecia.','Terminou o relatório para sair cedo.'],'"Ou melhor", "isto é" e "aliás" podem introduzir retificação. As outras frases indicam causa, adição, tempo e finalidade.',2]],
'port-10':[
['Em "Não é hora de dissensões; precisamos de união", a palavra "dissensões" pode ser trocada, sem mudar o sentido, por',['desavenças.','distrações.','mentiras.','hesitações.','despedidas.'],'O próprio contexto ajuda: a palavra aparece em oposição a "união".',3]],
'port-4':[
['Em "Falei com o cabo que resolveu o caso e com as colegas que o ajudaram", os dois "que" retomam, respectivamente,',['cabo e colegas.','caso e colegas.','cabo e caso.','caso e cabo.','colegas e cabo.'],'O pronome relativo retoma o termo anterior. Teste: "o cabo resolveu o caso", "as colegas ajudaram".',4],
['Assinale a frase cuja palavra destacada é **invariável** em gênero e número.',['Ele, **aliás**, já sabia.','**Esse** plano é bom.','Tenho **muita** pressa.','**Meu** turno acabou.','Resta uma vaga **única**.'],'"Aliás" é palavra denotativa ou advérbio, sem flexão. Pronomes e adjetivos variam: essa, muitos, minha, únicos.',5],
['Há voz passiva em:',['Os candidatos foram convocados ontem.','Os candidatos chegaram cedo.','Ninguém respondeu ao fiscal.','A turma prefere estudar à noite.','É cedo, e todos já esperam.'],'Verbo **ser** + particípio, com sujeito que sofre a ação: "foram convocados".',8]],
'port-7':[
['As vírgulas isolam um **vocativo** em:',['Tenha calma, meu caro, a fila anda.','Ontem, na praça, houve festa.','Salvador, capital da Bahia, é linda.','Ah, que susto levei!','Comprou pão, leite e café.'],'Vocativo é o chamamento de quem ouve: "meu caro". Em "capital da Bahia" há aposto, e em "ah" há interjeição.',6]],
'port-6':[
['O termo destacado exerce a função de **sujeito** em:',['Foi adiada **a prova física**.','Não houve **aula** hoje.','Fizemos **um simulado**.','Não diga **mentiras**.','Ela está **cansada**.'],'Mesmo depois do verbo, "a prova física" é o sujeito: a prova física foi adiada. Com "haver" no sentido de existir, a oração não tem sujeito.',7],
['Em "A cidade alagou por ter perdido suas áreas verdes", o trecho iniciado por "por" expressa',['causa.','consequência.','condição.','concessão.','comparação.'],'"Por" + infinitivo equivale a "porque perdeu". É oração adverbial causal reduzida.',10]],
'port-5':[
['Complete: "Meses após ___ divulgação do edital, graças ___ dedicação do grupo, a turma chegou ___ lista de aprovados."',['a, à, à','à, à, à','a, a, à','à, à, a','a, à, a'],'"Após" já é preposição e não pede outra: "após a". "Graças a" + "a dedicação" = à. "Chegar a" + "a lista" = à.',9]],
'mat-2':[
['Um setor vai repartir 150 caixas entre três grupos. O primeiro recebe 30 a menos que o segundo, e o terceiro, a metade do segundo. Juntos, o primeiro e o terceiro recebem',['78 caixas.','72 caixas.','42 caixas.','80 caixas.','96 caixas.'],'(x - 30) + x + x/2 = 150, logo x = 72. Primeiro: 42; terceiro: 36. Soma: **78**. O valor 72 é o do segundo grupo.',11],
['Três camisas e duas calças custam R$ 455. Uma camisa e uma calça custam R$ 190. Duas camisas e uma calça custam',['R$ 265','R$ 240','R$ 280','R$ 305','R$ 230'],'Subtraia: (3 camisas + 2 calças) - (1 camisa + 1 calça) = 455 - 190 = **265**. Não é preciso achar cada preço.',12],
['A soma das raízes reais da equação x(x - 1)(x + 3)(x² + 16) = 0 é',['-2','2','4','0','-4'],'Produto igual a zero: x = 0, x = 1 ou x = -3. O fator x² + 16 não tem raiz real. Soma: **-2**.',15]],
'mat-5':[
['Usando uma única vez cada uma das letras X, Y, Z e W, quantas sequências diferentes de 4 letras podem ser formadas?',['24','4','12','16','256'],'Permutação de 4: 4! = 4 x 3 x 2 x 1 = **24**. Se fosse possível repetir, seriam 256.',14]],
'mat-9':[
['Uma rampa reta vence altura de 2,5 m com inclinação de 30° em relação ao solo. O comprimento da rampa é',['5 m','2,5 m','3,5 m','4,5 m','7,5 m'],'sen 30° = altura / rampa, então 0,5 = 2,5 / c e c = **5 m**.',16]],
'mat-7':[
['Um terreno retangular mede 80 m por 60 m. Dois triângulos retângulos serão plantados: um com catetos de 80 m e 20 m, outro com catetos de 60 m e 20 m, sem sobreposição. A área restante é',['3.400 m²','2.000 m²','4.000 m²','3.000 m²','1.400 m²'],'Terreno: 4.800. Triângulos: 800 + 600 = 1.400. Resta 4.800 - 1.400 = **3.400 m²**.',17],
['Um cubo tem aresta igual ao lado da base de uma pirâmide quadrangular, cuja altura é o dobro desse lado. A razão entre o volume do cubo e o da pirâmide é',['3/2','2/3','3','2','4/3'],'Cubo: a³. Pirâmide: (a² x 2a)/3 = 2a³/3. Razão: a³ ÷ 2a³/3 = **3/2**.',18]],
'his-1':[
['As capitanias hereditárias foram adotadas com o objetivo de',['ocupar o território com recursos de particulares, os donatários.','entregar à Igreja o controle da colônia e a cobrança de tributos.','atrair investidores de várias nações europeias.','testar um sistema nunca usado por Portugal.','limitar a ocupação à faixa do litoral.'],'As terras iam do litoral à linha de Tordesilhas. O sistema já havia sido usado nas ilhas do Atlântico, como a Madeira.',19]],
'his-6':[
['A Coluna Prestes (1925 a 1927) surgiu no contexto do',['tenentismo, contra o poder das oligarquias e pelo voto secreto.','integralismo, em defesa de Getúlio Vargas.','movimento operário, por aumento de salários e direito de greve.','abolicionismo, contra a escravidão.','queremismo, pela permanência de Vargas.'],'Percorreu cerca de 25 mil km pelo interior. Luís Carlos Prestes ainda **não** era comunista nessa época, detalhe que derrubava uma das alternativas.',20]],
'his-10':[
['A Sabinada (1837 a 1838), em Salvador, propunha',['uma república baiana provisória, até a maioridade de D. Pedro II.','a abolição imediata da escravidão e a expulsão dos senhores.','a volta de D. Pedro I ao trono.','a união da Bahia com Pernambuco.','a restauração do domínio português.'],'Reagia à centralização da Regência e ao recrutamento forçado. Teve apoio das camadas médias, mas não dos grandes proprietários.',21],
['Na Revolta dos Malês (Salvador, 1835), o termo "malê" designava',['africanos muçulmanos.','indígenas aldeados.','soldados desertores.','escravizados nascidos no Brasil.','comerciantes portugueses.'],'A palavra vem do iorubá *imale*, muçulmano. A revolta ocorreu na **Regência**, e não no Primeiro Reinado, como dizia um item da prova.',25]],
'his-7':[
['O Estado Novo (1937 a 1945) foi marcado por',['Constituição autoritária e censura e propaganda pelo DIP.','eleições diretas e liberdade de imprensa.','criação de um partido único comandado por Vargas.','apoio ao Eixo até o fim da guerra.','autonomia ampla dos estados.'],'A Constituição de 1937 ficou conhecida como "Polaca". Os partidos foram **extintos**, e o Brasil entrou na guerra ao lado dos Aliados em 1942.',22]],
'his-3':[
['Sobre a escravidão no Brasil, é correto afirmar que',['atingiu indígenas e, em massa, africanos a partir da segunda metade do século XVI.','usou só africanos desde o início, porque a Coroa protegia todos os indígenas.','terminou depois da Proclamação da República.','foi rejeitada pela Igreja em suas propriedades.','atingiu poucos milhares de pessoas.'],'Foram milhões de africanos trazidos. A abolição (1888) veio **antes** da República (1889), e ordens religiosas tiveram escravizados.',23]],
'his-4':[
['São, respectivamente, um fator externo e um interno que pesaram na Independência do Brasil:',['a Revolução Liberal do Porto e a insatisfação das elites locais.','a Lei Bill Aberdeen inglesa e a Noite das Garrafadas no Rio.','a Guerra do Paraguai e a Lei Áurea.','a Revolução Russa e o tenentismo.','a Primeira Guerra e a crise do café.'],'As Cortes do Porto (1820) exigiram a volta de D. João VI e quiseram recolonizar o Brasil. A Noite das Garrafadas (1831) e a Bill Aberdeen (1845) são posteriores a 1822.',24]],
'his-8':[
['Entre 1964 e 2019, chegaram à Presidência do Brasil pelo voto direto para esse cargo:',['Collor, Fernando Henrique, Lula, Dilma e Bolsonaro.','Tancredo, Collor, Itamar, Lula e Dilma.','Sarney, Collor, Fernando Henrique, Lula e Temer.','Figueiredo, Collor, Lula, Dilma e Bolsonaro.','Sarney, Itamar, Fernando Henrique, Dilma e Temer.'],'Tancredo foi eleito de forma **indireta** e não tomou posse. Sarney, Itamar e Temer eram vices. Figueiredo foi escolhido no Colégio Eleitoral.',26]],
'geo-0':[
['Área baixa e plana em que predomina a sedimentação, e área elevada e irregular em que predomina a erosão, são, respectivamente,',['planície e planalto.','depressão e planície.','planalto e planície.','chapada e planície.','planície e depressão.'],'Planície **recebe** sedimentos; planalto **perde**. O planalto é a forma predominante do relevo brasileiro.',27]],
'geo-1':[
['Entre 1991 e 2020, pelas contas do IBGE da época, as cidades com mais de 1 milhão de habitantes passaram de 12 para 17. Esse aumento indica que',['o dinamismo econômico do país se reflete sobretudo nas grandes cidades.','mais da metade da população vive nessas 17 cidades.','a causa única foi a alta natalidade.','quase todas elas ficam nas regiões Sul e Sudeste do país.','a população rural voltou a crescer.'],'Há metrópoles milionárias em todas as regiões, como Salvador, Manaus, Belém e Goiânia. O número era estimativa: o Censo de 2022 contou menos.',28]],
'geo-5':[
['Dois rios baianos: o primeiro nasce na região da Chapada e deságua em Itacaré; o segundo é o maior rio inteiramente baiano e abastece Salvador e Feira de Santana. São eles',['Rio de Contas e Paraguaçu.','Itapicuru e Jequitinhonha.','Paraguaçu e São Francisco.','Pardo e Rio de Contas.','Jequitinhonha e Itapicuru.'],'A barragem de Pedra do Cavalo, no Paraguaçu, controla cheias e fornece água. O São Francisco não é só baiano: nasce em Minas Gerais.',29],
['Entre 2000 e 2018, a área agrícola da Bahia cresceu 87,4%, segundo o IBGE. O principal motivo foi',['o avanço da fronteira agrícola no oeste do estado.','a recuperação das lavouras de cacau no sul do estado.','a pecuária leiteira no Recôncavo.','o plantio de uva no litoral.','a produção de grãos no leste.'],'Luís Eduardo Magalhães e Barreiras, no Cerrado, puxam a produção de soja, milho e algodão, na região conhecida como **Matopiba**.',30]],
'geo-2':[
['Na matriz energética brasileira, considerando todas as fontes, a mais utilizada é',['petróleo e derivados.','energia eólica.','gás natural.','carvão mineral e lenha.','energia nuclear.'],'Não confunda: na matriz **elétrica**, a principal é a hidráulica. Na **energética**, que inclui transporte e indústria, é o petróleo.',31]],
'geo-4':[
['A brisa sopra do mar para a terra durante o dia e da terra para o mar à noite porque',['terra e água aquecem e esfriam em ritmos diferentes.','a rotação da Terra se inverte à noite.','os corais desviam o vento.','a maré empurra o ar.','o desmatamento do litoral muda a pressão do oceano.'],'A terra esquenta mais rápido de dia e esfria mais rápido à noite. O ar vai da área mais fria (alta pressão) para a mais quente (baixa pressão).',32],
['Chuva escassa e irregular, pouca nebulosidade, muita evaporação e temperaturas altas descrevem o clima',['tropical semiárido.','equatorial.','subtropical úmido.','tropical litorâneo.','tropical de altitude.'],'É o clima do sertão nordestino, associado à Caatinga. No tropical típico, a chuva se concentra no verão e passa de 750 mm por ano.',34]],
'geo-3':[
['O bioma mais transformado pela soja, pelo milho e pela pecuária, e o bioma de difícil acesso ameaçado por caça, pesca predatória e rios poluídos são, respectivamente,',['Cerrado e Pantanal.','Caatinga e Pampa.','Pantanal e Mata Atlântica.','Mata Atlântica e Cerrado.','Amazônia e Caatinga.'],'O Cerrado já perdeu cerca de metade da cobertura original. O Pantanal sofre com o que vem dos planaltos em volta e, nos últimos anos, também com grandes incêndios.',33]],
'atu-2':[
['Alguns jovens têm trocado o smartphone pelo chamado "telefone burro". Esse aparelho',['lembra os celulares do fim dos anos 1990, com poucas funções.','serve apenas para reuniões por vídeo.','só recebe notícias oficiais.','foi criado para melhorar o uso do e-mail no trabalho.','faz apenas ligações internacionais.'],'Faz ligações e envia SMS, sem redes sociais. O tema se liga a saúde mental, atenção e uso excessivo de telas, bom também para a redação.',35],
['Em outubro de 2022, o empresário Elon Musk comprou o Twitter. Uma das primeiras medidas foi',['demitir boa parte dos funcionários, inclusive executivos.','levar a sede para Londres.','fundir a rede com o Instagram.','proibir todo conteúdo político em anos de eleição nacional.','encerrar a versão para celular.'],'A rede passou a se chamar X em 2023. O episódio alimenta o debate sobre moderação de conteúdo e poder das plataformas.',37]],
'atu-1':[
['Em novembro de 2022, a primeira artista assumidamente trans a vencer o Grammy Latino, com melhor álbum de música popular brasileira, foi',['Liniker.','Pabllo Vittar.','Gloria Groove.','Linn da Quebrada.','Aretuza Lovi.'],'O prêmio foi para o álbum "Indigo Borboleta Anil". O tema se liga à diversidade e à representatividade.',36],
['Na Copa do Mundo de 2022, no Catar, uma polêmica sobre diversidade envolveu',['a proibição da braçadeira "One Love" pelos capitães.','a exigência de salários iguais em todas as ligas.','a reparação histórica a ex-colônias.','a liberação total de costumes ocidentais.','a troca de patrocinadores por questões trabalhistas.'],'A braçadeira era um gesto contra a discriminação, inclusive de pessoas LGBTQIA+. A FIFA ameaçou punir os jogadores com cartão.',38],
['O festival de cultura negra realizado em Salvador, edição brasileira de um evento criado em Nova York, é o',['Afropunk Bahia.','Lollapalooza.','Rock in Rio.','Festival de Parintins.','São João da Capital.'],'O Afropunk nasceu no Brooklyn. A edição baiana reforça Salvador como referência da cultura negra.',39]],
'atu-0':[
['Sobre os refugiados no mundo, à época da prova (início de 2023), era correto afirmar que',['as restrições na Europa aumentavam o fluxo para países emergentes do Sul.','os movimentos migratórios vinham diminuindo.','a China era o país de origem da maioria.','o Canadá havia aberto suas fronteiras a todos os mexicanos.','a Índia era o principal destino dos africanos.'],'O Brasil recebeu afegãos, sírios, haitianos e venezuelanos. O número global de deslocados bateu recordes nos anos seguintes.',40],
['Dois dos principais parceiros comerciais do Brasil são',['China e Argentina.','México e Colômbia.','Austrália e Canadá.','Uruguai e África do Sul.','França e Japão.'],'A China é o maior parceiro desde 2009. A Argentina, sócia no Mercosul, compra sobretudo produtos industrializados.',41],
['A rapidez com que novas epidemias, como a Covid-19, se espalham pelo planeta se explica principalmente',['pela globalização, que facilita a circulação de pessoas.','pela falta de redes de comunicação entre países pobres.','pela ausência de avanços na medicina.','pela imunidade dos países ricos.','pela redução das viagens aéreas.'],'O fluxo de viagens leva o vírus de um continente a outro em horas. A riqueza do país não impede a contaminação.',42]],
'inf-2':[
['No LibreOffice Impress, o slide que define fundo e formatação aplicados a todos os outros da apresentação é o',['slide mestre.','slide base.','slide de título.','slide oculto.','slide de resumo.'],'No PowerPoint é a mesma coisa: Exibir > Slide Mestre. Uma mudança nele vale para toda a apresentação.',43]],
'inf-1':[
['No LibreOffice Calc, a célula A1 contém "1,2,3,4,5". Para distribuir cada número em uma coluna, usa-se',['Dados > Texto para colunas.','Dados > Classificar.','Ferramentas > Atingir meta.','Editar > Colar especial.','Formatar > Mesclar células.'],'Na janela, escolhe-se o separador, que nesse caso é a vírgula. No Excel, o recurso também fica na guia Dados.',44],
['No Excel, para dividir a soma de A3 até A6 pela média de B3 até B6, usa-se',['=SOMA(A3:A6)/MÉDIA(B3:B6)','=SOMA(A3;A6)/MÉDIA(B3;B6)','=SOMA(A3..A6)/MÉDIA(B3..B6)','=SOMA(A3,A6)/MÉDIA(B3,B6)','=MÉDIA(A3:A6)/SOMA(B3:B6)'],'Dois-pontos significa **até** (intervalo). Ponto e vírgula significa **e** (só as células citadas).',47]],
'inf-0':[
['No LibreOffice Writer, em uma lista com vários níveis, para levar o item ao nível seguinte (subitem), pressiona-se',['Tab','Shift + Tab','Alt + Tab','Insert','F2'],'**Shift + Tab** faz o contrário e volta um nível. Alt + Tab troca de janela.',45],
['No Word, com o documento já salvo e só ele aberto, Alt + F4 serve para',['fechar o arquivo e a janela do programa.','fechar o arquivo e manter o Word aberto.','minimizar a janela.','maximizar a janela.','alternar entre janelas.'],'**Ctrl + F4** ou Ctrl + W fecha o documento. Alt + F4 fecha a janela do programa.',49]],
'inf-3':[
['Um programa travou no Windows 10. Para abrir a tela que dá acesso ao Gerenciador de Tarefas e encerrá-lo, pode-se pressionar',['Ctrl + Alt + Del','Windows + T','F11','Alt + Tab','Ctrl + Z'],'**Ctrl + Shift + Esc** abre o Gerenciador direto. Depois, é só escolher Finalizar tarefa.',46],
['No terminal do Linux, o comando que cria uma pasta chamada "turma" é',['mkdir turma','cd turma','ls turma','rm turma','touch turma'],'mkdir vem de *make directory*. O cd entra na pasta, o ls lista, o rm remove e o touch cria arquivo vazio.',48],
['Ao digitar ipconfig no prompt do Windows, sem nenhum parâmetro, o usuário',['vê o endereço IP do computador na rede.','muda o endereço IP do computador.','renova o endereço IP.','conecta o computador à rede.','descobre a senha do Wi-Fi.'],'Sem parâmetro, ele só mostra a configuração. Para renovar, seria ipconfig /renew.',50]],
'con-0':[
['Constitui um dos objetivos fundamentais da República, previstos no art. 3º da Constituição,',['construir uma sociedade livre, justa e solidária.','a soberania.','o pluralismo político.','a cooperação entre os povos.','reduzir a pobreza a níveis socialmente aceitáveis.'],'Art. 3º. O texto manda **erradicar** a pobreza e **reduzir** as desigualdades; a banca inverte os verbos. Soberania e pluralismo são fundamentos.',51]],
'con-4':[
['São órgãos de segurança pública previstos na Constituição',['as polícias militares e os corpos de bombeiros militares.','os corpos de bombeiros civis.','as empresas de segurança privada.','as polícias penais estaduais e as polícias penais municipais.','as polícias legislativas estaduais.'],'Art. 144, V. As polícias penais são federal, estaduais e distrital: não existe a municipal.',52]],
'con-1':[
['Virgílio deve R$ 5.000 a uma loja e teme ser preso. Pela Constituição, a prisão civil por dívida',['só cabe para quem deixa de pagar pensão alimentícia de forma voluntária e sem desculpa.','cabe para qualquer dívida acima de R$ 3.000.','não cabe em nenhuma hipótese.','cabe se a dívida passar de R$ 10.000.','cabe para quem deve pensão alimentícia, ainda que o atraso seja involuntário.'],'Art. 5º, LXVII. O texto também cita o depositário infiel, mas a **Súmula Vinculante 25** considera ilícita essa prisão.',53]],
'con-3':[
['Assinale a alternativa em que os três são princípios **expressos** da Administração no art. 37 da Constituição.',['Moralidade, publicidade e eficiência.','Legalidade, tipicidade e impessoalidade.','Moralidade, autoexecutoriedade e publicidade.','Eficiência, imperatividade e legalidade.','Impessoalidade, razoabilidade e eficiência.'],'LIMPE: legalidade, impessoalidade, moralidade, publicidade e eficiência. Autoexecutoriedade, imperatividade e tipicidade são **atributos do ato**.',54]],
'dh-0':[
['Sobre a escravidão, a Declaração Universal de 1948 estabelece que',['ela e o tráfico de escravos são proibidos em todas as suas formas.','ela é admitida como pena por crime grave.','ela é proibida, salvo em período de guerra declarada pelo Estado.','só o tráfico internacional é proibido.','cada Estado decide se a proíbe.'],'Artigo 4º. As proibições de escravidão e de tortura são **absolutas**: desconfie de qualquer "salvo".',56]],
'dh-1':[
['Pelo Pacto de San José da Costa Rica, toda criança tem direito às medidas de proteção que sua condição requer por parte',['da família, da sociedade e do Estado.','da família, somente.','do Estado, somente.','da escola e da comunidade religiosa.','dos organismos internacionais.'],'Artigo 19. A mesma trinca aparece no art. 227 da Constituição brasileira.',57],
['Pelo Pacto de San José, o direito de circulação e de residência',['pode ser restringido por lei, no indispensável, em uma sociedade democrática.','é absoluto e não admite restrição.','permite a expulsão coletiva de estrangeiros em caso de risco à segurança.','não inclui o direito de sair do próprio país.','pode ser restringido por ordem verbal da autoridade.'],'Artigo 22. A expulsão **coletiva** de estrangeiros é sempre proibida. A restrição serve, por exemplo, para proteger a saúde pública ou direitos de terceiros.',58]],
'dh-2':[
['Quanto à educação e à cultura, o Pacto dos Direitos Econômicos, Sociais e Culturais reconhece, entre outros pontos,',['a liberdade de criar instituições de ensino, respeitados os padrões mínimos do Estado.','a proibição de escolas particulares.','o monopólio do Estado sobre o ensino e sobre toda a produção científica do país.','a renúncia do autor aos direitos sobre sua obra.','a educação voltada só para o trabalho.'],'Artigos 13 e 15. O Pacto também protege os interesses morais e materiais do autor e orienta a educação para a tolerância entre os povos.',59]],
'dh-3':[
['Encorajar os homens a participar das ações pela igualdade e promover desenvolvimento com educação e saúde para meninas e mulheres são compromissos da',['Declaração de Pequim (1995).','Declaração Universal (1948).','Convenção Americana (1969).','Carta da ONU (1945).','Convenção contra a Tortura (1984).'],'A prova misturava um terceiro item, sobre salário igual por trabalho igual, que é do **Pacto dos Direitos Econômicos, Sociais e Culturais**.',60]],
'adm-0':[
['No exercício de suas atividades, a Administração Pública busca',['o interesse público, com serviços públicos e fomento.','apenas a segurança pública.','a atuação sempre centralizada no Executivo.','seguir os costumes locais, mesmo contra a lei.','o interesse do governante eleito.'],'Serviço público, fomento, polícia administrativa e intervenção são as atividades clássicas, todas voltadas ao interesse público.',61],
['Pelo princípio da legalidade, o administrador público age corretamente quando',['atua conforme o que o ordenamento jurídico prevê.','faz tudo o que a lei não proíbe.','segue sua vontade pessoal, se bem-intencionada.','contraria norma, desde que justifique.','dá preferência ao interesse particular.'],'O **particular** pode fazer o que a lei não proíbe. O **administrador** só faz o que a lei autoriza ou determina.',63]],
'adm-1':[
['O poder de polícia é a atividade do Estado que',['limita ou disciplina direitos em benefício do interesse público.','pune crimes por meio da polícia judiciária.','restringe o interesse público em favor de direitos individuais.','é exclusiva das polícias militares.','julga conflitos entre particulares.'],'Fiscalização sanitária, licença de obra e blitz são exemplos. A definição legal está no art. 78 do Código Tributário Nacional.',62],
['O administrador que age fora dos limites da lei e produz resultado ilegítimo comete',['abuso de poder.','exercício regular de direito.','uso do poder-dever.','ato discricionário válido.','estrito cumprimento do dever legal.'],'O abuso tem duas espécies: **excesso** (ultrapassa a competência) e **desvio de finalidade** (usa a competência para outro fim).',64]],
'adm-3':[
['São formas de provimento do cargo de policial militar, pelo Estatuto da PMBA,',['nomeação e reintegração.','nomeação e remoção.','remoção e transferência.','transferência e nomeação.','reintegração e remoção.'],'Lei 7.990/2001. Remoção e transferência só **movimentam** quem já ocupa o cargo; não são provimento.',65]],
'pen-0':[
['Pedro e Paulo furtaram juntos. Depois da denúncia, mas antes de o juiz recebê-la, Pedro devolveu o objeto sem avisar Paulo. O arrependimento posterior',['reduz a pena dos dois.','reduz só a pena de Pedro.','não se aplica, pois já havia denúncia.','extingue a punibilidade dos dois.','transforma o fato em tentativa.'],'Art. 16: o limite é o **recebimento** da denúncia, e não o oferecimento. A reparação é circunstância objetiva e alcança o coautor. Redução de 1/3 a 2/3.',66]],
'pen-1':[
['Assaltado em um caixa eletrônico, um soldado procura o ladrão e, uma hora depois, a quilômetros dali, atira nele pelas costas e o mata. O soldado',['cometeu homicídio doloso.','agiu em legítima defesa.','agiu em estrito cumprimento do dever legal.','responde só pelo excesso culposo.','é isento de pena por agir sob emoção.'],'A legítima defesa exige agressão **atual ou iminente**. Uma hora depois, ela já havia acabado: é vingança. O dever legal não autoriza matar quem foge.',67]],
'pen-5':[
['Conforme a Lei de Tortura, assinale a alternativa correta.',['A condenação gera perda do cargo e interdição pelo dobro da pena.','A pena é cumprida toda em regime fechado, sem progressão.','O crime admite fiança, mas não anistia.','A pena dobra se houver sequestro.','A perda do cargo depende de processo administrativo.'],'Art. 1º, § 5º. O regime é **inicialmente** fechado (§ 7º), com progressão. O sequestro aumenta a pena de 1/6 a 1/3 (§ 4º).',68],
['O dono de um ponto de jogo ilegal oferece dinheiro a dois policiais para não ter as máquinas apreendidas, e eles aceitam. Cometem, respectivamente,',['corrupção ativa e corrupção passiva.','corrupção passiva e corrupção ativa.','concussão e corrupção passiva.','corrupção ativa e prevaricação.','corrupção ativa, todos eles.'],'Quem **oferece** ou promete: ativa (art. 333). O funcionário que **solicita, recebe ou aceita**: passiva (art. 317). Se ele **exigisse**, seria concussão.',69],
['Um motociclista se aproxima de uma ciclista distraída, passa a mão em suas nádegas e foge. O crime, em tese, é de',['importunação sexual.','assédio sexual.','estupro consumado.','tentativa de estupro.','ato obsceno.'],'Ato libidinoso sem anuência e sem violência ou grave ameaça: art. 215-A. O assédio exige relação de superioridade no trabalho.',70]],
'igu-1':[
['Pelo Estatuto da Igualdade Racial, o estudo da história geral da África e da população negra no Brasil é',['obrigatório no ensino fundamental e médio, público e privado.','obrigatório só nas escolas públicas.','facultativo em todas as escolas.','obrigatório só no ensino médio, público e privado.','facultativo nas escolas particulares.'],'Art. 11 da Lei 12.288/2010. A obrigação não distingue rede pública e privada.',71]],
'igu-3':[
['Ao ouvir a mulher em situação de violência doméstica, a autoridade deve',['garantir que ela não tenha contato direto com o investigado.','repetir as perguntas em cada processo, para comparar versões.','perguntar sobre a vida privada da vítima.','evitar o registro do depoimento em meio eletrônico.','ouvi-la sempre na presença de parente do agressor.'],'Lei Maria da Penha, art. 10-A. A regra evita a **revitimização**: sem perguntas repetidas nem sobre a vida privada, e com registro eletrônico ou magnético.',72]],
'igu-0':[
['Assinale o crime que, pela Constituição, **não** está entre os inafiançáveis.',['Ameaça.','Racismo.','Tortura.','Tráfico de drogas.','Ação de grupos armados contra a ordem constitucional.'],'Art. 5º, XLII, XLIII e XLIV. A ameaça admite fiança; na violência doméstica, a fiança por descumprir medida protetiva só pode ser dada pelo juiz.',73],
['São objetivos fundamentais da República',['promover o bem de todos, sem preconceitos, e erradicar a pobreza.','a livre manifestação do pensamento, com anonimato.','a soberania e a cidadania.','o asilo político e a defesa da paz.','a independência nacional, o asilo político e a solução pacífica.'],'Art. 3º, III e IV. A manifestação do pensamento é direito individual (art. 5º, IV), e o anonimato é **vedado**.',75]],
'igu-4':[
['Pela Convenção sobre a eliminação da discriminação contra a mulher (CEDAW), os Estados devem',['revogar normas penais nacionais que discriminem a mulher.','agir só contra órgãos públicos, e não contra empresas.','manter os costumes, mesmo discriminatórios.','limitar-se a campanhas educativas.','aguardar decisão da ONU para mudar leis.'],'Artigo 2º. O dever de combater a discriminação alcança **pessoa, organização ou empresa**.',74]],
'mil-2':[
['Na violência contra superior (art. 157 do CPM), se resultar lesão corporal, aplica-se',['a pena da violência mais a do crime contra a pessoa.','só a pena do crime contra a pessoa.','a pena da violência em dobro.','a pena da violência, reduzida de um terço à metade.','apenas punição disciplinar.'],'§ 3º. Outros números: uso de arma aumenta 1/3; crime em serviço aumenta 1/6; resultado morte tem pena própria, de 12 a 30 anos.',76],
['Ameaçar o militar que executa ato legal, para impedi-lo, é, no Código Penal Militar, crime de',['resistência.','recusa de obediência.','oposição a ordem de sentinela.','motim.','desobediência.'],'Art. 177. Na recusa de obediência, o militar só deixa de cumprir a ordem, sem ameaça nem violência.',77]],
'mil-4':[
['Um policial militar vê dois colegas embriagados em serviço e, por amizade, não comunica o fato ao superior. Em tese, comete',['prevaricação.','desrespeito a superior.','descumprimento de missão.','desobediência.','só infração administrativa.'],'Art. 319 do CPM: deixou de praticar ato de ofício para satisfazer **sentimento pessoal**.',78],
['Sobre desacato e desobediência no Código Penal Militar, é correto afirmar que',['o desacato a comandante da própria unidade tem pena agravada.','o desacato a superior e o desacato a militar têm a mesma pena.','há desobediência mesmo se a ordem for ilegal.','o desacato a superior só é punido com advertência.','desobediência exige violência.'],'Art. 298, parágrafo único. Desacato a superior: reclusão até 4 anos; a militar: detenção de 6 meses a 2 anos. A desobediência exige **ordem legal**.',79],
['Um soldado em patrulha deixa a viatura na rua com a chave dentro para lanchar, e alguém a leva. Em tese, ele responde por',['peculato culposo.','peculato-furto.','prevaricação.','concussão.','furto simples.'],'Art. 303, § 3º, do CPM: por descuido, contribuiu para que outra pessoa subtraísse o bem. Reparar o dano antes da sentença irrecorrível extingue a punibilidade.',80]]
});

;
const TEMAS_REDACAO=[
['Saúde pública: desafios do SUS','O sistema atende a todos, mas há filas e desigualdade entre regiões. O que priorizar?'],
['Evasão escolar e violência','Por que o jovem sai da escola, e o que isso tem a ver com a segurança?'],
['Superlotação carcerária e reintegração','Como punir sem produzir mais crime? Pense em Estado, trabalho e estudo.'],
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
['23 dez 2026','Lei 15.598: idade para entrar na PM','Fixa em todo o país o máximo de 35 anos, contados na data de publicação do edital. O Estatuto da PMBA ainda traz 30 anos no texto. Espere o próximo edital para ver como a Bahia vai escrever a regra.','adm-3'],
['3 dez 2026','EC 142: novo art. 144','Polícia ferroviária federal sai do rol; polícias municipais entram. A PRF passa a atuar também em ferrovias e hidrovias federais. A função da PM não muda.','con-4'],
['2026','EC 141: jornada de trabalho','O art. 7º passa a prever até 40 horas semanais e dois dias de repouso, com regras de transição.','con-1'],
['22 set 2026','Lei 15.517: furto e roubo de combustível','Furto de petróleo, gás e combustíveis: 4 a 10 anos. No roubo, vira causa de aumento.','pen-4'],
['18 jun 2026','Lei 15.438: prazo para representar','Na violência doméstica contra a mulher, o prazo passa de 6 para 12 meses.','igu-3'],
['20 mai 2026','Lei 15.410: tortura','Submeter mulher, reiteradamente, a intenso sofrimento no contexto doméstico entra na Lei de Tortura.','pen-5'],
['30 abr 2026','Lei 15.397: furto, roubo, estelionato e receptação','Estelionato deixa de depender de representação. Furto de celular: 4 a 10 anos. Furto simples: 1 a 6 anos. Roubo simples: 6 a 10 anos. Latrocínio: 24 a 30 anos. Receptação: 2 a 6 anos.','pen-4'],
['9 abr 2026','Lei 15.383: tornozeleira na Maria da Penha','Com risco atual, a monitoração eletrônica é imediata, por juiz ou, sem comarca, delegado.','igu-3'],
['9 abr 2026','Lei 15.384: vicaricídio','Novo crime (art. 121-B): matar filho, parente ou dependente para atingir a mulher. 20 a 40 anos.','pen-2'],
['24 mar 2026','Lei 15.358: crime organizado','Penas maiores para homicídio, roubo, extorsão e sequestro ligados a facções e milícias. Cria a ameaça do art. 147-C.','pen-2'],
['5 dez 2025','Lei 15.280: estupro de vulnerável','Pena passa a ser de 10 a 18 anos e multa.','pen-5'],
['3 jul 2025','Lei 15.163: maus-tratos e abandono','Maus-tratos e abandono de incapaz: reclusão de 2 a 5 anos.','pen-2'],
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
['Prova e gabarito de 2023 (site da banca)','https://www.concursosfcc.com.br/concursos/govba222/index.html'],
['Lista das provas anteriores da PMBA','https://blog.projetobravo.com.br/provas-gabaritos-pmba-soldado/'],
['Notícias do próximo concurso (Gran)','https://blog.grancursosonline.com.br/concurso-pm-ba/']];
// Prova de 2023 (caderno tipo 001): nº da questão, tema do site, assunto em palavras próprias.
const CAIU=[
[1, "port-0", "Leitura de um diálogo e do que se acusa o personagem"],
[2, "port-0", "Função de uma expressão que retifica o que foi dito"],
[3, "port-10", "Sentido da palavra no contexto"],
[4, "port-4", "A quem o pronome relativo se refere"],
[5, "port-4", "Palavra invariável"],
[6, "port-7", "Vírgula do vocativo"],
[7, "port-6", "Sujeito depois do verbo"],
[8, "port-4", "Passagem para a voz passiva"],
[9, "port-5", "Crase"],
[10, "port-6", "Relação de causa em oração reduzida"],
[11, "mat-2", "Problema de 1º grau"],
[12, "mat-2", "Preços em sistema de equações"],
[13, "mat-1", "Palitos em sequência de figuras"],
[14, "mat-5", "Permutação"],
[15, "mat-2", "Produto igual a zero e raízes"],
[16, "mat-9", "Rampa com ângulo de 30 graus"],
[17, "mat-7", "Áreas de figuras"],
[18, "mat-7", "Volume de cubo e pirâmide"],
[19, "his-1", "Capitanias hereditárias"],
[20, "his-6", "Coluna Prestes"],
[21, "his-10", "Sabinada"],
[22, "his-7", "Estado Novo"],
[23, "his-3", "Escravidão indígena e africana"],
[24, "his-4", "Revolução do Porto e independência"],
[25, "his-10", "Revolta dos Malês"],
[26, "his-8", "Presidentes eleitos pelo voto direto"],
[27, "geo-0", "Planície e planalto"],
[28, "geo-1", "Cidades com mais de 1 milhão de habitantes"],
[29, "geo-5", "Rios de Contas e Paraguaçu"],
[30, "geo-5", "Agricultura no oeste baiano"],
[31, "geo-2", "Principal fonte da matriz energética"],
[32, "geo-4", "Brisa marítima e terrestre"],
[33, "geo-3", "Cerrado e Pantanal"],
[34, "geo-4", "Clima semiárido"],
[35, "atu-2", "Jovens e o \"telefone burro\""],
[36, "atu-1", "Liniker no Grammy Latino"],
[37, "atu-2", "Compra do Twitter por Elon Musk"],
[38, "atu-1", "Braçadeira contra a discriminação na Copa de 2022"],
[39, "atu-1", "Festival Afropunk em Salvador"],
[40, "atu-0", "Refugiados"],
[41, "atu-0", "Parceiros comerciais do Brasil"],
[42, "atu-0", "Epidemias e circulação de pessoas"],
[43, "inf-2", "Slide mestre"],
[44, "inf-1", "Separar texto em colunas"],
[45, "inf-0", "Níveis de lista com Tab"],
[46, "inf-3", "Programa travado e Gerenciador de Tarefas"],
[47, "inf-1", "SOMA e MÉDIA com intervalo"],
[48, "inf-3", "Criar pasta no Linux"],
[49, "inf-3", "Alt + F4"],
[50, "inf-3", "Ipconfig"],
[51, "con-0", "Objetivos da República"],
[52, "con-4", "Órgãos de segurança pública"],
[53, "con-1", "Prisão civil por dívida"],
[54, "con-3", "Princípios da Administração"],
[55, "con-2", "Conselho de Defesa Nacional (questão anulada)"],
[56, "dh-0", "Proibição da escravidão"],
[57, "dh-1", "Direitos da criança"],
[58, "dh-1", "Circulação e residência"],
[59, "dh-2", "Educação e cultura"],
[60, "dh-3", "Compromissos de Pequim"],
[61, "adm-0", "Objetivo da Administração"],
[62, "adm-1", "Poder de polícia"],
[63, "adm-0", "Legalidade"],
[64, "adm-1", "Polícia administrativa e abuso"],
[65, "adm-3", "Formas de provimento"],
[66, "pen-0", "Arrependimento posterior com dois autores"],
[67, "pen-1", "Reação depois que a agressão acabou"],
[68, "pen-5", "Tortura"],
[69, "pen-5", "Corrupção ativa e passiva"],
[70, "pen-5", "Importunação sexual"],
[71, "igu-1", "História da África nas escolas"],
[72, "igu-3", "Como ouvir a vítima"],
[73, "igu-0", "Crimes inafiançáveis"],
[74, "igu-4", "Deveres dos Estados na CEDAW"],
[75, "igu-0", "Objetivos da República"],
[76, "mil-2", "Violência contra superior"],
[77, "mil-2", "Resistência"],
[78, "mil-4", "Prevaricação"],
[79, "mil-4", "Desacato"],
[80, "mil-4", "Peculato culposo"]];
const REPETE=[["Declaração Universal dos Direitos Humanos", "dh-0"], ["Pacto dos direitos econômicos, sociais e culturais", "dh-2"], ["Remédios constitucionais, nacionalidade e idades mínimas", "con-1"], ["Atos administrativos: anulação e revogação", "adm-0"], ["Ingresso e hierarquia no Estatuto da PM", "adm-3"], ["Tentativa, desistência e crime impossível", "pen-0"], ["Imputabilidade", "pen-1"], ["Tortura", "pen-5"], ["Racismo, Lei Caó e genocídio", "igu-2"], ["Tipos de violência na Lei Maria da Penha", "igu-3"], ["Publicidade e o negro na Constituição da Bahia", "igu-0"], ["Sinapir", "igu-1"], ["Motim, revolta, conspiração e aliciação", "mil-1"], ["Recusa de obediência e resistência", "mil-2"], ["Deserção e abandono de posto", "mil-3"], ["Desacato e peculato militares", "mil-4"], ["Escravidão e economia colonial", "his-3"], ["Era Vargas", "his-7"], ["Canudos e revoltas baianas", "his-10"], ["Relevo brasileiro", "geo-0"]];

;
// Redação: textos e propostas nossos. Números conferidos em 27/12/2026 nas fontes citadas em cada item.
// Acrescentar temas só no fim: as redações salvas guardam a posição do tema.
TEMAS_REDACAO.push(
['Efeitos das redes sociais na realidade','O que se publica muda a segurança, a autoestima e as relações fora da tela?'],
['Cooperação em um tempo de competição','Como cooperar quando estudo, trabalho e redes valorizam vencer o outro?'],
['A violência urbana e as escolhas das pessoas','O medo muda horários, trajetos, moradia e lazer. O que se perde com isso?'],
['O excesso de imagens e a relação com a realidade','Ver tanto ajuda a entender o mundo ou transforma tudo em espetáculo?'],
['A importância da arte na sociedade de hoje','Para que serve a arte em um país com tantas urgências?'],
['O cuidado com o corpo e a mente e o trabalho','Como produzir sem adoecer? A quem cabe esse cuidado?']);
// posição do tema → prova em que ele caiu
const CAIU_RED={0:'FCC, 2023',1:'FCC, 2023',2:'FCC, 2023',18:'IBFC, 2017',19:'IBFC, 2017',20:'IBFC, 2017',21:'IBFC, 2020',22:'IBFC, 2020',23:'IBFC, 2020'};

// tema → [[parágrafo, o que ele faz]]
const MODELOS={
1:[
['No romance Capitães da Areia, publicado em 1937, Jorge Amado retrata meninos de Salvador que vivem na rua, longe da escola e perto do crime. Quase um século depois, a ficção ainda encontra eco na realidade: milhões de jovens brasileiros deixam os estudos antes de concluir o ensino médio. Essa evasão, causada sobretudo pela pobreza, enfraquece a proteção do jovem e exige ação conjunta do Estado e da sociedade.','**Introdução.** Abre com um livro baiano, liga a obra ao presente e fecha com a tese. Repare que a última frase já anuncia os dois argumentos: pobreza e perda de proteção.'],
['Em primeiro lugar, muitos estudantes não abandonam a escola por vontade própria. Segundo a PNAD Contínua de 2025, do IBGE, a necessidade de trabalhar foi o motivo mais citado pelos jovens que deixaram os estudos. Quando a renda da família depende do adolescente, a sala de aula perde espaço para o emprego informal. Sem diploma, ele tende a ocupar vagas precárias, o que mantém o ciclo de pobreza que o afastou da escola.','**Argumento 1: a causa.** Afirma, prova com um dado, explica e mostra a consequência. O dado não fica solto: a frase seguinte diz o que ele significa.'],
['Além disso, a saída da escola retira do jovem uma rede de proteção. Esse espaço não oferece apenas conteúdo: garante convivência, rotina, alimentação e contato com adultos capazes de perceber situações de risco. Fora dele, o adolescente fica mais exposto ao crime organizado, que promete dinheiro rápido e pertencimento. Isso não significa que quem deixa de estudar se torne criminoso, mas que a sociedade perde uma forma valiosa de prevenção.','**Argumento 2: a ligação com a violência.** A última frase é uma ressalva. Ela evita o preconceito de tratar todo aluno evadido como criminoso e mostra senso crítico.'],
['Portanto, enfrentar a evasão escolar é também uma política de segurança. Cabe ao poder público ampliar o auxílio financeiro ao estudante, as vagas em tempo integral e a busca de quem parou de frequentar as aulas. À família e à comunidade compete acompanhar a frequência e valorizar o estudo. Assim, o país poderá oferecer a seus jovens um destino diferente daquele narrado por Jorge Amado.','**Conclusão.** Retoma a tese, diz quem faz o quê e volta ao livro da abertura. Esse retorno dá sensação de texto planejado.']],
2:[
['A Constituição Federal assegura a todos a razoável duração do processo e, aos presos, o respeito à integridade física e moral. No Brasil, porém, essas duas garantias falham juntas: a Justiça acumula processos, e os presídios recebem mais pessoas do que comportam. A lentidão dos julgamentos agrava a superlotação, e a superlotação, por sua vez, dificulta a recuperação de quem cumpre pena.','**Introdução.** Parte de duas garantias da Constituição e mostra a distância entre a lei e a realidade. A tese liga as **duas** partes do tema, que é o ponto em que muita gente se perde.'],
['A sobrecarga do Judiciário tem efeito direto nas prisões. Quando faltam juízes, servidores e defensores para a quantidade de casos, pessoas sem condenação esperam meses ou anos atrás das grades. De acordo com o Anuário Brasileiro de Segurança Pública de 2026, cerca de um quarto dos presos do país é provisório. Manter alguém detido antes da sentença pode ser necessário, mas, quando a exceção vira rotina, ocupam-se vagas que deveriam ser reservadas aos casos mais graves.','**Argumento 1: da Justiça para a prisão.** "Cerca de um quarto" é mais seguro do que decorar 25,7%. A última frase reconhece o outro lado antes de criticar.'],
['Como resultado, o sistema prisional deixa de cumprir sua função. O mesmo Anuário aponta mais de 960 mil presos para menos de 680 mil vagas. Em celas lotadas, torna-se difícil separar detentos por gravidade do crime, oferecer estudo e garantir trabalho. Esse ambiente favorece as facções, que recrutam quem o Estado não consegue proteger. A pena, então, pune sem recuperar e devolve à sociedade alguém mais próximo do crime.','**Argumento 2: da prisão para a sociedade.** Mostra por que o problema interessa a todos, e não só aos presos. "Como resultado" costura os dois parágrafos.'],
['Diante disso, é necessário atacar as duas pontas do problema. O Judiciário deve ampliar os mutirões de revisão de prisões e o uso de tecnologia nos processos simples. O Poder Executivo, por sua vez, precisa investir em vagas dignas, estudo e trabalho nos presídios, além de fortalecer a Defensoria Pública. Punir com rapidez e dentro da lei não é favorecer o criminoso, mas proteger a sociedade.','**Conclusão.** Uma medida para cada parte do tema, sempre com o responsável. A frase final responde a uma crítica comum e fecha com força.']],
0:[
['Antes da Constituição de 1988, o atendimento público de saúde era voltado principalmente a quem tinha emprego formal. Com a criação do Sistema Único de Saúde, o SUS, esse cuidado passou a ser direito de todos e dever do Estado. Apesar desse avanço, garantir o acesso a cada brasileiro ainda é um desafio, seja pela distribuição desigual de profissionais, seja pela demora no atendimento.','**Introdução.** Compara o antes e o depois, o que valoriza o SUS sem esconder as falhas. A tese aponta dois problemas, um para cada argumento.'],
['A desigualdade entre as regiões é o primeiro obstáculo. Médicos especialistas e hospitais bem equipados concentram-se nas capitais, enquanto moradores do interior e da zona rural percorrem longas distâncias em busca de um exame. Para quem depende apenas da rede pública, essa viagem custa dinheiro, dias de trabalho e, em casos graves, a própria vida. Dessa forma, um direito universal no papel torna-se limitado pelo endereço do paciente.','**Argumento 1: o lugar.** Não usa número nenhum e funciona, porque explica e dá exemplo concreto. Você não precisa de estatística em todo parágrafo.'],
['Soma-se a isso a dificuldade de atender a uma procura cada vez maior. A população brasileira envelhece: segundo o Censo de 2022, do IBGE, quase 11% dos habitantes têm 65 anos ou mais. Doenças crônicas, como hipertensão e diabetes, exigem acompanhamento constante. Quando a unidade básica não consegue prevenir e controlar esses casos, eles chegam agravados aos hospitais, aumentam as filas e encarecem o sistema.','**Argumento 2: a procura.** Traz uma causa que poucos candidatos lembram, o envelhecimento. O caminho é lógico: mais idosos, mais doença crônica, mais fila.'],
['Logo, fortalecer o SUS requer planejamento e investimento contínuo. O Ministério da Saúde, em parceria com estados e municípios, deve incentivar a fixação de profissionais no interior, ampliar a consulta a distância e priorizar a atenção básica. À população cabe participar dos conselhos de saúde e fiscalizar os gastos. Com isso, o direito criado em 1988 poderá alcançar, de fato, todos os brasileiros.','**Conclusão.** As medidas respondem aos dois argumentos: interior e prevenção. Citar os conselhos de saúde mostra conhecimento do sistema.']],
20:[
['Evitar uma rua, voltar cedo para casa, esconder o celular no ônibus: para muitos brasileiros, esses gestos já são automáticos. A violência urbana não atinge apenas quem sofre um crime, pois também orienta as decisões de quem teme sofrê-lo. Esse medo limita a liberdade de ir e vir e aprofunda a desigualdade entre os moradores da mesma cidade.','**Introdução.** Começa com uma cena que todo leitor reconhece. É uma boa saída quando não vem nenhum dado ou livro à cabeça.'],
['O primeiro efeito é a perda de liberdade no dia a dia. Por receio de assalto, estudantes desistem de cursos noturnos, trabalhadores recusam vagas em bairros distantes, e famílias deixam de frequentar praças. As mulheres fazem um cálculo ainda maior, pois somam ao medo do roubo o da violência sexual. Embora a Constituição garanta a livre locomoção, na prática o relógio e o mapa da cidade passam a ser definidos pela insegurança.','**Argumento 1: a liberdade.** Três exemplos curtos e um recorte por gênero. "Embora" introduz o contraste entre a lei e a prática.'],
['Além de restringir, o medo separa. Quem tem recursos compra proteção em condomínios fechados, carros blindados e segurança particular. Quem não tem adapta a rotina e convive com o risco. As ruas, por sua vez, esvaziam-se, e espaços vazios tendem a ser ainda mais perigosos. Forma-se, assim, um círculo em que a escolha individual de se isolar, embora compreensível, enfraquece a convivência e a segurança coletiva.','**Argumento 2: a desigualdade.** Mostra um círculo vicioso, que é uma forma forte de análise. "Embora compreensível" evita culpar quem tem medo.'],
['Portanto, devolver ao cidadão o poder de escolha depende de ocupar a cidade, e não de abandoná-la. O poder público deve unir policiamento próximo da comunidade a iluminação, transporte noturno e opções de esporte e cultura nos bairros. A população pode colaborar por meio dos conselhos de segurança e do uso dos espaços públicos. Uma cidade segura não é a que se fecha, mas a que permite a todos circular sem medo.','**Conclusão.** A ideia de "ocupar a cidade" responde ao isolamento do argumento 2. A frase final usa contraste (não é... mas...) e fica na memória.']],
18:[
['Anunciar na porta de casa que a família viajou pareceria uma imprudência. Nas redes sociais, porém, muita gente faz isso todos os dias, com foto e localização. O exemplo mostra que o mundo virtual não está separado do real: o que se publica na tela interfere na segurança, na saúde emocional e na forma como as pessoas se relacionam.','**Introdução.** Uma comparação simples prende a atenção. A tese diz com clareza que o virtual interfere no real, que é o centro do tema.'],
['Um dos efeitos mais concretos é a exposição a riscos. Informações sobre rotina, escola dos filhos e bens permitem que criminosos planejem golpes e furtos sem sair de casa. A Lei Geral de Proteção de Dados estabelece regras para empresas e órgãos públicos, mas não impede que o próprio usuário entregue sua intimidade a desconhecidos. Nesse caso, a falta de cuidado digital transforma-se em vulnerabilidade fora da internet.','**Argumento 1: segurança.** Cita uma lei e explica o limite dela. Mostrar o que a lei **não** resolve é um sinal de análise, e não de decoreba.'],
['Outro impacto recai sobre a autoestima, principalmente a dos mais jovens. As plataformas exibem viagens, corpos e conquistas cuidadosamente selecionados, e quem assiste compara os bastidores da própria vida com o palco da vida alheia. A busca por curtidas pode gerar ansiedade e isolamento. É verdade que as redes também aproximam famílias e divulgam causas importantes, mas esses benefícios dependem de um uso consciente.','**Argumento 2: saúde emocional.** "É verdade que..., mas..." reconhece o lado bom e volta para a tese. A imagem dos bastidores e do palco deixa a ideia fácil de ver.'],
['Em síntese, as redes sociais produzem efeitos reais e, por isso, exigem responsabilidade real. As escolas devem incluir a educação digital em suas atividades, e as famílias precisam acompanhar e dar o exemplo. Às empresas cabe oferecer mais proteção a crianças e adolescentes, sob fiscalização do Estado. Dessa maneira, a tecnologia poderá ampliar a vida fora da tela, em vez de colocá-la em risco.','**Conclusão.** Divide a responsabilidade entre quatro atores, cada um com uma tarefa. "Em vez de" retoma os riscos apontados no texto.']],
23:[
['O filósofo Byung-Chul Han chama de sociedade do cansaço o tempo em que as pessoas cobram de si mesmas um desempenho sem limites. A descrição ajuda a entender por que tantos trabalhadores adoecem. Cuidar do corpo e da mente não é luxo nem perda de tempo, mas condição para uma vida digna e para um trabalho de qualidade.','**Introdução.** Usa um conceito e explica o que ele significa. Nunca cite um autor sem dizer, com suas palavras, qual é a ideia.'],
['Em primeiro lugar, o excesso de trabalho cobra um preço da saúde. Jornadas longas, metas abusivas e mensagens fora do horário reduzem o sono, a prática de exercícios e o convívio familiar. A Organização Mundial da Saúde estima que a depressão e a ansiedade façam o mundo perder bilhões de dias de trabalho por ano. O número revela uma contradição: a cobrança que pretende aumentar a produção acaba por diminuí-la.','**Argumento 1: o problema.** Escreveu "bilhões de dias", sem arriscar o número exato. Depois, tirou do dado uma conclusão própria: a contradição.'],
['Esse desgaste é ainda mais grave em profissões que lidam com o perigo. Policiais, bombeiros e profissionais da saúde enfrentam pressão, noites mal dormidas e contato frequente com a morte. Muitos evitam pedir ajuda por medo de parecerem fracos. Quando o sofrimento é escondido, o risco não é só do trabalhador, já que uma pessoa esgotada decide pior e pode falhar justamente no momento em que a população mais precisa dela.','**Argumento 2: o recorte.** Traz o tema para a realidade da segurança pública sem fugir dele. Um exemplo específico vale mais do que repetir a ideia geral.'],
['Portanto, o cuidado precisa deixar de ser visto como responsabilidade apenas individual. As empresas e os órgãos públicos devem respeitar a jornada, oferecer apoio psicológico sigiloso e incentivar a atividade física. Ao trabalhador cabe reconhecer seus limites e procurar ajuda. Afinal, produzir bem e viver bem não são objetivos opostos: um depende do outro.','**Conclusão.** Responde à pergunta escondida no tema: de quem é o dever de cuidar? O fecho resume a tese em uma linha.']],
4:[
['A Lei Maria da Penha, de 2006, é um marco na proteção das mulheres brasileiras. Mesmo assim, segundo o Anuário Brasileiro de Segurança Pública, o país registrou 1.571 feminicídios em 2025. A violência persiste porque nasce de uma cultura que trata a mulher como propriedade e porque a rede de proteção ainda não chega a tempo a todas as vítimas.','**Introdução.** Lei e dado em sentidos opostos criam o problema. A tese traz duas causas, ligadas por "porque... e porque...".'],
['A raiz do problema está na desigualdade aprendida desde a infância. Quando meninos ouvem que devem mandar e meninas, que devem suportar, o controle passa a ser confundido com amor. Por isso, o perigo costuma estar perto: ainda de acordo com o Anuário, a maior parte dos feminicídios ocorre dentro da residência, e quase oito em cada dez autores identificados são companheiros ou ex-companheiros. Não se trata, portanto, de casos isolados, mas de um padrão.','**Argumento 1: a cultura.** Explica a causa antes de mostrar o dado. "Quase oito em cada dez" é fácil de lembrar e correto (79,8%).'],
['Além disso, denunciar nem sempre significa estar protegida. Muitas vítimas dependem financeiramente do agressor, temem perder os filhos ou vivem longe de uma delegacia especializada. Outras conseguem a medida protetiva, mas não há fiscalização suficiente para que ela seja cumprida. Nessas situações, a punição mais severa, embora necessária, chega depois da agressão, quando o ideal seria impedi-la.','**Argumento 2: a proteção.** Discute o que falta além da pena, exatamente o que a proposta pede. "Embora necessária" mostra equilíbrio.'],
['Fica claro, assim, que a lei precisa vir acompanhada de prevenção e acolhimento. As escolas devem debater respeito e igualdade; o Estado, ampliar as delegacias especializadas, as casas de abrigo e o acompanhamento das medidas protetivas, a exemplo das rondas policiais voltadas a esse fim. À sociedade cabe denunciar, sem silenciar diante do vizinho violento. Proteger a mulher é dever de todos, e não assunto particular de um casal.','**Conclusão.** Cita as rondas policiais, ligadas ao trabalho da PM. O fecho combate o ditado de que "em briga de marido e mulher não se mete a colher", sem precisar citá-lo.']],
6:[
['Em 1888, a Lei Áurea aboliu a escravidão no Brasil, mas não garantiu terra, escola nem trabalho digno aos libertos. Essa omissão ajudou a construir uma desigualdade que atravessa gerações. O racismo, hoje, não se limita à ofensa direta: está também na forma como as instituições distribuem oportunidades e proteção.','**Introdução.** Volta à história para explicar o presente. A tese já define racismo estrutural sem precisar de frase complicada.'],
['No campo das oportunidades, o ponto de partida ainda é desigual. Crianças negras são maioria em bairros com menos saneamento, transporte e escolas de qualidade, o que dificulta o acesso à universidade e aos cargos de chefia. Quando poucas pessoas negras ocupam posições de decisão, a ausência parece natural e raramente é questionada. É nesse silêncio que a discriminação se mantém, mesmo sem uma ofensa declarada.','**Argumento 1: oportunidades.** Mostra **como** o racismo funciona por dentro das instituições. É isso que separa análise de opinião solta.'],
['A desigualdade também aparece no direito à vida. Segundo o Anuário Brasileiro de Segurança Pública de 2026, pessoas negras representam quase 80% das vítimas de mortes violentas no país. Na Bahia, estado com a maior proporção de pretos do Brasil, conforme o Censo de 2022, o tema é ainda mais urgente. As forças de segurança têm papel decisivo nesse quadro, pois uma abordagem baseada em conduta, e não em aparência, fortalece a confiança da população.','**Argumento 2: proteção.** Dado nacional, depois a Bahia, depois o papel da polícia. O tom é firme e respeitoso, sem atacar a instituição.'],
['Por conseguinte, combater o racismo exige mais do que punir ofensas. O Estado deve aplicar o Estatuto da Igualdade Racial, manter políticas de acesso ao ensino e ao serviço público e qualificar seus agentes. As escolas, por sua vez, precisam cumprir a lei que determina o ensino da história e da cultura afro-brasileira. Só assim a liberdade anunciada em 1888 deixará de ser incompleta.','**Conclusão.** Cita leis que já existem e pede que sejam cumpridas, o que é uma proposta realista. A última frase retoma a abertura.']],
5:[
['Câmeras capazes de identificar rostos na multidão já fazem parte da segurança pública em várias cidades brasileiras, inclusive na Bahia. A ferramenta pode localizar foragidos em segundos, mas também pode errar e vigiar quem nada deve. Seu uso é legítimo, desde que tenha regras claras, controle e respeito aos direitos fundamentais.','**Introdução.** Apresenta os dois lados e **escolhe uma posição**: sim, com regras. Ficar em cima do muro é um erro comum em temas polêmicos.'],
['É inegável que a tecnologia amplia a capacidade do Estado. Em grandes eventos, como o Carnaval, seria impossível que os agentes conferissem, um a um, milhares de rostos. Com o auxílio das câmeras, a polícia concentra esforços em alertas específicos, reduz a necessidade de abordagens aleatórias e pode cumprir mandados sem confronto. Bem empregada, portanto, a ferramenta protege tanto a população quanto o próprio policial.','**Argumento 1: a favor.** O Carnaval aproxima o texto da Bahia. O benefício ao policial é um ângulo que poucos lembram.'],
['Contudo, a eficiência não dispensa limites. Sistemas desse tipo podem confundir pessoas parecidas, e o risco cresce quando foram desenvolvidos com poucas imagens de determinados grupos, como o de pessoas negras. Uma identificação errada pode levar um inocente à delegacia e marcar sua vida. Há, ainda, o direito à proteção dos dados pessoais, incluído na Constituição em 2022, que impede o uso de imagens sem finalidade definida.','**Argumento 2: o limite.** "Contudo" marca a virada. A proteção de dados entrou no art. 5º, inciso LXXIX, pela Emenda 115/2022.'],
['Dessa forma, o equilíbrio está em tratar o alerta como ponto de partida, e não como prova. O Congresso Nacional deve aprovar regras específicas sobre o tema, e as secretarias de segurança precisam exigir a conferência humana antes de qualquer prisão, além de divulgar os índices de erro. A tecnologia pode apontar um rosto, mas a decisão de restringir a liberdade de alguém deve continuar a ser humana e responsável.','**Conclusão.** A proposta é específica: conferência humana e divulgação dos erros. O fecho resume a posição tomada lá na introdução.']]
};

const REPERTORIO=[
['seguranca','Segurança pública e violência',[3,14,20,5],[
['Constituição, art. 144','Segurança pública é **dever do Estado, direito e responsabilidade de todos**.','Serve para quase todo tema de segurança: mostra que o Estado lidera, mas a sociedade participa.'],
['Queda das mortes violentas','O Brasil teve **40.775 mortes violentas intencionais em 2025**, 8,2% a menos que em 2024 e a menor taxa desde 2012. (Anuário Brasileiro de Segurança Pública 2026)','Para dizer que há avanço, mas o número ainda é alto. Escreva "mais de 40 mil mortes".'],
['Uso da força','A Lei 13.060/2014 manda dar **prioridade a instrumentos de menor potencial ofensivo**, conforme legalidade, necessidade, razoabilidade e proporcionalidade.','Para defender que a autoridade nasce do respeito à lei, e não do medo.'],
['Milton Santos','O geógrafo, nascido na Bahia, mostrou que o espaço da cidade é **desigual**: nem todos têm acesso aos mesmos serviços e direitos.','Para ligar violência a bairros sem transporte, luz, escola e lazer.']]],
['prisoes','Prisões e Justiça',[2],[
['Constituição, art. 5º, XLIX','É assegurado aos presos o respeito à **integridade física e moral**.','Para lembrar que a pena tira a liberdade, e não a dignidade.'],
['Constituição, art. 5º, LXXVIII','Todos têm direito à **razoável duração do processo**.','Para falar da lentidão da Justiça.'],
['Superlotação','Em 2025, eram cerca de **961 mil presos para 680 mil vagas**. Cerca de **um quarto** era de provisórios. (Anuário 2026)','Escreva "mais de 960 mil presos para menos de 680 mil vagas".'],
['Lei de Execução Penal (7.210/1984)','A execução da pena deve **cumprir a sentença e dar condições para a integração social** do condenado.','Para defender estudo e trabalho no presídio como forma de reduzir o crime.']]],
['juventude','Educação e juventude',[1,8,9],[
['Constituição, arts. 205 e 227','A educação é dever do **Estado e da família**, com a colaboração da sociedade. Criança, adolescente e jovem têm **prioridade absoluta**.','Para dividir a responsabilidade na conclusão.'],
['Por que o jovem para de estudar','A **necessidade de trabalhar** foi o motivo mais citado em 2025, por 43% das pessoas de 14 a 29 anos que abandonaram ou nunca frequentaram a escola. (IBGE, PNAD Contínua)','Para mostrar que a evasão é problema social, e não preguiça.'],
['Capitães da Areia, de Jorge Amado (1937)','Meninos abandonados sobrevivem nas ruas de Salvador, entre furtos, afeto e falta de futuro.','Ótimo para temas de juventude, abandono e violência, com cara baiana.'],
['Paulo Freire','Defendia que a educação deve partir da **realidade do aluno** e formar pessoas críticas, e não apenas transmitir conteúdo.','Para propor uma escola mais ligada à vida do jovem.'],
['Celular na escola','A Lei 15.100/2025 **restringe** o uso de aparelhos pessoais nas escolas da educação básica, salvo para fins pedagógicos e outras exceções.','Para temas de telas, atenção e convivência.']]],
['mulher','Violência contra a mulher',[4],[
['Lei Maria da Penha (11.340/2006)','Reconhece violência **física, psicológica, sexual, patrimonial e moral**, e cria medidas protetivas.','Para mostrar que violência não é só agressão física.'],
['Feminicídio em números','Foram **1.571 vítimas em 2025**, maior número da série. Mais de **60%** dos casos ocorreram na residência, e quase **80%** dos autores identificados eram companheiros ou ex. (Anuário 2026)','Escolha **um** desses números, não os três.'],
['Mudança na lei','Desde 2024, o feminicídio é **crime autônomo**, com pena de 20 a 40 anos (Lei 14.994).','Para argumentar que a pena já é alta e que falta prevenir.'],
['Ligue 180','Central de Atendimento à Mulher, que orienta e recebe denúncias.','Para propostas concretas: divulgar o canal em escolas, ônibus e unidades de saúde.']]],
['racismo','Racismo, cultura e religião',[6,13,17,22],[
['Racismo na Constituição','A prática do racismo é crime **inafiançável e imprescritível** (art. 5º, XLII). Desde 2023, a injúria racial também é tratada como racismo.','Para afirmar que não é "brincadeira", mas crime.'],
['Bahia no Censo de 2022','Tem a **maior proporção de pretos** do país, 22,4%. Em Salvador, pretos e pardos são cerca de **83%** da população. (IBGE)','Para trazer o tema à realidade do estado.'],
['Violência desigual','Pessoas negras são **quase 80%** das vítimas de mortes violentas. (Anuário 2026)','Para mostrar que o racismo atinge o direito à vida.'],
['Lei 10.639/2003','Tornou obrigatório o ensino da **história e da cultura afro-brasileira**.','Para propor que a lei existente seja cumprida.'],
['Liberdade de crença','O art. 5º, VI, protege a crença, o culto e os **locais de culto**. Ataque a terreiro viola a Constituição.','Para intolerância religiosa.'],
['Patrimônio baiano','O samba de roda do Recôncavo e a roda de capoeira são reconhecidos pela **Unesco**. O ofício das baianas de acarajé é patrimônio registrado pelo Iphan.','Para arte, cultura e identidade: preservar gera memória, renda e orgulho.']]],
['tecnologia','Tecnologia, redes e imagens',[5,7,9,18,21],[
['Constituição, art. 5º, LXXIX','A **proteção dos dados pessoais** é direito fundamental desde a Emenda 115/2022.','Para reconhecimento facial, golpes e exposição.'],
['Lei Geral de Proteção de Dados (13.709/2018)','Dados só podem ser usados com **finalidade** definida e segurança.','Para cobrar responsabilidade de empresas e do poder público.'],
['A sociedade do espetáculo, de Guy Debord (1967)','A vida passa a ser vivida como **imagem**: parecer vale mais do que ser.','Para redes sociais e excesso de imagens.'],
['Desinformação','A mentira circula depressa porque provoca **medo ou raiva** e é repassada sem conferência.','Para propor educação digital e checagem antes de compartilhar.'],
['ECA Digital (Lei 15.211/2025)','Criou deveres para as plataformas na **proteção de crianças e adolescentes** na internet.','Para telas na infância: a responsabilidade não é só da família.']]],
['saude','Saúde, corpo e mente',[0,10,9,23],[
['Constituição, art. 196','A saúde é **direito de todos e dever do Estado**.','Abertura segura para qualquer tema de saúde.'],
['Quem depende do SUS','Em 2019, só **28,5%** da população tinha plano médico ou odontológico. (IBGE, Pesquisa Nacional de Saúde)','Escreva "cerca de sete em cada dez brasileiros não têm plano".'],
['Trabalho e mente','Depressão e ansiedade fazem o mundo perder cerca de **12 bilhões de dias de trabalho** por ano. (OMS e OIT)','Para mostrar que cuidar também é bom para a economia.'],
['Quem cuida da segurança','Em 2025, **110 policiais** tiraram a própria vida no Brasil, número próximo ao dos 139 mortos pela violência. (Anuário 2026)','Para defender apoio psicológico sigiloso. Trate com respeito, sem detalhes. Se você ou alguém próximo precisar conversar, o CVV atende no 188, de graça, 24 horas.'],
['Sociedade do cansaço, de Byung-Chul Han','A pessoa cobra de si mesma um **desempenho sem limite** e adoece.','Para trabalho, corpo e mente.']]],
['trabalho','Trabalho, cooperação e envelhecimento',[15,16,19],[
['Constituição, art. 1º','A **dignidade da pessoa humana** e os **valores sociais do trabalho e da livre iniciativa** são fundamentos da República.','Para aplicativos: conciliar liberdade de empreender e proteção.'],
['Constituição, art. 3º','É objetivo da República construir uma sociedade **livre, justa e solidária**.','Para o tema da cooperação.'],
['Milton Santos, Por uma outra globalização','Critica a **competitividade** sem limite, que enfraquece a solidariedade.','Perfeito para cooperação e competição, com autor baiano.'],
['Brasil mais velho','No Censo de 2022, **10,9%** da população tinha 65 anos ou mais, contra 7,4% em 2010. (IBGE)','Escreva "quase 11%". Mostra que o país envelhece depressa.'],
['Constituição, art. 230','Família, sociedade e Estado devem **amparar as pessoas idosas**.','Para dividir tarefas na conclusão.']]],
['cidade','Cidade e meio ambiente',[11,12],[
['Constituição, art. 225','Todos têm direito ao **meio ambiente equilibrado**, com dever de preservá-lo para as gerações presentes e futuras.','Abertura segura para qualquer tema ambiental.'],
['Defesa civil','A Lei 12.608/2012 manda agir também na **prevenção** de desastres, e não só no socorro.','Para dizer que enchente se combate antes da chuva.'],
['Mobilidade','O **transporte** é direito social (art. 6º), e a Lei 12.587/2012 dá prioridade ao transporte coletivo e ao não motorizado.','Para tratar o ônibus como direito, e não como favor.'],
['Quem sofre mais','Moradores de encostas e margens de rios costumam ter **menos renda** e menos opção de moradia.','Para ligar ambiente e desigualdade.']]]
];

const ESCREVER=[
['Roteiro de 60 minutos',`
1. **5 min:** leia os três temas e escolha aquele em que você tem **dois argumentos**, e não o mais bonito.
2. **10 min:** anote a tese em uma frase, dois argumentos e a solução.
3. **25 min:** escreva o rascunho.
4. **5 min:** releia procurando erros, um tipo por vez.
5. **15 min:** passe a limpo com letra legível.

O rascunho não vale nota. Se o tempo apertar, garanta a folha definitiva.

> São 4h30 para 80 questões e a redação. Reserve esta hora e decida antes se vai escrever no começo ou no meio da prova.`],
['Como escrever a tese',`
A tese é a sua resposta ao tema, em uma frase, com os dois motivos que você vai defender.

**Fórmula para treinar:** [problema] **persiste porque** [motivo 1] **e** [motivo 2].

| Fraca | Forte |
|---|---|
| A violência é um problema muito sério hoje em dia. | A violência afasta o morador das ruas e aprofunda a desigualdade entre os bairros. |
| Existem pontos positivos e negativos. | A tecnologia é útil à polícia, desde que tenha regras e controle humano. |

> Se a frase serve para qualquer tema, ela não é uma tese.`],
['Antes e depois de um parágrafo',`
**Antes:** "Hoje em dia a educação está muito ruim, os jovens não querem saber de nada e ficam na rua, aí acabam entrando no crime, isso é culpa do governo que não faz nada."

O que derruba a nota: generalização, frases emendadas só com vírgula, "aí" (linguagem falada) e acusação sem explicação.

**Depois:** "A falta de interesse pela escola nem sempre é sinal de descaso do jovem. Muitas vezes, ele não vê relação entre as aulas e o emprego de que precisa. Sem esse vínculo, abandona os estudos e perde o contato com professores que poderiam orientá-lo. Por isso, aproximar o ensino da formação profissional é uma forma de mantê-lo em sala e longe do crime."

**A receita:** afirmação, explicação, consequência e fechamento. Quatro frases, cada uma com uma função.`],
['Conectivos que ligam as ideias',`
| Para | Use |
|---|---|
| Começar o 1º argumento | Em primeiro lugar; O primeiro obstáculo é; Uma das causas é |
| Acrescentar | Além disso; Soma-se a isso; Outro fator é |
| Contrariar | No entanto; Contudo; Porém; Embora; Apesar de |
| Explicar a causa | porque; já que; uma vez que; devido a |
| Mostrar o resultado | Por isso; Como resultado; Dessa forma |
| Dar exemplo | por exemplo; como; a exemplo de |
| Concluir | Portanto; Logo; Diante disso; Em síntese |

**Embora** pede verbo no subjuntivo: "embora **seja** necessário". **Apesar de** pede infinitivo ou nome: "apesar **de ser** necessário".

> Evite repetir o mesmo conectivo. E não use "outrossim" ou "destarte" só para impressionar.`],
['Erros que mais tiram pontos',`
| Errado | Certo | Por quê |
|---|---|---|
| Fazem dez anos que a lei existe | **Faz** dez anos | "Fazer" indicando tempo não vai ao plural |
| Houveram avanços | **Houve** avanços | "Haver" no sentido de existir fica no singular |
| Existe muitos problemas | **Existem** muitos problemas | "Existir" concorda com o sujeito |
| A maioria tem medo, eles evitam a rua | A maioria tem medo **e evita** a rua | Vírgula não emenda duas frases completas |
| Os jovens, abandonam a escola | Os jovens abandonam a escola | Não se separa sujeito e verbo com vírgula |
| Onde a lei diz que... (sem ser lugar) | **Em que**, **na qual** | "Onde" só para lugar |
| O problema aonde o Estado falha | O problema **em que** o Estado falha | "Aonde" indica movimento |
| Mais, isso não basta | **Mas** isso não basta | "Mais" soma; "mas" contraria |
| A nível de Brasil | **No Brasil** | Expressão condenada pela norma culta |
| Visa o bem comum | Visa **ao** bem comum | "Visar" no sentido de objetivar pede "a" |
| À partir de hoje | **A** partir de hoje | Não há crase antes de verbo |
| Todos tem direitos | Todos **têm** direitos | Plural leva acento |

**Fuja também de:** "hoje em dia", "desde os primórdios", "cada um fazer a sua parte", gírias, "você", perguntas demais e frases com mais de três linhas.

> Releia uma vez só para os verbos. Pergunte a cada um: quem é o seu sujeito?`],
['Conclusão que soluciona',`
Responda a quatro perguntas: **quem** faz, **o quê**, **como** e **para quê**.

**Vaga:** "O governo precisa melhorar a segurança."

**Completa:** "As secretarias de segurança (quem) devem ampliar as rondas de proteção à mulher (o quê), com visitas às vítimas que têm medida protetiva (como), para impedir novas agressões (para quê)."

A FCC não exigiu proposta de solução no edital de 2022. Mesmo assim, ela é um jeito seguro de encerrar, porque mostra consequência prática. Não traga argumento novo no último parágrafo.`],
['Como a banca corrige',`
| Critério | Vale | O que olha |
|---|---|---|
| Conteúdo | 40 | Posição sobre o tema, análise, senso crítico, argumentos coerentes |
| Estrutura | 30 | Gênero certo, ideias que avançam, frases e parágrafos ligados |
| Expressão | 30 | Norma culta: concordância, pontuação, regência, pronomes, grafia |

**Mínimo: 60 de 100.** Fonte: edital SAEB/05/2022, item 10.6. O próximo edital pode mudar os critérios.

**Também perde ponto:** tratar só uma parte do tema, encher de frases vazias ou **copiar trechos dos textos de apoio e das questões**. Escrever menos de 20 ou mais de 30 linhas também desconta.

**Zera:** fugir do tema ou do tipo de texto, assinar fora do lugar, deixar marca que identifique você, escrever em versos ou fora do espaço, letra ilegível, folha em branco.

> Título não é exigência do edital. Se a proposta não pedir, você pode deixar sem.`]
];
const CHECAR=['Respondi ao tema inteiro, e não só a uma parte?','A tese aparece na introdução, em uma frase?','Cada argumento tem explicação e exemplo ou dado?','Os parágrafos começam ligados ao anterior?','Conferi os verbos com seus sujeitos?','Li procurando vírgula entre sujeito e verbo?','A conclusão diz quem faz o quê?','Ficou entre 20 e 30 linhas, sem nome nem marca?'];
if(typeof module!=='undefined')module.exports={MODELOS,REPERTORIO,ESCREVER,CAIU_RED};

;
// Videoaulas públicas do YouTube, conferidas em 27/12/2026: [id, assunto, canal, minutos, ano, aviso?]
// Regra do dono do site: sempre aulas para a PMBA. Exceção só quando não existe, com aviso começando por "Aula geral".
const VIDEOS={
"port-0":[
 ["1ZslZXgOGkA", "Interpretação e compreensão de texto", "Sérgio Lima", 27, 2020],
 ["Dp0sIzZi86M", "Maratona de questões da FCC", "Gramatique com PEDRO LIMA!", 31, 2025]],
"port-1":[
 ["PKo-FIk74IE", "Tipologia textual", "Monster Concursos", 42, 2024]],
"port-2":[
 ["4y1MvxJskbA", "Ortografia", "Monster Concursos", 38, 2022]],
"port-3":[
 ["2ZORKHLr_80", "Acentuação gráfica, parte 1", "Lac Concursos - Principal", 63, 2019],
 ["Z9bW481k1xk", "Maratona Bahia: acentuação", "VALE CONCURSOS", 29, 2022]],
"port-4":[
 ["9Zeo19bDg8I", "Classes de palavras", "ROTA POLICIAL CONCURSOS", 27, 2025],
 ["gzjU-082hys", "Colocação pronominal", "Monster Concursos", 56, 2021],
 ["GtSVtoqY-O8", "Vozes verbais", "Lac Concursos - Principal", 63, 2019]],
"port-5":[
 ["bfOyWHNgs9w", "Crase: introdução e conceito", "Monster Concursos", 43, 2022],
 ["hTYXywYOyyI", "Crase com o Prof. Robson", "Monster Concursos", 30, 2021]],
"port-6":[
 ["P7bFRfTAwnc", "Sintaxe", "Monster Concursos", 37, 2025],
 ["2XD5MGguW3Y", "Período simples e composto", "Monster Concursos", 37, 2025],
 ["BPORXpVoBdI", "Orações coordenadas e subordinadas", "Professor Nascimento | Concurso Público", 32, 2026]],
"port-7":[
 ["4pPD1JSKzzQ", "Pontuação, parte 1", "Lac Concursos - Principal", 47, 2019],
 ["8hQmvpmAEJk", "Uso da vírgula", "PCN - Português com o Novinho", 12, 2022]],
"port-8":[
 ["n7EBbiAXLfo", "Concordância verbal", "Lac Concursos - Principal", 66, 2019],
 ["S8QI1wPiF-c", "Concordância nominal", "Lac Concursos - Principal", 61, 2019]],
"port-9":[
 ["uCP9yVx_vyI", "Sintaxe de regência", "Manual do Mike", 63, 2026]],
"port-10":[
 ["SeyMggmnEGY", "Significação contextual de palavras", "Lac Concursos - Principal", 24, 2019],
 ["wdeq-wgcoyY", "Conotação e denotação", "Lac Concursos - Principal", 27, 2019]],
"mat-0":[
 ["E31POiYc22M", "Teoria dos conjuntos", "Matemática Pra Passar", 25, 2019],
 ["PD8pBrteWOo", "Conjuntos numéricos", "Exatas Policiais", 12, 2025],
 ["gTmH-c4jCR4", "Números complexos", "Kumu", 19, 2026]],
"mat-1":[
 ["VREQzpG7gnA", "Progressão aritmética", "Monster Concursos", 41, 2023],
 ["hR_kHw0i03w", "PA e PG, aula 1", "Professor Jussilvio Pena", 22, 2020],
 ["hw58hrFfO3U", "Sequências", "Lac Concursos - Principal", 99, 2019]],
"mat-2":[
 ["Q6O_To2j3Rs", "Equação do 1º grau", "RUMO | Concursos Públicos", 30, 2026],
 ["hhMKzmsaj5E", "Sistema de equações", "Exatas Policiais", 20, 2025],
 ["PrKv1GXS07s", "Polinômios", "Kumu", 19, 2026]],
"mat-3":[
 ["M-QGn0BVajg", "Questão de função do 1º grau", "Exatas pra Gabaritar", 6, 2022],
 ["0xOYS5KRafc", "Exponencial e logaritmo", "Kumu", 19, 2026]],
"mat-4":[
 ["pxUwY9O7y30", "Determinantes", "Monster Concursos", 31, 2022],
 ["CdZbxFv20iw", "Matrizes e determinantes", "Professor Jussilvio Pena", 18, 2022],
 ["KVRsdW-bXDA", "Sistemas lineares", "Tribo Concursos", 57, 2022]],
"mat-5":[
 ["viMwytaYBZw", "Arranjos, permutações e combinações", "Monster Concursos", 51, 2022],
 ["uj6nxJgstNo", "Análise combinatória, aula 1 de 12", "Professor Jussilvio Pena", 8, 2022]],
"mat-6":[
 ["AhrNIJNV24I", "Probabilidade", "Monster Concursos", 40, 2023],
 ["SblaSnMYjfs", "Probabilidade, aula 1 de 6", "Professor Jussilvio Pena", 15, 2022]],
"mat-7":[
 ["6uoQ5e61HHs", "Geometria plana", "Monster Concursos", 34, 2023],
 ["fmu1T19-N9Q", "Questão de geometria espacial", "ROTA POLICIAL CONCURSOS", 10, 2025]],
"mat-8":[
 ["ShnFgSPIm0s", "Geometria analítica", "Tribo Concursos", 45, 2022],
 ["pmYEhWHQ-n4", "Distância, reta e circunferência", "Kumu", 19, 2026]],
"mat-9":[
 ["rSgMvfI4bY4", "Razões trigonométricas", "Monster Concursos", 52, 2024],
 ["Tk_wj72CMN0", "Questão 16 da prova de 2023", "Experiência Filomata", 12, 2025]],
"his-0":[
 ["IClNTyStNj4", "O \"Descobrimento\" do Brasil", "Prof Luiz Fernando", 25, 2022],
 ["oJU-C2RPcqQ", "Brasil pré-colonial", "Historiografando", 18, 2019]],
"his-1":[
 ["RqAEQST5APU", "Brasil Colônia", "Monster Concursos", 46, 2022],
 ["uBeb6UIWpzs", "Capitanias hereditárias e questões", "Prof Luiz Fernando", 21, 2024],
 ["OnxhouD8ERk", "Organização político-administrativa", "Prof Luiz Fernando", 46, 2022]],
"his-2":[
 ["vVwNrfpaXL8", "Extrativismo, mineração e pecuária", "Prof Luiz Fernando", 40, 2022],
 ["Cespdqww_-k", "Economia e sociedade mineradora", "Monster Concursos", 58, 2021]],
"his-3":[
 ["AO0s_NmKgHc", "Escravidão", "Prof Luiz Fernando", 46, 2022],
 ["EqTrZMvi5EY", "Expansão territorial", "Prof Luiz Fernando", 36, 2022]],
"his-4":[
 ["-dDwqbjeQjI", "Independência do Brasil", "Prof Luiz Fernando", 56, 2022],
 ["NNg9LGo-2Uk", "Período Joanino", "Monster Concursos", 55, 2024]],
"his-5":[
 ["8X9QUidtYQo", "Primeiro Reinado", "Monster Concursos", 54, 2021],
 ["OBUS6KmNFM0", "Período Regencial e Malês", "Prof Luiz Fernando", 52, 2022],
 ["hQdsVo9L-Ig", "Segundo Reinado", "Isaquel Silva / Plataforma EP", 28, 2019]],
"his-6":[
 ["l0yjEY1IiFg", "Primeira República", "Monster Concursos", 56, 2022],
 ["T98cLD8a7gw", "Primeira República, outra aula", "Monster Concursos", 58, 2022]],
"his-7":[
 ["Cs4gmAGm9c0", "Revolução de 1930 e Era Vargas", "Prof Luiz Fernando", 63, 2022],
 ["gJ2G77rDtGo", "1930 e Era Vargas, aula do Lac", "Lac Concursos - Principal", 57, 2019]],
"his-8":[
 ["3wKcLHu8Dtg", "Presidentes de 1964 à atualidade", "Prof Luiz Fernando", 43, 2022, "Complete com a tabela de presidentes da aula escrita."],
 ["vQHsU1nSTq8", "Presidentes de 1964 à atualidade, aula longa", "Isaquel Silva / Plataforma EP", 86, 2020, "Complete com a tabela de presidentes da aula escrita."]],
"his-9":[
 ["mTdE4vziBA4", "Independência da Bahia", "Lac Concursos - Principal", 46, 2019],
 ["tcVEHQSEN3E", "História da Bahia", "Geografia 2.0 I Prof. Thiago Araújo", 37, 2025],
 ["HxONSkoVoms", "A Independência da Bahia em 10 minutos", "SOS História l SOS TV - Prof. Pedro Riccioppo", 10, 2026]],
"his-10":[
 ["ppa2STsRcuc", "Conjuração Baiana", "Lac Concursos - Principal", 40, 2019],
 ["Y-wbrb1TeIk", "Revolta dos Malês", "Lac Concursos - Principal", 36, 2019],
 ["kwQvT1J_DIo", "Sabinada", "Lac Concursos - Principal", 36, 2019],
 ["x6r9FyQ-vWQ", "Canudos", "Lac Concursos - Principal", 48, 2019]],
"geo-0":[
 ["achgFeFpSFs", "Relevo brasileiro", "Monster Concursos", 38, 2023],
 ["LsUU077lg-Y", "Relevo brasileiro, aula 1", "GIGANTES | Concursos & Vestibulares", 20, 2023]],
"geo-1":[
 ["onhVHsIAkAc", "Urbanização", "Monster Concursos", 23, 2023],
 ["MwiJKBZscuQ", "Urbanização brasileira, parte 1", "Geografia 2.0 I Prof. Thiago Araújo", 56, 2025]],
"geo-2":[
 ["Y8SEgIzVxKY", "Fontes de energia da matriz brasileira", "Geografia 2.0 I Prof. Thiago Araújo", 12, 2019, "Percentuais antigos. Os atuais estão na aula escrita."],
 ["uwgCzMaL0NA", "Matriz energética brasileira", "Loja do Concurseiro", 33, 2019, "Percentuais antigos. Os atuais estão na aula escrita."]],
"geo-3":[
 ["VPUuM0KI5h0", "Problemas ambientais", "Monster Concursos", 54, 2019],
 ["8YbC0vfpp6A", "Problemas ambientais e consequências", "Geografia 2.0 I Prof. Thiago Araújo", 20, 2019]],
"geo-4":[
 ["vhpauQlsaM4", "Clima", "Monster Concursos", 50, 2024],
 ["JmarDUZwMME", "Clima, aula do Lac", "Lac Concursos - Principal", 51, 2019]],
"geo-5":[
 ["ggfJo3hXTdA", "Geografia humana da Bahia", "Monster Concursos", 51, 2024],
 ["RiTCPcEyud0", "Aspectos físicos da Bahia", "Loja do Concurseiro", 20, 2019],
 ["Bq4--aIrTQ8", "Geografia da Bahia", "Lac Concursos - Principal", 56, 2019, "Aula de 2019: confira os números na aula escrita."]],
"atu-0":[
 ["yWDnbeA_AVU", "Globalização no estilo da FCC", "Geografia 2.0 I Prof. Thiago Araújo", 32, 2022],
 ["mkMmEMCrk-Q", "Dica: globalização", "Loja do Concurseiro", 25, 2019]],
"atu-1":[
 ["yY04hpr8aW4", "Multiculturalismo", "Geografia 2.0 I Prof. Thiago Araújo", 37, 2022],
 ["oryf7ar1lhc", "Diversidade e pluralidade", "Geografia 2.0 I Prof. Thiago Araújo", 48, 2022]],
"atu-2":[
 ["057eBUyCoJU", "Tecnologias de informação e comunicação", "Loja do Concurseiro", 20, 2019]],
"atu-3":[
 ["7XV-KVsY2V4", "Giro da semana: 13 a 19 de dezembro de 2026", "Prof. Márcio Gomes | Atualidades e Geografia", 29, 2026, "Aula geral: notícias recentes valem para qualquer concurso."],
 ["00xxrdF9ZuM", "Atualidades de novembro de 2026", "Gran Cursos Online", 93, 2026, "Aula geral: notícias recentes valem para qualquer concurso."]],
"inf-0":[
 ["0yaQxFcQnDI", "Microsoft Office", "Monster Concursos", 64, 2021],
 ["sXmWYC45FF4", "Word, parte 1", "Lac Concursos - Principal", 53, 2019],
 ["VJ5DUwy6Rg4", "LibreOffice Writer, parte 1", "Lac Concursos - Principal", 36, 2019]],
"inf-1":[
 ["J-6fe2kWFY8", "Excel 2016, parte 1", "Lac Concursos - Principal", 38, 2019],
 ["p3I5meLZNzo", "LibreOffice Calc, parte 1", "Lac Concursos - Principal", 58, 2019]],
"inf-2":[
 ["9Bz2wN5tWzc", "Segredos do PowerPoint", "Tribo Concursos", 66, 2022],
 ["egEDx7BYNOs", "LibreOffice Impress", "Lac Concursos - Principal", 27, 2019]],
"inf-3":[
 ["vTGLEzHqfyc", "Windows", "Vai Estudar Jorge - Prof. Informática e Mentor", 70, 2025],
 ["qcAUnosurr4", "Windows 10, parte 1", "Lac Concursos - Principal", 44, 2019],
 ["8mph5LYRC5Y", "Linux", "Lac Concursos - Principal", 23, 2019]],
"inf-4":[
 ["raN-NnfOh0Y", "Gerenciamento de informação, parte 1", "Lac Concursos - Principal", 47, 2019],
 ["w5aECFTrBfs", "Windows, aula do curso para a PMBA", "Tribo Concursos", 76, 2022]],
"inf-5":[
 ["w7iue5xnVg0", "Internet e intranet", "Lac Concursos - Principal", 51, 2019],
 ["X2wgk02Bqt0", "Segurança da informação", "Professor Danilo Vilanova | Informática Concursos", 29, 2023, "Aula geral: ainda não há aqui uma feita para a PMBA sobre este assunto."]],
"inf-6":[
 ["7TZKH0L2tQY", "Correio eletrônico", "Monster Concursos", 62, 2021],
 ["_uKqxey69xg", "Computação em nuvem", "Monster Concursos", 35, 2022]],
"con-0":[
 ["3CQD2pqUQIY", "Princípios fundamentais", "RUMO | Concursos Públicos", 67, 2026]],
"con-1":[
 ["KBAZY54CTQM", "Direitos individuais e coletivos", "Monster Concursos", 37, 2020],
 ["2fD3XF0RTX0", "Direitos políticos e nacionalidade", "Monster Concursos", 128, 2017],
 ["DpyjOJPJO8Q", "Garantias constitucionais", "VALE CONCURSOS", 32, 2022]],
"con-2":[
 ["uq7JwPRxApk", "Organização político-administrativa", "Monster Concursos", 57, 2021],
 ["olsrrX0I0BQ", "Organização do Estado", "AlfaCon", 52, 2025]],
"con-3":[
 ["f6kgxq7nkJs", "Administração Pública", "VALE CONCURSOS", 31, 2022],
 ["xLFCcQtErMY", "Militares dos Estados, art. 42", "Lac Concursos - Principal", 23, 2022]],
"con-4":[
 ["rLBAmS30W_M", "Segurança Pública", "VALE CONCURSOS", 31, 2022, "Gravado antes da EC 142/2026, que mudou o art. 144. Confira o que mudou na aula escrita."],
 ["O6Jc_RNqv0Y", "Segurança Pública, aula do Lac", "Lac Concursos - Principal", 22, 2022, "Gravado antes da EC 142/2026, que mudou o art. 144. Confira o que mudou na aula escrita."]],
"con-5":[
 ["0rbFNRMgqw0", "Constituição da Bahia: tópicos fundamentais", "Monster Concursos", 55, 2022],
 ["vNlqloHaRXY", "Constituição da Bahia", "VALE CONCURSOS", 33, 2022],
 ["1p1zhMNd4Fo", "Servidores públicos militares, arts. 46 a 49", "Lac Concursos - Principal", 29, 2019]],
"dh-0":[
 ["_Ow2shmCMQ4", "Declaração Universal, aula 1", "IES Concursos", 36, 2026],
 ["lr2efkfVG2Q", "Declaração Universal com a Profª Naiama", "VALE CONCURSOS", 33, 2022]],
"dh-1":[
 ["8YjHoPfM3T0", "Convenção Americana", "Lac Concursos - Principal", 13, 2017],
 ["J4RFBM7cqBw", "Pacto de São José", "Lac Concursos - Principal", 33, 2019]],
"dh-2":[
 ["kVn0Ka_eS9w", "O Pacto em 20 minutos", "Lac Concursos - Principal", 20, 2019],
 ["8f1KlHYvBR4", "Direitos sociais no Pacto, parte 1", "VALE CONCURSOS", 32, 2022]],
"dh-3":[
 ["Tl9W8JfJFXk", "Declaração de Pequim", "Lac Concursos - Principal", 22, 2019],
 ["v-RPeICZwGI", "Questão 60 da prova de 2023", "Experiência Filomata", 9, 2025]],
"adm-0":[
 ["g_gW2zuWhvc", "Princípios da Administração Pública", "Monster Concursos", 63, 2021],
 ["AaOogAPNIuM", "Atos administrativos", "Monster Concursos", 30, 2021]],
"adm-1":[
 ["g4m7RgJagFg", "Poderes administrativos", "Monster Concursos", 54, 2022],
 ["LXVNfDVEzag", "Poderes da Administração, aula de 2026", "IES Concursos", 41, 2026]],
"adm-2":[
 ["uIW54LhxgPk", "Formas de provimento", "Prof. Minho Show", 16, 2026],
 ["TprXbKOQBoo", "Agentes públicos: cargo e função", "Me Julga - Cíntia Brunelli", 22, 2026, "Aula geral: ainda não há aqui uma feita para a PMBA sobre este assunto."]],
"adm-3":[
 ["RQ3JMOSovxM", "Estatuto da PMBA atualizado, parte 1", "Manual do Mike", 79, 2026],
 ["9Ump4WwXWac", "Estatuto dos Policiais Militares da Bahia", "Monster Concursos", 43, 2022],
 ["HoZ-3ZrlkH0", "Precedência e antiguidade", "Quero ser PMBA. Capitão Cordeiro", 19, 2019]],
"adm-4":[
 ["S-GUnhEi3II", "Estabilidade, deontologia e ética", "Quero ser PMBA. Capitão Cordeiro", 26, 2019],
 ["vN64YZ0istA", "Transgressão disciplinar e penalidades", "Quero ser PMBA. Capitão Cordeiro", 26, 2019],
 ["H1IV3GcQEgM", "Novo Código de Ética: o projeto de 2026", "RUMO | Concursos Públicos", 33, 2026, "Trata de um projeto de lei. Só estude como regra se ele virar lei e entrar no edital."]],
"pen-0":[
 ["D0uN7PMi6qc", "Teoria do crime", "Monster Concursos", 48, 2022],
 ["XRzN9hgoSG0", "Concurso de pessoas", "VALE CONCURSOS", 35, 2022]],
"pen-1":[
 ["b02PXsRnB7g", "Excludentes de ilicitude", "Monster Concursos", 40, 2024],
 ["tkqg65H-7Tk", "Imputabilidade penal, art. 26", "Lac Concursos - Principal", 19, 2019]],
"pen-2":[
 ["lb_M8KrQ22c", "Crimes contra a vida", "Monster Concursos", 36, 2024, "Gravado antes das mudanças em feminicídio e vicaricídio. Use as penas da aula escrita."],
 ["tmp_66qKt8w", "Lesão corporal", "Monster Concursos", 23, 2019, "Aula antiga: a lei mudou depois. Use as penas da aula escrita."]],
"pen-3":[
 ["xkUTxqPuxPw", "Bullying e cyberbullying, art. 146-A", "RUMO | Concursos Públicos", 7, 2026],
 ["CjX1TdZfdQg", "Crimes contra a liberdade individual", "Fórmula da Aprovação - Prof. Gabriela Xavier", 14, 2025, "Aula geral: ainda não há aqui uma feita para a PMBA sobre este assunto."]],
"pen-4":[
 ["q1pd4AFYgBw", "Furto: características e furto privilegiado", "Eu na polícia cursos", 22, 2026],
 ["JOJF2iLfeuc", "Roubo próprio e impróprio", "Eu na polícia cursos", 9, 2026],
 ["qsX9WNGNCks", "Diferença entre furto, roubo e extorsão", "Monster Concursos", 27, 2022, "Vale para entender a diferença entre os crimes. As penas de furto e roubo mudaram em 2026: use as da aula escrita."]],
"pen-5":[
 ["3fMcXof-O-I", "Crimes contra a liberdade sexual", "Monster Concursos", 44, 2026],
 ["608h1YD-A6k", "Lei de Tortura", "Prof. Kim Nunes", 19, 2026, "A lei mudou em maio de 2026. Confira a mudança na aula escrita."],
 ["57ZWAwBE8LI", "Corrupção ativa e passiva", "Monster Concursos", 44, 2022]],
"igu-0":[
 ["vFHqVEhNo5M", "Igualdade racial", "AlfaCon", 26, 2022, "Gravado antes de 2023, quando a injúria racial passou para a Lei do Racismo."],
 ["y6YvyRC7QNA", "Igualdade racial e de gênero", "Loja do Concurseiro", 39, 2022, "Gravado antes de 2023, quando a injúria racial passou para a Lei do Racismo."]],
"igu-1":[
 ["f0lQm7_9Css", "Estatuto da Igualdade Racial", "Tribo Concursos", 52, 2022],
 ["LCTLss0YWus", "Estatuto da Igualdade Racial, resumo", "Isaquel Silva / Plataforma EP", 27, 2022]],
"igu-2":[
 ["fPNCUlbLBw8", "Estatuto, racismo e injúria racial", "Kumu", 21, 2026],
 ["JMwocenqAeI", "Lei Caó", "Canal dos Concurseiros", 18, 2022],
 ["Y2waaVRy6ZA", "Lei de Crime Racial", "Monster Concursos", 21, 2019, "Gravado antes de 2023, quando a injúria racial passou para a Lei do Racismo."]],
"igu-3":[
 ["jNVuZkwuphk", "Lei Maria da Penha, atualizada em 2026", "IES Concursos", 32, 2026],
 ["joOr1CSCcaY", "Lei Maria da Penha: resumo", "Prof. Kim Nunes", 20, 2026],
 ["uwChtX97ASM", "Lei Maria da Penha em 16 minutos", "Monster Concursos", 17, 2022, "Aula de 2022: a lei mudou depois. Comece pelas duas de 2026."]],
"igu-4":[
 ["fiZ--5eTLEQ", "Convenção sobre a discriminação da mulher", "Monster Concursos", 28, 2022],
 ["7Ua545N7N0I", "Convenção sobre a discriminação racial", "Monster Concursos", 22, 2022]],
"mil-0":[
 ["q7poHqr9KMM", "Aplicação da lei penal militar, art. 9º", "RUMO | Concursos Públicos", 24, 2026],
 ["QHu5g6mSCQs", "Disposições gerais", "Prof. Minho Show", 19, 2026]],
"mil-1":[
 ["-f547dODGaY", "Motim e revolta", "Monster Concursos", 40, 2024]],
"mil-2":[
 ["FqUWd0uuknU", "Crimes contra a autoridade e a disciplina", "Monster Concursos", 42, 2022, "Gravado antes da reforma do Código Penal Militar (Lei 14.688/2023). Vale a redação da aula escrita."],
 ["hXe-NDIytME", "Desrespeito a superior", "AlfaCon", 47, 2025]],
"mil-3":[
 ["9CjmriAUeSQ", "Deserção, abandono de posto e descumprimento de missão", "Monster Concursos", 32, 2022, "Gravado antes da reforma do Código Penal Militar (Lei 14.688/2023). Vale a redação da aula escrita."],
 ["DXLKF3FCFXM", "Dormir e embriaguez em serviço", "Monster Concursos", 43, 2022, "Gravado antes da reforma do Código Penal Militar (Lei 14.688/2023). Vale a redação da aula escrita."]],
"mil-4":[
 ["a2BEbgUw-zo", "Crimes contra a Administração Militar: os mais cobrados", "Monster Concursos", 53, 2022, "Gravado antes da reforma do Código Penal Militar (Lei 14.688/2023). Vale a redação da aula escrita."],
 ["gduYkfjaHBE", "Crimes contra a Administração Militar", "Monster Concursos", 51, 2022, "Gravado antes da reforma do Código Penal Militar (Lei 14.688/2023). Vale a redação da aula escrita."]],
"log-0":[
 ["yE_SanwTxNs", "Conjuntos e proposições lógicas", "Monster Concursos", 39, 2021],
 ["z-gOGft94kw", "Proposições simples e compostas", "Lac Concursos - Principal", 55, 2019]],
"log-1":[
 ["R4AdM7442H4", "Bizu da tabela-verdade", "VALE CONCURSOS", 26, 2021],
 ["hAtC4ngg3Jg", "Tabela-verdade na prova de 2017", "Professor João Thiago", 7, 2017],
 ["66becInFi68", "Conectivo se, então", "Lac Concursos - Principal", 100, 2019]],
"log-2":[
 ["eX06m-oWSeQ", "Negação", "Monster Concursos", 74, 2022],
 ["Djpb4hZ2d78", "Negação lógica", "VALE CONCURSOS", 23, 2021]],
"log-3":[
 ["tXEf-RzCMmA", "Equivalência lógica", "VALE CONCURSOS", 27, 2021],
 ["lKJ3Z2JLLrc", "Equivalência na prova de 2017", "Professor João Thiago", 4, 2017]],
"log-4":[
 ["w1AlSdDE3Wk", "Lógica de argumentação, parte 1", "Lac Concursos - Principal", 29, 2019],
 ["A6CldyNgKFI", "Lógica de argumentação, parte 2", "Lac Concursos - Principal", 33, 2019]],
"log-5":[
 ["-DzPVCr2bvM", "Questões de raciocínio lógico", "Monster Concursos", 42, 2021],
 ["69G_03D-emo", "Correção da prova de 2020", "Prof Yuri Lins", 17, 2020],
 ["kD6REr6NJ7Y", "Quatro questões escolhidas", "Exatas pra Gabaritar", 19, 2026]]};
if(typeof module!=="undefined")module.exports=VIDEOS;

;
const CHAVE='pmba1',$=s=>document.querySelector(s),tela=$('#tela');
const PADRAO={perfil:null,temas:{},resp:[],sims:[],cards:{},red:[],taf:[],ativ:{},foco:{},grupo:[],sim:null,feitos:{},vistos:{},tema:''};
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
    if(/^## /.test(l)){o+=`<h3>${frase(l.slice(3))}</h3>`;i++;continue}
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
const temasEd=()=>noEdital().flatMap(m=>m.temas);
function desempenho(){return MATERIAS.map(m=>{const r=st.resp.filter(x=>x.k.startsWith(m.id+'-'));const ac=r.filter(x=>x.ok).length;return{m,n:r.length,ac,p:r.length?ac/r.length*100:null}})}
function projecao(){const d=desempenho().filter(x=>x.n>=5),peso=d.reduce((s,x)=>s+x.m.peso,0);return{peso,nota:peso?d.reduce((s,x)=>s+x.p*x.m.peso,0)/peso:null}}
function sequencia(){let n=0,d=dia();if(!st.ativ[d])d=mais(d,-1);while(st.ativ[d]){n++;d=mais(d,-1)}return n}
function lerTema(k,on){if(on){st.temas[k]={lido:dia(),rev:0,prox:mais(dia(),1)};atividade()}else delete st.temas[k];salvar()}

/* Navegação */
const ICO={hoje:'<path d="M3 11 12 4l9 7v9H3z"/>',cronograma:'<path d="M4 6h16v14H4zM4 11h16M8 3v5M16 3v5"/>',mat:'<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',tre:'<path d="M3 6l2 2 3-4M3 16l2 2 3-4M12 6h9M12 16h9"/>',simulado:'<path d="M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6"/>',rev:'<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"/>',desempenho:'<path d="M4 20h16M7 16v-5M12 16V5M17 16V9"/>',redacao:'<path d="M4 20l1-5L16 4l4 4L9 19z"/>',taf:'<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>',edital:'<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7"/>',ajustes:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4"/>',video:'<path d="M3 5h18v14H3zM10 9l5 3-5 3z"/>',mais:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const ICM={'':'hoje',caiu:'edital',videos:'video',materias:'mat',questoes:'tre',revisao:'rev'};
const CC={by:['CC BY 2.0','https://creativecommons.org/licenses/by/2.0/deed.pt-br'],sa:['CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br']},CM='https://commons.wikimedia.org/wiki/File:';
const FOTOS={viatura:['Viatura da PM da Bahia ao entardecer','Ixocactus','sa','Cambur%C3%A3o_da_PM_da_Bahia,_2023_05.jpg','55% 60%'],
 aereo:['Helicóptero do Grupamento Aéreo da PM da Bahia','Secom Bahia','by','Helic%C3%B3ptero_da_Pol%C3%ADcia_Militar_da_Bahia.jpg','45% 72%'],
 tropa:['Soldados da PM da Bahia em formação','Fotos GOVBA','by','Comemora%C3%A7%C3%A3o_pelos_185_Anos_de_Cria%C3%A7%C3%A3o_da_PM_-_4389966358.jpg','50% 12%'],
 patrulha:['Patrulha noturna da PM em Feira de Santana','Jaques Wagner Governador','by','Opera%C3%A7%C3%A3o_de_Prote%C3%A7%C3%A3o_ao_Cidad%C3%A3o_da_Pol%C3%ADcia_Militar_em_Feira_de_Santana_(4786613132).jpg','50% 12%']};
const capa=(f,corpo,g='')=>`<header class="capa ${g}"><div>${corpo}</div><figure><img src="foto-${f}.webp" alt="${FOTOS[f][0]}" style="object-position:${FOTOS[f][4]}"><figcaption><a href="#/creditos">Foto: ${FOTOS[f][1]}</a></figcaption></figure></header>`;
const MENU=[['','Hoje'],['cronograma','Cronograma'],['materias','Matérias e aulas'],['videos','Videoaulas'],['caiu','O que já caiu'],['questoes','Questões'],['simulado','Simulados'],['revisao','Revisão'],['desempenho','Desempenho'],['redacao','Redação'],['taf','Teste físico'],['edital','Edital'],['ajustes','Ajustes']];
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
 const p=plano(),hj=p.dias[0]?.d===dia()?p.dias[0]:null,v=vencidos(),c=cartoes().length,err=erradas().length,L=lidos(),nl=temasEd().filter(t=>L[t.k]).length,tt=temasEd().length,pr=projecao();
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
function divisao(){const H=st.perfil.horas,n=porDia(H),m=H*60;const r=Math.round(m*.15/5)*5,q=Math.round(m*.3/5)*5,e=Math.round((m-r-q)/n/5)*5;return `<div class="rol"><table><thead><tr><th>Etapa</th><th class="n">Tempo</th><th>O que fazer</th></tr></thead><tbody><tr><td>Revisão</td><td class="n">${r} min</td><td>Temas vencidos e cartões de memória</td></tr><tr><td>${n===1?'Tema novo':n+' temas novos'}</td><td class="n">${n>1?n+' × ':''}${e} min</td><td>Ler a aula, anotar com suas palavras, conferir a lei</td></tr><tr><td>Questões</td><td class="n">${q} min</td><td>20 ou mais, com leitura do comentário</td></tr></tbody></table></div>`}
const irPerfil=()=>topo('Primeiro, monte seu plano','Preencha seus dados para liberar esta parte.')+formPerfil();

T.materias=(id,k)=>{
 if(k&&tema(k))return telaTema(tema(k));const m=id&&mat(id);
 if(m)return topo(h(m.nome),m.peso?`${pl(m.peso,'questão','questões')} na última prova, ${num(m.peso*1.25,2)} pontos.`:'Área extra. Caiu em 2017 e 2020, mas não estava no último edital. Por isso não entra no seu plano diário nem nos simulados.',`<a class="bt p" href="#/questoes/treino/${m.id}">Treinar esta matéria</a>`)+`<section class="bloco">${m.temas.map(t=>tarTema(t.k)).join('')}</section>`;
 const g=b=>`<div class="mats">${MATERIAS.filter(m=>m.bloco===b).map(m=>{const n=m.temas.filter(t=>st.temas[t.k]?.lido).length;return `<a href="#/materias/${m.id}"><div class="cab"><h3>${h(m.nome)}</h3><span class="peso">${num(n/m.temas.length*100)}%</span></div><small>${m.peso?`${m.peso} questões na prova, `:''}${n} de ${m.temas.length} temas</small><div class="prog" role="img" aria-label="${n} de ${m.temas.length} temas estudados"><i style="width:${n/m.temas.length*100}%"></i></div></a>`}).join('')}</div>`;
 return topo('Matérias e aulas','Cada tema tem resumo rápido, aula completa, videoaulas, cartões e questões. Legislação conferida em dezembro de 2026.','','tropa')+`<h2 style="margin-bottom:12px">Conhecimentos gerais, 50 questões</h2>${g('geral')}<h2 style="margin-bottom:12px">Conhecimentos específicos, 30 questões</h2>${g('especifico')}<h2 style="margin-bottom:6px">Extra, fora do último edital</h2><p style="margin-bottom:12px">O IBFC cobrou em 2017 e 2020. A banca do próximo concurso não foi definida, então pode voltar.</p>${g('extra')}`};
function telaTema(t){const m=mat(t.mat),i=m.temas.indexOf(t),pr=m.temas[i+1],f=!!st.temas[t.k]?.lido,mu=MUDANCAS.filter(x=>x[3]===t.k),ca=CAIU.filter(x=>x[1]===t.k);
 return `<p><a href="#/materias/${m.id}">${h(m.nome)}</a></p>`+topo(h(t.t),'','<button class="bt" data-a="irvideos">Ver as videoaulas</button>')+(mu.length?`<div class="bloco"><h3>Mudou depois do edital de 2022</h3><ul>${mu.map(x=>`<li><strong>${h(x[1])}</strong> (${h(x[0])}). ${h(x[2])}</li>`).join('')}</ul></div>`:'')
 +(ca.length?`<p class="caiu"><strong>Caiu em 2023:</strong> ${ca.map(x=>`${h(x[2])} (questão ${x[0]})`).join('; ')}. <a href="#/caiu">Ver a prova inteira</a></p>`:'')
 +`<article class="bloco resumo"><h2>Resumo rápido</h2>${md(t.r)}</article><article class="bloco resumo aula"><h2>Aula completa</h2>${md(t.a)}</article><section class="bloco" id="videos" tabindex="-1"><h2>Videoaulas</h2>${listaVideos(t.k)}</section><section class="bloco"><h2>Teste sua memória</h2>${t.c.map(c=>`<details><summary>${h(c[0])}</summary><p>${h(c[1])}</p></details>`).join('')}</section>
 <div class="linha"><button class="bt${f?'':' p'}" data-a="lido" data-k="${t.k}" aria-pressed="${f}">${f?'Estudado. Desfazer':'Marcar como estudado'}</button><a class="bt${f?' p':''}" href="#/questoes/treino/${t.k}">Resolver ${t.q.length} questões</a>${pr?`<a class="bt" href="#/materias/${m.id}/${pr.k}">Próximo tema</a>`:''}</div>`}

/* Videoaulas */
const tempo=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');
const vis=(vs)=>vs.filter(v=>st.vistos[v[0]]).length;
const listaVideos=k=>`<div class="videos">${VIDEOS[k].map(([id,t,c,m,a,av])=>{const on=!!st.vistos[id];return `<article class="video"><div class="tela"><button data-a="tocar" data-v="${id}" aria-label="Assistir: ${h(t)}"><img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg></i><b>${tempo(m)}</b></button></div><h3>${h(t)}</h3><small>${h(c)}, ${a}</small>${av?`<p class="av">${h(av)}</p>`:''}<div class="linha"><button class="bt" data-a="visto" data-v="${id}" aria-pressed="${on}">${on?'Assistido':'Já assisti'}</button><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Abrir no YouTube</a></div></article>`}).join('')}</div>`;
T.videos=id=>{const m=id&&mat(id),dem=m=>m.temas.flatMap(t=>VIDEOS[t.k]);
 if(m)return `<p><a href="#/videos">Videoaulas</a></p>`+topo(h(m.nome),`${pl(dem(m).length,'vídeo','vídeos')} em ${pl(m.temas.length,'tema','temas')}.`)+m.temas.map(t=>`<section class="bloco"><div class="linha entre cabv"><h2>${h(t.t)}</h2><a href="#/materias/${m.id}/${t.k}">Ler a aula</a></div>${listaVideos(t.k)}</section>`).join('');
 const tot=MATERIAS.flatMap(dem);
 const ge=tot.filter(v=>v[5]?.startsWith('Aula geral')).length;
 return topo('Videoaulas',`${tot.length-ge} aulas gratuitas feitas para o concurso da PMBA, separadas por assunto do edital${ge?`, e ${ge} gerais, com aviso, onde ainda não há uma específica`:''}.`)
 +`<section class="bloco"><h2>Como usar</h2><ol class="passos"><li>Leia o resumo rápido do tema.</li><li>Assista a um vídeo, de preferência em velocidade 1,25.</li><li>Volte à aula escrita e resolva as questões.</li></ol><p>Não precisa ver todos. Se o vídeo e a aula escrita disserem coisas diferentes, siga a aula: leis mudaram entre 2023 e 2026.</p></section>`
 +`<div class="mats">${MATERIAS.map(m=>{const v=dem(m),n=vis(v);return `<a href="#/videos/${m.id}"><div class="cab"><h3>${h(m.nome)}</h3><span class="peso">${v.length}</span></div><small>${tempo(v.reduce((s,x)=>s+x[3],0))} de aula, ${pl(n,'assistido','assistidos')}</small><div class="prog" role="img" aria-label="${n} de ${v.length} vídeos assistidos"><i style="width:${n/v.length*100}%"></i></div></a>`}).join('')}</div>`
 +`<p><small>Os vídeos pertencem aos canais indicados e são exibidos pelo player do YouTube, que pode mostrar anúncios. Os canais não têm vínculo com este site. Se um vídeo sair do ar, use o outro do mesmo tema.</small></p>`};

T.caiu=()=>topo('O que já caiu',`A prova de 2023, da FCC, assunto por assunto. Toque no tema para abrir a aula que cobre cada questão.`,'<a class="bt" href="https://arquivos.qconcursos.com/prova/arquivo_prova/91481/fcc-2023-pm-ba-soldado-prova.pdf" target="_blank" rel="noopener">Abrir a prova</a><a class="bt" href="https://arquivos.qconcursos.com/prova/arquivo_gabarito/91481/fcc-2023-pm-ba-soldado-gabarito.pdf" target="_blank" rel="noopener">Gabarito</a>')
 +`<section class="bloco"><h2>Como usar</h2><ol class="passos"><li>Estude o tema aqui no site.</li><li>Resolva a questão no caderno original, sem olhar o gabarito.</li><li>Errou? Volte à aula e anote o motivo.</li></ol><p><a href="#/questoes">Treinar as questões adaptadas das provas de 2017, 2020 e 2023</a></p><p>Guarde a prova inteira para um simulado de verdade, depois da primeira volta no edital.</p></section>`
 +noEdital().map(m=>`<section class="bloco"><h2>${h(m.nome)}</h2><div class="rol"><table class="tcaiu"><thead><tr><th class="n">Questão</th><th>O que foi cobrado</th><th>Onde estudar</th></tr></thead><tbody>${CAIU.filter(x=>tema(x[1]).mat===m.id).map(x=>`<tr><td class="n">${x[0]}</td><td>${h(x[2])}</td><td><a href="#/materias/${m.id}/${x[1]}">${h(tema(x[1]).t)}</a></td></tr>`).join('')}</tbody></table></div></section>`).join('')
 +`<section class="bloco"><h2>O que se repete desde 2017</h2><p>Nas provas de 2017 e 2020 (esta do edital de 2019), feitas pelo IBFC, estes assuntos também apareceram. São os mais seguros para priorizar.</p><ul>${REPETE.map(([t,k])=>`<li><a href="#/materias/${tema(k).mat}/${k}">${h(t)}</a></li>`).join('')}</ul><p>Aquelas provas tinham raciocínio lógico, que não entrou no edital de 2022. Se a banca mudar, o próximo edital pode trazê-lo de volta. <a href="#/materias/log">Estudar raciocínio lógico</a></p></section>`;

/* Questões */
let tr=null;
const origem=q=>q.o?`<p class="origem"><strong>${h(q.o.b)}, ${q.o.a}</strong> Adaptada da questão ${q.o.n} da prova de Soldado da PMBA</p>`:'';
const PROVAS=[['p2023','FCC, 2023'],['p2020','IBFC, 2020'],['p2017','IBFC, 2017']],deProva=f=>questoes().filter(q=>q.o&&(f==='provas'||'p'+q.o.a===f));
T.questoes=(sub,filtro)=>{
 if(sub==='treino'){if(!tr||tr.f!==filtro)tr=novoTreino(filtro);return telaTreino()}
 tr=null;const e=erradas().length,u=ultimas(),nv=questoes().filter(q=>!(q.k in u)).length;
 return topo('Questões',`${questoes().length} questões comentadas, com cinco alternativas. Dessas, ${deProva('provas').length} são adaptadas das três últimas provas de Soldado da PMBA e mostram a banca e o ano.`)
 +`<section class="bloco"><h2>Questões das últimas provas</h2><p>Reescritas com o mesmo ponto cobrado e na ordem do caderno. Quando a lei mudou depois da prova, o comentário avisa.</p><div class="mats provas">${PROVAS.map(([f,n])=>`<a href="#/questoes/treino/${f}"><h3>${n}</h3><small>${pl(deProva(f).length,'questão','questões')}</small></a>`).join('')}<a href="#/questoes/treino/provas"><h3>20 das três provas</h3><small>Sorteadas a cada treino</small></a></div></section>`
 +`<div class="mats"><a href="#/questoes/treino/mistas"><h3>20 misturadas</h3><small>Todas as matérias, na proporção da prova</small></a><a href="#/questoes/treino/novas"><h3>Só as inéditas</h3><small>${nv?pl(nv,'questão que você não viu','questões que você não viu'):'Você já viu todas'}</small></a><a href="#/questoes/treino/erros"><h3>Caderno de erros</h3><small>${e?pl(e,'questão para refazer','questões para refazer'):'Nenhum erro pendente'}</small></a></div>
 <section class="bloco"><h2>Por matéria</h2>${desempenho().map(({m,n,p})=>`<div class="tarefa"><div><a class="t" href="#/questoes/treino/${m.id}">${h(m.nome)}</a><small>${pl(m.temas.flatMap(t=>t.q).length,'questão','questões')}${n?`, ${num(p)}% de acerto`:''}</small></div></div>`).join('')}</section>
 <p><a href="https://www.concursosfcc.com.br" target="_blank" rel="noopener">Baixar provas anteriores no site da FCC</a></p>`};
function novoTreino(f){let q;const r=Math.random;if(f==='erros')q=embaralhar(erradas(),r).slice(0,30);else if(f==='mistas')q=embaralhar(montarSimulado('rapido',String(r())),r);else if(f==='novas'){const u=ultimas();q=embaralhar(questoes().filter(x=>!(x.k in u)&&x.mat!=='log').map(x=>x.k),r).slice(0,20)}else if(f==='provas')q=embaralhar(deProva(f).map(x=>x.k),r).slice(0,20);else if(PROVAS.some(x=>x[0]===f))q=deProva(f).sort((a,b)=>a.o.n-b.o.n).map(x=>x.k);else if(mat(f))q=embaralhar(mat(f).temas.flatMap(t=>t.q.map(x=>x.k)),r);else q=tema(f)?.q.map(x=>x.k)||[];return{f,ks:q,i:0,esc:null,conf:false,ac:0}}
function alts(q,esc,conf,acao){return ordemAlts(q).map((o,i)=>{const c=conf?(o===0?' certa':o===esc?' errada':''):o===esc?' sel':'';return `<button class="alt${c}" data-a="${acao}" data-o="${o}"${conf?' disabled':''} aria-pressed="${o===esc}"><b>${'ABCDE'[i]}</b><span>${frase(q.alts[o],false)}</span>${conf&&o===0?'<em>Correta</em>':conf&&o===esc?'<em>Sua resposta</em>':''}</button>`}).join('')}
function telaTreino(){if(!tr.ks.length)return topo('Nada por aqui','Não há questões nesse filtro agora.','<a class="bt p" href="#/questoes">Voltar</a>');
 if(tr.i>=tr.ks.length)return topo('Treino concluído')+`<section class="bloco"><div class="nota">${tr.ac} de ${tr.ks.length}</div><p>${tr.ac/tr.ks.length>=.6?'Acima do corte de 60%. Continue nesse ritmo.':'Abaixo de 60%. Releia a aula e refaça os erros amanhã.'}</p><div class="linha"><button class="bt p" data-a="denovo">Treinar de novo</button><a class="bt" href="#/questoes/treino/erros">Ver caderno de erros</a><a class="bt" href="#/questoes">Escolher outra</a></div></section>`;
 const q=questao(tr.ks[tr.i]),t=tema(q.tema);
 return `<div class="linha entre"><span><span class="selo">${h(mat(q.mat).nome)}</span> <small>${h(t.t)}</small></span><small>${tr.i+1} de ${tr.ks.length}, ${pl(tr.ac,'acerto','acertos')}</small></div><h1 style="position:absolute;left:-999px">Questão ${tr.i+1}</h1>
 ${origem(q)}<p class="enun">${frase(q.enun,false)}</p>${alts(q,tr.esc,tr.conf,'esc')}
 ${tr.conf?`<div class="exp" role="status"><strong>${tr.esc===0?'Você acertou.':'Você errou.'}</strong><p>${frase(q.exp,false)}</p></div><div class="linha"><button class="bt p" data-a="prox">${tr.i+1<tr.ks.length?'Próxima questão':'Ver resultado'}</button><a class="bt" href="#/materias/${q.mat}/${q.tema}">Abrir a aula</a></div>`:`<div class="linha"><button class="bt p" data-a="conf"${tr.esc==null?' disabled':''}>Responder</button><a class="bt" href="#/questoes">Sair</a></div>`}`}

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
 <p><span class="selo">Questão ${s.i+1}</span> <small>${h(mat(q.mat).nome)}</small></p>${origem(q)}<p class="enun">${frase(q.enun,false)}</p>${alts(q,s.resp[s.i],false,'marca')}
 <div class="linha" style="margin:16px 0 22px"><button class="bt" data-a="ir" data-i="${s.i-1}"${s.i?'':' disabled'}>Anterior</button><button class="bt p" data-a="ir" data-i="${s.i+1}"${s.i+1<s.ks.length?'':' disabled'}>Próxima</button><button class="bt" data-a="duvida" aria-pressed="${!!s.marc[s.i]}">${s.marc[s.i]?'Tirar marca de dúvida':'Marcar dúvida'}</button></div>
 <div class="grade" aria-label="Mapa de questões">${s.ks.map((_,i)=>`<button data-a="ir" data-i="${i}" class="${s.resp[i]!=null?'r':''}${s.marc[i]?' m':''}"${i===s.i?' aria-current="true"':''} aria-label="Questão ${i+1}${s.resp[i]!=null?', respondida':''}${s.marc[i]?', com dúvida':''}">${i+1}</button>`).join('')}</div>`}
function iniciar(tipo,sem){if(st.sim&&!confirm('Há um simulado em andamento. Descartar e começar outro?'))return;sem=sem||String(1000+Math.floor(Math.random()*9000));const ks=montarSimulado(tipo,sem);st.sim={tipo,sem,ks,resp:ks.map(()=>null),marc:{},i:0,ini:Date.now()};salvar();location.hash='#/simulado/prova'}
function entregar(auto){const s=st.sim;if(!s)return;const f=s.resp.filter(x=>x==null).length;if(!auto&&!confirm(f?`Faltam ${pl(f,'questão','questões')}. Entregar mesmo assim?`:'Entregar o simulado?'))return;
 const c=corrigir(s.ks,s.resp),id=Date.now(),d=dia();s.ks.forEach((k,i)=>{if(s.resp[i]!=null)st.resp.push({k,ok:s.resp[i]===0,d})});
 st.sims.push({id,d,tipo:s.tipo,sem:s.sem,nota:c.nota,ac:c.ac,n:c.n,mats:c.mats,ks:s.ks,resp:s.resp,min:Math.min(FORMATOS[s.tipo].min,Math.round((id-s.ini)/6e4))});st.sim=null;atividade(5);salvar();location.hash='#/simulado/resultado/'+id;if(auto)avisar('O tempo acabou. O simulado foi entregue.')}
const codigo=s=>'PMBA'+btoa(unescape(encodeURIComponent(JSON.stringify({n:st.perfil?.nome||'Amigo',t:s.tipo,s:s.sem,p:s.nota}))));
function telaResultado(s){const ks=s.ks||montarSimulado(s.tipo,s.sem,true),ap=s.nota>=60;const bl=b=>MATERIAS.filter(m=>m.bloco===b).reduce((a,m)=>{const x=s.mats[m.id]||{ac:0,n:0};return[a[0]+x.ac,a[1]+x.n]},[0,0]),g=bl('geral'),e=bl('especifico');
 return topo('Resultado do simulado',`${br(s.d)}, código ${h(s.sem)}, ${pl(s.min,'minuto','minutos')}.`)+`<section class="bloco"><div class="nota">${num(s.nota,2)}</div><p><span class="selo ${ap?'g':'v'}">${ap?'Acima do corte de 60':'Abaixo do corte de 60'}</span></p><p>${s.ac} acertos em ${s.n}. Gerais: ${g[0]} de ${g[1]}. Específicas: ${e[0]} de ${e[1]}.${ap?'':` Faltaram ${pl(Math.ceil(s.n*.6)-s.ac,'acerto','acertos')}.`}</p><div class="linha"><button class="bt p" data-a="copiar" data-id="${s.id}">Copiar código para o grupo</button><a class="bt" href="#/questoes/treino/erros">Refazer os erros</a></div></section>
 <section class="bloco"><h2>Por matéria</h2>${barras(noEdital().map(m=>({m,n:s.mats[m.id]?.n||0,ac:s.mats[m.id]?.ac||0,p:s.mats[m.id]?.n?s.mats[m.id].ac/s.mats[m.id].n*100:null})))}</section>
 <section class="bloco"><h2>Correção</h2>${ks.map((k,i)=>{const q=questao(k),o=ordemAlts(q),r=s.resp[i];return `<details><summary>${i+1}. ${r===0?'Acertou':r==null?'Em branco':'Errou'} <small>${h(mat(q.mat).nome)}</small></summary>${origem(q)}<p>${frase(q.enun,false)}</p><p>${r!=null&&r!==0?`Você marcou ${'ABCDE'[o.indexOf(r)]}: ${frase(q.alts[r],false)}<br>`:''}<strong>Correta, ${'ABCDE'[o.indexOf(0)]}:</strong> ${frase(q.alts[0],false)}</p><p>${frase(q.exp,false)} <a href="#/materias/${q.mat}/${q.tema}">Ver resumo</a></p></details>`}).join('')}</section>`}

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
 const fr=d.filter(x=>x.n>=5&&x.m.peso).map(x=>({...x,perda:(100-x.p)/100*x.m.peso*1.25})).sort((a,b)=>b.perda-a.perda).slice(0,3);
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
const voltaRed='<p><a href="#/redacao">Redação</a></p>',caiuRed=i=>CAIU_RED[i]?`Caiu na prova: ${CAIU_RED[i]}. `:'';
const itensRep=r=>r[3].map(([a,b,c])=>`<div class="ideia"><h3>${h(a)}</h3><p>${frase(b)}</p><p class="uso"><strong>Como usar:</strong> ${frase(c)}</p></div>`).join('');
const EXTRA_RED={
 modelos:i=>{const M=MODELOS[i];
  if(M)return `<p><a href="#/redacao/modelos">Redações modelo</a></p>`+topo(h(TEMAS_REDACAO[i][0]),caiuRed(i)+'Leia o texto e veja, em cada parágrafo, por que ele funciona.',`<a class="bt p" href="#/redacao/${i}">Escrever sobre este tema</a>`)+`<article class="bloco modelo">${M.map(([t,c])=>`<section><p class="txt">${h(t)}</p><p class="nota-m">${frase(c)}</p></section>`).join('')}</article><p><small>Texto nosso, com ${contaRed(M.map(p=>p[0]).join('\n')).match(/\d+/)[0]} linhas manuscritas, aproximadamente. Use a estrutura, não decore: a banca desconta texto pronto que não responde ao tema.</small></p>`;
  return voltaRed+topo('Redações modelo',`${Object.keys(MODELOS).length} textos completos, comentados parágrafo por parágrafo. Escreva o seu antes de ler o modelo.`)+`<div class="mats">${Object.keys(MODELOS).sort((a,b)=>(CAIU_RED[b]||'').slice(-4)-(CAIU_RED[a]||'').slice(-4)||a-b).map(k=>`<a href="#/redacao/modelos/${k}"><h3>${h(TEMAS_REDACAO[k][0])}</h3><small>${CAIU_RED[k]?'Caiu na prova: '+CAIU_RED[k]:'Tema para treinar'}</small></a>`).join('')}</div>`},
 repertorio:e=>{const r=REPERTORIO.find(x=>x[0]===e);
  if(r)return `<p><a href="#/redacao/repertorio">Repertório</a></p>`+topo(h(r[1]),'Escolha uma ou duas ideias. Mais do que isso vira lista.')+`<section class="bloco">${itensRep(r)}</section><section class="bloco"><h2>Temas em que serve</h2>${r[2].map(j=>`<div class="tarefa"><div><a class="t" href="#/redacao/${j}">${h(TEMAS_REDACAO[j][0])}</a></div></div>`).join('')}</section>`;
  return voltaRed+topo('Repertório por assunto','Leis, dados, livros e autores para sustentar seus argumentos, com a explicação de como usar.')+`<div class="mats">${REPERTORIO.map(r=>`<a href="#/redacao/repertorio/${r[0]}"><h3>${h(r[1])}</h3><small>${pl(r[3].length,'ideia','ideias')}</small></a>`).join('')}</div><section class="bloco"><h2>Regras de ouro</h2><ul><li>Sempre explique o que o dado ou o autor prova. Citação solta não conta como argumento.</li><li>Não lembra o número exato? Escreva "quase", "cerca de" ou "a maior parte". Nunca invente.</li><li>Dois repertórios bem explicados valem mais do que cinco citados.</li></ul><p><small>Números conferidos em dezembro de 2026. Fontes: <a href="https://forumseguranca.org.br/wp-content/uploads/2026/07/anuario-2026.pdf" target="_blank" rel="noopener">Anuário Brasileiro de Segurança Pública 2026</a>, <a href="https://biblioteca.ibge.gov.br/visualizacao/livros/liv102286_informativo.pdf" target="_blank" rel="noopener">IBGE, PNAD Contínua Educação 2025</a>, Censo 2022 e <a href="https://www.paho.org/pt/noticias/28-9-2022-oms-e-oit-fazem-chamado-para-novas-medidas-enfrentamento-das-questoes-saude" target="_blank" rel="noopener">OMS e OIT</a>.</small></p></section>`},
 guia:()=>voltaRed+topo('Como escrever bem','Do plano à revisão: tese, parágrafo, conectivos, erros comuns e o que a banca olha.')+`<article class="bloco resumo guia">${ESCREVER.map(([t,x],n)=>`<details${n?'':' open'}><summary>${h(t)}</summary>${md(x)}</details>`).join('')}</article>`
};
T.redacao=(i,sub)=>{
 if(Object.hasOwn(EXTRA_RED,i))return EXTRA_RED[i](sub);
 if(i!=null&&TEMAS_REDACAO[i]){const t=TEMAS_REDACAO[i];red=red?.i==i?red:{i:+i,txt:''};
  return `<p><a href="#/redacao">Redação</a></p>`+topo(h(t[0]),caiuRed(i)+h(t[1]))+`<section class="bloco"><h2>Antes de começar</h2>${REPERTORIO.filter(r=>r[2].includes(+i)).map(r=>`<details><summary>Ideias: ${h(r[1])}</summary>${itensRep(r)}</details>`).join('')}<details><summary>Lista de conferência</summary><ul>${CHECAR.map(c=>`<li>${h(c)}</li>`).join('')}</ul></details>${MODELOS[i]?`<p style="margin-top:12px"><a href="#/redacao/modelos/${i}">Ver a redação modelo deste tema</a>. Escreva a sua primeiro.</p>`:''}</section><form data-form="red"><textarea class="folha" name="txt" aria-label="Seu texto" placeholder="Escreva aqui" maxlength="6000">${h(red.txt)}</textarea><p id="cont"><small>${contaRed(red.txt)}</small></p>
  <section class="bloco"><h2>Corrija com os critérios do edital</h2><div class="iguais">${[['c','Conteúdo, até 40',40,'Tema bem tratado, argumentos fortes e coerentes?'],['e','Estrutura, até 30',30,'Gênero respeitado, parágrafos ligados entre si?'],['x','Expressão, até 30',30,'Concordância, pontuação, regência, grafia?']].map(([n,l,m,s])=>`<label class="campo">${l}<input type="number" name="${n}" min="0" max="${m}" required inputmode="numeric"><small>${s}</small></label>`).join('')}</div><button class="bt p">Salvar redação</button></section></form>`}
 return topo('Redação','Texto dissertativo-argumentativo de 20 a 30 linhas. Vale 100 pontos e exige pelo menos 60. Na prova há três temas e você escolhe um.')
 +`<div class="mats"><a href="#/redacao/guia"><h3>Como escrever bem</h3><small>Tese, parágrafos, conectivos e erros comuns</small></a><a href="#/redacao/modelos"><h3>Redações modelo</h3><small>${Object.keys(MODELOS).length} textos comentados</small></a><a href="#/redacao/repertorio"><h3>Repertório por assunto</h3><small>Leis, dados e livros prontos para usar</small></a></div><div class="duas"><section class="bloco"><h2>Temas para treinar</h2><p><small>Primeiro, os nove que caíram em 2017, 2020 e 2023. Depois, propostas nossas.</small></p>${TEMAS_REDACAO.map((t,j)=>[t,j]).sort((a,b)=>(CAIU_RED[b[1]]||'').slice(-4)-(CAIU_RED[a[1]]||'').slice(-4)||a[1]-b[1]).map(([t,j])=>`<div class="tarefa"><div><a class="t" href="#/redacao/${j}">${h(t[0])}</a><small>${st.red.some(r=>r.i===j)?'Já escrita. ':''}${CAIU_RED[j]?`<strong>${CAIU_RED[j]}.</strong> `:''}${h(t[1])}</small></div></div>`).join('')}</section>
 <div><section class="bloco"><h2>Estrutura segura</h2><ol><li><strong>Introdução, 5 linhas:</strong> apresente o tema e diga sua tese.</li><li><strong>Argumento 1, 7 linhas:</strong> causa, explicação e exemplo.</li><li><strong>Argumento 2, 7 linhas:</strong> consequência ou outro ângulo.</li><li><strong>Conclusão, 5 linhas:</strong> retome a tese e feche com uma saída.</li></ol></section>
 <section class="bloco"><h2>O que zera</h2><ul><li>Fugir do tema ou do gênero.</li><li>Assinar ou deixar marca que identifique você.</li><li>Letra ilegível.</li><li>Texto em branco ou em versos.</li></ul></section>
 <section class="bloco"><h2>Suas redações</h2>${st.red.length?[...st.red].reverse().map(r=>`<details><summary>${h(TEMAS_REDACAO[r.i]?.[0])} <small>${br(r.d)}, ${r.n} pontos</small></summary><p style="white-space:pre-wrap">${h(r.txt)}</p></details>`).join(''):'<p class="vazio">Nenhuma ainda.</p>'}</section></div></div>`};
const contaRed=t=>{const l=t.split('\n').reduce((s,p)=>s+Math.max(p.trim()?1:0,Math.ceil(p.length/75)),0),p=(t.trim().match(/\S+/g)||[]).length;return `Cerca de ${pl(l,'linha','linhas')} manuscritas e ${pl(p,'palavra','palavras')}. ${l<20?'Mínimo: 20 linhas.':l>30?'Passou do máximo de 30 linhas.':'Dentro do limite.'}`};

/* TAF */
T.taf=()=>topo('Teste físico','Comece junto com os livros: condicionamento leva meses. Antes de iniciar, faça uma avaliação médica.','','patrulha')
 +`<section class="bloco"><h2>Índices mínimos para soldado</h2><p><strong>Mudou em dezembro de 2026.</strong> Entrou o abdominal e a barra ficou mais exigente. As corridas não mudaram.</p><div class="rol"><table><thead><tr><th>Prova</th><th>Homens</th><th>Mulheres</th></tr></thead><tbody><tr><td>Abdominal remador, em 1 minuto <strong>(nova)</strong></td><td>36 repetições</td><td>32 repetições</td></tr><tr><td>Barra fixa</td><td>5 repetições (eram 3)</td><td>15 s de sustentação (eram 10 s)</td></tr><tr><td>Corrida de 50 m</td><td>8 s</td><td>9,20 s</td></tr><tr><td>Corrida de 2.400 m</td><td>13 min</td><td>15 min</td></tr></tbody></table></div><p><strong>Natação e circuito não valem para soldado.</strong> A portaria previa as duas provas, mas a PM informou em 13/12/2026 que elas não serão aplicadas no próximo concurso de soldado.</p><p><small>Fonte: <a href="https://dool.egba.ba.gov.br/apifront/portal/edicoes/publicacoes_ver_conteudo/1368687" target="_blank" rel="noopener">Portaria nº 113-CG/2026, no Diário Oficial da Bahia</a> (Anexo I, itens 3 a 12), conferida em 27/12/2026. O edital ainda não saiu e é ele que confirma as regras.</small></p></section>
 <section class="bloco"><h2>Regras que eliminam ou salvam</h2><ul><li><strong>Segunda chance:</strong> quem não atinge o índice em uma prova pode refazê-la uma única vez, depois de pelo menos 72 horas.</li><li><strong>Atestado:</strong> original, de cardiologista, emitido até 30 dias antes do teste. Sem ele, você não faz a prova.</li><li><strong>Abdominal remador:</strong> deitado, braços estendidos acima da cabeça; suba até sentar, com os cotovelos na linha dos joelhos. Apoiar-se nas pernas ou nos joelhos não conta.</li><li><strong>Barra:</strong> homens passam o queixo da barra e descem até estender os braços; mulheres mantêm o queixo acima da barra. Não vale impulso com quadril ou pernas.</li><li><strong>2.400 m:</strong> parar de correr ou sair do percurso elimina.</li></ul></section>
 <div class="iguais"><section class="bloco"><h2>Semana de treino para iniciantes</h2><ul><li><strong>Dia 1:</strong> 30 min alternando 2 min de corrida leve e 1 min andando; barra, 4 séries; abdominal remador, 3 séries de 15.</li><li><strong>Dia 2:</strong> 6 tiros de 50 m, com descanso completo; abdominal remador, 4 séries de 30 segundos; flexão.</li><li><strong>Dia 3:</strong> 40 min de corrida contínua leve; barra, 4 séries.</li></ul><p><strong>Uma vez por mês, faça o teste completo</strong> e registre os resultados aqui. Mire acima do mínimo: 7 barras ou 20 s, e 40 abdominais.</p><p>Não faz nenhuma barra? Treine a descida lenta de 5 segundos e a remada. Aumente o volume cerca de 10% por semana e pare em caso de dor.</p></section>
 <section class="bloco"><h2>Registrar resultado</h2><form data-form="taf"><label class="campo">Prova<select name="p"><option>Abdominal remador (repetições em 1 min)</option><option>Barra (repetições ou segundos)</option><option>50 m (segundos)</option><option>2.400 m (minutos)</option></select></label><label class="campo">Resultado<input name="v" type="number" step="0.01" min="0" required inputmode="decimal"></label><button class="bt p">Registrar</button></form></section></div>
 <section class="bloco"><h2>Histórico</h2>${st.taf.length?`<table><tbody>${[...st.taf].reverse().slice(0,30).map(x=>`<tr><td>${br(x.d)}</td><td>${h(x.p)}</td><td class="n">${num(x.v,2)}</td></tr>`).join('')}</tbody></table>`:'<p class="vazio">Nenhum resultado registrado.</p>'}</section>`;

/* Edital */
T.edital=()=>{const nl=temasEd().filter(t=>st.temas[t.k]?.lido).length;return topo('Edital','Base: SAEB/05/2022, Fundação Carlos Chagas, prova em 22/01/2023. É o último edital de Soldado.','','aereo')
 +`<section class="bloco"><h2>Próximo concurso</h2><p>Estão autorizadas <strong>2.700 vagas</strong>, sendo 2.500 de Soldado e 200 de Oficial. As notícias falam em edital <strong>até fevereiro de 2027</strong>. A banca ainda não foi definida e pode não ser a FCC.</p><p><small>Situação em 27/12/2026, segundo Gran e Estratégia Concursos. Confirme no Diário Oficial da Bahia.</small></p></section>
 <div class="iguais"><section class="bloco"><h2>Como foi a prova</h2><ul><li>80 questões, cinco alternativas, 1,25 ponto cada.</li><li>Corte: 60 pontos, ou 48 acertos, somando tudo.</li><li>Redação no mesmo dia: 20 a 30 linhas, mínimo de 60.</li><li>4h30 para tudo.</li></ul></section><section class="bloco"><h2>Requisitos de ingresso</h2><ul><li>Idade: 18 a 30 anos no edital de 2022. Desde 23/12/2026, lei federal fixa o máximo em <strong>35 anos</strong> na data do edital.</li><li>Ensino médio completo.</li><li>Altura mínima: 1,60 m para homens e 1,55 m para mulheres.</li><li>CNH categoria B válida.</li><li>Quitação eleitoral e militar, idoneidade e aptidão física e mental.</li></ul></section></div>
 <section class="bloco"><h2>O que mudou na lei desde o último edital</h2><p>Apostilas antigas costumam errar aqui.</p><div class="rol"><table><thead><tr><th>Data</th><th>Norma</th><th>O que muda</th></tr></thead><tbody>${MUDANCAS.map(m=>`<tr><td style="white-space:nowrap">${h(m[0])}</td><td><a href="#/materias/${m[3].split('-')[0]}/${m[3]}">${h(m[1])}</a></td><td>${h(m[2])}</td></tr>`).join('')}</tbody></table></div></section>
 <section class="bloco"><h2>Conteúdo programático <small>${nl} de ${temasEd().length} estudados</small></h2>${noEdital().map(m=>`<details><summary>${h(m.nome)} <small>${m.peso} questões, ${m.temas.filter(t=>st.temas[t.k]?.lido).length} de ${m.temas.length}</small></summary>${m.temas.map(t=>tarTema(t.k)).join('')}</details>`).join('')}</section>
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
 irvideos:()=>{const v=$('#videos');v.focus({preventScroll:true});v.scrollIntoView({behavior:'instant'})},
 tocar:b=>{const d=b.parentNode,t=b.getAttribute('aria-label').slice(10);d.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.v}?autoplay=1&rel=0&hl=pt-BR" title="${h(t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;d.firstChild.focus()},
 visto:b=>{const v=b.dataset.v,on=!st.vistos[v];if(on){st.vistos[v]=dia();atividade()}else delete st.vistos[v];salvar();b.setAttribute('aria-pressed',on);b.textContent=on?'Assistido':'Já assisti'},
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
