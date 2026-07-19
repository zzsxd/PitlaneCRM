import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Bell, CalendarDays, CarFront, ChevronDown, ChevronLeft, ChevronRight,
  CircleDollarSign, Clock3, FileText, Gauge, LayoutDashboard, Menu, MoreHorizontal,
  Plus, Search, Settings, Sparkles, Users, Wrench, X, ArrowUpRight, Check,
  Phone, Mail, Hash, CircleUserRound, ClipboardList, PackageCheck,
  ShieldCheck, LogOut, Eye, EyeOff, KeyRound, UserPlus, UserCheck, UserX
} from "lucide-react";
import "./styles.css";

const nav = [
  { label: "Обзор", icon: LayoutDashboard },
  { label: "Календарь", icon: CalendarDays, count: 8 },
  { label: "Заказ-наряды", icon: ClipboardList, count: 12 },
  { label: "Клиенты", icon: Users },
  { label: "Автомобили", icon: CarFront },
  { label: "Услуги и склад", icon: PackageCheck },
  { label: "Документы", icon: FileText },
  { label: "Аналитика", icon: Gauge },
  { label: "Администрирование", icon: ShieldCheck, adminOnly: true },
];

const initialOrders = [
  {
    id: "ЗН-0418", time: "09:00", duration: "1ч 30м", client: "Алексей Воронов",
    phone: "+7 914 555-20-18", car: "BMW X5", meta: "2019 · А123ВС 138", service: "Плановое ТО",
    employee: "Илья С.", total: 28400, status: "В работе", post: "Пост 1", color: "#c8ff3d"
  },
  {
    id: "ЗН-0419", time: "10:30", duration: "2ч", client: "Мария Белова",
    phone: "+7 902 177-48-22", car: "Toyota RAV4", meta: "2021 · М826ОР 38", service: "Диагностика подвески",
    employee: "Денис К.", total: 12500, status: "Диагностика", post: "Пост 3", color: "#8b7dff"
  },
  {
    id: "ЗН-0420", time: "12:00", duration: "45м", client: "Сергей Орлов",
    phone: "+7 950 102-90-11", car: "Kia Sportage", meta: "2020 · К440ТН 138", service: "Замена тормозных колодок",
    employee: "Антон Р.", total: 8600, status: "Ожидает", post: "Пост 2", color: "#ffbd59"
  },
  {
    id: "ЗН-0421", time: "14:00", duration: "3ч", client: "Роман Ким",
    phone: "+7 924 602-11-07", car: "Mercedes C200", meta: "2018 · Е007КХ 38", service: "Ремонт системы охлаждения",
    employee: "Илья С.", total: 34700, status: "Согласование", post: "Пост 4", color: "#ff6b55"
  },
  {
    id: "ЗН-0422", time: "16:30", duration: "1ч", client: "Ольга Миронова",
    phone: "+7 964 224-16-09", car: "Hyundai Tucson", meta: "2022 · Т912РА 138", service: "Замена масла и фильтров",
    employee: "Денис К.", total: 7200, status: "Запланирован", post: "Пост 3", color: "#6dd6ff"
  }
];

const money = (value) => new Intl.NumberFormat("ru-RU").format(value) + " ₽";

