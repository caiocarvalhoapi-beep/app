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
import uuid
import random
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, Field
from typing import List, Optional
from emergentintegrations.llm.chat import LlmChat, UserMessage

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
JWT_ALGORITHM = "HS256"

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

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
    device_id: Optional[str] = None
    device_fingerprint: Optional[str] = None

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
    date: str
    time: Optional[str] = ""
    pillar: str
    status: str = "planejado"
    script_id: Optional[str] = None

class CalendarItemUpdate(BaseModel):
    status: Optional[str] = None
    title: Optional[str] = None
    date: Optional[str] = None
    time: Optional[str] = None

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

class ScheduleInput(BaseModel):
    date: str
    time: str

# ===== PLAN CONSTANTS =====
FREE_MONTHLY_SCRIPTS = 5
FREE_PILLARS = ["tecnico", "tutorial", "motivacional"]
TRIAL_DAYS = 7

def get_month_key():
    return datetime.now(timezone.utc).strftime("%Y-%m")

async def get_user_plan(user: dict) -> dict:
    plan = user.get("plan", "free")
    trial_start = user.get("trial_start")
    # Check if trial expired
    if plan == "trial" and trial_start:
        if isinstance(trial_start, str):
            trial_start = datetime.fromisoformat(trial_start.replace("Z", "+00:00"))
        if datetime.now(timezone.utc) > trial_start + timedelta(days=TRIAL_DAYS):
            await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"plan": "free"}})
            plan = "free"
    # Count scripts this month
    month_key = get_month_key()
    month_scripts = await db.scripts.count_documents({"user_id": user["_id"], "created_at": {"$regex": f"^{month_key}"}})
    is_pro = plan in ("pro", "trial")
    remaining = FREE_MONTHLY_SCRIPTS - month_scripts if not is_pro else -1
    trial_days_left = 0
    if plan == "trial" and trial_start:
        if isinstance(trial_start, str):
            trial_start = datetime.fromisoformat(trial_start.replace("Z", "+00:00"))
        trial_days_left = max(0, TRIAL_DAYS - (datetime.now(timezone.utc) - trial_start).days)
    return {
        "plan": plan, "is_pro": is_pro, "month_scripts": month_scripts,
        "remaining": remaining, "limit": FREE_MONTHLY_SCRIPTS,
        "trial_days_left": trial_days_left,
        "allowed_pillars": None if is_pro else FREE_PILLARS,
    }

def _fingerprint_similarity(fp1: str, fp2: str) -> float:
    """Compare two device fingerprints. Returns similarity ratio 0-1."""
    if not fp1 or not fp2:
        return 0.0
    parts1 = set(fp1.lower().split("|"))
    parts2 = set(fp2.lower().split("|"))
    if not parts1 or not parts2:
        return 0.0
    intersection = parts1 & parts2
    union = parts1 | parts2
    return len(intersection) / len(union) if union else 0.0

# ===== AUTH =====
@api_router.post("/auth/register")
async def register(input: RegisterInput, response: Response):
    email = input.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")

    # Device ID anti-abuse: check if device already used trial
    grant_trial = True
    if input.device_id:
        device_used = await db.device_trials.find_one({"device_id": input.device_id})
        if device_used:
            grant_trial = False
    # Fingerprint similarity check (>85% match blocks trial)
    if grant_trial and input.device_fingerprint:
        existing_fps = await db.device_trials.find({}, {"fingerprint": 1}).to_list(200)
        for efp in existing_fps:
            stored = efp.get("fingerprint", "")
            if stored and _fingerprint_similarity(stored, input.device_fingerprint) > 0.85:
                grant_trial = False
                break

    hashed = hash_password(input.password)
    now = datetime.now(timezone.utc)
    plan = "trial" if grant_trial else "free"
    user_doc = {
        "email": email, "password_hash": hashed, "name": input.name,
        "role": "user", "specialty": "", "monthly_goal": "",
        "instagram_handle": "", "sales_mode": False,
        "plan": plan,
        "trial_start": now.isoformat() if grant_trial else None,
        "device_id": input.device_id or "",
        "device_fingerprint": input.device_fingerprint or "",
        "used_topics": [], "created_at": now
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)

    # Record device trial usage
    if grant_trial and (input.device_id or input.device_fingerprint):
        await db.device_trials.insert_one({
            "device_id": input.device_id or "",
            "fingerprint": input.device_fingerprint or "",
            "user_id": user_id,
            "created_at": now.isoformat()
        })

    access_token = create_access_token(user_id, email)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    return {"id": user_id, "email": email, "name": input.name, "role": "user", "token": access_token, "plan": plan,
            "trial_granted": grant_trial}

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
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    return {
        "id": user_id, "email": email, "name": user.get("name", ""),
        "role": user.get("role", "user"), "token": access_token,
        "specialty": user.get("specialty", ""), "monthly_goal": user.get("monthly_goal", ""),
        "instagram_handle": user.get("instagram_handle", ""), "sales_mode": user.get("sales_mode", False),
        "plan": user.get("plan", "free"),
    }

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    plan_info = await get_user_plan(user)
    return {**user, **plan_info}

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
    plan_info = await get_user_plan(user)
    if not plan_info["is_pro"]:
        raise HTTPException(status_code=403, detail="Toggle de venda é exclusivo do plano PRO")
    current = user.get("sales_mode", False)
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"sales_mode": not current}})
    return {"sales_mode": not current}

# ===== PLAN MANAGEMENT =====
@api_router.get("/plan")
async def get_plan(request: Request):
    user = await get_current_user(request)
    return await get_user_plan(user)

