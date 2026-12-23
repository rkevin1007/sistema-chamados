# Guia de estudo do projeto

Este guia explica como o sistema funciona e por que foi feito assim, para quem está começando. Leia com o código aberto ao lado: cada parte diz qual arquivo olhar.

**Como estudar:** leia uma parte, abra o arquivo e tente explicar em voz alta com suas palavras. Depois mude alguma coisa e veja o que quebra. Numa entrevista, saber dizer "não sei, mas procuraria em tal lugar" vale mais do que decorar.

1. [Visão geral](#1-visão-geral)
2. [As partes do projeto](#2-as-partes-do-projeto)
3. [O caminho de uma requisição](#3-o-caminho-de-uma-requisição)
4. [Conceitos, um por um](#4-conceitos-um-por-um)
5. [Por que cada decisão foi tomada](#5-por-que-cada-decisão-foi-tomada)
6. [25 perguntas de entrevista](#6-25-perguntas-de-entrevista)
7. [Exercícios](#7-exercícios)

---

## 1. Visão geral

São três programas separados que conversam entre si:

| Programa | O que é | Analogia |
| --- | --- | --- |
| **Front** (Next.js) | O site que a pessoa vê | O salão do restaurante |
| **API** (FastAPI) | As regras: quem pode o quê | A cozinha |
| **Banco** (MySQL) | Onde os dados ficam guardados | A despensa |

O cliente nunca entra na despensa: pede no salão, a cozinha confere o pedido e só ela mexe nos dados. É por isso que toda regra importante fica na API.

## 2. As partes do projeto

### API (`app/`)

A API é dividida em camadas, e cada uma tem um trabalho só:

| Pasta | Trabalho | Exemplo |
| --- | --- | --- |
| `routers/` | Recebe o pedido e devolve a resposta | "chegou um `POST /chamados`" |
| `schemas/` | Confere o formato dos dados | "o título precisa ter de 5 a 150 letras" |
| `services/` | Aplica as regras de negócio | "só o técnico responsável preenche a ordem de serviço" |
| `models/` | Descreve as tabelas do banco | "chamado tem título, status, cliente…" |
| `core/` | Peças usadas por todos | senha, token, permissões, erros |
| `db/` | Conexão com o banco | abrir e fechar a sessão |

**Schema e model são coisas diferentes.** O model é a tabela; o schema é o que entra e sai pela API. O model `Usuario` tem `senha_hash`, mas o schema `UsuarioResposta` não tem. Por isso o hash da senha nunca sai numa resposta, nem por descuido.

### Site (`frontend/src/`)

| Lugar | Trabalho |
| --- | --- |
| `app/` | Páginas. Cada pasta vira um endereço: `app/cadastro/` é `/cadastro` |
| `app/api/` | Rotas que rodam no servidor do Next e falam com a API |
| `proxy.ts` | Roda antes da página e redireciona quem não deveria estar ali |
| `components/` | Peças da tela: botões, menus, janelas |
| `lib/` | Chamadas à API, usuário logado, lista de chamados |

Uma pasta entre parênteses, como `(painel)`, só organiza: não aparece no endereço.

### O resto

- `migrations/`: o passo a passo da criação do banco.
- `tests/`: programas que testam a API sozinhos.
- `Dockerfile` e `docker-compose.yml`: a receita para rodar tudo com um comando.
- `.github/workflows/ci.yml`: manda o GitHub testar o código a cada push.

## 3. O caminho de uma requisição

Vamos seguir um clique de verdade: **o técnico Carlos clica em "Assumir" no chamado 5.**

```mermaid
sequenceDiagram
    actor C as Carlos
    participant T as Tela (React)
    participant N as Servidor Next
    participant A as API FastAPI
    participant B as MySQL

    C->>T: clica em "Assumir"
    T->>T: muda o status na tela na hora
    T->>N: POST /api/chamados/5/assumir (com cookie)
    N->>N: confere a origem e lê o token do cookie
    N->>A: POST /chamados/5/assumir (Authorization: Bearer ...)
    A->>A: valida o token
    A->>B: busca o usuário e o chamado
    B-->>A: dados
    A->>A: confere perfil e regras
    A->>B: UPDATE chamados e INSERT historico_status
    A-->>N: 200 e o chamado atualizado
    N-->>T: mesma resposta
    T-->>C: aviso "Você assumiu o CH-5"
```

Passo a passo, com os arquivos:

1. **O clique.** O botão está em `components/botao-proximo-passo.tsx` e chama `assumir()`, de `lib/chamados.tsx`.
2. **A tela muda na hora**, antes de a resposta chegar. É a [atualização otimista](#atualização-otimista).
3. **O pedido sai do navegador** para `/api/chamados/5/assumir`. O navegador manda o cookie junto, sozinho.
4. **O servidor do Next recebe** em `app/api/[...caminho]/route.ts`. Ele confere se o pedido veio do próprio site, tira o token do cookie e repassa para a API no cabeçalho `Authorization`.
5. **O FastAPI acha a função certa**: `assumir_chamado`, em `app/routers/chamados.py`. Antes de rodá-la, resolve o que ela pede: uma sessão do banco (`SessaoDep`) e um usuário da equipe (`EquipeDep`).
6. **`EquipeDep` confere quem é.** Valida o token, busca o usuário no banco, vê se está ativo e se é técnico ou admin. Se falhar, a resposta é 401 ou 403 e a função nem começa.
7. **O service aplica as regras**, em `app/services/chamados.py`: o chamado existe? Já está resolvido? Já é de outro técnico?
8. **O banco é alterado.** O código muda `chamado.tecnico_id` e `chamado.status` e adiciona uma linha no histórico. O `commit()` grava tudo junto.
9. **A resposta volta** pelo mesmo caminho, no formato do schema `ChamadoDetalhe`.
10. **A tela confirma** com o aviso. Se a API tivesse recusado, a tela voltaria ao que era e mostraria o motivo.

**Veja você mesmo:** com o site aberto, aperte `F12`, vá na aba *Rede* (Network), clique em "Assumir" e olhe o pedido e a resposta.

## 4. Conceitos, um por um

### API REST e códigos de resposta

REST é um jeito combinado de organizar endereços. O endereço diz **o quê** (`/chamados/5`) e o método diz **a ação**: `GET` lê, `POST` cria, `PATCH` altera uma parte. O número da resposta diz como foi:

| Código | Significado | Aqui |
| --- | --- | --- |
| 200 / 201 | Deu certo / foi criado | chamado aberto |
| 401 | Não sei quem você é | sem login |
| 403 | Sei quem é, mas não pode | cliente tentando assumir |
| 404 | Não existe | chamado de outro cliente |
| 409 | Entendi, mas conflita com a situação atual | email repetido |
| 422 | Os dados vieram errados | título curto demais |

### Hash de senha

*Arquivo: `app/core/seguranca.py`*

A senha nunca é guardada. Guardamos o **hash**, um texto embaralhado que não dá para desfazer. No login, a senha digitada passa pelo mesmo cálculo e comparamos o resultado.

- **Hash não é criptografia.** Criptografia tem chave e volta ao original; hash só vai.
- **Sal** é um pedaço aleatório misturado em cada senha. Duas pessoas com a mesma senha ficam com hashes diferentes.
- **Argon2 é lento de propósito.** Para um login, uma fração de segundo não faz diferença. Para quem tenta bilhões de senhas, inviabiliza.

### JWT

*Arquivo: `app/core/seguranca.py`, funções `criar_token` e `ler_token`*

O HTTP não tem memória: cada pedido chega como se fosse o primeiro. O JWT é o crachá que a pessoa mostra em todos eles. Tem três partes separadas por ponto:

```
cabeçalho . dados . assinatura
```

Nos dados vão o id do usuário (`sub`), o perfil, quando foi criado (`iat`) e quando vence (`exp`).

**Os dados não são secretos.** Qualquer um que tenha o token consegue ler. O que protege é a **assinatura**, feita com o `JWT_SEGREDO`, que só a API conhece. Se alguém trocar "cliente" por "admin", a assinatura deixa de bater e a API recusa. Por isso o segredo nunca vai para o git.

### Trocar e recuperar a senha

*Arquivo: `app/services/senhas.py`*

Ninguém consegue "descobrir" a senha esquecida, porque só o hash está guardado. O caminho é criar outra:

1. A pessoa pede ajuda, e o admin clica na chave ao lado do nome dela, na tela Usuários.
2. A API sorteia uma **senha provisória**, mostrada uma única vez.
3. Ao entrar com ela, a pessoa só consegue fazer uma coisa: criar a própria senha. Assim nem o admin fica sabendo a definitiva.

**Como a troca derruba os outros aparelhos?** Cada usuário tem um número, `versao_sessao`, e todo token guarda o número de quando foi criado. Mudar a senha soma 1, e os tokens com o número antigo são recusados.

### Cookie httpOnly

*Arquivo: `frontend/src/lib/servidor/api.ts`*

O token precisa ficar guardado no navegador. O `localStorage` é fácil, mas qualquer JavaScript da página lê o que está lá, inclusive um código malicioso injetado (ataque **XSS**). Um cookie `httpOnly` o JavaScript não enxerga: só o navegador o envia.

Em troca, o navegador manda o cookie sozinho, e outro site poderia tentar se aproveitar disso (ataque **CSRF**). Há duas proteções: `SameSite=Lax`, que não envia o cookie em `POST` vindo de outro site, e a conferência da origem em `route.ts`.

### Controle de acesso

*Arquivos: `app/core/deps.py` e `app/services/chamados.py`*

São duas perguntas diferentes:

- **Autenticação:** quem é você? (401 se não souber)
- **Autorização:** você pode fazer isso? (403 se não puder)

E a autorização acontece em dois níveis:

1. **Pelo perfil.** `AdminDep` só deixa passar admin.
2. **Pelo dado.** O Carlos é técnico, mas não pode resolver o chamado da Beatriz. Isso depende do chamado, então fica no service.

O site também esconde botões (`lib/regras.ts`) e redireciona (`proxy.ts`), mas só por conforto. Qualquer pessoa consegue chamar a API sem usar o site, então **a segurança de verdade está na API**.

### Injeção de dependência (`Depends`)

*Arquivo: `app/core/deps.py`*

Em vez de a função buscar o que precisa, ela **declara** o que precisa e o FastAPI entrega:

```python
def abrir_chamado(dados: ChamadoCriar, sessao: SessaoDep, cliente: ClienteDep):
```

Lê-se: "para abrir um chamado preciso dos dados, de uma sessão do banco e de um cliente logado". O FastAPI resolve em cadeia: `ClienteDep` precisa do usuário, que precisa do token e da sessão.

O que se ganha:

- **Não repetir.** A checagem de login existe num lugar só.
- **Não esquecer de fechar.** `obter_sessao` usa `yield`: abre, entrega e fecha no fim, mesmo se der erro.
- **Testar fácil.** Os testes trocam o banco real por um temporário com `dependency_overrides`.

### Prazo de atendimento

*Arquivo: `app/services/prazos.py`*

Todo chamado tem um `prazo`, calculado em um lugar só, na função `recalcular`:

1. Pega a hora da última abertura no histórico e soma 4, 24 ou 72 horas, conforme a prioridade.
2. Se o cliente confirmou uma visita para depois disso, vale o fim do período combinado.

A função é chamada sempre que algo muda a conta: abrir, reabrir, confirmar ou cancelar a visita. O resultado fica gravado, e por isso o MySQL consegue ordenar por urgência e contar os vencidos sozinho.

**Um detalhe de fuso:** a visita é marcada na hora local ("à tarde, até 18h"), mas o banco guarda tudo em UTC. Antes de comparar, 18h em Brasília vira 21h em UTC.

### Assinatura e ordem de serviço

*Arquivos: `frontend/src/components/assinatura.tsx` e `app/services/ordens.py`*

A tela guarda os **traços** do dedo, uma lista de pontos, e não uma imagem. Só ao concluir eles viram um PNG. A API não confia no que chega: abre a imagem, recorta as bordas e recusa se estiver em branco.

Registrar a ordem faz várias coisas de uma vez: grava a ordem e as fotos, encerra a visita, escreve na conversa e resolve o chamado. Tudo na mesma transação: se uma parte falhar, nenhuma vale.

### ORM (SQLAlchemy)

*Arquivos: `app/models/`*

O ORM liga tabelas a classes do Python. Uma linha vira um objeto, uma coluna vira um atributo:

```python
select(Chamado).where(Chamado.status == StatusChamado.aberto)
```

vira, mais ou menos:

```sql
SELECT * FROM chamados WHERE status = 'aberto';
```

- **Sessão** é o rascunho de mudanças. Nada fica gravado até o `commit()`, que grava tudo ou nada. Assim nunca existe um status novo sem a linha correspondente no histórico.
- **SQL injection:** o SQLAlchemy envia os valores separados do comando, então um texto digitado na busca nunca vira SQL.
- **N+1:** listar 20 chamados e buscar o cliente de cada um daria 1 + 20 consultas. O `selectinload` busca todos os clientes de uma vez.

Mesmo com ORM, é preciso saber SQL. Os indicadores (`services/indicadores.py`) usam `GROUP BY`, `JOIN` e `SUM(CASE ...)`.

### Migrações (Alembic)

*Arquivos: `migrations/versions/`*

Migração é o "git do banco": cada mudança é um arquivo numerado com `upgrade()` (aplicar) e `downgrade()` (desfazer). O banco guarda, numa tabelinha chamada `alembic_version`, em qual número está.

| Comando | O que faz |
| --- | --- |
| `alembic upgrade head` | Aplica tudo o que falta |
| `alembic downgrade -1` | Desfaz a última |
| `alembic revision --autogenerate -m "..."` | Cria uma nova a partir dos models |

**Uma história real do projeto:** o primeiro `downgrade` da 0002 funcionava em teoria, mas falhou no MySQL. Ele apagava um índice que a chave estrangeira ainda usava. E no MySQL uma mudança de estrutura não pode ser desfeita com `rollback`, então o banco ficou pela metade e precisou de conserto. Por isso a CI aplica, desfaz e aplica de novo as migrações num MySQL real.

### CORS e o repasse pelo Next

*Arquivos: `app/main.py` e `frontend/src/app/api/[...caminho]/route.ts`*

O navegador não deixa uma página ler respostas de outro endereço sem autorização. O site está em `localhost:3000` e a API em `localhost:8000`; porta diferente já conta como outra origem. Há dois jeitos de resolver:

1. **CORS:** a API responde com um cabeçalho dizendo "aceito pedidos de tal origem".
2. **Repasse:** o navegador chama o próprio site (`/api/...`) e o servidor do Next chama a API. Entre servidores essa regra não existe.

O projeto usa o repasse. No começo ele era feito com `rewrites`, uma configuração do Next que só redireciona o pedido. Quando o login chegou, foi preciso ler o cookie e colocar o token no cabeçalho, e aí virou uma rota com código. O CORS continua configurado para quem quiser chamar a API direto do navegador.

**CORS não é proteção da API.** Ele só vale em navegadores; um programa qualquer ignora. Quem protege é o login.

### Atualização otimista

*Arquivo: `frontend/src/lib/chamados.tsx`, função `executar`*

"Otimista" porque aposta que vai dar certo:

1. Muda a tela na hora.
2. Manda o pedido.
3. Deu certo: troca pelo dado que veio da API.
4. Deu errado: volta ao que era, mostra o motivo e recarrega a lista.

O site parece instantâneo. Só vale para ações que quase sempre dão certo e são fáceis de desfazer na tela. Para um pagamento, por exemplo, seria melhor esperar a resposta.

### Testes automatizados

*Arquivos: `tests/` e `frontend/e2e/`*

Cada teste monta uma situação, faz um pedido e confere o resultado. O pytest prepara o cenário com **fixtures** (funções em `conftest.py`): se o teste pede `tecnico`, recebe um técnico já criado e logado.

No computador os testes usam SQLite na memória, que é rápido. Na CI usam MySQL, igual ao banco real. Isso importa: os dois têm diferenças, e o problema do `downgrade` só aparecia no MySQL.

**Testes de tela** (`frontend/e2e/`) usam o site como uma pessoa usaria: o Playwright abre um Chrome, clica e lê o que aparece. Pegam o que o teste da API não vê, como um botão que sumiu. São mais lentos, então cobrem os caminhos principais, e cada regra continua testada na API. Rode `npx playwright test --ui` para assistir passo a passo.

### Docker

*Arquivos: `Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`, `docker-compose.producao.yml` e `docker/`*

- **Imagem:** o pacote com o programa e tudo de que ele precisa. O `Dockerfile` é a receita.
- **Container:** a imagem rodando.
- **Compose:** sobe vários containers juntos, já conectados. Dentro dele a API acha o banco pelo nome `db`, não por `localhost`.
- **Volume:** onde os dados do MySQL ficam. Sem ele, sumiriam junto com o container.
- **Backup:** o serviço `backup` roda `docker/backup.sh`, que copia o banco inteiro para a pasta `backups/` uma vez por dia. Volume não é backup: `docker compose down -v` apaga o volume, mas não a pasta. E um backup só é confiável depois que alguém testou a restauração.
- **Demonstração e produção separadas:** o `docker-compose.yml` tem contas de exemplo e uma senha qualquer, porque só roda no seu computador. O `docker-compose.producao.yml` lê as senhas de um arquivo que não vai para o git.
- **Healthcheck:** um teste repetido de "já está pronto?". A API só sobe depois que o MySQL responde.

## 5. Por que cada decisão foi tomada

| Decisão | Alternativa | Por quê |
| --- | --- | --- |
| FastAPI | Django, Flask | Valida os dados pelos tipos e gera a documentação sozinho. O Django traria muita coisa pronta que uma API pequena não usa |
| MySQL | MongoDB | Os dados têm relações claras: chamado tem cliente, técnico e histórico |
| Regras em `services/` | Tudo no router | Dá para reaproveitar e entender a regra sem o HTTP no meio |
| JWT | Sessão guardada no servidor | Padrão no FastAPI e fácil de usar por outros clientes, como um app |
| Buscar o usuário a cada pedido | Confiar só no token | Desativar alguém vale na hora. Custa uma consulta simples |
| Cookie `httpOnly` | `localStorage` | O JavaScript da página não lê o token |
| 404 no chamado alheio | 403 | O 403 confirmaria que o chamado existe |
| Buscar mensagens novas a cada 4 s | WebSocket | Muito mais simples, e 4 segundos bastam para um atendimento. O pedido leva o id da última mensagem que já está na tela, então a resposta é pequena |
| Marcador de leitura por pessoa | Campo "lida" na mensagem | Cada um lê no seu tempo, e o chamado pode trocar de técnico |
| Tabela de histórico | Só o status atual | Responde quem, quando e quanto tempo levou |
| Foto guardada no banco | Pasta no servidor ou S3 | Já reduzida, é pequena. Grava junto com a mensagem e entra no mesmo backup |
| `SELECT ... FOR UPDATE` ao mudar um chamado | Só conferir se já tem técnico | Entre conferir e gravar cabe outra pessoa. A trava faz a segunda esperar a primeira terminar |
| Contar tentativas no banco | Contar na memória da API | Reiniciar a API não zera a contagem, e funciona com mais de uma cópia no ar |
| Regravar a foto recebida | Guardar o arquivo como veio | O nome e o tipo do arquivo podem mentir. Abrir e gravar de novo garante que é uma imagem e apaga o GPS |
| Visita em tabela própria | Um status "visita agendada" | O chamado continua em atendimento e a conversa segue aberta. A visita tem o próprio caminho: proposta, confirmada ou recusada |
| Data da visita sem hora nem fuso | Data e hora em UTC | É um dia do calendário. Convertido para UTC, o dia 15 poderia virar 14 em outro fuso |
| Prazo gravado no chamado | Calcular toda vez | O banco ordena e filtra por ele com um índice. O preço é lembrar de recalcular quando algo muda, então a conta fica numa função só |
| PDF pela impressão do navegador | Gerar no servidor | Todo aparelho já faz, sem mais uma biblioteca |
| Desativar usuário | Apagar | Apagar quebraria os chamados e o histórico ligados a ele |
| Status guardado como texto | `ENUM` do MySQL | Incluir um valor novo não exige mudar o tipo da coluna |
| Datas em UTC | Horário local | Não depende do fuso do servidor. O navegador converte na hora de mostrar |
| Paginação no servidor | Mandar tudo | Com milhares de chamados, a tabela continua rápida |

## 6. 25 perguntas de entrevista

As respostas são curtas de propósito. Treine dizer com suas palavras e tenha sempre um exemplo do projeto.

### Sobre o projeto

**1. Me fale sobre o projeto.**
É um sistema de chamados para um provedor de internet. O cliente abre, o técnico assume e resolve, e o admin acompanha indicadores e gerencia usuários. A API é em FastAPI com MySQL, o site em Next.js, e tudo sobe com Docker.

**2. Qual foi a parte mais difícil?**
*Responda com a sua experiência.* Uma opção é o login: decidir onde guardar o token e fazer o Next repassá-lo para a API. Outra é a migração que funcionava em teoria e falhou ao ser desfeita no MySQL.

**3. O que você melhoraria?**
Trocaria a consulta periódica da conversa por WebSocket, para muita gente conversar ao mesmo tempo. Também levaria as fotos para um serviço de arquivos, como o S3, se o volume crescesse.

**4. Você usou IA para fazer?**
*Seja sincero.* Por exemplo: "Usei como apoio para escrever e revisar, e estudei cada parte para entender as decisões." Depois mostre que entende: ofereça explicar qualquer arquivo.

### Python e FastAPI

**5. Por que FastAPI?**
Ele usa os tipos do Python para validar a entrada e gerar a documentação em `/docs`. Também tem injeção de dependência pronta, que usei para login e permissões.

**6. O que é o `Depends`?**
É a injeção de dependência do FastAPI. A rota declara o que precisa, como uma sessão do banco ou um admin logado, e o FastAPI entrega ou recusa o pedido antes de a função rodar.

**7. Para que serve o Pydantic?**
Para validar e converter dados. Se o título vier com 2 letras, a resposta é 422 e meu código nem roda. Também define o que sai: o hash da senha não está no schema de resposta.

**8. Qual a diferença entre model e schema?**
O model representa a tabela do banco. O schema representa o que entra e sai da API. Separados, posso mudar um sem expor ou quebrar o outro.

**9. O que é um ambiente virtual?**
Uma pasta com as bibliotecas daquele projeto, separadas das de outros. O `requirements.txt` fixa as versões para que todos usem as mesmas.

### API e segurança

**10. O que é REST?**
Um estilo de API em que o endereço representa um recurso e o método HTTP, a ação. `GET /chamados/5` lê; `PATCH /chamados/5/status` altera o status.

**11. Qual a diferença entre 401 e 403?**
401: não sei quem você é, faça login. 403: sei quem é, mas você não tem permissão.

**12. Como funciona o login?**
A API busca o usuário pelo email, compara a senha com o hash e gera um JWT assinado que vale 8 horas. O Next guarda esse token num cookie `httpOnly` e o envia para a API nos pedidos seguintes.

**13. O que tem dentro de um JWT? É seguro?**
O id, o perfil e a validade. O conteúdo pode ser lido, então não coloco nada secreto. A assinatura garante que ninguém alterou.

**14. Como invalidar um JWT antes de vencer?**
O token sozinho não permite. Aqui a API busca o usuário a cada pedido, então desativá-lo corta o acesso. Trocar a senha também derruba todos os tokens da pessoa, porque cada um guarda a versão da sessão. Para revogar um token só, eu usaria uma lista de tokens bloqueados ou tokens curtos com renovação.

**15. Por que não guardar a senha criptografada?**
Porque criptografia se desfaz com a chave. Se a chave vazasse, todas as senhas vazariam. O hash não volta atrás, e o Argon2 é lento para dificultar tentativas em massa.

**16. O que são XSS e CSRF, e como você se protege?**
XSS é rodar JavaScript malicioso na página: o React já trata os textos como texto e o cookie `httpOnly` esconde o token. CSRF é outro site fazer pedidos em nome do usuário: uso `SameSite=Lax` e confiro a origem.

**17. O que é CORS?**
É a regra do navegador que controla quais sites podem ler respostas de outra origem. No projeto quase não aparece, porque o navegador só fala com o Next, e o Next fala com a API.

**18. Se eu esconder o botão no site, está seguro?**
Não. Qualquer um pode chamar a API direto. O botão escondido é usabilidade; a permissão é conferida na API, e há testes para isso.

### Banco de dados

**19. O que é um ORM e qual a desvantagem?**
Ele liga tabelas a classes e evita escrever SQL repetitivo. A desvantagem é esconder o SQL: sem atenção, você gera consultas demais, como no N+1.

**20. O que é o problema N+1?**
Fazer uma consulta para a lista e mais uma para cada item. Resolvi com `selectinload`, que busca todos os clientes e técnicos da página de uma vez.

**21. Para que serve um índice?**
É como o índice de um livro: acha as linhas sem ler a tabela toda. Usei em status, prioridade, data e chaves estrangeiras, que são os campos de filtro. O custo é gravar um pouco mais devagar e ocupar espaço.

**22. O que é uma transação?**
Um grupo de operações que acontece por inteiro ou não acontece. Mudar o status e gravar o histórico estão na mesma transação, então nunca fica um sem o outro.

**23. Por que usar migrações?**
Para versionar o banco junto com o código. Qualquer pessoa roda `alembic upgrade head` e fica com a mesma estrutura. O `create_all` só cria tabelas novas, não altera as que já existem.

### Front, testes e infraestrutura

**24. O que é atualização otimista?**
Mudar a tela antes de a API responder e desfazer se ela recusar. Usei ao assumir e mudar o status. Não usaria numa ação crítica, como um pagamento.

**25. Como você garante que o código funciona?**
Os testes da API cobrem login, permissões, transições, a conversa, as visitas e os prazos, inclusive os casos que devem falhar. Os testes de tela abrem um navegador e fazem o caminho completo, do pedido à solução. O GitHub Actions roda tudo a cada push, com MySQL real. E o Docker garante que o ambiente é o mesmo em qualquer computador.

## 7. Exercícios

Do mais fácil para o mais difícil. Faça cada um numa branch e rode `pytest` no final.

1. Mude o tamanho mínimo do título de 5 para 15 letras na API. Quais testes quebram, e por quê? O que o site mostra se você digitar um título de 10 letras?
2. Em `/docs`, clique em *Authorize*, entre como cliente e tente `GET /usuarios`. Explique a resposta.
3. Crie um filtro por técnico em `GET /chamados` (`?tecnico_id=2`) e um teste para ele.
4. Adicione o campo `apelido` ao usuário: model, migração, schema e tela. O `telefone` já percorreu esse caminho: siga-o como modelo.
5. A conversa (`app/services/mensagens.py`) passa por todas as camadas: siga uma mensagem da tela até o banco. Depois, permita apagar a própria mensagem por até 1 minuto: endpoint, regra, testes e tela.
6. Apague a linha `travar_chamado(...)` de `assumir_chamado` e rode `tests/test_simultaneos.py` no MySQL. Explique o que aconteceu e por que o SQLite pula esse teste.
