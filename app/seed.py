"""Popula o banco com usuários e chamados de demonstração.

Uso:
    python -m app.seed            # cria os dados se o banco ainda não tiver o admin de demonstração
    python -m app.seed --limpar   # apaga TODOS os dados e cria tudo de novo

As contas de demonstração (senha "demo12345") estão no README.
"""

import argparse
from datetime import timedelta

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.seguranca import gerar_hash_senha
from app.db.session import SessionLocal
from app.models import Chamado, HistoricoStatus, Perfil, Prioridade, StatusChamado, Usuario
from app.models.tempo import agora_utc

SENHA_DEMO = "demo12345"

USUARIOS = [
    ("Ana Ribeiro", "admin@demo.com", Perfil.admin),
    ("Carlos Lima", "tecnico@demo.com", Perfil.tecnico),
    ("Beatriz Santos", "bia@demo.com", Perfil.tecnico),
    ("Maria Souza", "cliente@demo.com", Perfil.cliente),
    ("João Pereira", "joao@demo.com", Perfil.cliente),
]

# (cliente, título, descrição, prioridade, horas atrás, passos)
# Cada passo: (quem fez, novo status, horas depois da abertura)
CHAMADOS = [
    (
        "cliente@demo.com",
        "Estou sem internet desde cedo",
        "A luz LOS do roteador está vermelha desde as 7h. Já reiniciei duas vezes.",
        Prioridade.alta,
        3,
        [],
    ),
    (
        "joao@demo.com",
        "Internet cai toda noite",
        "Depois das 20h a conexão cai a cada 10 minutos. Durante o dia funciona normal.",
        Prioridade.media,
        26,
        [("tecnico@demo.com", StatusChamado.em_andamento, 2)],
    ),
    (
        "cliente@demo.com",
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
        "Roteador reiniciando sozinho",
        "O roteador reinicia várias vezes por dia, as luzes apagam e voltam.",
        Prioridade.alta,
        1,
        [],
    ),
    (
        "cliente@demo.com",
        "Agendar visita técnica",
        "Preciso mudar o roteador de cômodo e passar um cabo novo até o escritório.",
        Prioridade.baixa,
        30,
        [("bia@demo.com", StatusChamado.em_andamento, 6)],
    ),
    (
        "joao@demo.com",
        "Sem sinal depois da chuva",
        "Depois do temporal de ontem a internet parou. O poste da rua foi atingido.",
        Prioridade.alta,
        96,
        [
            ("tecnico@demo.com", StatusChamado.em_andamento, 1),
            ("tecnico@demo.com", StatusChamado.resolvido, 9),
        ],
    ),
]


def limpar(sessao: Session) -> None:
    for modelo in (HistoricoStatus, Chamado, Usuario):
        sessao.execute(delete(modelo))
    sessao.commit()


def popular(sessao: Session) -> None:
    hash_demo = gerar_hash_senha(SENHA_DEMO)
    usuarios = {}
    for nome, email, perfil in USUARIOS:
        usuario = Usuario(nome=nome, email=email, senha_hash=hash_demo, perfil=perfil)
        sessao.add(usuario)
        usuarios[email] = usuario
    sessao.flush()  # gera os ids dos usuários

    agora = agora_utc()
    for email, titulo, descricao, prioridade, horas_atras, passos in CHAMADOS:
        aberto_em = agora - timedelta(hours=horas_atras)
        cliente = usuarios[email]
        chamado = Chamado(
            titulo=titulo,
            descricao=descricao,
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
        sessao.add(chamado)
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