@api_router.post("/plan/upgrade")
async def upgrade_plan(request: Request):
    user = await get_current_user(request)
    # In production, this would integrate with Stripe/RevenueCat
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"plan": "pro"}})
    return {"plan": "pro", "message": "Upgrade realizado com sucesso!"}

@api_router.post("/plan/start-trial")
async def start_trial(request: Request):
    user = await get_current_user(request)
    if user.get("plan") == "pro":
        raise HTTPException(status_code=400, detail="Você já é PRO")
    if user.get("trial_start"):
        raise HTTPException(status_code=400, detail="Trial já utilizado")
    now = datetime.now(timezone.utc)
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"plan": "trial", "trial_start": now.isoformat()}})
    return {"plan": "trial", "trial_days_left": TRIAL_DAYS}

# ===== INSPIRATIONS (Anti-repetition) =====
INSPIRATION_POOL = {
    "tecnico": [
        "Por que o agachamento profundo é mais seguro do que você pensa",
        "A ciência por trás da hipertrofia: volume vs intensidade",
        "Como a respiração afeta sua força no supino",
        "O mito do overtraining: quando treinar mais é melhor",
        "Biomecânica do deadlift: proteja sua lombar",
        "Dormir mal destrói seus ganhos? A ciência responde",
        "Periodização ondulatória: o segredo dos atletas",
        "Por que alongar antes do treino pode te enfraquecer",
        "A verdade sobre treino em jejum para hipertrofia",
        "Como o estresse mental afeta sua recuperação muscular",
    ],
    "engracado": [
        "Tipos de pessoas no vestiário da academia",
        "Quando o PT fala 'só mais uma série' pela 5ª vez",
        "A evolução do iniciante: mês 1 vs mês 6",
        "Coisas que todo mundo faz na academia mas ninguém admite",
        "O cara que ocupa 3 equipamentos ao mesmo tempo",
        "Leg day: expectativa vs realidade",
        "Quando seu aluno diz que comeu 'certinho' no fim de semana",
        "A playlist do treino acabou e agora toca funk no fone",
        "5 desculpas criativas pra faltar no treino",
        "O selfie pós-treino que levou 47 tentativas",
    ],
    "motivacional": [
        "Disciplina > Motivação: por que consistência vence talento",
        "Você não precisa de um novo programa, precisa de consistência",
        "A dor do arrependimento é pior que a dor do treino",
        "Seu futuro eu agradece cada treino de hoje",
        "Transformação começa quando as desculpas acabam",
        "Por que os primeiros 30 dias são os mais difíceis",
        "O treino mais difícil é o que você quase não foi",
        "Resultados que ninguém vê constroem o corpo que todos admiram",
        "Mindset de campeão: como pensar como atleta",
        "A rotina vencedora: acorde, treine, repita",
    ],
    "tutorial": [
        "Agachamento perfeito em 5 passos simples",
        "Como fazer flexão corretamente (99% erra isso)",
        "Treino de costas completo com halteres em casa",
        "Guia definitivo de aquecimento pré-treino (5 minutos)",
        "Rosca direta: 3 variações para bíceps maiores",
        "Como usar o foam roller para recuperação muscular",
        "Treino de glúteos: 4 exercícios que realmente funcionam",
        "Desenvolvimento de ombros: técnica perfeita",
        "Prancha abdominal: progressão do básico ao avançado",
        "Alongamento pós-treino: rotina de 10 minutos",
    ],
    "correcao": [
        "Leg press: o erro que destrói seus joelhos",
        "Supino: por que seu ombro dói (e como corrigir)",
        "Extensora: certo vs errado para proteger a patela",
        "Remada curvada: a posição que causa hérnia de disco",
        "Agachamento: joelho pode passar da ponta do pé?",
        "Cadeira abdutora: o erro que todo mundo comete",
        "Elevação lateral: por que menos peso = mais resultado",
        "Stiff: a diferença entre alongar e machucar",
        "Rosca concentrada: o erro que anula o exercício",
        "Prancha: 3 erros que causam dor lombar",
    ],
    "venda": [
        "Últimas 3 vagas para consultoria online este mês",
        "Desafio 30 dias: transforme seu corpo com acompanhamento",
        "Por que 93% das pessoas desistem sozinhas (mas com PT não)",
        "Plano personalizado vs treino genérico: a diferença nos resultados",
        "Oferta especial: avaliação gratuita esta semana",
        "Depoimento de aluno + CTA para consultoria",
        "Seu treino não funciona? Veja o que um plano profissional muda",
        "Black Friday fitness: oferta limitada de 24h",
        "3 meses que mudaram a vida da Maria (caso real + CTA)",
        "Invista em você: consultoria com preço acessível",
    ],
    "prova_social": [
        "Como João perdeu 15kg em 4 meses (história real)",
        "Antes e depois: a transformação que virou viral",
        "Depoimento em vídeo de aluno satisfeito",
        "De sedentário a maratonista: a jornada de Ana",
        "5 resultados reais dos meus alunos este mês",
        "O aluno que não acreditava e hoje inspira outros",
        "Mãe de 3 filhos: como ela encontrou tempo para treinar",
        "Resultado de 90 dias com acompanhamento online",
        "A história de superação que me motivou como PT",
        "Compilado de feedbacks dos alunos no WhatsApp",
    ],
}

@api_router.get("/inspirations/{pillar}")
async def get_inspirations(pillar: str, request: Request):
    user = await get_current_user(request)
    pillar_key = pillar.lower().replace("/", "_").replace(" ", "_")
    pool = INSPIRATION_POOL.get(pillar_key, INSPIRATION_POOL.get("tecnico", []))
    # Get used topics for anti-repetition
    used = await db.used_topics.find({"user_id": user["_id"], "pillar": pillar_key}).to_list(100)
    used_topics = [u["topic"] for u in used]
    available = [t for t in pool if t not in used_topics]
    if len(available) < 3:
        # Reset if pool exhausted
        await db.used_topics.delete_many({"user_id": user["_id"], "pillar": pillar_key})
        available = pool
    selected = random.sample(available, min(3, len(available)))
    return {"inspirations": selected, "pillar": pillar_key}

