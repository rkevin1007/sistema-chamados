import type { Chamado, StatusChamado, Usuario } from "./api";
import { primeiroNome } from "./perfil";
import { jaChegou, temVisitaMarcada, visitaAtiva } from "./visita";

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

/** No dia da visita confirmada (ou depois), o técnico responsável registra o que fez. */
export function podePreencherOrdem(chamado: Chamado, usuario: Usuario | null | undefined) {
  const visita = visitaAtiva(chamado);
  return visita?.situacao === "confirmada" && jaChegou(visita) && chamado.tecnico?.id === usuario?.id;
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
    if (chamado.status === "aberto" && tecnico) {
      return {
        titulo: "Seu chamado foi reaberto",
        detalhe: `${primeiroNome(tecnico.nome)} vai retomar o atendimento, e a conversa volta por aqui.`,
      };
    }
    if (chamado.status === "aberto") {
      return {
        titulo: "Seu chamado está na fila",
        detalhe: "Quando um técnico assumir, vocês conversam por aqui.",
      };
    }
    if (chamado.status === "em_andamento") {
      if (temVisitaMarcada(chamado)) {
        return { titulo: "Sua visita está marcada", detalhe: "Até lá, vocês podem continuar conversando por aqui." };
      }
      if (visitaAtiva(chamado)) {
        return { titulo: "Você precisa responder", detalhe: "Confirme a visita ou diga qual dia fica melhor." };
      }
      return {
        titulo: tecnico ? `${primeiroNome(tecnico.nome)} está cuidando do seu chamado` : "Seu chamado está em atendimento",
        detalhe: "Responda às perguntas na conversa. Muita coisa se resolve por ali.",
      };
    }
    return { titulo: "Chamado resolvido", detalhe: "A conversa fica guardada aqui para consulta." };
  }

  if (chamado.status === "resolvido") {
    return {
      titulo: "Atendimento concluído",
      detalhe:
        usuario?.perfil === "admin"
          ? "Se o problema voltou, você pode reabrir."
          : "Se o problema voltar, o cliente pode reabrir por alguns dias. O chamado volta para o mesmo técnico.",
    };
  }
  if (!tecnico) {
    return { titulo: "Ninguém assumiu ainda", detalhe: "Ao assumir, o chamado passa a ser seu e a conversa com o cliente abre." };
  }
  if (meu && temVisitaMarcada(chamado)) {
    return {
      titulo: "O cliente confirmou a visita",
      detalhe: podePreencherOrdem(chamado, usuario)
        ? "No local, preencha a ordem de serviço e peça a assinatura."
        : "No dia, você preenche a ordem de serviço por aqui.",
    };
  }
  if (meu) {
    return chamado.status === "aberto"
      ? { titulo: "O chamado voltou para você", detalhe: "Inicie o atendimento quando começar a trabalhar nele." }
      : { titulo: "Você está atendendo", detalhe: "Converse com o cliente e, quando o problema acabar, marque como resolvido." };
  }
  return {
    titulo: `Está com ${tecnico.nome}`,
    detalhe:
      usuario?.perfil === "admin"
        ? "Você pode agir por essa pessoa ou passar o chamado para você."
        : "Só essa pessoa ou um administrador pode mudar este chamado.",
  };
}

/**
 * A conversa do chamado, do ponto de vista de quem está olhando.
 * aviso = por que não dá para escrever (null quando dá). A API confere as mesmas regras.
 */
export function conversaDe(chamado: Chamado, usuario: Usuario | null | undefined) {
  const participa = usuario?.id === chamado.cliente.id || (!!chamado.tecnico && usuario?.id === chamado.tecnico.id);
  let aviso: string | null = null;
  if (chamado.status === "resolvido") {
    aviso = "Conversa encerrada: o chamado foi resolvido.";
  } else if (chamado.status === "aberto") {
    aviso = "A conversa volta quando o atendimento começar.";
  } else if (!participa) {
    aviso =
      usuario?.perfil === "admin"
        ? "Você está só acompanhando. Para responder, use “Passar para mim”."
        : "Você está só acompanhando. Quem responde é o técnico responsável.";
  }
  return { participa, aviso };
}

/** "1 mensagem nova", "3 mensagens novas" ou null quando não há nenhuma. */
export function avisoDeMensagens(quantidade: number) {
  if (quantidade === 0) return null;
  return quantidade === 1 ? "1 mensagem nova" : `${quantidade} mensagens novas`;
}