function App() {
  const [session, setSession] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pitlane_session")) || null;
    } catch {
      return null;
    }
  });
  const [active, setActive] = useState("Обзор");
  const [orders, setOrders] = useState(initialOrders);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    {id: 1, title: "Требуется согласование", text: "Mercedes C200 · ремонт на 34 700 ₽", time: "5 минут назад", section: "Заказ-наряды", tone: "danger", unread: true},
    {id: 2, title: "Автомобиль готов к выдаче", text: "BMW X5 · клиенту отправлено уведомление", time: "18 минут назад", section: "Заказ-наряды", tone: "success", unread: true},
    {id: 3, title: "Низкий остаток на складе", text: "Тормозные колодки Toyota · осталось 3 шт.", time: "42 минуты назад", section: "Услуги и склад", tone: "warning", unread: true},
    {id: 4, title: "Новая запись на сервис", text: "Hyundai Tucson · завтра в 10:30", time: "Сегодня, 08:14", section: "Календарь", tone: "info", unread: false},
  ]);
  const [toast, setToast] = useState("");
  const [mobileNav, setMobileNav] = useState(false);

  const filtered = useMemo(() => orders.filter(o =>
    `${o.client} ${o.car} ${o.id} ${o.service}`.toLowerCase().includes(query.toLowerCase())
  ), [orders, query]);

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const handleLogin = (auth) => {
    localStorage.setItem("pitlane_session", JSON.stringify(auth));
    setSession(auth);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {Authorization: `Bearer ${session.token}`},
      });
    } catch {
      // The local session must still be cleared if the API is unavailable.
    }
    localStorage.removeItem("pitlane_session");
    setSession(null);
    setActive("Обзор");
  };

  const openNotification = (notification) => {
    setNotifications(prev => prev.map(item => item.id === notification.id ? {...item, unread: false} : item));
    setActive(notification.section);
    setShowNotifications(false);
    setMobileNav(false);
  };

  const createOrder = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const order = {
      id: `ЗН-0${423 + orders.length - 5}`,
      time: data.get("time") || "11:00",
      duration: "1ч 30м",
      client: data.get("client") || "Новый клиент",
      phone: data.get("phone") || "+7 900 000-00-00",
      car: data.get("car") || "Автомобиль",
      meta: `${data.get("year") || "2020"} · ${data.get("plate") || "—"}`,
      service: data.get("service") || "Диагностика",
      employee: data.get("employee") || "Илья С.",
      total: Number(data.get("total")) || 5000,
      status: "Запланирован",
      post: data.get("post") || "Пост 1",
      color: "#6dd6ff"
    };
    setOrders(prev => [...prev, order]);
    setShowCreate(false);
    notify(`${order.id} добавлен в расписание`);
  };

  if (!session) {
    return <LoginPage onLogin={handleLogin}/>;
  }

  const roleNames = {admin: "Администратор", manager: "Управляющий", mechanic: "Мастер"};
  const initials = session.user.name.split(" ").map(part => part[0]).join("").slice(0, 2).toUpperCase();
  const visibleNav = nav.filter(item => !item.adminOnly || session.user.role === "admin");

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Wrench size={18} strokeWidth={2.6} /></div>
          <div><b>PITLANE</b><span>service crm</span></div>
          <button className="icon-btn close-nav" onClick={() => setMobileNav(false)}><X size={18}/></button>
        </div>
        <nav>
          <p className="nav-label">РАБОЧЕЕ ПРОСТРАНСТВО</p>
          {visibleNav.map(({label, icon: Icon, count}) => (
            <button key={label} className={active === label ? "active" : ""} onClick={() => {setActive(label); setMobileNav(false);}}>
              <Icon size={19}/><span>{label}</span>{count && <em>{count}</em>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="capacity">
            <div><span>Загрузка сервиса</span><b>76%</b></div>
            <div className="progress"><i/></div>
            <small>4 из 5 постов заняты</small>
          </div>
          <div className="profile">
            <span className="avatar">{initials}</span>
            <span><b>{session.user.name}</b><small>{roleNames[session.user.role]}</small></span>
            <button className="logout-button" title="Выйти" onClick={handleLogout}><LogOut size={17}/></button>
          </div>
        </div>
      </aside>

      <main>
        <header>
          <button className="icon-btn menu-btn" onClick={() => setMobileNav(true)}><Menu size={20}/></button>
          <div className="global-search">
            <Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Найти клиента, авто или заказ..." />
            <kbd>⌘ K</kbd>
          </div>
          <div className="header-actions">
            <div className="notifications-wrap">
              <button className={`icon-btn ${showNotifications ? "active" : ""}`} aria-label="Уведомления" aria-expanded={showNotifications} onClick={() => setShowNotifications(value => !value)}>
                <Bell size={19}/>{notifications.some(item => item.unread) && <i/>}
              </button>
              {showNotifications && <NotificationsPopover
                notifications={notifications}
                onOpen={openNotification}
                onReadAll={() => setNotifications(prev => prev.map(item => ({...item, unread: false})))}
                onClose={() => setShowNotifications(false)}
              />}
            </div>
            <button className="date-button"><CalendarDays size={18}/><span>18 июля, суббота</span><ChevronDown size={15}/></button>
            <button className="primary" onClick={() => setShowCreate(true)}><Plus size={19}/> Новая запись</button>
          </div>
        </header>

        <div className="content">
          {active === "Обзор" ? <>
          <section className="welcome">
            <div>
              <p className="eyebrow"><span/> СУББОТА, 18 ИЮЛЯ</p>
              <h1>Доброе утро, Антон</h1>
              <p>Сегодня 8 записей и 3 автомобиля готовы к выдаче.</p>
            </div>
            <button className="ghost"><FileText size={17}/> Сформировать отчёт</button>
          </section>

          <section className="stats">
            <Stat icon={CalendarDays} label="Записей сегодня" value="8" note="+2 со вчера" trend />
            <Stat icon={Wrench} label="В работе" value="5" note="на 4 постах" />
            <Stat icon={CircleDollarSign} label="Выручка за день" value="126 800 ₽" note="+12,4%" trend />
            <Stat icon={Clock3} label="Средний чек" value="15 850 ₽" note="+8,1%" trend />
          </section>

          <section className="dashboard-grid">
            <div className="panel schedule">
              <div className="panel-head">
                <div><h2>Расписание на сегодня</h2><p>5 ближайших записей из 8</p></div>
                <div className="head-tools">
                  <button className="seg active">Список</button><button className="seg">Посты</button>
                  <button className="small-link">Все записи <ArrowUpRight size={15}/></button>
                </div>
              </div>
              <div className="orders-head"><span>ВРЕМЯ</span><span>КЛИЕНТ И АВТОМОБИЛЬ</span><span>УСЛУГА</span><span>МАСТЕР</span><span>СТАТУС</span><span>СУММА</span></div>
              <div className="orders">
                {filtered.map(order => <OrderRow key={order.id} order={order} onClick={() => setSelected(order)} />)}
                {!filtered.length && <div className="empty"><Search size={24}/><p>Ничего не найдено</p></div>}
              </div>
            </div>

            <aside className="right-stack">
              <div className="panel workload">
                <div className="panel-head"><div><h2>Загрузка постов</h2><p>На текущий момент</p></div><button className="icon-btn"><MoreHorizontal size={18}/></button></div>
                <div className="load-number"><b>76%</b><span>средняя<br/>загрузка</span></div>
                <div className="bars">
                  {[["Пост 1", 92, "BMW X5"], ["Пост 2", 64, "Kia Sportage"], ["Пост 3", 83, "Toyota RAV4"], ["Пост 4", 48, "Mercedes C200"], ["Пост 5", 0, "Свободен"]].map(([name, width, car]) => (
                    <div className="bar-row" key={name}><div><span>{name}</span><small>{car}</small></div><div className="bar"><i style={{width: `${width}%`}}/></div><b>{width ? width + "%" : "—"}</b></div>
                  ))}
                </div>
              </div>
              <div className="panel ready">
                <div className="ready-icon"><Check size={19}/></div>
                <div><b>3 авто готовы к выдаче</b><span>Ожидают звонка клиенту</span></div>
                <button onClick={() => notify("Открыт список автомобилей к выдаче")}><ChevronRight size={18}/></button>
              </div>
            </aside>
          </section>

          <section className="bottom-grid">
            <div className="panel attention">
              <div className="panel-head"><div><h2>Требуют внимания</h2><p>Задачи, которые нельзя пропустить</p></div><span className="badge">4</span></div>
              <div className="attention-list">
                <Attention color="#ff6b55" title="Ожидает согласования" text="Mercedes C200 · Роман Ким" meta="34 700 ₽" />
                <Attention color="#ffbd59" title="Запчасти задерживаются" text="Audi Q7 · Павел Нестеров" meta="до 20 июля" />
                <Attention color="#8b7dff" title="Перезвонить клиенту" text="Toyota Camry · Анна Крылова" meta="в 15:30" />
              </div>
            </div>
            <div className="panel revenue">
              <div className="panel-head">
                <div><h2>Выручка недели</h2><p>План выполнен на 82%</p></div>
                <div><b>684 200 ₽</b><span>из 830 000 ₽</span></div>
              </div>
              <div className="chart">
                {[42, 58, 53, 74, 66, 88, 48].map((h, i) => <div key={i} className={i === 5 ? "today" : ""}><i style={{height: h + "%"}}/><span>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"][i]}</span></div>)}
              </div>
            </div>
          </section>
          </> : active === "Администрирование" ? <AdminSection session={session} notify={notify}/> : <CRMSection
            active={active}
            orders={filtered}
            onOrder={setSelected}
            onVehicle={setSelectedVehicle}
            onCreate={() => setShowCreate(true)}
            notify={notify}
          />}
        </div>
      </main>

      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onSubmit={createOrder}/>}
      {selected && <OrderDrawer order={selected} onClose={() => setSelected(null)} onStatus={() => {notify("Статус заказа обновлён"); setSelected(null);}}/>}
      {selectedVehicle && <VehicleDrawer vehicle={selectedVehicle} onClose={() => setSelectedVehicle(null)} onCreate={() => {setSelectedVehicle(null); setShowCreate(true);}}/>}
      {toast && <div className="toast"><Check size={17}/>{toast}</div>}
    </div>
  );
}

function Stat({icon: Icon, label, value, note, trend}) {
  return <div className="stat-card">
    <div className="stat-icon"><Icon size={20}/></div>
    <div><span>{label}</span><b>{value}</b></div>
    <small className={trend ? "positive" : ""}>{trend && "↗ "}{note}</small>
  </div>;
}

function OrderRow({order, onClick}) {
  return <button className="order-row" onClick={onClick}>
    <span className="order-time"><b>{order.time}</b><small>{order.duration}</small></span>
    <span className="client"><i style={{background: order.color}}>{order.client.split(" ").map(x=>x[0]).join("")}</i><span><b>{order.client}</b><small>{order.car} · {order.meta.split(" · ")[1]}</small></span></span>
    <span className="service"><b>{order.service}</b><small>{order.id} · {order.post}</small></span>
    <span className="employee"><CircleUserRound size={16}/>{order.employee}</span>
    <span><em className={`status s-${order.status.toLowerCase().replace(" ", "-")}`}>{order.status}</em></span>
    <span className="sum">{money(order.total)}<ChevronRight size={16}/></span>
  </button>;
}

function Attention({color, title, text, meta}) {
  return <button><i style={{background: color}}/><span><b>{title}</b><small>{text}</small></span><em>{meta}</em><ChevronRight size={16}/></button>;
}

function NotificationsPopover({notifications, onOpen, onReadAll, onClose}) {
  const unread = notifications.filter(item => item.unread).length;
  const toneIcons = {
    danger: Wrench,
    success: Check,
    warning: PackageCheck,
    info: CalendarDays,
  };

  return <div className="notifications-popover">
    <div className="notifications-head">
      <div><h3>Уведомления</h3><span>{unread ? `${unread} новых` : "Нет непрочитанных"}</span></div>
      <button className="notification-close" aria-label="Закрыть уведомления" onClick={onClose}><X size={18}/></button>
    </div>
    <div className="notifications-list">
      {notifications.map(item => {
        const ToneIcon = toneIcons[item.tone];
        return <button className={item.unread ? "unread" : ""} key={item.id} onClick={() => onOpen(item)}>
          <span className={`notification-icon tone-${item.tone}`}><ToneIcon size={17}/></span>
          <span className="notification-copy"><b>{item.title}</b><span>{item.text}</span><small>{item.time}</small></span>
          {item.unread && <i/>}
        </button>;
      })}
    </div>
    <div className="notifications-footer">
      <button onClick={onReadAll} disabled={!unread}><Check size={15}/> Отметить всё прочитанным</button>
      <span>{notifications.length} события</span>
    </div>
  </div>;
}

function LoginPage({onLogin}) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({email: data.get("email"), password: data.get("password")}),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || "Не удалось войти");
      onLogin(payload);
    } catch (requestError) {
      setError(requestError.message === "Failed to fetch"
        ? "API недоступен. Запустите backend на порту 8001."
        : requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return <main className="login-page">
    <section className="login-visual">
      <div className="login-brand"><div className="brand-mark"><Wrench size={22}/></div><div><b>PITLANE</b><span>SERVICE CRM</span></div></div>
      <div className="login-copy">
        <p className="eyebrow"><span/> УПРАВЛЕНИЕ АВТОСЕРВИСОМ</p>
        <h1>Сервис под полным<br/>контролем</h1>
        <p>Записи, заказ-наряды, загрузка постов и клиентская история — в едином рабочем пространстве.</p>
      </div>
      <div className="login-metrics">
        <div><b>76%</b><span>загрузка постов</span></div>
        <div><b>8</b><span>записей сегодня</span></div>
        <div><b>5</b><span>авто в работе</span></div>
      </div>
      <div className="login-grid-lines"/>
    </section>
    <section className="login-form-side">
      <form className="login-card" onSubmit={submit}>
        <div className="login-mobile-brand"><div className="brand-mark"><Wrench size={19}/></div><b>PITLANE</b></div>
        <div className="login-icon"><KeyRound size={24}/></div>
        <h2>Вход в систему</h2>
        <p>Используйте аккаунт, выданный администратором</p>
        <label><span>Электронная почта</span><div className="auth-input"><Mail size={18}/><input name="email" type="email" defaultValue="admin@pitlane.local" required autoComplete="username"/></div></label>
        <label><span>Пароль</span><div className="auth-input"><KeyRound size={18}/><input name="password" type={showPassword ? "text" : "password"} defaultValue="Pitlane2026!" required autoComplete="current-password"/><button type="button" onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>
        {error && <div className="auth-error">{error}</div>}
        <button className="primary login-submit" disabled={loading}>{loading ? "Проверяем..." : "Войти в PITLANE"}<ChevronRight size={18}/></button>
        <div className="demo-access"><ShieldCheck size={16}/><span><b>Демо-администратор</b><small>admin@pitlane.local · Pitlane2026!</small></span></div>
      </form>
      <p className="login-footer">Защищённое рабочее пространство · PITLANE CRM</p>
    </section>
  </main>;
}

function AdminSection({session, notify}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [error, setError] = useState("");

  const authHeaders = {Authorization: `Bearer ${session.token}`};

  const loadUsers = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/users", {headers: authHeaders});
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || "Не удалось загрузить аккаунты");
      setUsers(payload);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  const createUser = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/users", {
      method: "POST",
      headers: {...authHeaders, "Content-Type": "application/json"},
      body: JSON.stringify({
        name: data.get("name"),
        email: data.get("email"),
        password: data.get("password"),
        role: data.get("role"),
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.detail || "Не удалось создать аккаунт");
      return;
    }
    setUsers(prev => [...prev, payload]);
    setShowCreateUser(false);
    notify(`Аккаунт ${payload.email} создан`);
  };

  const toggleUser = async (user) => {
    const response = await fetch(`/api/admin/users/${user.id}/active?active=${!user.active}`, {
      method: "PATCH",
      headers: authHeaders,
    });
    const payload = await response.json();
    if (!response.ok) {
      notify(payload.detail || "Не удалось изменить аккаунт");
      return;
    }
    setUsers(prev => prev.map(item => item.id === payload.id ? payload : item));
    notify(payload.active ? "Аккаунт активирован" : "Аккаунт заблокирован");
  };

  const roleNames = {admin: "Администратор", manager: "Управляющий", mechanic: "Мастер"};

  return <>
    <section className="section-title">
      <div><p className="eyebrow"><span/> БЕЗОПАСНОСТЬ И ДОСТУП</p><h1>Администрирование</h1><p>Выдавайте аккаунты сотрудникам и управляйте уровнем доступа.</p></div>
      <button className="primary" onClick={() => setShowCreateUser(true)}><UserPlus size={18}/> Выдать аккаунт</button>
    </section>
    <section className="stats compact-stats">
      <Stat icon={Users} label="Всего аккаунтов" value={String(users.length)} note="в системе"/>
      <Stat icon={UserCheck} label="Активных" value={String(users.filter(user => user.active).length)} note="могут войти"/>
      <Stat icon={ShieldCheck} label="Администраторов" value={String(users.filter(user => user.role === "admin").length)} note="полный доступ"/>
      <Stat icon={UserX} label="Заблокировано" value={String(users.filter(user => !user.active).length)} note="доступ закрыт"/>
    </section>
    <div className="panel section-panel admin-users">
      <div className="list-toolbar"><div><b>Аккаунты сотрудников</b><span>Пароли хранятся только в виде защищённых хешей</span></div><button className="ghost" onClick={loadUsers}><ArrowUpRight size={16}/> Обновить</button></div>
      <div className="admin-head"><span>СОТРУДНИК</span><span>EMAIL</span><span>РОЛЬ</span><span>СОЗДАН</span><span>СТАТУС</span><span/></div>
      {loading && <div className="admin-empty">Загрузка аккаунтов...</div>}
      {error && <div className="admin-error">{error}</div>}
      {!loading && users.map(user => <div className="admin-row" key={user.id}>
        <span className="entity-person"><i>{user.name.split(" ").map(x=>x[0]).join("").slice(0,2)}</i><b>{user.name}</b></span>
        <span>{user.email}</span><em>{roleNames[user.role]}</em><span>{new Date(user.created_at).toLocaleDateString("ru-RU")}</span>
        <strong className={user.active ? "is-active" : "is-blocked"}>{user.active ? "Активен" : "Заблокирован"}</strong>
        <button className="account-toggle" disabled={user.id === session.user.id} onClick={() => toggleUser(user)}>{user.active ? "Заблокировать" : "Активировать"}</button>
      </div>)}
    </div>
    {showCreateUser && <CreateUserModal onClose={() => setShowCreateUser(false)} onSubmit={createUser}/>}
  </>;
}

