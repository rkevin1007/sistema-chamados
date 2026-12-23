"""Popula o banco com usuários e chamados de demonstração.

Uso:
    python -m app.seed            # cria os dados se o banco ainda não tiver o admin de demonstração
    python -m app.seed --limpar   # apaga TODOS os dados e cria tudo de novo

As contas de demonstração (senha "demo12345") estão no README.
"""

import argparse
import io
import math
from datetime import timedelta

from PIL import Image, ImageDraw
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.seguranca import gerar_hash_senha
from app.db.session import SessionLocal
from app.models import (
    Categoria,
    Chamado,
    Foto,
    FotoOrdem,
    HistoricoStatus,
    LeituraConversa,
    Mensagem,
    OrdemServico,
    Perfil,
    Periodo,
    Prioridade,
    RespostaPronta,
    SituacaoVisita,
    StatusChamado,
    Usuario,
    Visita,
)
from app.models.tempo import agora_utc, hoje
from app.services import fotos, prazos, visitas

SENHA_DEMO = "demo12345"

# email -> telefone, endereço e plano
CONTATOS = {
    "cliente@demo.com": ("11987650001", "Rua das Flores, 120, casa 2, Centro", "Fibra 500 mega"),
    "joao@demo.com": ("11987650002", "Rua das Acácias, 45, Jardim América", "Fibra 300 mega"),
    "tecnico@demo.com": ("11987650003", None, None),
}

USUARIOS = [
    ("Ana Ribeiro", "admin@demo.com", Perfil.admin),
    ("Carlos Lima", "tecnico@demo.com", Perfil.tecnico),
    ("Beatriz Santos", "bia@demo.com", Perfil.tecnico),
    ("Maria Souza", "cliente@demo.com", Perfil.cliente),
    ("João Pereira", "joao@demo.com", Perfil.cliente),
]

# (cliente, categoria, título, descrição, prioridade, horas atrás, passos)
# Cada passo: (quem fez, novo status, horas depois da abertura)
CHAMADOS = [
    (
        "cliente@demo.com",
        Categoria.sem_internet,
        "Estou sem internet desde cedo",
        "A luz LOS do roteador está vermelha desde as 7h. Já reiniciei duas vezes.",
        Prioridade.alta,
        3,
        [],
    ),
    (
        "joao@demo.com",
        Categoria.internet_lenta,
        "Internet cai toda noite",
        "Depois das 20h a conexão cai a cada 10 minutos. Durante o dia funciona normal.",
        Prioridade.media,
        26,
        [("tecnico@demo.com", StatusChamado.em_andamento, 2)],
    ),
    (
        "cliente@demo.com",
        Categoria.internet_lenta,
        "Velocidade bem abaixo do plano",
        "Contratei 500 mega e o teste de velocidade mostra no máximo 80 mega no cabo.",
        Prioridade.media,
        50,
        [
            ("bia@demo.com", StatusChamado.em_andamento, 1),
            ("bia@demo.com", StatusChamado.resolvido, 5),
        ],
    ),
    (
        "joao@demo.com",
        Categoria.configuracao,
        "Trocar senha do Wi-Fi",
        "Gostaria de ajuda para trocar o nome e a senha da rede Wi-Fi.",
        Prioridade.baixa,
        72,
        [
            ("tecnico@demo.com", StatusChamado.em_andamento, 3),
            ("tecnico@demo.com", StatusChamado.resolvido, 4),
        ],
    ),
    (
        "joao@demo.com",
        Categoria.sem_internet,
        "Roteador reiniciando sozinho",
        "O roteador reinicia várias vezes por dia, as luzes apagam e voltam.",
        Prioridade.alta,
        1,
        [],
    ),
    (
        "cliente@demo.com",
        Categoria.visita,
        "Agendar visita técnica",
        "Preciso mudar o roteador de cômodo e passar um cabo novo até o escritório.",
        Prioridade.baixa,
        30,
        [("bia@demo.com", StatusChamado.em_andamento, 6)],
    ),
    (
        "joao@demo.com",
        Categoria.sem_internet,
        "Sem sinal depois da chuva",
        "Depois do temporal de ontem a internet parou. O poste da rua foi atingido.",
        Prioridade.alta,
        96,
        [
            ("tecnico@demo.com", StatusChamado.em_andamento, 1),
            ("tecnico@demo.com", StatusChamado.resolvido, 9),
        ],
    ),
    (
        "joao@demo.com",
        Categoria.visita,
        "Instalar um segundo ponto no quarto",
        "O sinal não chega no quarto dos fundos. Queria um ponto de rede lá.",
        Prioridade.media,
        28,
        [("tecnico@demo.com", StatusChamado.em_andamento, 3)],
    ),
]

