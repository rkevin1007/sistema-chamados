"""Configurações da aplicação, lidas das variáveis de ambiente e do arquivo .env."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL

RAIZ_PROJETO = Path(__file__).resolve().parents[2]


class Configuracoes(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=RAIZ_PROJETO / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    nome_app: str = "Sistema de Chamados"
    versao: str = "1.0.0"

    # Banco de dados (MySQL). Cada parte separada: assim nenhum caractere
    # especial da senha (como "@") quebra a URL de conexão.
    db_host: str = "localhost"
    db_porta: int = 3306
    db_nome: str = "sistema_chamados"
    db_usuario: str = "chamados_app"
    db_senha: str = ""

    # Opcional: uma URL completa substitui as partes acima (usado nos testes e na CI).
    database_url: str | None = None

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