function CreateUserModal({onClose, onSubmit}) {
  const [visible, setVisible] = useState(false);
  return <div className="overlay" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <form className="modal account-modal" onSubmit={onSubmit}>
      <div className="modal-head"><div><p className="eyebrow"><span/> НОВЫЙ СОТРУДНИК</p><h2>Выдать аккаунт</h2></div><button type="button" className="icon-btn" onClick={onClose}><X size={20}/></button></div>
      <div className="form-section"><div className="form-grid">
        <label className="wide"><span>Имя сотрудника</span><input name="name" required placeholder="Иван Петров"/></label>
        <label className="wide"><span>Электронная почта</span><input name="email" type="email" required placeholder="employee@pitlane.ru"/></label>
        <label><span>Роль</span><select name="role"><option value="manager">Управляющий</option><option value="mechanic">Мастер</option><option value="admin">Администратор</option></select></label>
        <label><span>Временный пароль</span><div className="form-password"><input name="password" type={visible ? "text" : "password"} required minLength="8" placeholder="Минимум 8 символов"/><button type="button" onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
      </div><div className="password-note"><KeyRound size={16}/><span>Передайте временный пароль сотруднику по защищённому каналу.</span></div></div>
      <div className="modal-actions"><button type="button" className="ghost" onClick={onClose}>Отмена</button><button className="primary"><UserPlus size={18}/> Создать аккаунт</button></div>
    </form>
  </div>;
}