# Título do chamado -> conversa: (quem escreveu, texto, horas depois da abertura)
CONVERSAS = {
    "Internet cai toda noite": [
        ("tecnico@demo.com", "Oi, João! Quando cai, a luz de internet do roteador apaga?", 2.1),
        ("joao@demo.com", "Oi! Fica piscando em vermelho por uns 2 minutos e volta.", 2.4),
        (
            "tecnico@demo.com",
            "Obrigado. Hoje à noite, quando cair, tire o cabo da tomada por 30 segundos "
            "e me conte se demorou mais para cair de novo.",
            2.5,
        ),
        ("joao@demo.com", "Fiz isso ontem. Ficou bom até umas 22h e depois voltou a cair.", 25),
    ],
    "Trocar senha do Wi-Fi": [
        ("tecnico@demo.com", "Oi, João! Você está em casa, conectado no Wi-Fi?", 3.1),
        ("joao@demo.com", "Estou sim, pelo celular.", 3.2),
        (
            "tecnico@demo.com",
            "Ótimo. Abra 192.168.0.1 no navegador e entre com a senha da etiqueta que fica "
            "embaixo do roteador. Depois toque em Wi-Fi.",
            3.3,
        ),
        ("joao@demo.com", "Achei! Troquei o nome e a senha, já conectei de novo. Obrigado!", 3.9),
    ],
    "Agendar visita técnica": [
        ("bia@demo.com", "Oi, Maria! Quantos metros tem do roteador até o escritório?", 6.2),
        ("cliente@demo.com", "Uns 12 metros, passando pelo corredor.", 7),
        ("bia@demo.com", "Perfeito, levo o cabo. Qual dia fica melhor para você?", 7.5),
        ("cliente@demo.com", "Qualquer dia desta semana, de preferência cedo.", 9),
        ("bia@demo.com", "Posso fazer uma visita: {visita}. Você confirma?", 9.4),
    ],
    "Instalar um segundo ponto no quarto": [
        ("tecnico@demo.com", "Oi, João! Consigo passar o cabo por fora ou é apartamento?", 3.2),
        ("joao@demo.com", "É casa, dá para passar por fora.", 4),
        ("tecnico@demo.com", "Posso fazer uma visita: {visita}. Você confirma?", 4.5),
        ("joao@demo.com", "Visita confirmada: {visita}.", 5),
    ],
}

# Título do chamado -> visita: (dias a partir de hoje, período, situação, endereço)
VISITAS = {
    "Agendar visita técnica": (2, Periodo.manha, SituacaoVisita.proposta, None),
    # Hoje: assim já dá para experimentar a ordem de serviço.
    "Instalar um segundo ponto no quarto": (
        0,
        Periodo.tarde,
        SituacaoVisita.confirmada,
        "Rua das Acácias, 45, Jardim América",
    ),
    "Sem sinal depois da chuva": (
        -4,
        Periodo.tarde,
        SituacaoVisita.realizada,
        "Rua das Acácias, 45, Jardim América",
    ),
}

# Título do chamado -> ordem de serviço da visita: (serviço, material)
ORDENS = {
    "Sem sinal depois da chuva": (
        "Troquei o cabo externo, que rompeu com o temporal, e refiz os conectores da caixa "
        "do poste. Testei com o cliente: 300 mega no cabo e sinal estável no Wi-Fi.",
        "18 m de cabo de fibra\n2 conectores\n1 caixa de emenda",
    ),
}


# Título do chamado -> avaliação do cliente. O da Maria fica sem nota, para experimentar.
NOTAS = {
    "Trocar senha do Wi-Fi": (5, "Explicou com calma, fiz tudo pelo celular."),
    "Sem sinal depois da chuva": (4, None),
}