# ===== AI SCRIPT GENERATION =====
PILLAR_PROMPTS = {
    "tecnico": "Você é um especialista em biomecânica e fisiologia. Crie um roteiro técnico que explique conceitos complexos de forma simples. Posicione o PT como autoridade.",
    "engracado": "Você é um criador de conteúdo fitness com humor. Crie um roteiro engraçado sobre situações de academia que conectem o público de forma humana.",
    "motivacional": "Você é um coach motivacional fitness. Crie um roteiro motivacional focado em disciplina, consistência e mindset de transformação.",
    "tutorial": "Você é um instrutor detalhista. Crie um roteiro tutorial passo a passo para execução correta de exercícios. Prático e útil.",
    "correcao": "Você é especialista em correção. Crie roteiro 'Certo vs Errado' mostrando erros comuns e como corrigi-los.",
    "venda": "Você é especialista em marketing fitness. Crie roteiro com CTA direto para vender o serviço do PT. Urgência e escassez.",
    "prova_social": "Você é contador de histórias de transformação. Crie roteiro baseado em depoimentos e resultados de alunos."
}

PILLAR_NAMES = {
    "tecnico": "Técnico", "engracado": "Engraçado", "motivacional": "Motivacional",
    "tutorial": "Tutorial", "correcao": "Correção", "venda": "Venda/CTA", "prova_social": "Prova Social"
}