const clients = [
  ["Алексей Воронов", "+7 914 555-20-18", "BMW X5", "8 визитов", "186 400 ₽"],
  ["Мария Белова", "+7 902 177-48-22", "Toyota RAV4", "4 визита", "72 800 ₽"],
  ["Сергей Орлов", "+7 950 102-90-11", "Kia Sportage", "6 визитов", "94 200 ₽"],
  ["Роман Ким", "+7 924 602-11-07", "Mercedes C200", "3 визита", "81 900 ₽"],
  ["Ольга Миронова", "+7 964 224-16-09", "Hyundai Tucson", "2 визита", "26 700 ₽"],
];

const vehicles = [
  ["BMW X5", "А123ВС 138", "2019", "Алексей Воронов", "98 420 км", "ТО через 4 800 км"],
  ["Toyota RAV4", "М826ОР 38", "2021", "Мария Белова", "54 180 км", "Диагностика сегодня"],
  ["Kia Sportage", "К440ТН 138", "2020", "Сергей Орлов", "76 910 км", "ТО через 2 100 км"],
  ["Mercedes C200", "Е007КХ 38", "2018", "Роман Ким", "112 300 км", "В ремонте"],
  ["Hyundai Tucson", "Т912РА 138", "2022", "Ольга Миронова", "31 640 км", "ТО выполнено"],
];

