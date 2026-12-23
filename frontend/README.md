# Front-end · Central de Chamados

Site em Next.js 16 (App Router), React 19, TypeScript e Tailwind 4. Para subir o projeto inteiro, veja o [README principal](../README.md).

## Rodar em desenvolvimento

Com a API no ar em `http://127.0.0.1:8000`:

```powershell
npm install
npm run dev
```

Se a API estiver em outro endereço, crie `frontend/.env.local` com `API_URL=http://127.0.0.1:PORTA`.

## Como o login funciona aqui

1. O formulário chama `/api/auth/login`, que é uma rota do próprio Next.
2. A rota faz o login no FastAPI e guarda o token num cookie `httpOnly`. O navegador recebe só os dados do usuário.
3. As outras chamadas passam por `src/app/api/[...caminho]/route.ts`, que lê o cookie e repassa para a API com o cabeçalho `Authorization`.
4. `src/proxy.ts` redireciona quem não está logado ou abre a área de outro perfil. É só conforto: a permissão de verdade é conferida na API.

## Telas

| Caminho | Quem usa |
| --- | --- |
| `/` e `/cadastro` | quem ainda não entrou |
| `/cliente` (em aberto), `/cliente/resolvidos` e `/cliente/novo` | cliente |
| `/tecnico` (aguardando), `/tecnico/atendimentos`, `/tecnico/visitas`, `/tecnico/equipe` e `/tecnico/resolvidos` | técnico e administrador |
| `/chamados/[id]` | todos (o cliente, só os próprios) |
| `/chamados/[id]/ordem` (preencher a ordem de serviço) | técnico responsável, no dia da visita |
| `/chamados/[id]/ordem/[ordem]` (ver e imprimir) | todos (o cliente, só as próprias) |
| `/conta` (cadastro e senha) | todos |
| `/admin`, `/admin/chamados`, `/admin/usuarios`, `/admin/respostas` | administrador |

## Atalhos de teclado

| Tecla | O que faz |
| --- | --- |
| `Ctrl K` | Busca rápida por número ou título |
| `N` | Abre a página de novo chamado (cliente) |
| `Ctrl Enter` | Envia o novo chamado |
| `Enter` | Envia a mensagem na conversa (`Shift Enter` pula linha) |
| `Esc` | Fecha janelas |

## Estrutura

```
src/
  proxy.ts           redirecionamento por perfil
  app/
    api/             rotas que falam com o FastAPI
    cadastro/        criar conta
    (painel)/        telas internas, com menu lateral
  components/        peças da interface
  lib/
    api.ts           tipos e chamadas
    sessao.tsx       usuário logado
    chamados.tsx     lista compartilhada, atualizada a cada 15 s
    etapas.ts        em que etapa (e em que tela) cada chamado está, para a equipe e para o cliente
    visita.ts        datas e situação da visita
    prazo.ts         quanto falta e o que já venceu
    imagens.ts       reduz as fotos antes de enviar
    regras.ts        quais botões cada perfil vê
    servidor/        código que só roda no servidor (cookie e endereço da API)
```

As cores ficam em `src/app/globals.css`: `:root` é o tema claro e `.dark`, o escuro. Na impressão, valem sempre as do claro.
