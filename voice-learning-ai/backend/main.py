import asyncio
from contextlib import asynccontextmanager
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from db.database import init_db
from routers import config, interview, practice, progress, questions, resume
from services import tts as tts_mod


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db(seed_questions=True)
    # Warm up TTS in the background so startup never blocks request or WebSocket handshakes.
    asyncio.create_task(asyncio.to_thread(tts_mod._preload_tts))
    yield


app = FastAPI(title="Voice Learning AI API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(config.router)
app.include_router(interview.router)
app.include_router(questions.router)
app.include_router(progress.router)
app.include_router(resume.router)
app.include_router(practice.router)

careerverse_server = Path(__file__).resolve().parents[2] / "CareerVerse" / "integration" / "server.py"
if careerverse_server.is_file():
    spec = spec_from_file_location("careerverse_server", careerverse_server)
    if spec is not None and spec.loader is not None:
        module = module_from_spec(spec)
        spec.loader.exec_module(module)
        app.mount("/careerverse", module.world_app, name="careerverse")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