function CRMSection({active, orders, onOrder, onVehicle, onCreate, notify}) {
  const meta = {
    "Календарь": ["Рабочий календарь", "Записи и загрузка постов на неделю", CalendarDays],
    "Заказ-наряды": ["Заказ-наряды", "Все обращения и текущие ремонты", ClipboardList],
    "Клиенты": ["Клиенты", "Клиентская база и история обращений", Users],
    "Автомобили": ["Автомобили", "Автопарк клиентов и сервисные интервалы", CarFront],
    "Услуги и склад": ["Услуги и склад", "Прайс-лист, запчасти и остатки", PackageCheck],
    "Документы": ["Документы", "Акты, счета и закрывающие документы", FileText],
    "Аналитика": ["Аналитика", "Финансовые показатели и эффективность сервиса", Gauge],
  };
  const [title, subtitle, Icon] = meta[active];

  return <>
    <section className="section-title">
      <div>
        <p className="eyebrow"><span/> PITLANE CRM</p>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="section-actions">
        <button className="ghost" onClick={() => notify("Фильтры применены")}><Settings size={17}/> Фильтры</button>
        <button className="primary" onClick={active === "Календарь" || active === "Заказ-наряды" ? onCreate : () => notify(`Добавление в раздел «${active}» готово`)}><Plus size={18}/> Добавить</button>
      </div>
    </section>

    {active === "Календарь" && <CalendarView orders={orders} onOrder={onOrder}/>}
    {active === "Заказ-наряды" && <OrdersView orders={orders} onOrder={onOrder}/>}
    {active === "Клиенты" && <ClientsView notify={notify}/>}
    {active === "Автомобили" && <VehiclesView onVehicle={onVehicle}/>}
    {active === "Услуги и склад" && <InventoryView notify={notify}/>}
    {active === "Документы" && <DocumentsView notify={notify}/>}
    {active === "Аналитика" && <AnalyticsView/>}
  </>;
}

function CalendarView({orders, onOrder}) {
  const days = [
    ["ПН", "13", 3], ["ВТ", "14", 5], ["СР", "15", 4], ["ЧТ", "16", 6],
    ["ПТ", "17", 7], ["СБ", "18", 8], ["ВС", "19", 2]
  ];
  return <div className="calendar-layout">
    <div className="panel calendar-main">
      <div className="calendar-toolbar">
        <button className="icon-btn"><ChevronLeft size={18}/></button>
        <div><b>13–19 июля 2026</b><span>Неделя 29</span></div>
        <button className="icon-btn"><ChevronRight size={18}/></button>
        <button className="ghost">Сегодня</button>
      </div>
      <div className="week-days">
        {days.map(([day, date, count], index) => <button key={date} className={index === 5 ? "selected" : ""}>
          <span>{day}</span><b>{date}</b><small>{count} записей</small>
        </button>)}
      </div>
      <div className="calendar-orders">
        {orders.map(order => <button key={order.id} onClick={() => onOrder(order)}>
          <time>{order.time}</time><i style={{background: order.color}}/><span><b>{order.car}</b><small>{order.service} · {order.post}</small></span><em className={`status s-${order.status.toLowerCase().replace(" ", "-")}`}>{order.status}</em><ChevronRight size={17}/>
        </button>)}
      </div>
    </div>
    <div className="panel day-summary">
      <div className="summary-icon"><CalendarDays size={22}/></div>
      <span>Суббота, 18 июля</span><b>8 записей</b><small>Загрузка сервиса 76%</small>
      <div className="mini-progress"><i style={{width:"76%"}}/></div>
      <hr/>
      <p><span>Свободное окно</span><b>15:00–16:30</b></p>
      <p><span>Свободный пост</span><b>Пост 5</b></p>
      <p><span>Мастеров в смене</span><b>4</b></p>
    </div>
  </div>;
}