# As mesmas da migração 0014: aqui, para o --limpar e para os testes de tela.
RESPOSTAS = [
    (
        "Primeiro contato",
        "Oi, {cliente}! Aqui é {tecnico}, do suporte. Vou cuidar do seu chamado. "
        "O problema está acontecendo agora?",
    ),
    (
        "Reiniciar o roteador",
        "{cliente}, tire o roteador da tomada, espere 30 segundos e ligue de novo. "
        "As luzes voltam em uns 3 minutos. Me conte se funcionou.",
    ),
    (
        "Pedir foto das luzes",
        "Consegue me mandar uma foto da frente do roteador, com as luzes aparecendo? "
        "É só tocar no ícone de foto, ao lado do campo de mensagem.",
    ),
    (
        "Testar a velocidade pelo cabo",
        "Ligue o computador no roteador com um cabo, desconecte os outros aparelhos do Wi-Fi "
        "e faça um teste de velocidade. Depois me diga quanto deu.",
    ),
    (
        "Confirmar que resolveu",
        "Está tudo funcionando por aí, {cliente}? Se estiver, vou marcar o chamado como "
        "resolvido. Se o problema voltar, você pode reabrir por aqui.",
    ),
    ("Estou verificando", "Estou verificando aqui, {cliente}. Já te respondo."),
    (
        "Avisar da visita",
        "Pelo que vimos, vou precisar ir até aí. Vou propor uma data, e você confirma por aqui.",
    ),
    ("Despedida", "Por nada, {cliente}! Se precisar de algo, é só chamar."),
]


def desenhar_roteador() -> bytes:
    """Uma "foto" de exemplo: roteador com a luz de internet vermelha."""
    imagem = Image.new("RGB", (1200, 800), "#c9b79c")
    desenho = ImageDraw.Draw(imagem)
    desenho.rectangle((0, 0, 1200, 430), fill="#e9e4da")
    for x in (330, 870):
        desenho.rounded_rectangle((x - 14, 130, x + 14, 480), 14, fill="#1d1f24")
    desenho.rounded_rectangle((210, 400, 990, 620), 36, fill="#2a2d34")
    desenho.rounded_rectangle((210, 400, 990, 440), 20, fill="#363a43")
    for i, cor in enumerate(("#4ade80", "#4ade80", "#ff3b30", "#4b4f59", "#4ade80")):
        x = 330 + i * 135
        if cor == "#ff3b30":
            desenho.ellipse((x - 34, 496, x + 34, 564), fill="#5c2526")
        desenho.ellipse((x - 14, 516, x + 14, 544), fill=cor)
    saida = io.BytesIO()
    imagem.save(saida, "PNG")
    return saida.getvalue()


def desenhar_assinatura() -> bytes:
    """Um rabisco de exemplo, parecido com uma assinatura feita com o dedo."""
    imagem = Image.new("RGB", (900, 320), "white")
    pontos = [
        (140 + i * 2.8 + 55 * math.cos(i / 7), 170 + (85 - i * 0.3) * math.sin(i / 7) - i * 0.1)
        for i in range(210)
    ]
    ImageDraw.Draw(imagem).line(pontos, fill="#1a1b2e", width=7, joint="curve")
    saida = io.BytesIO()
    imagem.save(saida, "PNG")
    return saida.getvalue()


def limpar(sessao: Session) -> None:
    for modelo in (
        RespostaPronta,
        LeituraConversa,
        Foto,
        Mensagem,
        FotoOrdem,
        OrdemServico,
        Visita,
        HistoricoStatus,
        Chamado,
        Usuario,
    ):
        sessao.execute(delete(modelo))
    sessao.commit()


