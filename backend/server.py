from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import secrets
import uuid
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, Field
from typing import List, Optional
from emergentintegrations.llm.chat import LlmChat, UserMessage

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# JWT config
JWT_ALGORITHM = "HS256"

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

# Password helpers
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=24), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Não autenticado")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Token inválido")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

# ===== MODELS =====
class RegisterInput(BaseModel):
    name: str
    email: str
    password: str

class LoginInput(BaseModel):
    email: str
    password: str

class ScriptGenerateInput(BaseModel):
    pillar: str
    topic: Optional[str] = ""
    sales_mode: bool = False
    weekly_goal: Optional[str] = ""

class CalendarItemInput(BaseModel):
    title: str
    date: str  # YYYY-MM-DD
    pillar: str
    status: str = "planejado"  # planejado, gravado, editado, publicado

class CalendarItemUpdate(BaseModel):
    status: Optional[str] = None
    title: Optional[str] = None

class ChecklistItemInput(BaseModel):
    script_id: str
    items: List[dict]

class MetricInput(BaseModel):
    script_id: str
    views: int = 0
    likes: int = 0
    comments: int = 0
    saves: int = 0
    dms: int = 0
    sales: int = 0

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    specialty: Optional[str] = None
    monthly_goal: Optional[str] = None
    instagram_handle: Optional[str] = None

# ===== AUTH ROUTES =====
@api_router.post("/auth/register")
async def register(input: RegisterInput, response: Response):
    email = input.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    hashed = hash_password(input.password)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": input.name,
        "role": "user",
        "specialty": "",
        "monthly_goal": "",
        "instagram_handle": "",
        "sales_mode": False,
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"id": user_id, "email": email, "name": input.name, "role": "user", "token": access_token}

@api_router.post("/auth/login")
async def login(input: LoginInput, response: Response):
    email = input.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=401, detail="Email ou senha incorretos")
    if not verify_password(input.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou senha incorretos")
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {
        "id": user_id, "email": email, "name": user.get("name", ""),
        "role": user.get("role", "user"), "token": access_token,
        "specialty": user.get("specialty", ""),
        "monthly_goal": user.get("monthly_goal", ""),
        "instagram_handle": user.get("instagram_handle", ""),
        "sales_mode": user.get("sales_mode", False)
    }

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return user

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logout realizado"}

# ===== PROFILE =====
@api_router.put("/profile")
async def update_profile(input: ProfileUpdate, request: Request):
    user = await get_current_user(request)
    update_data = {k: v for k, v in input.dict().items() if v is not None}
    if update_data:
        await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": update_data})
    updated = await db.users.find_one({"_id": ObjectId(user["_id"])}, {"password_hash": 0})
    updated["_id"] = str(updated["_id"])
    return updated

@api_router.put("/profile/sales-toggle")
async def toggle_sales_mode(request: Request):
    user = await get_current_user(request)
    current = user.get("sales_mode", False)
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"sales_mode": not current}})
    return {"sales_mode": not current}

# ===== AI SCRIPT GENERATION =====
PILLAR_PROMPTS = {
    "tecnico": "Você é um especialista em biomecânica e fisiologia do exercício. Crie um roteiro técnico que explique conceitos complexos de forma simples e acessível. O conteúdo deve posicionar o PT como autoridade.",
    "engracado": "Você é um criador de conteúdo fitness com humor. Crie um roteiro engraçado sobre situações comuns de academia que conectem o público ao PT de forma humana e relatable.",
    "motivacional": "Você é um coach motivacional fitness. Crie um roteiro motivacional focado em disciplina, consistência e mindset de transformação. O conteúdo deve reter a audiência.",
    "tutorial": "Você é um instrutor de exercícios detalhista. Crie um roteiro tutorial passo a passo para execução correta de exercícios. O conteúdo deve ser prático e útil.",
    "correcao": "Você é um especialista em correção de exercícios. Crie um roteiro no formato 'Certo vs Errado' que mostre erros comuns e como corrigi-los para segurança e resultados.",
    "venda": "Você é um especialista em marketing fitness. Crie um roteiro com CTA direto para vender o serviço do PT. Inclua gatilhos de urgência e escassez.",
    "prova_social": "Você é um contador de histórias de transformação. Crie um roteiro baseado em depoimentos e resultados de alunos. O conteúdo deve gerar confiança."
}

PILLAR_NAMES = {
    "tecnico": "Técnico",
    "engracado": "Engraçado",
    "motivacional": "Motivacional",
    "tutorial": "Tutorial",
    "correcao": "Correção",
    "venda": "Venda/CTA",
    "prova_social": "Prova Social"
}