function OrdersView({orders, onOrder}) {
  return <div className="panel section-panel">
    <div className="list-toolbar">
      <div className="filter-pills"><button className="active">Все <span>12</span></button><button>В работе <span>5</span></button><button>Согласование <span>2</span></button><button>Готовы <span>3</span></button></div>
      <button className="ghost"><CalendarDays size={16}/> 18 июля</button>
    </div>
    <div className="orders-head"><span>ВРЕМЯ</span><span>КЛИЕНТ И АВТОМОБИЛЬ</span><span>УСЛУГА</span><span>МАСТЕР</span><span>СТАТУС</span><span>СУММА</span></div>
    <div className="orders">{orders.map(order => <OrderRow key={order.id} order={order} onClick={() => onOrder(order)}/>)}</div>
  </div>;
}

function ClientsView({notify}) {
  return <div className="panel section-panel">
    <div className="list-toolbar"><div><b>1 248 клиентов</b><span>38 новых за этот месяц</span></div><button className="ghost"><ArrowUpRight size={16}/> Экспорт</button></div>
    <div className="entity-head clients-grid"><span>КЛИЕНТ</span><span>КОНТАКТ</span><span>АВТОМОБИЛЬ</span><span>ИСТОРИЯ</span><span>ОБОРОТ</span><span/></div>
    {clients.map((item, index) => <button className="entity-row clients-grid" key={item[0]} onClick={() => notify(`Открыта карточка: ${item[0]}`)}>
      <span className="entity-person"><i>{item[0].split(" ").map(x=>x[0]).join("")}</i><b>{item[0]}</b></span>
      <span>{item[1]}</span><span><CarFront size={16}/>{item[2]}</span><span>{item[3]}</span><b>{item[4]}</b><ChevronRight size={17}/>
    </button>)}
  </div>;
}

function VehiclesView({onVehicle}) {
  return <div className="vehicle-cards">
    {vehicles.map((car, index) => <button className="panel vehicle-card" key={car[1]} onClick={() => onVehicle(car)}>
      <div className="vehicle-top"><span className="car-icon"><CarFront size={24}/></span><em className={index === 3 ? "warning" : ""}>{car[5]}</em></div>
      <h3>{car[0]}</h3><p>{car[1]} · {car[2]}</p>
      <div><span>Владелец</span><b>{car[3]}</b></div><div><span>Пробег</span><b>{car[4]}</b></div>
      <span className="card-link">Открыть историю <ChevronRight size={16}/></span>
    </button>)}
  </div>;
}

function InventoryView({notify}) {
  const rows = [
    ["Масло моторное 5W-30", "MOTUL-5W30-4L", "Расходники", 18, "4 900 ₽"],
    ["Фильтр масляный BMW", "HU816X", "Фильтры", 7, "1 850 ₽"],
    ["Колодки тормозные Toyota", "04465-42180", "Тормозная система", 3, "8 400 ₽"],
    ["Антифриз G12+", "G12-RED-5L", "Тех. жидкости", 12, "2 200 ₽"],
    ["Свеча зажигания NGK", "ILZKR7B11", "Зажигание", 2, "1 320 ₽"],
  ];
  return <><section className="stats compact-stats"><Stat icon={Wrench} label="Услуг в каталоге" value="64" note="8 категорий"/><Stat icon={PackageCheck} label="Позиций на складе" value="386" note="на 1,84 млн ₽"/><Stat icon={Bell} label="Низкий остаток" value="5" note="нужно заказать"/><Stat icon={CircleDollarSign} label="Закупки за месяц" value="428 600 ₽" note="-6,2% к июню" trend/></section>
  <div className="panel section-panel"><div className="list-toolbar"><div><b>Складские остатки</b><span>Обновлено 5 минут назад</span></div><button className="ghost" onClick={() => notify("Заказ поставщику сформирован")}><Plus size={16}/> Заказ поставщику</button></div>
    <div className="inventory-head"><span>НАИМЕНОВАНИЕ</span><span>АРТИКУЛ</span><span>КАТЕГОРИЯ</span><span>ОСТАТОК</span><span>ЦЕНА</span></div>
    {rows.map(row => <div className="inventory-row" key={row[1]}><b>{row[0]}</b><code>{row[1]}</code><span>{row[2]}</span><em className={row[3] <= 3 ? "low" : ""}>{row[3]} шт.</em><b>{row[4]}</b></div>)}
  </div></>;
}

function DocumentsView({notify}) {
  const docs = [
    ["Заказ-наряд ЗН-0418", "Алексей Воронов · BMW X5", "18 июля, 09:04", "28 400 ₽", "Подписан"],
    ["Акт выполненных работ №417", "Мария Белова · Toyota RAV4", "17 июля, 18:22", "42 600 ₽", "Подписан"],
    ["Счёт на оплату №286", "Роман Ким · Mercedes C200", "18 июля, 14:18", "34 700 ₽", "Ожидает"],
    ["Заказ-наряд ЗН-0416", "Павел Нестеров · Audi Q7", "17 июля, 16:40", "68 900 ₽", "Черновик"],
  ];
  return <div className="documents-grid">{docs.map(([name, client, date, total, status]) => <button className="panel document-card" key={name} onClick={() => notify(`Открыт документ: ${name}`)}>
    <div><FileText size={22}/><em>{status}</em></div><h3>{name}</h3><p>{client}</p><hr/><span>{date}</span><b>{total}</b>
  </button>)}</div>;
}

