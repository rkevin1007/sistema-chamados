from typing import Annotated, Literal

from fastapi import APIRouter, BackgroundTasks, File, Form, Query, Response, UploadFile, status

from app.core.deps import ClienteDep, EquipeDep, SessaoDep, UsuarioDep
from app.models import Chamado, Prioridade, StatusChamado
from app.schemas.chamado import AtualizarStatus, ChamadoCriar, ChamadoDetalhe, ChamadoResposta
from app.schemas.comum import Pagina
from app.schemas.mensagem import MarcarLidas, MensagemCriar, MensagemResposta, NaoLidas
from app.schemas.visita import VisitaConfirmar, VisitaPropor, VisitaRecusar
from app.services import avisos, emails, visitas
from app.services import chamados as servico
from app.services import mensagens as conversa

router = APIRouter(prefix="/chamados", tags=["Chamados"])


def _avisar_cliente(tarefas: BackgroundTasks, chamado: Chamado) -> Chamado:
    """O e-mail sai depois da resposta: quem clicou não espera por ele."""
    email = avisos.mudou_o_status(chamado)
    if email:
        tarefas.add_task(emails.enviar, email)
    return chamado


@router.post("", response_model=ChamadoDetalhe, status_code=status.HTTP_201_CREATED)
def abrir_chamado(dados: ChamadoCriar, sessao: SessaoDep, cliente: ClienteDep):
    """Só clientes abrem chamados. O dono é sempre quem está logado."""
    return servico.abrir_chamado(sessao, cliente, dados)


@router.get("", response_model=Pagina[ChamadoResposta])
def listar_chamados(
    sessao: SessaoDep,
    usuario: UsuarioDep,
    status: StatusChamado | None = None,
    prioridade: Prioridade | None = None,
    busca: Annotated[
        str | None, Query(max_length=100, description="Título, descrição ou número (ex.: CH-12)")
    ] = None,
    meus: Annotated[
        bool, Query(description="Técnico: só os chamados sob sua responsabilidade")
    ] = False,
    ordenar: Literal["recentes", "antigos", "urgencia"] = "recentes",
    pagina: Annotated[int, Query(ge=1)] = 1,
    tamanho: Annotated[int, Query(ge=1, le=100)] = 20,
):
    """Cliente recebe só os próprios chamados; técnico e admin recebem todos."""
    itens, total = servico.listar_chamados(
        sessao,
        usuario,
        status=status,
        prioridade=prioridade,
        busca=busca,
        meus=meus,
        ordenar=ordenar,
        pagina=pagina,
        tamanho=tamanho,
    )
    return Pagina.montar(itens, total, pagina, tamanho)


@router.get("/{chamado_id}", response_model=ChamadoDetalhe)
def buscar_chamado(chamado_id: int, sessao: SessaoDep, usuario: UsuarioDep):
    return servico.buscar_chamado(sessao, usuario, chamado_id)


@router.post("/{chamado_id}/assumir", response_model=ChamadoDetalhe)
def assumir_chamado(
    chamado_id: int, sessao: SessaoDep, usuario: EquipeDep, tarefas: BackgroundTasks
):
    """O técnico vira o responsável. Se o chamado estava aguardando, o atendimento começa."""
    return _avisar_cliente(tarefas, servico.assumir_chamado(sessao, usuario, chamado_id))


@router.patch("/{chamado_id}/status", response_model=ChamadoDetalhe)
def atualizar_status(
    chamado_id: int,
    dados: AtualizarStatus,
    sessao: SessaoDep,
    usuario: EquipeDep,
    tarefas: BackgroundTasks,
):
    """Aguardando → em atendimento → resolvido. Só o admin reabre (resolvido → aguardando)."""
    chamado = servico.atualizar_status(sessao, usuario, chamado_id, dados.status)
    return _avisar_cliente(tarefas, chamado)


