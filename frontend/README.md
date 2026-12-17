# Front-end · Central de Chamados

Interface em Next.js para a API de chamados (`../main.py`, FastAPI).

## Como rodar

São dois servidores, cada um em um terminal.

**1. API (na raiz do projeto)**

```powershell
.\venv\Scripts\activate
uvicorn main:app --reload
```

**2. Front-end (nesta pasta)**

```powershell
cd frontend
npm install   # só na primeira vez
npm run dev
```

Abra http://localhost:3000.

O navegador chama `/api/...` e o Next repassa para `http://127.0.0.1:8000` (veja `rewrites` em `next.config.ts`), então não é preciso liberar CORS no FastAPI. Para usar outra porta, crie `frontend/.env.local` com `API_URL=http://127.0.0.1:PORTA`.

## Perfis

A API ainda não tem login. Na tela inicial você escolhe o perfil (ou aperta 1, 2 ou 3), que fica salvo no navegador. Para trocar depois, clique no seu nome no topo do menu lateral.

| Perfil | Telas | Pode fazer |
| --- | --- | --- |
| Cliente | `/cliente` | Abrir chamado e acompanhar os que abriu |
| Técnico | `/tecnico` | Atender a fila e mudar status |
| Administrador | `/admin`, `/admin/chamados`, `/tecnico` | Indicadores, relatório, exportar CSV, atender a fila |

Todos veem o detalhe em `/chamados/[id]` (o cliente, só dos próprios chamados).

Como a API não registra quem abriu cada chamado, a lista "Meus chamados" usa os chamados abertos neste navegador. Quando a autenticação existir no back-end, a troca fica concentrada em `src/lib/perfil.ts`.

## Atalhos de teclado

| Tecla | O que faz |
| --- | --- |
| `Ctrl K` | Busca rápida: digite o número (ex.: `12`) ou parte do título |
| `N` | Novo chamado (cliente) |
| `Ctrl Enter` | Envia o novo chamado |
| `1` `2` `3` | Com o menu de status aberto, escolhe o status |
| `Esc` | Fecha janelas e menus |

Mudar status não pede confirmação: a mudança é imediata e o aviso no rodapé tem **Desfazer**.

## Estrutura

```
src/
  app/
    page.tsx              tela "Entrar como"
    (painel)/             telas internas, com menu lateral
      cliente/            meus chamados
      tecnico/            fila agrupada por status
      admin/              visão geral e tabela de todos os chamados
      chamados/[id]/      detalhe do chamado
  components/
    app-shell.tsx         menu lateral, seletor de perfil, atalhos globais
    paleta.tsx            busca rápida (Ctrl K)
    novo-chamado.tsx      janela de novo chamado
    menu-status.tsx       menu para trocar status + botão de próximo passo
    icones.tsx            ícones de status e prioridade
    ui.tsx                botões, barra da página, estados vazios
  lib/
    api.ts                tipos e chamadas à API (espelham os modelos Pydantic)
    chamados.tsx          lista compartilhada, atualizada a cada 15 s
    format.ts             textos, cores e datas
    perfil.ts             perfil ativo e "meus chamados"
```

## Modo claro e escuro

O botão de sol/lua (no fim do menu lateral, na tela de entrada ou em `Ctrl K`) alterna o tema. A escolha fica salva no navegador; sem escolha, o sistema segue o tema do computador.

As cores ficam em `src/app/globals.css`: `:root` é o modo claro e `.dark` o escuro. A cor principal é o azul `--destaque` (`#7170ff`). Para mudar uma cor, troque o valor nos dois blocos.