@api_router.post("/scripts/generate")
async def generate_script(input: ScriptGenerateInput, request: Request):
    user = await get_current_user(request)
    pillar_key = input.pillar.lower().replace("/", "_").replace(" ", "_")
    system_prompt = PILLAR_PROMPTS.get(pillar_key, PILLAR_PROMPTS["tecnico"])

    sales_instruction = ""
    if input.sales_mode:
        sales_instruction = f"\n\nIMPORTANTE: Inclua um CTA de venda integrado ao conteúdo. Meta mensal: {input.weekly_goal or 'consultoria online'}. Adicione hook de venda, texto de fechamento para DM/link/produto."
    else:
        sales_instruction = "\n\nIMPORTANTE: Foque APENAS em conteúdo de valor. NÃO inclua nenhuma menção a vendas."

    user_text = f"""Crie um roteiro completo para Reels/Stories do Instagram para um Personal Trainer.

Tema/Tópico: {input.topic or 'tema livre dentro do pilar'}

O roteiro deve incluir:
1. HOOK (Gancho dos 3 segundos) - Visual e Verbal
2. DESENVOLVIMENTO - Conteúdo principal (3-5 pontos)
3. FECHAMENTO - Finalização impactante
4. LEGENDA OTIMIZADA - Com keywords fitness, hashtags segmentadas
5. DICAS DE GRAVAÇÃO - Iluminação, enquadramento, áudio
{sales_instruction}

Formato a resposta de forma clara com cada seção separada."""

    try:
        chat = LlmChat(
            api_key=os.environ.get("EMERGENT_LLM_KEY", ""),
            session_id=f"kreator-{user['_id']}-{uuid.uuid4().hex[:8]}",
            system_message=system_prompt
        ).with_model("openai", "gpt-5.2")

        response_text = await chat.send_message(UserMessage(text=user_text))

        script_doc = {
            "user_id": user["_id"],
            "pillar": pillar_key,
            "pillar_name": PILLAR_NAMES.get(pillar_key, input.pillar),
            "topic": input.topic or "Tema livre",
            "sales_mode": input.sales_mode,
            "content": response_text,
            "status": "planejado",
            "checklist": {
                "iluminacao": False,
                "audio": False,
                "enquadramento": False,
                "lente": False,
                "cenario": False
            },
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        result = await db.scripts.insert_one(script_doc)
        script_doc["_id"] = str(result.inserted_id)
        script_doc.pop("user_id", None)
        return script_doc
    except Exception as e:
        logging.error(f"AI generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Erro ao gerar roteiro: {str(e)}")

@api_router.get("/scripts")
async def get_scripts(request: Request):
    user = await get_current_user(request)
    scripts = await db.scripts.find(
        {"user_id": user["_id"]},
        {"user_id": 0}
    ).sort("created_at", -1).to_list(100)
    for s in scripts:
        s["_id"] = str(s["_id"])
    return scripts

@api_router.get("/scripts/{script_id}")
async def get_script(script_id: str, request: Request):
    user = await get_current_user(request)
    script = await db.scripts.find_one({"_id": ObjectId(script_id), "user_id": user["_id"]}, {"user_id": 0})
    if not script:
        raise HTTPException(status_code=404, detail="Roteiro não encontrado")
    script["_id"] = str(script["_id"])
    return script

@api_router.put("/scripts/{script_id}/status")
async def update_script_status(script_id: str, request: Request):
    user = await get_current_user(request)
    body = await request.json()
    new_status = body.get("status", "planejado")
    await db.scripts.update_one(
        {"_id": ObjectId(script_id), "user_id": user["_id"]},
        {"$set": {"status": new_status}}
    )
    return {"status": new_status}

@api_router.put("/scripts/{script_id}/checklist")
async def update_checklist(script_id: str, request: Request):
    user = await get_current_user(request)
    body = await request.json()
    checklist = body.get("checklist", {})
    await db.scripts.update_one(
        {"_id": ObjectId(script_id), "user_id": user["_id"]},
        {"$set": {"checklist": checklist}}
    )
    return {"checklist": checklist}

@api_router.delete("/scripts/{script_id}")
async def delete_script(script_id: str, request: Request):
    user = await get_current_user(request)
    result = await db.scripts.delete_one({"_id": ObjectId(script_id), "user_id": user["_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Roteiro não encontrado")
    return {"message": "Roteiro excluído"}

# ===== CALENDAR =====
@api_router.post("/calendar")
async def create_calendar_item(input: CalendarItemInput, request: Request):
    user = await get_current_user(request)
    item = {
        "user_id": user["_id"],
        "title": input.title,
        "date": input.date,
        "pillar": input.pillar,
        "status": input.status,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.calendar_items.insert_one(item)
    item["_id"] = str(result.inserted_id)
    item.pop("user_id", None)
    return item

@api_router.get("/calendar")
async def get_calendar_items(request: Request, month: Optional[str] = None):
    user = await get_current_user(request)
    query = {"user_id": user["_id"]}
    if month:
        query["date"] = {"$regex": f"^{month}"}
    items = await db.calendar_items.find(query, {"user_id": 0}).sort("date", 1).to_list(200)
    for i in items:
        i["_id"] = str(i["_id"])
    return items

@api_router.put("/calendar/{item_id}")
async def update_calendar_item(item_id: str, input: CalendarItemUpdate, request: Request):
    user = await get_current_user(request)
    update_data = {k: v for k, v in input.dict().items() if v is not None}
    if update_data:
        await db.calendar_items.update_one(
            {"_id": ObjectId(item_id), "user_id": user["_id"]},
            {"$set": update_data}
        )
    item = await db.calendar_items.find_one({"_id": ObjectId(item_id)}, {"user_id": 0})
    if item:
        item["_id"] = str(item["_id"])
    return item

@api_router.delete("/calendar/{item_id}")
async def delete_calendar_item(item_id: str, request: Request):
    user = await get_current_user(request)
    result = await db.calendar_items.delete_one({"_id": ObjectId(item_id), "user_id": user["_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    return {"message": "Item excluído"}

# ===== METRICS =====
@api_router.post("/metrics")
async def create_metric(input: MetricInput, request: Request):
    user = await get_current_user(request)
    metric = {
        "user_id": user["_id"],
        "script_id": input.script_id,
        "views": input.views,
        "likes": input.likes,
        "comments": input.comments,
        "saves": input.saves,
        "dms": input.dms,
        "sales": input.sales,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.metrics.insert_one(metric)
    metric["_id"] = str(result.inserted_id)
    metric.pop("user_id", None)
    return metric

@api_router.get("/metrics")
async def get_metrics(request: Request):
    user = await get_current_user(request)
    metrics = await db.metrics.find({"user_id": user["_id"]}, {"user_id": 0}).sort("created_at", -1).to_list(100)
    for m in metrics:
        m["_id"] = str(m["_id"])
    return metrics

@api_router.get("/metrics/summary")
async def get_metrics_summary(request: Request):
    user = await get_current_user(request)
    # Count scripts by status
    total_scripts = await db.scripts.count_documents({"user_id": user["_id"]})
    published = await db.scripts.count_documents({"user_id": user["_id"], "status": "publicado"})
    recorded = await db.scripts.count_documents({"user_id": user["_id"], "status": "gravado"})
    edited = await db.scripts.count_documents({"user_id": user["_id"], "status": "editado"})
    planned = await db.scripts.count_documents({"user_id": user["_id"], "status": "planejado"})

    # Count by pillar
    pillar_counts = {}
    for pillar_key in PILLAR_NAMES:
        count = await db.scripts.count_documents({"user_id": user["_id"], "pillar": pillar_key})
        if count > 0:
            pillar_counts[PILLAR_NAMES[pillar_key]] = count

    # Aggregate metrics
    pipeline = [
        {"$match": {"user_id": user["_id"]}},
        {"$group": {
            "_id": None,
            "total_views": {"$sum": "$views"},
            "total_likes": {"$sum": "$likes"},
            "total_comments": {"$sum": "$comments"},
            "total_saves": {"$sum": "$saves"},
            "total_dms": {"$sum": "$dms"},
            "total_sales": {"$sum": "$sales"}
        }}
    ]
    agg_result = await db.metrics.aggregate(pipeline).to_list(1)
    engagement = agg_result[0] if agg_result else {
        "total_views": 0, "total_likes": 0, "total_comments": 0,
        "total_saves": 0, "total_dms": 0, "total_sales": 0
    }
    engagement.pop("_id", None)

    exec_rate = round((recorded + edited + published) / total_scripts * 100, 1) if total_scripts > 0 else 0
    pub_rate = round(published / total_scripts * 100, 1) if total_scripts > 0 else 0

    return {
        "total_scripts": total_scripts,
        "by_status": {"planejado": planned, "gravado": recorded, "editado": edited, "publicado": published},
        "execution_rate": exec_rate,
        "publication_rate": pub_rate,
        "pillar_counts": pillar_counts,
        "engagement": engagement
    }

# ===== DASHBOARD STATS =====
@api_router.get("/dashboard")
async def get_dashboard(request: Request):
    user = await get_current_user(request)
    total_scripts = await db.scripts.count_documents({"user_id": user["_id"]})
    published = await db.scripts.count_documents({"user_id": user["_id"], "status": "publicado"})
    recent_scripts = await db.scripts.find(
        {"user_id": user["_id"]}, {"user_id": 0, "content": 0}
    ).sort("created_at", -1).limit(5).to_list(5)
    for s in recent_scripts:
        s["_id"] = str(s["_id"])

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_items = await db.calendar_items.count_documents({"user_id": user["_id"], "date": today})

    # Get current week number (1-4) for sales funnel
    day_of_month = datetime.now(timezone.utc).day
    current_week = min((day_of_month - 1) // 7 + 1, 4)

    week_labels = {
        1: "Autoridade + Conexão",
        2: "Valor + Confiança",
        3: "Desejo + Urgência",
        4: "Conversão"
    }

    return {
        "total_scripts": total_scripts,
        "published": published,
        "today_items": today_items,
        "recent_scripts": recent_scripts,
        "sales_mode": user.get("sales_mode", False),
        "current_week": current_week,
        "week_label": week_labels.get(current_week, ""),
        "user_name": user.get("name", "")
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@kreator.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "kreator2024")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "email": admin_email, "password_hash": hashed,
            "name": "Admin KREATOR", "role": "admin",
            "specialty": "", "monthly_goal": "", "instagram_handle": "",
            "sales_mode": False, "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin criado: {admin_email}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