def popular(sessao: Session) -> None:
    hash_demo = gerar_hash_senha(SENHA_DEMO)
    usuarios = {}
    for nome, email, perfil in USUARIOS:
        usuario = Usuario(nome=nome, email=email, senha_hash=hash_demo, perfil=perfil)
        usuario.telefone, usuario.endereco, usuario.plano = CONTATOS.get(email, (None,) * 3)
        sessao.add(usuario)
        usuarios[email] = usuario
    sessao.flush()  # gera os ids dos usuários

    if not sessao.scalar(select(RespostaPronta.id).limit(1)):
        sessao.add_all(RespostaPronta(titulo=t, texto=x) for t, x in RESPOSTAS)

    agora = agora_utc()
    for email, categoria, titulo, descricao, prioridade, horas_atras, passos in CHAMADOS:
        aberto_em = agora - timedelta(hours=horas_atras)
        cliente = usuarios[email]
        chamado = Chamado(
            titulo=titulo,
            descricao=descricao,
            categoria=categoria,
            prioridade=prioridade,
            status=StatusChamado.aberto,
            cliente_id=cliente.id,
            criado_em=aberto_em,
            atualizado_em=aberto_em,
        )
        chamado.historico.append(
            HistoricoStatus(
                usuario_id=cliente.id,
                status_anterior=None,
                status_novo=StatusChamado.aberto,
                criado_em=aberto_em,
            )
        )
        for email_autor, novo_status, horas_depois in passos:
            autor = usuarios[email_autor]
            quando = aberto_em + timedelta(hours=horas_depois)
            chamado.historico.append(
                HistoricoStatus(
                    usuario_id=autor.id,
                    status_anterior=chamado.status,
                    status_novo=novo_status,
                    criado_em=quando,
                )
            )
            chamado.status = novo_status
            chamado.tecnico_id = autor.id
            chamado.atualizado_em = quando
        chamado.nota, chamado.comentario_nota = NOTAS.get(titulo, (None, None))
        texto_visita = ""
        if titulo in VISITAS:
            dias, periodo, situacao, endereco = VISITAS[titulo]
            visita = Visita(
                data=hoje() + timedelta(days=dias),
                periodo=periodo,
                situacao=situacao,
                endereco=endereco,
            )
            chamado.visitas.append(visita)
            texto_visita = visitas.quando(visita)
            if titulo in ORDENS:
                servico, material = ORDENS[titulo]
                chamado.ordens.append(
                    OrdemServico(
                        visita=visita,
                        tecnico_id=chamado.tecnico_id,
                        servico=servico,
                        material=material,
                        resolvido=True,
                        assinado_por=cliente.nome,
                        assinatura=fotos.preparar_assinatura(desenhar_assinatura()),
                        fotos=[FotoOrdem(**fotos.reduzir(desenhar_roteador()))],
                        criado_em=chamado.atualizado_em,
                    )
                )
        prazos.recalcular(chamado)
        sessao.add(chamado)
        sessao.flush()  # gera o id do chamado, usado pelas mensagens
        lido_ate: dict[int, int] = {}  # id do usuário -> última mensagem lida
        for email_autor, texto, horas_depois in CONVERSAS.get(titulo, []):
            mensagem = Mensagem(
                chamado_id=chamado.id,
                autor_id=usuarios[email_autor].id,
                texto=texto.replace("{visita}", texto_visita),
                criado_em=aberto_em + timedelta(hours=horas_depois),
            )
            if texto.startswith("Oi! Fica piscando em vermelho"):
                mensagem.foto = fotos.preparar(desenhar_roteador())
            sessao.add(mensagem)
            sessao.flush()
            lido_ate[mensagem.autor_id] = mensagem.id  # quem responde já leu o que veio antes
        if chamado.status == StatusChamado.resolvido and lido_ate:
            lido_ate = dict.fromkeys(lido_ate, max(lido_ate.values()))
        for usuario_id, mensagem_id in lido_ate.items():
            sessao.add(
                LeituraConversa(
                    chamado_id=chamado.id, usuario_id=usuario_id, ultima_lida_id=mensagem_id
                )
            )
    sessao.commit()


def main() -> None:
    parser = argparse.ArgumentParser(description="Cria dados de demonstração.")
    parser.add_argument("--limpar", action="store_true", help="apaga todos os dados antes")
    args = parser.parse_args()

    with SessionLocal() as sessao:
        if args.limpar:
            limpar(sessao)
            print("Dados anteriores apagados.")
        elif sessao.scalar(select(Usuario.id).where(Usuario.email == "admin@demo.com")):
            print("Os dados de demonstração já existem. Use --limpar para recriar.")
            return

        popular(sessao)
        print(f"Pronto: {len(USUARIOS)} usuários e {len(CHAMADOS)} chamados de demonstração.")
        print(f"Senha de todas as contas: {SENHA_DEMO}")
        for nome, email, perfil in USUARIOS:
            print(f"  {perfil.value:<8} {email:<20} {nome}")


if __name__ == "__main__":
    main()
