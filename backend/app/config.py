from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    MONGO_URI: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "link_shortener"
    PORT: int = 8000
    # Orígenes permitidos para CORS, separados por comas
    CORS_ORIGINS: str = "http://localhost:5173"

    # Busca automáticamente el archivo .env en la raíz del backend
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


settings = Settings()
