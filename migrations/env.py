"""Configuração do Alembic: usa a mesma conexão e os mesmos modelos da API."""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

import app.models  # noqa: F401  (registra os modelos no Base.metadata)
from app.core.config import configuracoes
from app.db.base import Base

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def url_do_banco():
    url = configuracoes.url_banco
    return url if isinstance(url, str) else url.render_as_string(hide_password=False)


def rodar_offline() -> None:
    """Gera o SQL das migrações sem conectar no banco (alembic upgrade head --sql)."""
    context.configure(
        url=url_do_banco(),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def rodar_online() -> None:
    engine = create_engine(configuracoes.url_banco, poolclass=pool.NullPool)
    with engine.connect() as conexao:
        context.configure(
            connection=conexao,
            target_metadata=target_metadata,
            compare_type=True,
            render_as_batch=conexao.dialect.name == "sqlite",
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    rodar_offline()
else:
    rodar_online()
