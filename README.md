# 🔗 LinkAnalytics

[![CI](https://github.com/whaixiao/link-shortener-analytics/actions/workflows/ci.yml/badge.svg)](https://github.com/whaixiao/link-shortener-analytics/actions/workflows/ci.yml)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)

**[▶ Probar la demo](https://whaixiao.github.io/link-shortener-analytics/)**

> La demo usa el plan gratuito de Render: si lleva un rato sin visitas, la primera petición tarda ~50 s en despertar el servidor.

Acortador de URLs fullstack con un panel de analíticas: cada clic se registra en segundo plano y se muestra agrupado por día, dispositivo, navegador y origen del tráfico.

| Acortador e historial | Panel de analíticas |
| :---: | :---: |
| ![Formulario con alias personalizado e historial de enlaces](docs/screenshots/link-shortener-form.png) | ![Dashboard con clics por día, dispositivos, navegadores y origen del tráfico](docs/screenshots/link-shortener-dashboard.png) |

<sub>Capturas con datos de ejemplo.</sub>

## ✨ Funcionalidades

- **Enlaces cortos al instante** con códigos aleatorios generados con `secrets` (no predecibles).
- **Alias personalizados** (`/mi-enlace`), con validación y detección de alias ya usados o reservados.
- **Redirección rápida**: el clic se guarda con `BackgroundTasks`, así el usuario no espera a la base de datos.
- **Panel de analíticas**: clics totales, media diaria, gráfica temporal (rellenando los días sin clics) y desglose por dispositivo, navegador y referer.
- **Privacidad**: no se guarda la IP del visitante, solo datos agregables.
- **Historial local** de los últimos 10 enlaces creados, con copiar, ver analíticas y borrar.
- **Interfaz accesible y responsive**: etiquetas para lectores de pantalla, `aria-live` para mensajes, y respeto a `prefers-reduced-motion`.

## 🏗️ Arquitectura

```
┌──────────────┐   REST (JSON)   ┌──────────────┐   Motor (async)   ┌──────────┐
│ React + Vite │ ──────────────▶ │   FastAPI    │ ────────────────▶ │ MongoDB  │
│  TypeScript  │                 │  + Pydantic  │                   │ urls     │
└──────────────┘                 └──────────────┘                   │ clicks   │
                                        ▲                           └──────────┘
             visitante ── GET /{code} ──┘  302 → URL original
```

- `urls`: un documento por enlace, con un **índice único** en `short_code`. Así evita duplicados aunque lleguen peticiones a la vez.
- `clicks`: un documento por visita (`timestamp`, `device`, `browser`, `referrer`), con índice en `(short_code, timestamp)`. Las analíticas se calculan con *aggregation pipelines*.

### API

| Método | Ruta | Descripción |
| :-- | :-- | :-- |
| `POST` | `/api/shorten` | Crea un enlace. Body: `{ "original_url": "https://...", "custom_code": "opcional" }` |
| `GET` | `/api/analytics/{code}` | Métricas del enlace |
| `GET` | `/{code}` | Redirige a la URL original y registra el clic |
| `GET` | `/health` | Comprobación de estado |

La documentación interactiva (Swagger) está en `http://localhost:8000/docs`.

## 🚀 Puesta en marcha

### Requisitos
- Docker (recomendado) **o** Python 3.12 + MongoDB
- Node.js 22+ y pnpm

### 1. Backend + MongoDB con Docker

```bash
docker compose up --build
```

<details>
<summary>Sin Docker</summary>

```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                              # ajusta MONGO_URI si hace falta
python -m app.main
```
</details>

### 2. Frontend

```bash
cd frontend
cp .env.example .env
pnpm install
pnpm dev
```

Abre `http://localhost:5173`.

## ☁️ Despliegue

- **Base de datos**: [MongoDB Atlas](https://www.mongodb.com/atlas) (clúster M0 gratuito). En *Network Access* hay que permitir `0.0.0.0/0`, porque Render no tiene IP fija.
- **Backend**: [Render](https://render.com) (plan gratuito) con el `Dockerfile` y el blueprint [`render.yaml`](render.yaml). Al crear el *Blueprint* pide `MONGO_URI` (la cadena de conexión de Atlas); no se guarda en el repo. En el plan gratuito el servicio se duerme tras 15 min sin tráfico y la primera petición tarda unos 50 s.
- **Frontend**: GitHub Pages, desplegado por [`pages.yml`](.github/workflows/pages.yml) en cada push a `master`. Necesita la variable de repositorio `VITE_API_URL` (*Settings → Secrets and variables → Actions → Variables*) con la URL pública del backend. Mientras no exista, el despliegue se omite.
- **CORS**: el backend solo acepta peticiones del dominio configurado en `CORS_ORIGINS` (en `render.yaml` ya apunta a `https://whaixiao.github.io`).

## 🧪 Tests

```bash
# Backend (usa mongomock, no necesita MongoDB)
cd backend && pip install -r requirements-dev.txt && python -m pytest

# Frontend
cd frontend && pnpm lint && pnpm test && pnpm build
```

GitHub Actions ejecuta todo esto en cada push y pull request.

## 📁 Estructura

```
backend/
  app/
    main.py        # App FastAPI, CORS, ciclo de vida
    routes.py      # Endpoints
    models.py      # Esquemas Pydantic
    database.py    # Cliente Motor e índices
    utils.py       # Códigos cortos y parseo de User-Agent
  tests/
frontend/
  src/
    components/    # Formulario de acortado + historial
    pages/         # Dashboard de analíticas
    api/           # Cliente axios y manejo de errores
    lib/           # Lógica pura (con tests)
```

## 🗺️ Próximas mejoras

- Autenticación para que cada usuario gestione sus enlaces desde el servidor
- Caducidad de enlaces y código QR
- Geolocalización por país sin almacenar la IP