@router.get("/{chamado_id}/mensagens", response_model=list[MensagemResposta])
def listar_mensagens(
    chamado_id: int,
    sessao: SessaoDep,
    usuario: UsuarioDep,
    depois_de: Annotated[
        int, Query(ge=0, description="Só as mensagens com id maior que este (as novas)")
    ] = 0,
):
    """A conversa do chamado, da mais antiga para a mais nova (até 200 por vez)."""
    return conversa.listar_mensagens(sessao, usuario, chamado_id, depois_de)


@router.post(
    "/{chamado_id}/mensagens",
    response_model=MensagemResposta,
    status_code=status.HTTP_201_CREATED,
)
def enviar_mensagem(chamado_id: int, dados: MensagemCriar, sessao: SessaoDep, usuario: UsuarioDep):
    """Só o cliente dono e o técnico responsável escrevem, e só durante o atendimento."""
    return conversa.enviar_mensagem(sessao, usuario, chamado_id, dados.texto)


@router.post(
    "/{chamado_id}/fotos", response_model=MensagemResposta, status_code=status.HTTP_201_CREATED
)
def enviar_foto(
    chamado_id: int,
    foto: Annotated[UploadFile, File(description="JPG, PNG ou WebP, até 12 MB")],
    sessao: SessaoDep,
    usuario: UsuarioDep,
    texto: Annotated[str, Form(max_length=2000)] = "",
):
    """Uma mensagem com foto. As regras de quem pode escrever são as mesmas do texto."""
    return conversa.enviar_foto(sessao, usuario, chamado_id, foto.file.read(), texto.strip())


@router.get(
    "/{chamado_id}/mensagens/{mensagem_id}/foto",
    response_class=Response,
    responses={200: {"content": {"image/jpeg": {}}}},
)
def ver_foto(chamado_id: int, mensagem_id: int, sessao: SessaoDep, usuario: UsuarioDep):
    """A imagem em si. Só quem pode ver o chamado recebe."""
    return Response(
        conversa.ler_foto(sessao, usuario, chamado_id, mensagem_id),
        media_type="image/jpeg",
        # private: só o navegador da pessoa guarda. A foto de uma mensagem nunca muda.
        headers={
            "Cache-Control": "private, max-age=86400, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/{chamado_id}/mensagens/lidas", response_model=NaoLidas)
def marcar_lidas(chamado_id: int, dados: MarcarLidas, sessao: SessaoDep, usuario: UsuarioDep):
    """O site chama ao mostrar a conversa, para zerar o aviso de mensagens novas."""
    return NaoLidas(nao_lidas=conversa.marcar_lidas(sessao, usuario, chamado_id, dados.ultima_id))


@router.post("/{chamado_id}/visita", response_model=ChamadoDetalhe)
def propor_visita(chamado_id: int, dados: VisitaPropor, sessao: SessaoDep, usuario: EquipeDep):
    """O técnico responsável sugere dia e período. Se já havia uma visita, esta fica no lugar."""
    return visitas.propor(sessao, usuario, chamado_id, dados.data, dados.periodo)


@router.post("/{chamado_id}/visita/confirmar", response_model=ChamadoDetalhe)
def confirmar_visita(
    chamado_id: int, dados: VisitaConfirmar, sessao: SessaoDep, cliente: ClienteDep
):
    """O cliente aceita a data e informa o endereço."""
    return visitas.confirmar(sessao, cliente, chamado_id, dados.endereco)


@router.post("/{chamado_id}/visita/recusar", response_model=ChamadoDetalhe)
def recusar_visita(chamado_id: int, dados: VisitaRecusar, sessao: SessaoDep, cliente: ClienteDep):
    """O cliente pede outra data, mesmo que já tenha confirmado."""
    return visitas.pedir_outra_data(sessao, cliente, chamado_id, dados.motivo)


@router.delete("/{chamado_id}/visita", response_model=ChamadoDetalhe)
def cancelar_visita(chamado_id: int, sessao: SessaoDep, usuario: EquipeDep):
    """O técnico responsável desmarca a visita."""
    return visitas.cancelar(sessao, usuario, chamado_id)
