# Central de Chamados

[![CI](https://github.com/rkevin1007/sistema-chamados/actions/workflows/ci.yml/badge.svg)](https://github.com/rkevin1007/sistema-chamados/actions/workflows/ci.yml)

Sistema de chamados e ordens de serviço para um provedor de internet: o cliente abre um chamado, o técnico assume e resolve, e o administrador acompanha tudo por indicadores.

**Python · FastAPI · SQLAlchemy · MySQL · Next.js · TypeScript · Docker**

## O problema

Num provedor pequeno, os pedidos de suporte chegam por telefone e mensagem e se perdem. O cliente não sabe se alguém está cuidando do caso, dois técnicos atendem o mesmo problema e ninguém consegue dizer quanto tempo leva para resolver.

Aqui, cada pedido vira um chamado com dono, responsável, prioridade e status. Toda mudança fica registrada com quem fez e quando.

## Como funciona

![Animação: a cliente abre um chamado, o técnico assume, responde com um toque, marca como resolvido e a cliente dá nota cinco](docs/imagens/demonstracao.gif)

## Capturas de tela

| A fila do técnico, por urgência | O chamado, com a conversa e a ficha ao lado |
| :---: | :---: |
| ![Tela Aguardando, com os chamados separados por prioridade e o botão Assumir](docs/imagens/aguardando.png) | ![Tela de um chamado em atendimento, com a foto do roteador na conversa](docs/imagens/detalhe.png) |
| **O painel do administrador** | **A entrada, com contas de demonstração** |
| ![Painel com os totais, o que passou do prazo e a nota dos clientes](docs/imagens/painel.png) | ![Tela de login](docs/imagens/login.png) |

No celular, para o cliente, o técnico e o administrador:

![Três telas de celular: os chamados do cliente, a conversa do técnico e o painel do administrador](docs/imagens/celular.png)

## O que cada perfil faz

| | Cliente | Técnico | Administrador |
| --- | :---: | :---: | :---: |
| Criar a própria conta | ✅ | | |
| Abrir chamado | ✅ | | |
| Ver chamados | só os próprios | todos | todos |
| Assumir chamado | | se estiver sem técnico | qualquer um não resolvido |
| Iniciar e resolver | | os seus | todos |
| Conversar e enviar fotos no chamado em atendimento | nos seus | nos seus | nos que assumir |
| Usar respostas prontas na conversa | | ✅ | ✅ |
| Propor visita | | nos seus | nos que assumir |
| Confirmar visita ou pedir outra data | ✅ | | |
| Preencher a ordem de serviço da visita | | nos seus | nos que assumir |
| Assinar, ver e imprimir a ordem de serviço | nos seus | só ver e imprimir | só ver e imprimir |
| Dar nota ao atendimento | ✅ | | |
| Reabrir chamado resolvido | por 7 dias | | ✅ |
| Cuidar das respostas prontas | | | ✅ |
| Ver indicadores | | | ✅ |
| Criar usuários, ativar e desativar | | | ✅ |
| Trocar a própria senha | ✅ | ✅ | ✅ |
| Gerar senha provisória para outra pessoa | | | ✅ |

O status segue sempre o mesmo caminho: **aguardando → em atendimento → resolvido**. Pular uma etapa é recusado pela API.

Quando o técnico assume, abre uma conversa entre ele e o cliente dentro do próprio chamado. Muita coisa, como configurar o Wi-Fi, se resolve ali. Dá para mandar fotos, por exemplo da luz vermelha do roteador. O motivo escolhido pelo cliente ao abrir o chamado indica ao técnico por onde começar.

Quando a conversa não basta, o técnico propõe uma visita, com dia e período. O cliente confirma e informa o endereço, ou pede outra data. Cada passo também aparece na conversa.

No dia da visita, o técnico preenche a **ordem de serviço** pelo celular: o que foi feito, o material usado e as fotos. O cliente assina na tela com o dedo. O resultado é uma folha para imprimir ou salvar em PDF, que fica guardada no chamado.

Cada chamado tem um **prazo**, conforme a prioridade: 4 horas para alta, 24 para média e 72 para baixa. Se uma visita foi confirmada para depois disso, vale o fim do período combinado. A equipe vê o que está perto de vencer, e o administrador vê quantos foram cumpridos.

Depois de resolvido, o cliente dá uma **nota** de 1 a 5. Se o problema voltar em até 7 dias, ele reabre o chamado, que volta para o mesmo técnico.

Na conversa, a equipe tem **respostas prontas**: botões que enviam a frase com um toque, já com o nome do cliente. Em “Mais respostas”, dá para mudar o texto antes de enviar.

O técnico tem uma tela para cada etapa: **Aguardando** (por prioridade), **Meus atendimentos** (separados entre "sua vez de responder" e "esperando o cliente"), **Visitas** (a agenda, por dia, com o endereço), **Com a equipe** e **Resolvidos**.

O cliente vê **Meus chamados** (separados entre "confirme a visita", "sua vez de responder", "visita marcada", "com o técnico" e "na fila") e **Resolvidos**. Para abrir um chamado, ele escolhe o motivo e depois conta o problema.

O administrador começa pela **Visão geral** (os números do dia, os prazos, a nota dos clientes, quem precisa de um técnico e a carga da equipe) e também tem **Visitas** (a agenda da equipe toda), **Todos os chamados**, **Usuários** e **Respostas prontas**.

O site também tem busca rápida (`Ctrl K`), filtros, planilha para abrir no Excel, tema claro e escuro e versão para celular.

## Como rodar

### Com Docker (recomendado)

Só precisa do [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/rkevin1007/sistema-chamados.git
cd sistema-chamados
docker compose up --build
```

Quando os serviços estiverem no ar:

- Site: http://localhost:3000
- Documentação interativa da API: http://localhost:8000/docs

O banco já vem com usuários e chamados de exemplo.

| Para | Comando |
| --- | --- |
| Parar, mantendo os dados | `docker compose down` |
| Parar e apagar os dados | `docker compose down -v` |
| Ver os backups | pasta `backups/` (um por dia, 7 dias guardados) |
| Usar outras portas | defina `PORTA_FRONT` e `PORTA_API` antes de subir |

### Contas de demonstração

A senha de todas é `demo12345`. Na tela de login há um botão para cada perfil.

| Perfil | Email |
| --- | --- |
| Administrador | `admin@demo.com` |
| Técnico | `tecnico@demo.com` e `bia@demo.com` |
| Cliente | `cliente@demo.com` e `joao@demo.com` |

> Essas contas servem só para testar no seu computador. Para uso real, veja [Colocar em produção](#colocar-em-produção).

### Sem Docker

Precisa de Python 3.13 ou mais novo, Node.js 24 e MySQL 8.4. Os comandos são para o PowerShell, no Windows.

**1. Banco.** No MySQL, como root (troque a senha):

```sql
CREATE DATABASE sistema_chamados CHARACTER SET utf8mb4;
CREATE USER 'chamados_app'@'localhost' IDENTIFIED BY 'sua-senha';
GRANT ALL PRIVILEGES ON sistema_chamados.* TO 'chamados_app'@'localhost';
```

**2. API.** Na raiz do projeto:

```powershell
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements-dev.txt
copy .env.example .env          # preencha DB_SENHA e JWT_SEGREDO
alembic upgrade head            # cria as tabelas
python -m app.seed              # opcional: dados de demonstração
uvicorn app.main:app --reload
```

**3. Site.** Em outro terminal:

```powershell
cd frontend
npm install
npm run dev
```

### Colocar em produção

O `docker-compose.producao.yml` sobe o sistema sem contas de exemplo, sem os botões de demonstração e sem nenhuma senha escrita no projeto. Se faltar uma senha, ele se recusa a subir.

**1. Senhas.** Copie `.env.producao.example` para `.env.producao` e preencha. Esse arquivo não vai para o git.

**2. Subir e criar o primeiro administrador:**

```bash
docker compose -f docker-compose.producao.yml --env-file .env.producao up -d --build
docker compose -f docker-compose.producao.yml --env-file .env.producao exec api python -m app.criar_admin
```

Os prazos e os dias para reabrir também ficam no `.env.producao`. Mudar um prazo vale para os próximos chamados.

Se o único administrador esquecer a senha, rode o segundo comando de novo com outro email.

**3. HTTPS.** Só o site é publicado, em `127.0.0.1:3000`. Na frente dele vai um servidor com HTTPS. Com o [Caddy](https://caddyserver.com), que cuida do certificado sozinho, basta:

```bash
caddy reverse-proxy --from chamados.seudominio.com.br --to 127.0.0.1:3000
```

### Backup

O serviço `backup` grava uma cópia do banco por dia, com as fotos, na pasta `backups/`. Se uma cópia falhar, as anteriores ficam. As antigas só são apagadas depois que uma nova dá certo.

| Para | Comando |
| --- | --- |
| Fazer um agora | `docker compose exec backup sh /backup.sh agora` |
| Ver os guardados | `docker compose exec backup sh /backup.sh listar` |

Para voltar a um backup, pare a API, restaure e suba de novo:

```bash
docker compose stop api
docker compose exec backup sh /backup.sh restaurar NOME-DO-ARQUIVO.sql.gz
docker compose up -d
```

Antes de trocar os dados, ele pede confirmação e guarda uma cópia dos atuais. Em produção, use os mesmos comandos com `-f docker-compose.producao.yml --env-file .env.producao`.

> Os arquivos têm dados de clientes: guarde uma cópia fora deste computador, em um lugar com senha. Um disco queimado leva o banco e os backups juntos.

## Arquitetura

```mermaid
flowchart LR
    N[Navegador] -->|"cookie httpOnly"| P["Next.js<br/>páginas e rotas /api"]
    P -->|"Authorization: Bearer JWT"| R[Routers]
    subgraph API["API FastAPI"]
        R --> D["Dependências<br/>login, perfil, sessão"]
        R --> S["Services<br/>regras de negócio"]
        S --> M["Models<br/>SQLAlchemy"]
    end
    M --> B[(MySQL)]
```

O navegador só conversa com o Next. As rotas `/api` do Next leem o token do cookie e repassam a chamada para o FastAPI, que confere o token e as permissões em toda requisição.

### Banco de dados

```mermaid
erDiagram
    usuarios ||--o{ chamados : "abre (cliente_id)"
    usuarios |o--o{ chamados : "atende (tecnico_id)"
    chamados ||--|{ historico_status : "tem"
    usuarios ||--o{ historico_status : "registra"
    chamados ||--o{ mensagens : "tem"
    usuarios ||--o{ mensagens : "escreve (autor_id)"
    chamados ||--o{ leituras_conversa : "tem"
    usuarios ||--o{ leituras_conversa : "leu até"
    chamados ||--o{ visitas : "tem"
    mensagens ||--o| fotos : "tem"
    chamados ||--o{ ordens_servico : "tem"
    visitas ||--o| ordens_servico : "gera"
    usuarios ||--o{ ordens_servico : "preenche (tecnico_id)"
    ordens_servico ||--o{ fotos_ordem : "tem"

    usuarios {
        int id PK
        varchar nome
        varchar email UK
        varchar senha_hash
        varchar perfil "cliente, tecnico, admin"
        varchar telefone "só números"
        varchar endereco
        varchar plano
        bool ativo
        int versao_sessao "aumenta quando a senha muda"
        bool trocar_senha "entrou com senha provisória"
        datetime criado_em
    }
    chamados {
        int id PK
        varchar titulo
        text descricao
        varchar categoria "sem_internet, internet_lenta, configuracao, visita, outro"
        varchar prioridade "baixa, media, alta"
        varchar status "aberto, em_andamento, resolvido"
        int cliente_id FK
        int tecnico_id FK "vazio até alguém assumir"
        datetime prazo "até quando resolver"
        int nota "1 a 5, dada pelo cliente"
        varchar comentario_nota
        datetime criado_em
        datetime atualizado_em
    }
    historico_status {
        int id PK
        int chamado_id FK
        int usuario_id FK
        varchar status_anterior "vazio na abertura"
        varchar status_novo
        datetime criado_em
    }
    mensagens {
        int id PK
        int chamado_id FK
        int autor_id FK
        text texto
        datetime criado_em
    }
    leituras_conversa {
        int chamado_id PK,FK
        int usuario_id PK,FK
        int ultima_lida_id "o que vem depois é não lido"
    }
    fotos {
        int mensagem_id PK,FK
        int largura
        int altura
        mediumblob dados "JPEG já reduzido"
    }
    visitas {
        int id PK
        int chamado_id FK
        date data
        varchar periodo "manha, tarde"
        varchar situacao "proposta, confirmada, recusada, cancelada, realizada"
        varchar endereco "o cliente informa ao confirmar"
        datetime criado_em
        datetime atualizado_em
    }
    ordens_servico {
        int id PK
        int chamado_id FK
        int visita_id FK,UK
        int tecnico_id FK
        text servico
        text material
        bool resolvido "falso se ainda falta algo"
        varchar assinado_por
        blob assinatura "PNG"
        datetime criado_em
    }
    fotos_ordem {
        int id PK
        int ordem_id FK
        int largura
        int altura
        mediumblob dados "JPEG já reduzido"
    }
    respostas_prontas {
        int id PK
        varchar titulo
        text texto
        datetime criado_em
    }
```

### Pastas

```
app/
  core/        configuração, segurança (hash e JWT), permissões, erros
  db/          conexão com o banco
  models/      tabelas (SQLAlchemy)
  schemas/     formato da entrada e da saída (Pydantic)
  services/    regras de negócio
  routers/     endpoints
  seed.py      dados de demonstração
  criar_admin.py  primeiro administrador, em produção
docker/        início da API e backup do banco
migrations/    histórico do banco (Alembic)
tests/         testes da API
frontend/      site em Next.js (tem README próprio)
```

## Principais endpoints

| Método e rota | O que faz | Quem pode |
| --- | --- | --- |
| `POST /auth/registrar` | Cria uma conta de cliente | público |
| `POST /auth/login` | Devolve o token JWT | público |
| `GET /auth/me` | Dados de quem está logado | logado |
| `PATCH /auth/me` | Muda o próprio nome, telefone e endereço | logado |
| `POST /auth/senha` | Troca a própria senha | logado |
| `POST /chamados` | Abre um chamado | cliente |
| `GET /chamados` | Lista com filtros, busca, ordenação e paginação | logado |
| `GET /chamados/{id}` | Detalhe com histórico | logado |
| `POST /chamados/{id}/assumir` | Vira responsável pelo chamado | técnico, admin |
| `PATCH /chamados/{id}/status` | Muda o status | técnico, admin |
| `GET /chamados/{id}/mensagens?depois_de=` | Mensagens da conversa, ou só as novas | quem vê o chamado |
| `POST /chamados/{id}/mensagens` | Envia uma mensagem | cliente dono, técnico responsável |
| `POST /chamados/{id}/fotos` | Envia uma foto, com ou sem texto | cliente dono, técnico responsável |
| `GET /chamados/{id}/mensagens/{id}/foto` | A imagem | quem vê o chamado |
| `POST /chamados/{id}/mensagens/lidas` | Marca a conversa como lida | quem vê o chamado |
| `POST /chamados/{id}/visita` | Propõe uma visita (ou muda a data) | técnico responsável |
| `POST /chamados/{id}/visita/confirmar` | Confirma e informa o endereço | cliente dono |
| `POST /chamados/{id}/visita/recusar` | Pede outra data | cliente dono |
| `DELETE /chamados/{id}/visita` | Cancela a visita | técnico responsável |
| `POST /chamados/{id}/ordens` | Registra a ordem de serviço, com assinatura e fotos | técnico responsável |
| `GET /chamados/{id}/ordens/{id}` | A ordem de serviço | quem vê o chamado |
| `POST /chamados/{id}/avaliacao` | Dá uma nota de 1 a 5 | cliente dono |
| `POST /chamados/{id}/reabrir` | Avisa que o problema voltou | cliente dono |
| `GET /respostas` | Respostas prontas | técnico, admin |
| `POST /respostas`, `PUT` e `DELETE /respostas/{id}` | Cria, muda e exclui | admin |
| `GET /usuarios` | Lista usuários | admin |
| `POST /usuarios` | Cria usuário de qualquer perfil | admin |
| `PATCH /usuarios/{id}` | Edita, ativa ou desativa | admin |
| `POST /usuarios/{id}/senha` | Gera uma senha provisória | admin |
| `GET /indicadores` | Números do painel | admin |

Exemplo de filtro: `GET /chamados?status=aberto&prioridade=alta&busca=roteador&ordenar=urgencia&pagina=1`

Os erros seguem sempre o formato `{"detail": "mensagem"}`:

| Código | Quando |
| --- | --- |
| 401 | sem login, token inválido ou vencido |
| 403 | logado, mas sem permissão |
| 404 | não existe (ou é de outro cliente) |
| 409 | conflito: email repetido, transição de status inválida |
| 413 | arquivo grande demais |
| 422 | dados inválidos, com a lista de campos em `erros` |
| 429 | tentativas demais; `Retry-After` diz quantos segundos esperar |

## Testes

```powershell
pytest                  # testes da API, em um banco SQLite na memória
ruff check .            # qualidade do código
ruff format --check .   # formatação
```

No front, dentro de `frontend/`:

```powershell
npm run lint
npm run test:telas      # gera o site e usa um Chrome de verdade para testar as telas
```

Os testes de tela sobem uma API e um site só para eles, com banco temporário. Um cliente, um técnico e um admin usam o sistema em janelas separadas: abrem chamado, conversam, mandam foto, combinam visita, assinam a ordem de serviço, dão nota e recuperam a senha. Também abrem todas as telas em oito tamanhos, do celular pequeno ao monitor grande, e conferem se tudo cabe e se os botões têm tamanho para o dedo.

Os testes da API cobrem login, senhas, permissões de cada perfil, criação e busca de chamados, transições de status, conversa, fotos, visitas, ordens de serviço, prazos, avaliação, limites e indicadores. Eles nunca usam o banco do `.env`. O GitHub Actions está configurado para rodar tudo a cada push, com os testes da API num MySQL de verdade.

## Decisões técnicas

- **Permissão conferida no back-end.** O site esconde botões e redireciona páginas só por conforto. Quem chamar a API direto recebe 401 ou 403.
- **Token em cookie `httpOnly`, não em `localStorage`.** O JavaScript da página não consegue ler o cookie, o que reduz o estrago de um ataque XSS. Contra CSRF, o cookie é `SameSite=Lax` e a rota que repassa as chamadas confere a origem.
- **Usuário buscado no banco a cada requisição.** Custa uma consulta, mas desativar alguém corta o acesso na hora, sem esperar o token vencer.
- **404 para chamado de outro cliente.** Responder 403 confirmaria que aquele número existe.
- **Senhas com Argon2.** É um algoritmo lento de propósito. O login responde igual para email inexistente e senha errada, para não revelar quem tem conta.
- **Mudar a senha sai de todos os aparelhos.** Cada token leva a versão da sessão do usuário. Ao mudar a senha, a versão aumenta e os logins antigos param de valer, sem precisar de uma tabela de tokens.
- **Cinco senhas erradas em 15 minutos bloqueiam as próximas.** Nem a senha certa passa durante o bloqueio, senão ele confirmaria um chute. Vale igual para email sem conta. Quem esqueceu a senha não precisa esperar: a senha provisória gerada pelo admin libera a entrada.
- **Uma mudança por vez em cada chamado.** Se dois técnicos clicam em "Assumir" no mesmo instante, `SELECT ... FOR UPDATE` faz o segundo esperar, ver que já tem responsável e receber o aviso. Os testes disparam os cliques em paralelo no MySQL.
- **Regras nos `services`, fora dos endpoints.** Os routers só recebem e respondem. As transições de status ficam numa tabela única, fácil de ler e de testar.
- **Histórico em tabela própria.** Além de mostrar quem fez o quê, é dele que sai o tempo médio de resolução.
- **Alembic em vez de `create_all`.** Cada mudança no banco vira um arquivo versionado, que pode ser aplicado e desfeito.
- **Indicadores com `GROUP BY`.** As contagens são feitas pelo MySQL, em poucas consultas, e não trazendo todos os chamados para o Python.
- **Conversa por consulta periódica, sem WebSocket.** Com a conversa aberta, o site pede só as mensagens novas a cada 4 segundos. É simples e passa pelo mesmo caminho seguro das outras chamadas. Com muita gente conversando ao mesmo tempo, o próximo passo seria WebSocket.
- **Foto regravada antes de guardar.** A API abre a imagem, reduz e grava outra em JPEG. O que não é imagem não passa, e a localização (GPS) que o celular esconde na foto é descartada. Ela só abre para quem pode ver o chamado.
- **Foto no banco, e não em uma pasta.** Depois de reduzida ela tem poucas centenas de KB, é gravada na mesma transação da mensagem e entra no mesmo backup. Com muito volume, o próximo passo seria um serviço de arquivos, como o S3.
- **Backup que confere a si mesmo.** Uma cópia só vale se terminar com a última linha que o `mysqldump` escreve. E em vez de esperar 24 horas, o serviço olha a data da última cópia: funciona mesmo se o computador passar a noite desligado.
- **Visita em tabela própria, sem criar um novo status.** O chamado continua "em atendimento" enquanto a visita vai de proposta a confirmada. Remarcar cria outra linha, então o histórico das datas não se perde.
- **Prazo gravado no chamado, e não calculado na hora.** Assim o banco consegue ordenar e filtrar por ele com um índice, e mudar a configuração não altera o que já foi combinado.
- **PDF pela impressão do navegador.** A folha tem um estilo próprio para o papel, e todo celular e computador já sabe salvar em PDF. Gerar o arquivo no servidor pediria mais uma biblioteca para o mesmo resultado.

## Limitações e próximos passos

- Sair apaga o cookie, mas o token em si vale até vencer (8 horas) ou até a senha mudar. Uma lista de tokens revogados resolveria.
- O sistema não envia mensagens para fora do site: avisos aparecem com ele aberto, e quem esquece a senha pede uma provisória ao administrador.
- O prazo conta horas corridas, sem descontar noites, fins de semana e feriados.
- A assinatura na tela serve como comprovante da visita, mas não é uma assinatura digital com certificado.
- O limite de tentativas é por email. Contra quem testa uma senha comum em milhares de contas, o lugar certo é o servidor na frente do site (Nginx, Cloudflare), que enxerga o IP.