function AnalyticsView() {
  const [hoveredWeek, setHoveredWeek] = useState(null);
  const revenueWeeks = [
    {height: 35, label: "1 нед.", value: 486200, change: "+4,2%"},
    {height: 48, label: "2 нед.", value: 612800, change: "+26,0%"},
    {height: 42, label: "3 нед.", value: 554600, change: "−9,5%"},
    {height: 58, label: "4 нед.", value: 728400, change: "+31,4%"},
    {height: 54, label: "5 нед.", value: 684200, change: "−6,1%"},
    {height: 70, label: "6 нед.", value: 846900, change: "+23,8%"},
    {height: 67, label: "7 нед.", value: 812600, change: "−4,1%"},
    {height: 86, label: "8 нед.", value: 1028400, change: "+26,6%"},
  ];

  return <><section className="stats"><Stat icon={CircleDollarSign} label="Выручка за июль" value="2 846 200 ₽" note="+14,8% к июню" trend/><Stat icon={ClipboardList} label="Закрыто заказов" value="184" note="+21 заказ" trend/><Stat icon={Users} label="Возвращаемость" value="67%" note="+4,2%" trend/><Stat icon={Clock3} label="Среднее время ремонта" value="2ч 18м" note="-16 минут" trend/></section>
    <div className="analytics-grid">
      <div className="panel big-chart"><div className="panel-head"><div><h2>Динамика выручки</h2><p>Наведите на столбец, чтобы увидеть детали</p></div><b>+18,6%</b></div><div className="line-chart">
        {revenueWeeks.map((week, index) => <button
          key={week.label}
          className={hoveredWeek === index ? "hovered" : ""}
          aria-label={`${week.label}: ${money(week.value)}, изменение ${week.change}`}
          onMouseEnter={() => setHoveredWeek(index)}
          onMouseLeave={() => setHoveredWeek(null)}
          onFocus={() => setHoveredWeek(index)}
          onBlur={() => setHoveredWeek(null)}
        >
          {hoveredWeek === index && <span className="chart-tooltip" style={{bottom:`${Math.min(week.height + 8, 72)}%`}}><small>{week.label}</small><b>{money(week.value)}</b><em className={week.change.startsWith("−") ? "negative" : ""}>{week.change}</em></span>}
          <i style={{height:`${week.height}%`}}/><span className="week-label">{week.label}</span>
        </button>)}
      </div></div>
      <div className="panel service-rating"><div className="panel-head"><div><h2>Популярные услуги</h2><p>По выручке за месяц</p></div></div>
        {[["Плановое ТО", 86, "842 000 ₽"],["Ремонт подвески", 64, "614 800 ₽"],["Тормозная система", 48, "428 600 ₽"],["Диагностика", 31, "286 400 ₽"]].map(([name,width,total])=><div className="rating-row" key={name}><span>{name}</span><div><i style={{width:`${width}%`}}/></div><b>{total}</b></div>)}
      </div>
    </div></>;
}

function CreateModal({onClose, onSubmit}) {
  return <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <form className="modal" onSubmit={onSubmit}>
      <div className="modal-head"><div><p className="eyebrow"><span/> НОВЫЙ ЗАКАЗ-НАРЯД</p><h2>Добавить запись</h2></div><button type="button" className="icon-btn" onClick={onClose}><X size={20}/></button></div>
      <div className="form-section"><h3>Клиент и автомобиль</h3><div className="form-grid">
        <label><span>Имя клиента</span><input name="client" required placeholder="Иван Петров"/></label>
        <label><span>Телефон</span><input name="phone" placeholder="+7 999 000-00-00"/></label>
        <label><span>Марка и модель</span><input name="car" required placeholder="Volkswagen Tiguan"/></label>
        <label><span>Госномер</span><input name="plate" placeholder="А000АА 38"/></label>
        <label><span>Год выпуска</span><input name="year" placeholder="2021"/></label>
      </div></div>
      <div className="form-section"><h3>Работы</h3><div className="form-grid">
        <label className="wide"><span>Услуга</span><select name="service"><option>Плановое ТО</option><option>Диагностика подвески</option><option>Замена масла и фильтров</option><option>Ремонт тормозной системы</option></select></label>
        <label><span>Время</span><input name="time" type="time" defaultValue="11:00"/></label>
        <label><span>Пост</span><select name="post"><option>Пост 1</option><option>Пост 2</option><option>Пост 3</option><option>Пост 4</option><option>Пост 5</option></select></label>
        <label><span>Мастер</span><select name="employee"><option>Илья С.</option><option>Денис К.</option><option>Антон Р.</option></select></label>
        <label><span>Стоимость, ₽</span><input name="total" type="number" defaultValue="8500"/></label>
      </div></div>
      <div className="modal-actions"><button type="button" className="ghost" onClick={onClose}>Отмена</button><button className="primary"><Plus size={18}/> Создать запись</button></div>
    </form>
  </div>;
}