@api_router.post("/scripts/generate")
async def generate_script(input: ScriptGenerateInput, request: Request):
    user = await get_current_user(request)
    plan_info = await get_user_plan(user)
    pillar_key = input.pillar.lower().replace("/", "_").replace(" ", "_")
    # Check plan limits
    if not plan_info["is_pro"]:
        if plan_info["remaining"] <= 0:
            raise HTTPException(status_code=403, detail=f"Limite de {FREE_MONTHLY_SCRIPTS} roteiros/mês atingido. Faça upgrade para PRO!")
        if pillar_key not in FREE_PILLARS:
            raise HTTPException(status_code=403, detail="Este pilar é exclusivo do plano PRO")
        if input.sales_mode:
            raise HTTPException(status_code=403, detail="Toggle de venda é exclusivo do plano PRO")
    system_prompt = PILLAR_PROMPTS.get(pillar_key, PILLAR_PROMPTS["tecnico"])
    sales_instruction = ""
    if input.sales_mode:
        sales_instruction = f"\n\nINCLUA CTA de venda. Meta: {input.weekly_goal or 'consultoria online'}. Hook de venda + fechamento para DM/link."
    else:
        sales_instruction = "\n\nFoque APENAS em conteúdo de valor. SEM menção a vendas."

    user_text = f"""Roteiro para Reels/Stories do Instagram para Personal Trainer.
Tema: {input.topic or 'tema livre'}
Inclua: 1) HOOK (3 segundos) 2) DESENVOLVIMENTO (3-5 pontos) 3) FECHAMENTO 4) LEGENDA com hashtags 5) DICAS DE GRAVAÇÃO{sales_instruction}"""

    try:
        chat = LlmChat(
            api_key=os.environ.get("EMERGENT_LLM_KEY", ""),
            session_id=f"kreator-{user['_id']}-{uuid.uuid4().hex[:8]}",
            system_message=system_prompt
        ).with_model("openai", "gpt-5.2")
        response_text = await chat.send_message(UserMessage(text=user_text))
        # Track used topic for anti-repetition
        if input.topic:
            await db.used_topics.insert_one({"user_id": user["_id"], "pillar": pillar_key, "topic": input.topic})

        script_doc = {
            "user_id": user["_id"],
            "pillar": pillar_key,
            "pillar_name": PILLAR_NAMES.get(pillar_key, input.pillar),
            "topic": input.topic or "Tema livre",
            "sales_mode": input.sales_mode,
            "content": response_text,
            "status": "planejado",
            "scheduled_date": None,
            "scheduled_time": None,
            "checklist": {"iluminacao": False, "audio": False, "enquadramento": False, "lente": False, "cenario": False},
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
    scripts = await db.scripts.find({"user_id": user["_id"]}, {"user_id": 0}).sort("created_at", -1).to_list(100)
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
    update_fields = {"status": new_status}
    # If scheduling, save date/time and create calendar item
    if body.get("scheduled_date"):
        update_fields["scheduled_date"] = body["scheduled_date"]
        update_fields["scheduled_time"] = body.get("scheduled_time", "18:00")
        # Auto-create calendar item
        script = await db.scripts.find_one({"_id": ObjectId(script_id)}, {"user_id": 0})
        if script:
            await db.calendar_items.insert_one({
                "user_id": user["_id"],
                "title": f"{script.get('pillar_name', '')} - {script.get('topic', '')}",
                "date": body["scheduled_date"],
                "time": body.get("scheduled_time", "18:00"),
                "pillar": script.get("pillar", ""),
                "status": new_status,
                "script_id": script_id,
                "created_at": datetime.now(timezone.utc).isoformat()
            })
    await db.scripts.update_one({"_id": ObjectId(script_id), "user_id": user["_id"]}, {"$set": update_fields})
    return {"status": new_status, "scheduled_date": update_fields.get("scheduled_date"), "scheduled_time": update_fields.get("scheduled_time")}

@api_router.put("/scripts/{script_id}/schedule")
async def reschedule_script(script_id: str, input: ScheduleInput, request: Request):
    user = await get_current_user(request)
    await db.scripts.update_one(
        {"_id": ObjectId(script_id), "user_id": user["_id"]},
        {"$set": {"scheduled_date": input.date, "scheduled_time": input.time}}
    )
    # Update or create calendar item
    existing = await db.calendar_items.find_one({"script_id": script_id, "user_id": user["_id"]})
    if existing:
        await db.calendar_items.update_one({"_id": existing["_id"]}, {"$set": {"date": input.date, "time": input.time}})
    else:
        script = await db.scripts.find_one({"_id": ObjectId(script_id)}, {"user_id": 0})
        if script:
            await db.calendar_items.insert_one({
                "user_id": user["_id"],
                "title": f"{script.get('pillar_name', '')} - {script.get('topic', '')}",
                "date": input.date, "time": input.time,
                "pillar": script.get("pillar", ""), "status": script.get("status", "gravado"),
                "script_id": script_id, "created_at": datetime.now(timezone.utc).isoformat()
            })
    return {"scheduled_date": input.date, "scheduled_time": input.time}

@api_router.put("/scripts/{script_id}/checklist")
async def update_checklist(script_id: str, request: Request):
    user = await get_current_user(request)
    body = await request.json()
    checklist = body.get("checklist", {})
    await db.scripts.update_one({"_id": ObjectId(script_id), "user_id": user["_id"]}, {"$set": {"checklist": checklist}})
    return {"checklist": checklist}

@api_router.delete("/scripts/{script_id}")
async def delete_script(script_id: str, request: Request):
    user = await get_current_user(request)
    result = await db.scripts.delete_one({"_id": ObjectId(script_id), "user_id": user["_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Roteiro não encontrado")
    # Also remove linked calendar items
    await db.calendar_items.delete_many({"script_id": script_id, "user_id": user["_id"]})
    return {"message": "Roteiro excluído"}

# ===== CALENDAR =====
@api_router.post("/calendar")
async def create_calendar_item(input: CalendarItemInput, request: Request):
    user = await get_current_user(request)
    item = {
        "user_id": user["_id"], "title": input.title, "date": input.date,
        "time": input.time or "", "pillar": input.pillar, "status": input.status,
        "script_id": input.script_id, "created_at": datetime.now(timezone.utc).isoformat()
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

@api_router.get("/calendar/day-counts")
async def get_day_counts(request: Request, month: Optional[str] = None):
    user = await get_current_user(request)
    query = {"user_id": user["_id"]}
    if month:
        query["date"] = {"$regex": f"^{month}"}
    items = await db.calendar_items.find(query, {"date": 1}).to_list(500)
    counts: dict = {}
    for i in items:
        d = i.get("date", "")
        counts[d] = counts.get(d, 0) + 1
    return counts

@api_router.put("/calendar/{item_id}")
async def update_calendar_item(item_id: str, input: CalendarItemUpdate, request: Request):
    user = await get_current_user(request)
    update_data = {k: v for k, v in input.dict().items() if v is not None}
    if update_data:
        await db.calendar_items.update_one({"_id": ObjectId(item_id), "user_id": user["_id"]}, {"$set": update_data})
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
        "user_id": user["_id"], "script_id": input.script_id,
        "views": input.views, "likes": input.likes, "comments": input.comments,
        "saves": input.saves, "dms": input.dms, "sales": input.sales,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.metrics.insert_one(metric)
    metric["_id"] = str(result.inserted_id)
    metric.pop("user_id", None)
    return metric

@api_router.get("/metrics/summary")
async def get_metrics_summary(request: Request):
    user = await get_current_user(request)
    total_scripts = await db.scripts.count_documents({"user_id": user["_id"]})
    published = await db.scripts.count_documents({"user_id": user["_id"], "status": "publicado"})
    recorded = await db.scripts.count_documents({"user_id": user["_id"], "status": "gravado"})
    edited = await db.scripts.count_documents({"user_id": user["_id"], "status": "editado"})
    planned = await db.scripts.count_documents({"user_id": user["_id"], "status": "planejado"})
    pillar_counts = {}
    for pk in PILLAR_NAMES:
        c = await db.scripts.count_documents({"user_id": user["_id"], "pillar": pk})
        if c > 0:
            pillar_counts[PILLAR_NAMES[pk]] = c
    pipeline = [
        {"$match": {"user_id": user["_id"]}},
        {"$group": {"_id": None, "total_views": {"$sum": "$views"}, "total_likes": {"$sum": "$likes"},
                    "total_comments": {"$sum": "$comments"}, "total_saves": {"$sum": "$saves"},
                    "total_dms": {"$sum": "$dms"}, "total_sales": {"$sum": "$sales"}}}
    ]
    agg = await db.metrics.aggregate(pipeline).to_list(1)
    engagement = agg[0] if agg else {"total_views": 0, "total_likes": 0, "total_comments": 0, "total_saves": 0, "total_dms": 0, "total_sales": 0}
    engagement.pop("_id", None)
    exec_rate = round((recorded + edited + published) / total_scripts * 100, 1) if total_scripts > 0 else 0
    pub_rate = round(published / total_scripts * 100, 1) if total_scripts > 0 else 0
    return {"total_scripts": total_scripts, "by_status": {"planejado": planned, "gravado": recorded, "editado": edited, "publicado": published},
            "execution_rate": exec_rate, "publication_rate": pub_rate, "pillar_counts": pillar_counts, "engagement": engagement}

# ===== DASHBOARD =====
@api_router.get("/dashboard")
async def get_dashboard(request: Request):
    user = await get_current_user(request)
    total_scripts = await db.scripts.count_documents({"user_id": user["_id"]})
    published = await db.scripts.count_documents({"user_id": user["_id"], "status": "publicado"})
    recorded = await db.scripts.count_documents({"user_id": user["_id"], "status": "gravado"})
    recent_scripts = await db.scripts.find({"user_id": user["_id"]}, {"user_id": 0, "content": 0}).sort("created_at", -1).limit(5).to_list(5)
    for s in recent_scripts:
        s["_id"] = str(s["_id"])
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_items = await db.calendar_items.count_documents({"user_id": user["_id"], "date": today})
    day_of_month = datetime.now(timezone.utc).day
    current_week = min((day_of_month - 1) // 7 + 1, 4)
    week_labels = {1: "Autoridade + Conexão", 2: "Valor + Confiança", 3: "Desejo + Urgência", 4: "Conversão"}
    return {
        "total_scripts": total_scripts, "published": published, "recorded": recorded,
        "today_items": today_items, "recent_scripts": recent_scripts,
        "sales_mode": user.get("sales_mode", False), "current_week": current_week,
        "week_label": week_labels.get(current_week, ""), "user_name": user.get("name", ""),
        "plan": (await get_user_plan(user)),
    }

# ===== BEST TIME =====
@api_router.get("/best-time")
async def get_best_time(request: Request, date: Optional[str] = None):
    await get_current_user(request)
    if date:
        try:
            dt = datetime.strptime(date, "%Y-%m-%d")
            weekday = dt.weekday()
        except ValueError:
            weekday = datetime.now().weekday()
    else:
        weekday = datetime.now().weekday()
    if weekday == 5:
        times = ["09:00", "11:00", "16:00", "19:00"]
    elif weekday == 6:
        times = ["10:00", "14:00", "17:00", "20:00"]
    else:
        times = ["06:00", "12:00", "18:00", "20:00"]
    suggested = times[2] if len(times) > 2 else times[0]
    return {"suggested_time": suggested, "all_times": times, "weekday": weekday}

# ===== NOTIFICATIONS =====
FESTIVE_DATES_BACKEND = {
    "01-01": "Ano Novo", "02-14": "Carnaval", "03-08": "Dia da Mulher",
    "05-11": "Dia das Mães", "06-12": "Dia dos Namorados", "08-10": "Dia dos Pais",
    "10-12": "Dia das Crianças", "11-29": "Black Friday", "12-25": "Natal",
}

@api_router.get("/notifications")
async def get_notifications(request: Request):
    user = await get_current_user(request)
    notifs = []
    now = datetime.now(timezone.utc)
    today = now.strftime("%Y-%m-%d")

    # 1. Festive dates coming (5-14 days ahead)
    for delta in range(5, 15):
        future = now + timedelta(days=delta)
        key = future.strftime("%m-%d")
        if key in FESTIVE_DATES_BACKEND:
            notifs.append({
                "type": "festive", "priority": "high",
                "title": f"📅 {FESTIVE_DATES_BACKEND[key]} chegando!",
                "body": f"Faltam {delta} dias. Crie conteúdo temático para aproveitar a data.",
                "date": future.strftime("%Y-%m-%d"), "action": "create_script",
            })

    # 2. Weekend without content (check Thu for Sat/Sun)
    if now.weekday() == 3:  # Thursday
        sat = (now + timedelta(days=2)).strftime("%Y-%m-%d")
        sun = (now + timedelta(days=3)).strftime("%Y-%m-%d")
        sat_count = await db.calendar_items.count_documents({"user_id": user["_id"], "date": sat})
        sun_count = await db.calendar_items.count_documents({"user_id": user["_id"], "date": sun})
        if sat_count == 0:
            notifs.append({"type": "weekend", "priority": "medium", "title": "📱 Sábado sem conteúdo!", "body": "Seus seguidores estão mais ativos no fim de semana. Agende algo!", "date": sat, "action": "open_calendar"})
        if sun_count == 0:
            notifs.append({"type": "weekend", "priority": "medium", "title": "📱 Domingo sem conteúdo!", "body": "Aproveite o engajamento alto do domingo.", "date": sun, "action": "open_calendar"})

    # 3. Scripts planned for 3+ days (reminder to record)
    stale = await db.scripts.find({"user_id": user["_id"], "status": "planejado"}).to_list(50)
    for sc in stale:
        created = sc.get("created_at", "")
        if isinstance(created, str) and created:
            try:
                created_dt = datetime.fromisoformat(created.replace("Z", "+00:00"))
                days_old = (now - created_dt).days
                if days_old >= 3:
                    notifs.append({
                        "type": "reminder", "priority": "low",
                        "title": "🎬 Roteiro esperando gravação",
                        "body": f"'{sc.get('topic', 'Roteiro')}' está planejado há {days_old} dias.",
                        "script_id": str(sc["_id"]), "action": "open_script",
                    })
            except (ValueError, TypeError):
                pass

    # 4. Publishing reminders (30min before scheduled)
    upcoming = await db.calendar_items.find({"user_id": user["_id"], "date": today}).to_list(20)
    for item in upcoming:
        t = item.get("time", "")
        if t and item.get("status") != "publicado":
            notifs.append({
                "type": "publish", "priority": "high",
                "title": f"⏰ Hora de publicar: {item.get('title', '')}",
                "body": f"Agendado para hoje às {t}",
                "action": "open_calendar",
            })

    # Sort by priority
    prio_order = {"high": 0, "medium": 1, "low": 2}
    notifs.sort(key=lambda x: prio_order.get(x.get("priority", "low"), 2))
    return {"notifications": notifs, "count": len(notifs)}

@api_router.put("/notifications/push-token")
async def save_push_token(request: Request):
    user = await get_current_user(request)
    body = await request.json()
    token = body.get("push_token", "")
    if token:
        await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"push_token": token}})
    return {"saved": True}

# ===== TRENDING =====
TRENDING_TOPICS = [
    {"title": "Treino 12-3-30 está viral", "desc": "A tendência do TikTok que conquistou as academias. Crie um roteiro técnico explicando a eficácia.", "pillar": "tecnico", "tags": ["viral", "tiktok", "cardio"]},
    {"title": "Desafio 75 Hard em alta", "desc": "O desafio de disciplina que está bombando. Crie conteúdo motivacional sobre mentalidade.", "pillar": "motivacional", "tags": ["desafio", "disciplina", "mindset"]},
    {"title": "Treino em casa pós-férias", "desc": "Muitos voltando à rotina. Tutorial de treino sem equipamento é ouro agora.", "pillar": "tutorial", "tags": ["casa", "bodyweight", "iniciante"]},
    {"title": "Mitos sobre creatina", "desc": "Creatina segue sendo o suplemento mais pesquisado. Derrube mitos com ciência.", "pillar": "tecnico", "tags": ["suplemento", "creatina", "ciência"]},
    {"title": "Antes e depois de 90 dias", "desc": "Transformações sempre engajam. Compartilhe resultados reais dos seus alunos.", "pillar": "prova_social", "tags": ["transformação", "resultados", "motivação"]},
    {"title": "Erros no leg press", "desc": "Vídeos de correção de exercícios geram muitos salvamentos. Mostre certo vs errado.", "pillar": "correcao", "tags": ["correção", "pernas", "segurança"]},
    {"title": "Receitas fit para Páscoa", "desc": "Conteúdo sazonal sempre performa. Combine fitness com alimentação temática.", "pillar": "engracado", "tags": ["receita", "sazonal", "humor"]},
    {"title": "Treino para emagrecer rápido", "desc": "Sempre em alta no Google Trends. Crie conteúdo técnico desmistificando.", "pillar": "tecnico", "tags": ["emagrecimento", "cardio", "mitos"]},
    {"title": "Yoga para quem treina pesado", "desc": "Flexibilidade e recuperação em alta. Tutorial de alongamento para hipertrofia.", "pillar": "tutorial", "tags": ["yoga", "flexibilidade", "recuperação"]},
    {"title": "Black Friday fitness", "desc": "Época ideal para vender pacotes e consultorias com desconto.", "pillar": "venda", "tags": ["promoção", "vendas", "desconto"]},
]

@api_router.get("/trending")
async def get_trending(request: Request):
    user = await get_current_user(request)
    plan_info = await get_user_plan(user)
    if not plan_info["is_pro"]:
        raise HTTPException(status_code=403, detail="Trending é exclusivo do plano PRO")
    # Return 3 random trending topics, different each time
    selected = random.sample(TRENDING_TOPICS, min(3, len(TRENDING_TOPICS)))
    return {"trending": selected}

# ===== BATCH MODE (PRO) =====
WEEK_PILLAR_MAP = {
    1: ["tecnico", "engracado", "tecnico", "tutorial", "engracado"],
    2: ["tutorial", "prova_social", "tutorial", "tecnico", "prova_social"],
    3: ["motivacional", "correcao", "motivacional", "tutorial", "correcao"],
    4: ["venda", "prova_social", "venda", "motivacional", "prova_social"],
}

@api_router.post("/batch/generate")
async def batch_generate(request: Request):
    user = await get_current_user(request)
    plan_info = await get_user_plan(user)
    if not plan_info["is_pro"]:
        raise HTTPException(status_code=403, detail="Modo Batch é exclusivo do plano PRO")
    day_of_month = datetime.now(timezone.utc).day
    current_week = min((day_of_month - 1) // 7 + 1, 4)
    pillars = WEEK_PILLAR_MAP.get(current_week, WEEK_PILLAR_MAP[1])
    results = []
    today = datetime.now(timezone.utc)
    for i, pillar_key in enumerate(pillars):
        sched_date = (today + timedelta(days=i)).strftime("%Y-%m-%d")
        weekday = (today + timedelta(days=i)).weekday()
        sched_time = "18:00" if weekday < 5 else ("16:00" if weekday == 5 else "17:00")
        script_doc = {
            "user_id": user["_id"], "pillar": pillar_key,
            "pillar_name": PILLAR_NAMES.get(pillar_key, pillar_key),
            "topic": f"Roteiro batch semana {current_week} - dia {i+1}",
            "sales_mode": user.get("sales_mode", False),
            "content": f"[Roteiro será gerado ao revisar]\n\nPilar: {PILLAR_NAMES.get(pillar_key, pillar_key)}\nSemana: {current_week}\nFoco: {['Autoridade + Conexão','Valor + Confiança','Desejo + Urgência','Conversão'][current_week-1]}",
            "status": "planejado", "scheduled_date": sched_date, "scheduled_time": sched_time,
            "checklist": {"iluminacao": False, "audio": False, "enquadramento": False, "lente": False, "cenario": False},
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        result = await db.scripts.insert_one(script_doc)
        script_doc["_id"] = str(result.inserted_id)
        script_doc.pop("user_id", None)
        # Auto calendar item
        await db.calendar_items.insert_one({
            "user_id": user["_id"], "title": f"{PILLAR_NAMES.get(pillar_key, pillar_key)} - Batch",
            "date": sched_date, "time": sched_time, "pillar": pillar_key,
            "status": "planejado", "script_id": str(result.inserted_id),
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        results.append(script_doc)
    return {"scripts": results, "count": len(results), "week": current_week}

# ===== STREAK =====
STREAK_BADGES = [
    {"days": 7, "emoji": "🔥", "label": "7 Dias"},
    {"days": 14, "emoji": "⚡", "label": "14 Dias"},
    {"days": 30, "emoji": "🏆", "label": "30 Dias"},
    {"days": 60, "emoji": "💎", "label": "60 Dias"},
    {"days": 90, "emoji": "👑", "label": "90 Dias"},
]

@api_router.get("/streak")
async def get_streak(request: Request):
    user = await get_current_user(request)
    plan_info = await get_user_plan(user)
    if not plan_info["is_pro"]:
        raise HTTPException(status_code=403, detail="Streak é exclusivo do plano PRO")
    # Count consecutive days with published content (backwards from today)
    today = datetime.now(timezone.utc)
    streak = 0
    for i in range(365):
        d = (today - timedelta(days=i)).strftime("%Y-%m-%d")
        has_pub = await db.scripts.count_documents({"user_id": user["_id"], "status": "publicado", "scheduled_date": d})
        if has_pub > 0:
            streak += 1
        elif i > 0:
            break
    # Earned badges
    earned = [b for b in STREAK_BADGES if streak >= b["days"]]
    next_badge = next((b for b in STREAK_BADGES if streak < b["days"]), None)
    return {
        "streak": streak, "earned_badges": earned,
        "next_badge": next_badge, "days_to_next": (next_badge["days"] - streak) if next_badge else 0,
    }

# ===== HOOKS BANK (PRO) =====
HOOKS_BANK = [
    {"hook": "Você está fazendo agachamento ERRADO e nem sabe", "pillar": "correcao", "metric": "saves", "score": 94},
    {"hook": "3 exercícios que NINGUÉM faz mas deveriam", "pillar": "tecnico", "metric": "saves", "score": 91},
    {"hook": "Meu aluno perdeu 20kg em 3 meses. Quer saber como?", "pillar": "prova_social", "metric": "dms", "score": 89},
    {"hook": "Não faça isso se quiser emagrecer", "pillar": "correcao", "metric": "views", "score": 88},
    {"hook": "O segredo que PTs não contam sobre hipertrofia", "pillar": "tecnico", "metric": "saves", "score": 87},
    {"hook": "Situação: seu aluno diz que 'comeu certinho' no fim de semana", "pillar": "engracado", "metric": "views", "score": 95},
    {"hook": "Se você treina há mais de 6 meses e não viu resultado...", "pillar": "motivacional", "metric": "dms", "score": 86},
    {"hook": "Últimas 3 vagas para minha consultoria este mês", "pillar": "venda", "metric": "dms", "score": 92},
    {"hook": "Faça ISSO antes de qualquer treino de perna", "pillar": "tutorial", "metric": "saves", "score": 85},
    {"hook": "A real sobre creatina que ninguém fala", "pillar": "tecnico", "metric": "views", "score": 90},
    {"hook": "Antes e depois de 90 dias. Resultados REAIS", "pillar": "prova_social", "metric": "views", "score": 93},
    {"hook": "Por que você NÃO precisa de 2h na academia", "pillar": "motivacional", "metric": "saves", "score": 84},
]

@api_router.get("/hooks")
async def get_hooks(request: Request, pillar: Optional[str] = None, sort_by: Optional[str] = None):
    user = await get_current_user(request)
    plan_info = await get_user_plan(user)
    if not plan_info["is_pro"]:
        raise HTTPException(status_code=403, detail="Banco de Hooks é exclusivo do plano PRO")
    hooks = HOOKS_BANK[:]
    if pillar:
        hooks = [h for h in hooks if h["pillar"] == pillar]
    if sort_by in ("views", "saves", "dms"):
        hooks = [h for h in hooks if h["metric"] == sort_by]
    hooks.sort(key=lambda x: x["score"], reverse=True)
    return {"hooks": hooks}

# ===== MONTHLY REPORT =====
@api_router.get("/report/monthly")
async def get_monthly_report(request: Request, month: Optional[str] = None):
    user = await get_current_user(request)
    plan_info = await get_user_plan(user)
    if not plan_info["is_pro"]:
        raise HTTPException(status_code=403, detail="Relatório mensal é exclusivo do plano PRO")
    if not month:
        month = datetime.now(timezone.utc).strftime("%Y-%m")
    total = await db.scripts.count_documents({"user_id": user["_id"], "created_at": {"$regex": f"^{month}"}})
    published = await db.scripts.count_documents({"user_id": user["_id"], "status": "publicado", "created_at": {"$regex": f"^{month}"}})
    # Pillar breakdown
    pillar_data = {}
    for pk in PILLAR_NAMES:
        c = await db.scripts.count_documents({"user_id": user["_id"], "pillar": pk, "created_at": {"$regex": f"^{month}"}})
        if c > 0:
            pillar_data[PILLAR_NAMES[pk]] = c
    best_pillar = max(pillar_data, key=pillar_data.get) if pillar_data else "N/A"
    # Engagement totals
    pipeline = [
        {"$match": {"user_id": user["_id"], "created_at": {"$regex": f"^{month}"}}},
        {"$group": {"_id": None, "views": {"$sum": "$views"}, "likes": {"$sum": "$likes"}, "comments": {"$sum": "$comments"}, "saves": {"$sum": "$saves"}, "dms": {"$sum": "$dms"}, "sales": {"$sum": "$sales"}}}
    ]
    agg = await db.metrics.aggregate(pipeline).to_list(1)
    engagement = agg[0] if agg else {"views": 0, "likes": 0, "comments": 0, "saves": 0, "dms": 0, "sales": 0}
    engagement.pop("_id", None)
    exec_rate = round(published / total * 100, 1) if total > 0 else 0
    return {
        "month": month, "total_scripts": total, "published": published,
        "execution_rate": exec_rate, "pillar_breakdown": pillar_data,
        "best_pillar": best_pillar, "engagement": engagement,
    }

# ===== SUBTITLES/LEGENDAS =====
@api_router.post("/subtitles/transcribe")
async def transcribe_text(request: Request):
    """Transcribe text input to subtitle format (SRT). Economizes credits by accepting text directly."""
    user = await get_current_user(request)
    body = await request.json()
    text = body.get("text", "")
    duration = body.get("duration", 60)  # video duration in seconds
    style = body.get("style", "basico")  # basico, karaoke, bloco, minimalista, bold
    if not text:
        raise HTTPException(status_code=400, detail="Texto é obrigatório")
    # Split text into subtitle segments
    words = text.split()
    segments = []
    words_per_segment = 6
    total_segments = max(1, len(words) // words_per_segment + (1 if len(words) % words_per_segment else 0))
    segment_duration = duration / total_segments
    for i in range(total_segments):
        start_idx = i * words_per_segment
        end_idx = min(start_idx + words_per_segment, len(words))
        segment_text = " ".join(words[start_idx:end_idx])
        start_time = i * segment_duration
        end_time = min((i + 1) * segment_duration, duration)
        segments.append({
            "index": i + 1,
            "start": round(start_time, 2),
            "end": round(end_time, 2),
            "text": segment_text,
            "start_srt": _seconds_to_srt(start_time),
            "end_srt": _seconds_to_srt(end_time),
        })
    # Generate SRT format
    srt_lines = []
    for seg in segments:
        srt_lines.append(str(seg["index"]))
        srt_lines.append(f"{seg['start_srt']} --> {seg['end_srt']}")
        srt_lines.append(seg["text"])
        srt_lines.append("")
    srt_content = "\n".join(srt_lines)
    # Save to DB
    sub_doc = {
        "user_id": user["_id"],
        "text": text,
        "duration": duration,
        "style": style,
        "segments": segments,
        "srt": srt_content,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.subtitles.insert_one(sub_doc)
    sub_doc["_id"] = str(result.inserted_id)
    sub_doc.pop("user_id", None)
    return sub_doc

def _seconds_to_srt(seconds: float) -> str:
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    ms = int((seconds % 1) * 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

@api_router.get("/subtitles")
async def get_subtitles(request: Request):
    user = await get_current_user(request)
    subs = await db.subtitles.find({"user_id": user["_id"]}, {"user_id": 0}).sort("created_at", -1).to_list(50)
    for s in subs:
        s["_id"] = str(s["_id"])
    return subs

@api_router.get("/subtitles/{sub_id}")
async def get_subtitle(sub_id: str, request: Request):
    user = await get_current_user(request)
    sub = await db.subtitles.find_one({"_id": ObjectId(sub_id), "user_id": user["_id"]}, {"user_id": 0})
    if not sub:
        raise HTTPException(status_code=404, detail="Legenda não encontrada")
    sub["_id"] = str(sub["_id"])
    return sub

@api_router.delete("/subtitles/{sub_id}")
async def delete_subtitle(sub_id: str, request: Request):
    user = await get_current_user(request)
    result = await db.subtitles.delete_one({"_id": ObjectId(sub_id), "user_id": user["_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Legenda não encontrada")
    return {"message": "Legenda excluída"}

@api_router.post("/subtitles/from-script/{script_id}")
async def generate_subtitles_from_script(script_id: str, request: Request):
    """Generate subtitles from an existing script's content."""
    user = await get_current_user(request)
    body = await request.json()
    duration = body.get("duration", 60)
    style = body.get("style", "basico")
    script = await db.scripts.find_one({"_id": ObjectId(script_id), "user_id": user["_id"]})
    if not script:
        raise HTTPException(status_code=404, detail="Roteiro não encontrado")
    # Extract main content (remove headers/formatting)
    content = script.get("content", "")
    # Split into segments
    words = content.split()
    segments = []
    words_per_segment = 6
    total_segments = max(1, len(words) // words_per_segment + (1 if len(words) % words_per_segment else 0))
    segment_duration = duration / total_segments
    for i in range(total_segments):
        start_idx = i * words_per_segment
        end_idx = min(start_idx + words_per_segment, len(words))
        segment_text = " ".join(words[start_idx:end_idx])
        start_time = i * segment_duration
        end_time = min((i + 1) * segment_duration, duration)
        segments.append({
            "index": i + 1, "start": round(start_time, 2), "end": round(end_time, 2),
            "text": segment_text, "start_srt": _seconds_to_srt(start_time), "end_srt": _seconds_to_srt(end_time),
        })
    srt_lines = []
    for seg in segments:
        srt_lines.extend([str(seg["index"]), f"{seg['start_srt']} --> {seg['end_srt']}", seg["text"], ""])
    srt_content = "\n".join(srt_lines)
    sub_doc = {
        "user_id": user["_id"], "text": content, "duration": duration, "style": style,
        "segments": segments, "srt": srt_content, "script_id": script_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.subtitles.insert_one(sub_doc)
    sub_doc["_id"] = str(result.inserted_id)
    sub_doc.pop("user_id", None)
    return sub_doc

app.include_router(api_router)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@kreator.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "kreator2024")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "email": admin_email, "password_hash": hash_password(admin_password),
            "name": "Admin KREATOR", "role": "admin", "specialty": "", "monthly_goal": "",
            "instagram_handle": "", "sales_mode": False, "used_topics": [],
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin criado: {admin_email}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
