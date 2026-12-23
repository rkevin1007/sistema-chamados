// Tipos e chamadas da API. Os tipos espelham os schemas Pydantic do back-end (app/schemas).
// O navegador chama /api/...; as rotas do Next (src/app/api) colocam o token e repassam para o FastAPI.

export type Prioridade = "baixa" | "media" | "alta";
export type StatusChamado = "aberto" | "em_andamento" | "resolvido";
export type Perfil = "cliente" | "tecnico" | "admin";
export type Categoria = "sem_internet" | "internet_lenta" | "configuracao" | "visita" | "outro";
export type Periodo = "manha" | "tarde";
export type SituacaoVisita = "proposta" | "confirmada" | "recusada" | "cancelada" | "realizada";
export type Ordenacao = "recentes" | "antigos" | "urgencia";

export interface UsuarioResumo {
  id: number;
  nome: string;
  perfil: Perfil;
}

/** O dono do chamado com os dados de contato. Vem só ao abrir o chamado. */
export interface ClienteDoChamado extends UsuarioResumo {
  /** Só números, com DDD. Use formatarTelefone() para mostrar. */
  telefone: string | null;
  endereco: string | null;
  plano: string | null;
}

/** O que cada pessoa muda na própria conta. */
export type MeusDados = { nome: string; telefone: string; endereco: string };

export interface Usuario extends ClienteDoChamado {
  email: string;
  ativo: boolean;
  /** Entrou com uma senha provisória e precisa criar a própria. */
  trocar_senha: boolean;
  criado_em: string;
}

export interface ChamadoCriar {
  titulo: string;
  descricao: string;
  categoria: Categoria;
  prioridade: Prioridade;
}

export interface Visita {
  id: number;
  data: string; // dia do calendário, ex.: 2027-01-15
  periodo: Periodo;
  situacao: SituacaoVisita;
  /** O cliente informa ao confirmar. */
  endereco: string | null;
}

export interface Chamado extends ChamadoCriar {
  id: number;
  status: StatusChamado;
  cliente: UsuarioResumo;
  tecnico: UsuarioResumo | null;
  /** Mensagens da conversa que quem está logado ainda não leu. */
  nao_lidas: number;
  /** Prévia da conversa (texto encurtado). null = ninguém escreveu ainda. */
  ultima_mensagem: Mensagem | null;
  /** A visita proposta, confirmada ou já feita. */
  visita: Visita | null;
  /** Até quando deve estar resolvido. */
  prazo: string;
  /** Avaliação do cliente, de 1 a 5. null = ainda não avaliou. */
  nota: number | null;
  criado_em: string; // ISO com fuso, ex.: 2026-12-18T13:00:00Z
  atualizado_em: string;
}

export interface Mensagem {
  id: number;
  /** Pode vir vazio quando há foto. */
  texto: string;
  /** Tamanho da foto, quando há uma. A imagem está em enderecoFoto(). */
  foto: { largura: number; altura: number } | null;
  autor: UsuarioResumo;
  criado_em: string;
}

export interface Historico {
  id: number;
  status_anterior: StatusChamado | null;
  status_novo: StatusChamado;
  usuario: UsuarioResumo;
  criado_em: string;
}

export interface OrdemResumo {
  id: number;
  /** false = a visita foi feita, mas ainda falta algo. */
  resolvido: boolean;
  criado_em: string;
}

/** Ordem de serviço: o que o técnico fez na visita, com a assinatura do cliente. */
export interface Ordem extends OrdemResumo {
  chamado_id: number;
  titulo: string;
  cliente: ClienteDoChamado;
  tecnico: UsuarioResumo;
  visita: Visita;
  servico: string;
  material: string;
  assinado_por: string;
  fotos: { id: number; largura: number; altura: number }[];
}

export type OrdemCriar = Pick<Ordem, "servico" | "material" | "resolvido" | "assinado_por"> & {
  assinatura: Blob;
  fotos: Blob[];
};

export interface ChamadoDetalhe extends Chamado {
  cliente: ClienteDoChamado;
  ordens: OrdemResumo[];
  comentario_nota: string | null;
  /** Até quando o cliente pode reabrir. null = não está resolvido. */
  reabrir_ate: string | null;
  historico: Historico[];
}

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  tamanho: number;
  paginas: number;
}

export interface Indicadores {
  total: number;
  por_status: Record<StatusChamado, number>;
  por_prioridade: Record<Prioridade, number>;
  matriz: Record<Prioridade, Record<StatusChamado, number>>;
  taxa_resolucao: number;
  alta_prioridade_aguardando: number;
  sem_tecnico: number;
  tempo_medio_resolucao_horas: number | null;
  /** Em aberto e fora do prazo. */
  vencidos: number;
  /** Porcentagem dos resolvidos. null = nenhum ainda. */
  resolvidos_no_prazo: number | null;
  /** De 1 a 5. null = nenhuma avaliação ainda. */
  nota_media: number | null;
  avaliacoes: number;
  tecnicos: { id: number; nome: string; em_andamento: number; resolvidos: number; nota_media: number | null }[];
}