const vehicleHistory = {
  "BMW X5": [
    ["18 июля 2026", "Плановое ТО", "ЗН-0418", "28 400 ₽", "98 420 км"],
    ["12 января 2026", "Замена тормозных дисков и колодок", "ЗН-0326", "46 800 ₽", "89 130 км"],
    ["4 августа 2025", "Диагностика подвески", "ЗН-0241", "8 600 ₽", "77 840 км"],
  ],
  "Toyota RAV4": [
    ["18 июля 2026", "Диагностика подвески", "ЗН-0419", "12 500 ₽", "54 180 км"],
    ["22 марта 2026", "Замена масла и фильтров", "ЗН-0354", "9 800 ₽", "47 620 км"],
    ["17 сентября 2025", "Плановое ТО", "ЗН-0268", "24 600 ₽", "36 900 км"],
  ],
  "Kia Sportage": [
    ["18 июля 2026", "Замена тормозных колодок", "ЗН-0420", "8 600 ₽", "76 910 км"],
    ["8 февраля 2026", "Плановое ТО", "ЗН-0338", "19 400 ₽", "68 230 км"],
    ["29 июня 2025", "Заправка кондиционера", "ЗН-0197", "6 200 ₽", "55 760 км"],
  ],
  "Mercedes C200": [
    ["18 июля 2026", "Ремонт системы охлаждения", "ЗН-0421", "34 700 ₽", "112 300 км"],
    ["2 апреля 2026", "Компьютерная диагностика", "ЗН-0361", "5 900 ₽", "105 420 км"],
    ["14 ноября 2025", "Плановое ТО", "ЗН-0294", "31 300 ₽", "96 800 км"],
  ],
  "Hyundai Tucson": [
    ["18 июля 2026", "Замена масла и фильтров", "ЗН-0422", "7 200 ₽", "31 640 км"],
    ["21 декабря 2025", "Плановое ТО", "ЗН-0310", "18 600 ₽", "24 200 км"],
  ],
};

function VehicleDrawer({vehicle, onClose, onCreate}) {
  const [model, plate, year, owner, mileage, serviceStatus] = vehicle;
  const history = vehicleHistory[model] || [];
  const total = history.reduce((sum, item) => sum + Number(item[3].replace(/\D/g, "")), 0);

  return <div className="overlay drawer-overlay" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <aside className="drawer vehicle-drawer">
      <div className="drawer-head vehicle-drawer-head">
        <div><span>КАРТОЧКА АВТОМОБИЛЯ</span><h2>{model}</h2><p>{plate} · {year} год</p></div>
        <button className="icon-btn" aria-label="Закрыть историю автомобиля" onClick={onClose}><X size={20}/></button>
      </div>
      <div className="vehicle-summary">
        <div><span>Пробег</span><b>{mileage}</b></div>
        <div><span>Визитов</span><b>{history.length}</b></div>
        <div><span>Сумма работ</span><b>{money(total)}</b></div>
      </div>
      <div className="drawer-block">
        <h3>Владелец</h3>
        <div className="person">
          <i>{owner.split(" ").map(part => part[0]).join("")}</i>
          <div><b>{owner}</b><span><Phone size={14}/>+7 914 555-20-18</span><span><Mail size={14}/>client@pitlane.demo</span></div>
        </div>
      </div>
      <div className="next-service">
        <div className="next-service-icon"><Wrench size={19}/></div>
        <div><span>Следующее обслуживание</span><b>{serviceStatus}</b><small>Напоминание клиенту включено</small></div>
        <Bell size={18}/>
      </div>
      <div className="vehicle-history">
        <div className="history-title"><div><h3>История обслуживания</h3><p>{history.length} визита в PITLANE</p></div><button><FileText size={16}/> Скачать</button></div>
        {history.map(([date, service, order, amount, visitMileage], index) => <div className="history-entry" key={order}>
          <div className={`history-point ${index === 0 ? "current" : ""}`}><Check size={12}/></div>
          <div className="history-body">
            <div><time>{date}</time><em>{order}</em></div>
            <h4>{service}</h4>
            <p><span><Gauge size={14}/>{visitMileage}</span><b>{amount}</b></p>
          </div>
        </div>)}
      </div>
      <div className="drawer-actions"><button className="ghost" onClick={onClose}>Закрыть</button><button className="primary" onClick={onCreate}><Plus size={17}/> Новая запись</button></div>
    </aside>
  </div>;
}

function OrderDrawer({order, onClose, onStatus}) {
  return <div className="overlay drawer-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <aside className="drawer">
      <div className="drawer-head"><div><span>{order.id}</span><h2>{order.car}</h2><p>{order.meta}</p></div><button className="icon-btn" onClick={onClose}><X size={20}/></button></div>
      <div className="drawer-status"><em className={`status s-${order.status.toLowerCase().replace(" ", "-")}`}>{order.status}</em><span>{order.time} · {order.duration} · {order.post}</span></div>
      <div className="drawer-block"><h3>Клиент</h3><div className="person"><i>{order.client.split(" ").map(x=>x[0]).join("")}</i><div><b>{order.client}</b><span><Phone size={14}/>{order.phone}</span><span><Mail size={14}/>client@pitlane.demo</span></div></div></div>
      <div className="drawer-block"><h3>Заказ-наряд</h3><div className="info-row"><span><Wrench size={16}/>Услуга</span><b>{order.service}</b></div><div className="info-row"><span><CircleUserRound size={16}/>Мастер</span><b>{order.employee}</b></div><div className="info-row"><span><Hash size={16}/>Рабочий пост</span><b>{order.post}</b></div></div>
      <div className="estimate"><span>Предварительная стоимость</span><b>{money(order.total)}</b><small>Работы и материалы включены</small></div>
      <div className="timeline"><h3>История заказа</h3><div><i className="done"><Check size={12}/></i><span><b>Автомобиль принят</b><small>Сегодня, {order.time}</small></span></div><div><i/><span><b>Работы начаты</b><small>Ответственный: {order.employee}</small></span></div><div><i/><span><b>Готов к выдаче</b><small>Ожидается сегодня</small></span></div></div>
      <div className="drawer-actions"><button className="ghost"><FileText size={17}/> Заказ-наряд</button><button className="primary" onClick={onStatus}>Следующий статус <ChevronRight size={17}/></button></div>
    </aside>
  </div>;
}

createRoot(document.getElementById("root")).render(<App />);
