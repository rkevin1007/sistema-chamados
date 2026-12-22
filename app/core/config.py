"""Configurações da aplicação, lidas das variáveis de ambiente e do arquivo .env."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL

RAIZ_PROJETO = Path(__file__).resolve().parents[2]


class Configuracoes(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=RAIZ_PROJETO / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    nome_app: str = "Central de Chamados"
    versao: str = "1.0.0"
    # Define que dia é "hoje" ao marcar uma visita.
    fuso_horario: str = "America/Sao_Paulo"

    # Banco de dados (MySQL). Cada parte separada: assim nenhum caractere
    # especial da senha (como "@") quebra a URL de conexão.
    db_host: str = "localhost"
    db_porta: int = 3306
    db_nome: str = "sistema_chamados"
    db_usuario: str = "chamados_app"
    db_senha: str = ""

    # Opcional: uma URL completa substitui as partes acima (usado nos testes e na CI).
    database_url: str | None = None

    # Autenticação (JWT). O segredo assina os tokens: quem tem o segredo
    # consegue criar tokens válidos, então ele nunca vai para o git.
    jwt_segredo: str = Field(min_length=32)
    jwt_algoritmo: str = "HS256"
    jwt_expira_minutos: int = 8 * 60  # um turno de trabalho

    # Origens liberadas no CORS. O front usa o proxy do Next, então isso só
    # importa para quem chamar a API direto do navegador em outro endereço.
    cors_origens: list[str] = ["http://localhost:3000"]

    # Endereço do site, usado nos links dos e-mails.
    site_url: str = "http://localhost:3000"
    senha_link_minutos: int = 30

    # E-mail (SMTP). Sem smtp_host, nada é enviado: o sistema funciona e registra no log.
    smtp_host: str = ""
    smtp_porta: int = 587
    smtp_usuario: str = ""
    smtp_senha: str = ""
    smtp_seguranca: Literal["starttls", "ssl", "nenhuma"] = "starttls"
    email_remetente: str = "nao-responda@localhost"
    # Quanto uma mensagem espera ser lida no site antes de virar um aviso por e-mail.
    avisos_minutos: int = 5

    @property
    def url_banco(self) -> URL | str:
        if self.database_url:
            return self.database_url
        return URL.create(
            "mysql+pymysql",
            username=self.db_usuario,
            password=self.db_senha,
            host=self.db_host,
            port=self.db_porta,
            database=self.db_nome,
            query={"charset": "utf8mb4"},
        )


@lru_cache
def obter_configuracoes() -> Configuracoes:
    return Configuracoes()


configuracoes = obter_configuracoes()