/** Texto que a equipe usa sempre. {cliente} e {tecnico} viram o primeiro nome de cada um. */
export interface RespostaPronta {
  id: number;
  titulo: string;
  texto: string;
}

export interface StatusApi {
  status: string;
  versao: string;
}

export type FiltrosChamados = {
  status?: StatusChamado;
  prioridade?: Prioridade;
  busca?: string;
  meus?: boolean;
  vencidos?: boolean;
  ordenar?: Ordenacao;
  pagina?: number;
  tamanho?: number;
};

export type FiltrosUsuarios = {
  perfil?: Perfil;
  ativo?: boolean;
  busca?: string;
  pagina?: number;
  tamanho?: number;
};

export type TipoErro =
  | "offline"
  | "nao_autenticado"
  | "sem_permissao"
  | "nao_encontrado"
  | "conflito"
  | "validacao"
  | "desconhecido";

const TIPO_POR_STATUS: Record<number, TipoErro> = {
  401: "nao_autenticado",
  403: "sem_permissao",
  404: "nao_encontrado",
  409: "conflito",
  422: "validacao",
  503: "offline",
};

export class ApiError extends Error {
  constructor(
    public tipo: TipoErro,
    message: string,
    public status = 0,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const MENSAGEM_OFFLINE = "O sistema está fora do ar no momento. Tente de novo em alguns instantes.";

function montarQuery(filtros: Record<string, string | number | boolean | undefined>) {
  const params = new URLSearchParams();
  for (const [chave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== "") params.set(chave, String(valor));
  }
  const texto = params.toString();
  return texto ? `?${texto}` : "";
}

async function requisicao<T>(caminho: string, init?: RequestInit): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`/api${caminho}`, {
      ...init,
      // Com arquivo (FormData), o próprio navegador define o tipo.
      headers: init?.body instanceof FormData ? undefined : { "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError("offline", MENSAGEM_OFFLINE);
  }

  if (resposta.status === 204) return undefined as T; // deu certo, sem nada para devolver
  if (resposta.ok) return (await resposta.json()) as T;

  const corpo = await resposta.json().catch(() => null);
  const tipo = TIPO_POR_STATUS[resposta.status] ?? "desconhecido";

  // Sessão vencida ou usuário desativado: volta para o login lembrando onde estava.
  if (tipo === "nao_autenticado" && !caminho.startsWith("/auth/")) {
    const login = new URL("/", window.location.origin);
    login.searchParams.set("proximo", window.location.pathname);
    window.location.replace(login.href);
  }

  let mensagem: string = typeof corpo?.detail === "string" ? corpo.detail : "";
  if (tipo === "validacao" && Array.isArray(corpo?.erros) && corpo.erros.length) {
    mensagem = corpo.erros.map((e: { mensagem: string }) => e.mensagem).join("; ");
  }
  if (tipo === "offline" || (resposta.status >= 500 && !corpo)) {
    throw new ApiError("offline", MENSAGEM_OFFLINE, resposta.status);
  }
  throw new ApiError(tipo, mensagem || `Erro inesperado (${resposta.status})`, resposta.status);
}

const json = (metodo: string, dados?: unknown): RequestInit => ({
  method: metodo,
  body: dados === undefined ? undefined : JSON.stringify(dados),
});

export const api = {
  status: () => requisicao<StatusApi>("/status"),

  // Sessão (rotas do Next que guardam o token no cookie httpOnly)
  login: (email: string, senha: string) =>
    requisicao<{ usuario: Usuario }>("/auth/login", json("POST", { email, senha })),
  registrar: (dados: MeusDados & { email: string; senha: string }) =>
    requisicao<{ usuario: Usuario }>("/auth/registrar", json("POST", dados)),
  sair: () => requisicao<{ ok: boolean }>("/auth/logout", json("POST")),
  eu: () => requisicao<Usuario>("/auth/me"),
  atualizarMeusDados: (dados: Partial<MeusDados>) => requisicao<Usuario>("/auth/me", json("PATCH", dados)),
  trocarSenha: (senha_atual: string, nova_senha: string) =>
    requisicao<{ usuario: Usuario }>("/auth/senha", json("POST", { senha_atual, nova_senha })),

  // Chamados
  listarChamados: (filtros: FiltrosChamados = {}) =>
    requisicao<Pagina<Chamado>>(`/chamados${montarQuery(filtros)}`),
  buscarChamado: (id: number) => requisicao<ChamadoDetalhe>(`/chamados/${id}`),
  abrirChamado: (dados: ChamadoCriar) => requisicao<ChamadoDetalhe>("/chamados", json("POST", dados)),
  assumir: (id: number) => requisicao<ChamadoDetalhe>(`/chamados/${id}/assumir`, json("POST")),
  atualizarStatus: (id: number, status: StatusChamado) =>
    requisicao<ChamadoDetalhe>(`/chamados/${id}/status`, json("PATCH", { status })),

  // Conversa do chamado
  listarMensagens: (id: number, depoisDe = 0) =>
    requisicao<Mensagem[]>(`/chamados/${id}/mensagens${montarQuery({ depois_de: depoisDe })}`),
  enviarMensagem: (id: number, texto: string) =>
    requisicao<Mensagem>(`/chamados/${id}/mensagens`, json("POST", { texto })),
  enviarFoto: (id: number, foto: File, texto: string) => {
    const dados = new FormData();
    dados.set("foto", foto);
    dados.set("texto", texto);
    return requisicao<Mensagem>(`/chamados/${id}/fotos`, { method: "POST", body: dados });
  },
  enderecoFoto: (id: number, mensagemId: number) => `/api/chamados/${id}/mensagens/${mensagemId}/foto`,
  marcarLidas: (id: number, ultimaId: number) =>
    requisicao<{ nao_lidas: number }>(`/chamados/${id}/mensagens/lidas`, json("POST", { ultima_id: ultimaId })),

  // Visita: o técnico propõe, o cliente confirma ou pede outra data
  proporVisita: (id: number, data: string, periodo: Periodo) =>
    requisicao<ChamadoDetalhe>(`/chamados/${id}/visita`, json("POST", { data, periodo })),
  confirmarVisita: (id: number, endereco: string) =>
    requisicao<ChamadoDetalhe>(`/chamados/${id}/visita/confirmar`, json("POST", { endereco })),
  recusarVisita: (id: number, motivo: string) =>
    requisicao<ChamadoDetalhe>(`/chamados/${id}/visita/recusar`, json("POST", { motivo })),
  cancelarVisita: (id: number) => requisicao<ChamadoDetalhe>(`/chamados/${id}/visita`, json("DELETE")),

  // Depois de resolvido (só o cliente dono)
  reabrir: (id: number, motivo: string) =>
    requisicao<ChamadoDetalhe>(`/chamados/${id}/reabrir`, { method: "POST", body: JSON.stringify({ motivo }) }),
  avaliar: (id: number, nota: number, comentario: string) =>
    requisicao<ChamadoDetalhe>(`/chamados/${id}/avaliacao`, { method: "POST", body: JSON.stringify({ nota, comentario }) }),

  // Ordem de serviço da visita
  registrarOrdem: (id: number, { assinatura, fotos, resolvido, ...textos }: OrdemCriar) => {
    const dados = new FormData();
    for (const [campo, valor] of Object.entries(textos)) dados.set(campo, valor);
    dados.set("resolvido", String(resolvido));
    dados.set("assinatura", assinatura, "assinatura.png");
    for (const foto of fotos) dados.append("fotos", foto, "foto.jpg");
    return requisicao<Ordem>(`/chamados/${id}/ordens`, { method: "POST", body: dados });
  },
  buscarOrdem: (id: number, ordemId: number) => requisicao<Ordem>(`/chamados/${id}/ordens/${ordemId}`),
  enderecoAssinatura: (o: Ordem) => `/api/chamados/${o.chamado_id}/ordens/${o.id}/assinatura`,
  enderecoFotoOrdem: (o: Ordem, fotoId: number) => `/api/chamados/${o.chamado_id}/ordens/${o.id}/fotos/${fotoId}`,

  // Respostas prontas: a equipe lê, o administrador muda
  listarRespostas: () => requisicao<RespostaPronta[]>("/respostas"),
  salvarResposta: ({ id, ...dados }: Omit<RespostaPronta, "id"> & { id?: number }) =>
    requisicao<RespostaPronta>(id ? `/respostas/${id}` : "/respostas", { method: id ? "PUT" : "POST", body: JSON.stringify(dados) }),
  excluirResposta: (id: number) => requisicao<void>(`/respostas/${id}`, { method: "DELETE" }),

  // Administração
  indicadores: () => requisicao<Indicadores>("/indicadores"),
  listarUsuarios: (filtros: FiltrosUsuarios = {}) =>
    requisicao<Pagina<Usuario>>(`/usuarios${montarQuery(filtros)}`),
  criarUsuario: (dados: { nome: string; email: string; senha: string; perfil: Perfil }) =>
    requisicao<Usuario>("/usuarios", json("POST", dados)),
  atualizarUsuario: (id: number, dados: Partial<MeusDados & { plano: string; perfil: Perfil; ativo: boolean }>) =>
    requisicao<Usuario>(`/usuarios/${id}`, json("PATCH", dados)),
  /** Gera uma senha provisória. É a única vez que ela aparece. */
  gerarSenha: (id: number) => requisicao<{ senha: string }>(`/usuarios/${id}/senha`, json("POST")),
};
