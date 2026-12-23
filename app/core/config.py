"""Configurações da aplicação, lidas das variáveis de ambiente e do arquivo .env."""

from functools import lru_cache
from pathlib import Path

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

    # Prazo para resolver um chamado, em horas corridas, conforme a prioridade.
    prazo_alta_horas: int = Field(default=4, ge=1)
    prazo_media_horas: int = Field(default=24, ge=1)
    prazo_baixa_horas: int = Field(default=72, ge=1)

    # Por quantos dias, depois de resolvido, o cliente pode reabrir o próprio chamado.
    dias_para_reabrir: int = Field(default=7, ge=0)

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
