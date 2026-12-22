import type { Chamado, StatusChamado, Usuario } from "./api";
import { primeiroNome } from "./perfil";

// Espelho das regras do back-end (app/services/chamados.py), só para a interface
// mostrar os botões certos. Quem decide de verdade é a API: se alguém burlar a
// tela, ela responde 403 ou 409.

export type Acao =
  | { tipo: "assumir"; rotulo: string }
  | { tipo: "status"; status: StatusChamado; rotulo: string };

const TRANSICOES: Record<StatusChamado, { para: StatusChamado; perfis: Usuario["perfil"][] }> = {
  aberto: { para: "em_andamento", perfis: ["tecnico", "admin"] },
  em_andamento: { para: "resolvido", perfis: ["tecnico", "admin"] },
  resolvido: { para: "aberto", perfis: ["admin"] },
};

/** O chamado já está com outro técnico (e quem está vendo não é administrador). */
function deOutroTecnico(chamado: Chamado, usuario: Usuario) {
  return usuario.perfil === "tecnico" && chamado.tecnico !== null && chamado.tecnico.id !== usuario.id;
}

/** O próximo passo do atendimento, para o botão principal. null = nada a fazer agora. */
export function proximaAcao(chamado: Chamado, usuario: Usuario | null | undefined): Acao | null {
  if (!usuario || usuario.perfil === "cliente" || deOutroTecnico(chamado, usuario)) return null;
  if (chamado.status === "aberto" && !chamado.tecnico) return { tipo: "assumir", rotulo: "Assumir chamado" };

  const { para, perfis } = TRANSICOES[chamado.status];
  if (!perfis.includes(usuario.perfil)) return null;
  const rotulo = {
    em_andamento: "Iniciar atendimento",
    resolvido: "Marcar como resolvido",
    aberto: "Reabrir chamado",
  }[para];
  return { tipo: "status", status: para, rotulo };
}

/** Admin pode tirar o chamado de um técnico e assumir ele mesmo. */
export function podeRedistribuir(chamado: Chamado, usuario: Usuario | null | undefined) {
  return (
    usuario?.perfil === "admin" &&
    chamado.status !== "resolvido" &&
    chamado.tecnico !== null &&
    chamado.tecnico.id !== usuario.id
  );
}

/** Em que pé está o chamado e quem age agora, escrito para quem está olhando. */
export function situacao(chamado: Chamado, usuario: Usuario | null | undefined): { titulo: string; detalhe: string } {
  const tecnico = chamado.tecnico;
  const meu = tecnico !== null && tecnico.id === usuario?.id;

  if (usuario?.perfil === "cliente") {
    if (chamado.status === "aberto") {
      return {
        titulo: "Seu chamado está na fila",
        detalhe: "O próximo passo é de um técnico, que vai assumir o atendimento.",
      };
    }
    if (chamado.status === "em_andamento") {
      return {
        titulo: tecnico ? `${primeiroNome(tecnico.nome)} está cuidando do seu chamado` : "Seu chamado está em atendimento",
        detalhe: "Você acompanha cada etapa por aqui.",
      };
    }
    return { titulo: "Chamado resolvido", detalhe: "Se o problema voltar, abra um novo chamado." };
  }

  if (chamado.status === "resolvido") {
    return {
      titulo: "Atendimento concluído",
      detalhe:
        usuario?.perfil === "admin"
          ? "Se o problema voltou, você pode reabrir."
          : "Só um administrador pode reabrir este chamado.",
    };
  }
  if (!tecnico) {
    return { titulo: "Ninguém assumiu ainda", detalhe: "Ao assumir, o chamado passa a ser seu e entra em atendimento." };
  }
  if (meu) {
    return chamado.status === "aberto"
      ? { titulo: "O chamado voltou para você", detalhe: "Inicie o atendimento quando começar a trabalhar nele." }
      : { titulo: "Você está atendendo", detalhe: "Quando o problema do cliente acabar, marque como resolvido." };
  }
  return {
    titulo: `Está com ${tecnico.nome}`,
    detalhe:
      usuario?.perfil === "admin"
        ? "Você pode agir por essa pessoa ou passar o chamado para você."
        : "Só essa pessoa ou um administrador pode mudar este chamado.",
  };
}
