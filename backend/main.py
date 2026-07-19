from datetime import date, datetime, time
from enum import Enum
import hashlib
import os
import secrets
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


app = FastAPI(
    title="PITLANE CRM API",
    description="API вертикальной CRM для автосервиса",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class OrderStatus(str, Enum):
    planned = "Запланирован"
    diagnostics = "Диагностика"
    approval = "Согласование"
    in_progress = "В работе"
    ready = "Готов к выдаче"
    completed = "Завершён"


class UserRole(str, Enum):
    admin = "admin"
    manager = "manager"
    mechanic = "mechanic"


class LoginRequest(BaseModel):
    email: str
    password: str


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    role: UserRole


class UserPublic(BaseModel):
    id: int
    name: str
    email: str
    role: UserRole
    active: bool
    created_at: datetime


class UserRecord(UserPublic):
    password_hash: str


class LoginResponse(BaseModel):
    token: str
    user: UserPublic


class WorkOrderCreate(BaseModel):
    client: str = Field(min_length=2)
    phone: str
    car: str
    license_plate: str
    service: str
    visit_date: date
    visit_time: time
    employee: str
    service_post: str
    estimated_total: int = Field(ge=0)


class WorkOrder(WorkOrderCreate):
    id: int
    number: str
    status: OrderStatus = OrderStatus.planned
    note: Optional[str] = None


orders: list[WorkOrder] = [
    WorkOrder(
        id=1, number="ЗН-0418", client="Алексей Воронов",
        phone="+7 914 555-20-18", car="BMW X5", license_plate="А123ВС 138",
        service="Плановое ТО", visit_date=date(2026, 7, 18), visit_time=time(9, 0),
        employee="Илья С.", service_post="Пост 1", estimated_total=28400,
        status=OrderStatus.in_progress,
    ),
    WorkOrder(
        id=2, number="ЗН-0419", client="Мария Белова",
        phone="+7 902 177-48-22", car="Toyota RAV4", license_plate="М826ОР 38",
        service="Диагностика подвески", visit_date=date(2026, 7, 18), visit_time=time(10, 30),
        employee="Денис К.", service_post="Пост 3", estimated_total=12500,
        status=OrderStatus.diagnostics,
    ),
]


def hash_password(password: str, salt: Optional[str] = None) -> str:
    actual_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), actual_salt.encode("utf-8"), 210_000
    ).hex()
    return f"{actual_salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    salt, expected = stored.split("$", 1)
    actual = hash_password(password, salt).split("$", 1)[1]
    return secrets.compare_digest(actual, expected)


default_admin_email = os.getenv("PITLANE_ADMIN_EMAIL", "admin@pitlane.local").lower()
default_admin_password = os.getenv("PITLANE_ADMIN_PASSWORD", "Pitlane2026!")

# Demo storage is initialized on process start; replace it with a database in production.
users: list[UserRecord] = [
    UserRecord(
        id=1,
        name="Администратор PITLANE",
        email=default_admin_email,
        role=UserRole.admin,
        active=True,
        created_at=datetime.now(),
        password_hash=hash_password(default_admin_password),
    ),
    UserRecord(
        id=2,
        name="Антон Морозов",
        email="manager@pitlane.local",
        role=UserRole.manager,
        active=True,
        created_at=datetime.now(),
        password_hash=hash_password("Manager2026!"),
    ),
]

sessions: dict[str, int] = {}


def public_user(user: UserRecord) -> UserPublic:
    return UserPublic(**user.model_dump(exclude={"password_hash"}))


def current_user(authorization: Optional[str] = Header(default=None)) -> UserRecord:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Требуется авторизация")
    token = authorization.removeprefix("Bearer ").strip()
    user_id = sessions.get(token)
    user = next((item for item in users if item.id == user_id), None)
    if user is None or not user.active:
        raise HTTPException(status_code=401, detail="Сессия недействительна")
    return user


def admin_user(user: UserRecord = Depends(current_user)) -> UserRecord:
    if user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    return user


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest) -> LoginResponse:
    email = payload.email.strip().lower()
    user = next((item for item in users if item.email == email), None)
    if user is None or not user.active or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")
    token = secrets.token_urlsafe(32)
    sessions[token] = user.id
    return LoginResponse(token=token, user=public_user(user))


@app.get("/api/auth/me", response_model=UserPublic)
def me(user: UserRecord = Depends(current_user)) -> UserPublic:
    return public_user(user)


@app.post("/api/auth/logout", status_code=204)
def logout(
    authorization: Optional[str] = Header(default=None),
    user: UserRecord = Depends(current_user),
) -> None:
    del user
    if authorization:
        sessions.pop(authorization.removeprefix("Bearer ").strip(), None)


@app.get("/api/admin/users", response_model=list[UserPublic])
def list_users(admin: UserRecord = Depends(admin_user)) -> list[UserPublic]:
    del admin
    return [public_user(user) for user in users]


@app.post("/api/admin/users", response_model=UserPublic, status_code=201)
def create_user(payload: UserCreate, admin: UserRecord = Depends(admin_user)) -> UserPublic:
    del admin
    email = payload.email.strip().lower()
    if any(user.email == email for user in users):
        raise HTTPException(status_code=409, detail="Пользователь с таким email уже существует")
    user = UserRecord(
        id=max((item.id for item in users), default=0) + 1,
        name=payload.name.strip(),
        email=email,
        role=payload.role,
        active=True,
        created_at=datetime.now(),
        password_hash=hash_password(payload.password),
    )
    users.append(user)
    return public_user(user)


@app.patch("/api/admin/users/{user_id}/active", response_model=UserPublic)
def set_user_active(
    user_id: int,
    active: bool,
    admin: UserRecord = Depends(admin_user),
) -> UserPublic:
    user = next((item for item in users if item.id == user_id), None)
    if user is None:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    if user.id == admin.id and not active:
        raise HTTPException(status_code=400, detail="Нельзя заблокировать собственный аккаунт")
    user.active = active
    return public_user(user)


@app.get("/api/orders", response_model=list[WorkOrder])
def list_orders(
    status: Optional[OrderStatus] = None,
    user: UserRecord = Depends(current_user),
) -> list[WorkOrder]:
    del user
    if status is None:
        return orders
    return [order for order in orders if order.status == status]


@app.post("/api/orders", response_model=WorkOrder, status_code=201)
def create_order(
    payload: WorkOrderCreate,
    user: UserRecord = Depends(current_user),
) -> WorkOrder:
    del user
    next_id = max((order.id for order in orders), default=0) + 1
    order = WorkOrder(
        **payload.model_dump(),
        id=next_id,
        number=f"ЗН-{417 + next_id:04d}",
    )
    orders.append(order)
    return order


@app.patch("/api/orders/{order_id}/status", response_model=WorkOrder)
def update_order_status(
    order_id: int,
    status: OrderStatus,
    user: UserRecord = Depends(current_user),
) -> WorkOrder:
    del user
    order = next((item for item in orders if item.id == order_id), None)
    if order is None:
        raise HTTPException(status_code=404, detail="Заказ-наряд не найден")
    order.status = status
    return order


@app.get("/api/dashboard")
def dashboard(user: UserRecord = Depends(current_user)) -> dict:
    del user
    active = [order for order in orders if order.status != OrderStatus.completed]
    return {
        "appointments_today": 8,
        "active_orders": len(active) + 3,
        "revenue_today": 126_800,
        "average_receipt": 15_850,
        "service_load": 76,
        "ready_for_delivery": 3,
    }
