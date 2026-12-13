"use client";

import { useState, useEffect, useRef } from "react";

// ───────────── ТИПЫ ─────────────
type Priority = "urgent" | "important" | "info";

interface Worker {
    id: number; group: number; avatar: string; name: string; role: string;
    task: string; stage: string; time: string; status: "ok" | "warn" | "danger";
    transform?: string; zIndex?: number; stackCount?: number;
}
interface NewTask { id: number; priority: Priority; priorityLabel: string; name: string; from: string; assignees: string[]; }
interface MyTask { id: number; name: string; meta: string; done: boolean; }
interface Agent { id: number; icon: string; desc: string; status: "active" | "done"; result: string | null; }
interface Notif { priority: Priority; pText: string; from: string; text: string; time: string; }
interface Warn { type: "urgent" | "warn"; icon: string; text: string; yesLabel: string; noLabel: string; }

// ───────────── ДАННЫЕ (пока статичные — потом заменим на БД) ─────────────
const WORKERS: Worker[] = [
    { id: 1, group: 1, avatar: "👷", name: "Иванов И.И.", role: "Инженер по ТБ", task: "Согласование акта №48", stage: "🟢 На проверке", time: "1ч 30мин", status: "ok", transform: "translate(8px,8px) rotate(3deg)", zIndex: 1, stackCount: 2 },
    { id: 2, group: 1, avatar: "👷", name: "Иванов И.И.", role: "Инженер по ТБ", task: 'Проверка объекта "ЖК Северный"', stage: "🟢 В работе", time: "2ч 15мин", status: "ok", transform: "translate(4px,4px) rotate(1.5deg)", zIndex: 2 },
    { id: 3, group: 2, avatar: "📐", name: "Петров П.П.", role: "Геодезист", task: "Съёмка участка №12", stage: "🟡 Дедлайн близко", time: "40 мин", status: "warn" },
    { id: 4, group: 3, avatar: "🔧", name: "Сидоров С.С.", role: "Снабженец", task: 'Закупка материалов "Южный"', stage: "🟢 В работе", time: "1ч 20мин", status: "ok" },
    { id: 5, group: 4, avatar: "👷", name: "Козлов К.К.", role: "Прораб", task: "Отчёт по субподрядчикам", stage: "🔴 Просрочено", time: "Просрочено 2ч", status: "danger", transform: "translate(8px,8px) rotate(3deg)", zIndex: 1, stackCount: 2 },
    { id: 6, group: 4, avatar: "👷", name: "Козлов К.К.", role: "Прораб", task: "Согласование сметы", stage: "🔴 Зависла", time: "4ч без движения", status: "danger", transform: "translate(4px,4px) rotate(1.5deg)", zIndex: 2 },
];

const INIT_NEW_TASKS: NewTask[] = [
    { id: 1, priority: "urgent", priorityLabel: "СРОЧНО", name: 'Сводный отчёт "ЖК Северный"', from: "Директор · до 18:00", assignees: ["Иванову", "Петрову", "📁"] },
    { id: 2, priority: "important", priorityLabel: "ВАЖНО", name: 'Проверить смету "Южный"', from: "Директор · до завтра", assignees: ["Сидорову", "Козлову", "📁"] },
    { id: 3, priority: "info", priorityLabel: "ПЛАН", name: "График работ на декабрь", from: "Сидоров · до 28.11", assignees: ["Всем", "📁"] },
];

const INIT_MY_TASKS: MyTask[] = [
    { id: 1, name: "Принять работу Иванова", meta: "📋 На проверке · 30 мин назад", done: false },
    { id: 2, name: "Подписать акт №47", meta: "📅 Дедлайн: сегодня 17:00", done: false },
    { id: 3, name: "Отчёт директору", meta: "✅ 2 часа назад", done: true },
    { id: 4, name: "Отпуск Петрова (01-15.12)", meta: "📅 Дедлайн: 28.11", done: false },
];

const INIT_AGENTS: Agent[] = [
    { id: 1, icon: "📧", desc: 'После "Проверка объекта" → письмо заказчику + уведомить меня', status: "active", result: null },
    { id: 2, icon: "📊", desc: "Каждую пятницу 17:00 → сводный отчёт директору", status: "done", result: "Отчёт за 21.11 отправлен" },
    { id: 3, icon: "🔔", desc: "При просрочке >2ч → уведомить + предложить переназначить", status: "active", result: null },
];

const DEPT_AGENTS = [
    { icon: "📧", name: "Автоотчёт директору", last: "Пн 09:00 — Еженедельный отчёт", paused: false },
    { icon: "🔔", name: "Уведомление о просрочке", last: "14:20 — Иванов просрочил задачу", paused: false },
    { icon: "📝", name: "Письмо о готовности", last: "Ожидание — триггер: завершение задачи", paused: true },
];

const NOTIFS: Notif[] = [
    { priority: "urgent", pText: "СРОЧНО", from: "Директор Смирнов А.В.", text: 'Подготовить сводный отчёт по объекту "ЖК Северный" до конца дня', time: "10 мин назад" },
    { priority: "important", pText: "ВАЖНО", from: "ИИ-ассистент", text: 'Задача "Съёмка участка №12" (Петров) висит 4 часа без движения', time: "25 мин назад" },
    { priority: "important", pText: "ВАЖНО", from: 'Агент "Письмо о готовности"', text: 'Задача "Проверка объекта" выполнена Ивановым. Письмо заказчику отправлено.', time: "1 час назад" },
    { priority: "info", pText: "ИНФО", from: "Сидоров (снабженец)", text: 'Новая задача: "Согласовать поставку бетона на 28.11"', time: "2 часа назад" },
];

const WARNINGS: Warn[] = [
    { type: "urgent", icon: "🚨", text: "У Петрова дедлайн через 40 мин, задача на 50% — не успеет", yesLabel: "Назначить Иванова", noLabel: "Пусть сам" },
    { type: "warn", icon: "⚠️", text: "Козлов не двигает задачу 2 часа", yesLabel: "Написать", noLabel: "Ждать" },
    { type: "warn", icon: "💡", text: "Сидоров свободен с 15:00", yesLabel: "Назначить", noLabel: "Позже" },
];

const CAL_EVENTS: Record<string, string[]> = {
    "2026-11-24": ["11:00 Совещание", "14:00 Сдача", "16:00 Встреча"],
    "2026-12-01": ["Отпуск Петрова"],
};
const HOLIDAYS = ["01-01", "01-02", "01-07", "02-23", "03-08", "05-01","05-02", "05-09", "06-12", "11-04"];;

// ───────────── КОМПОНЕНТ ─────────────
export default function TaskflowPanel() {
    const [expanded, setExpanded] = useState(false);
    const [agentsOpen, setAgentsOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [curNotif, setCurNotif] = useState(0);
    const [myAgents, setMyAgents] = useState<Agent[]>(INIT_AGENTS);
    const [myTasks, setMyTasks] = useState<MyTask[]>(INIT_MY_TASKS);
    const [newTasks, setNewTasks] = useState<NewTask[]>(INIT_NEW_TASKS);
    const [creatorOpen, setCreatorOpen] = useState(false);
    const [agentDesc, setAgentDesc] = useState("");
    const [writeOpen, setWriteOpen] = useState(false);
    const [calDate, setCalDate] = useState<Date | null>(null);
    const [calEvents, setCalEvents] = useState<Record<string, string[]>>(CAL_EVENTS);
    const [yearViewOpen, setYearViewOpen] = useState(false);
    const [activeDay, setActiveDay] = useState<{ date: string; events: string[] } | null>(null);
    const [calCollapsed, setCalCollapsed] = useState(false);
    const [eventEditorDate, setEventEditorDate] = useState<string | null>(null);
    const [newEventText, setNewEventText] = useState("");
    // Состояние для Drag-and-Drop (перетаскивания)
    const [leftOrder, setLeftOrder] = useState(['workers', 'newTasks', 'myTasks', 'agents']);
    const [draggedItem, setDraggedItem] = useState<string | null>(null);

    const handleDragStart = (id: string) => setDraggedItem(id);

    const handleDragEnter = (targetId: string) => {
        if (!draggedItem || draggedItem === targetId) return;
        const newOrder = [...leftOrder];
        const draggedIdx = newOrder.indexOf(draggedItem);
        const targetIdx = newOrder.indexOf(targetId);
        newOrder.splice(draggedIdx, 1);
        newOrder.splice(targetIdx, 0, draggedItem);
        setLeftOrder(newOrder);
    };

    const handleDragEnd = () => setDraggedItem(null);
    const rpRef = useRef<HTMLElement>(null);

    // body.taskflow-active — прячет левую и центральную панели
    useEffect(() => {
        document.body.classList.toggle("taskflow-active", expanded);
        return () => { document.body.classList.remove("taskflow-active"); };
    }, [expanded]);
    // Устанавливаем текущую дату только на клиенте, чтобы избежать SSR-ошибки
    useEffect(() => {
        setCalDate(new Date());
    }, []);

    // Escape
    useEffect(() => {
        const h = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            if (creatorOpen) setCreatorOpen(false);
            else if (writeOpen) setWriteOpen(false);
            else if (notifOpen) setNotifOpen(false);
            else if (agentsOpen) setAgentsOpen(false);
            else if (expanded && !document.fullscreenElement) setExpanded(false);
        };
        window.addEventListener("keydown", h);
        return () => window.removeEventListener("keydown", h);
    }, [creatorOpen, writeOpen, notifOpen, agentsOpen, expanded]);

    // клик вне поповера уведомлений
    useEffect(() => {
        if (!notifOpen) return;
        const h = (e: MouseEvent) => {
            const pop = document.getElementById("tfNotifPopover");
            const btn = document.getElementById("tfNotifBtn");
            if (pop && !pop.contains(e.target as Node) && btn && !btn.contains(e.target as Node)) setNotifOpen(false);
        };
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
    }, [notifOpen]);

    // fullscreen
    const toggleFullscreen = async () => {
        if (!document.fullscreenElement) {
            await rpRef.current?.requestFullscreen();
            document.body.classList.add("tf-fullscreen");
        } else {
            await document.exitFullscreen();
            document.body.classList.remove("tf-fullscreen");
        }
    };
    useEffect(() => {
        const h = () => { if (!document.fullscreenElement) document.body.classList.remove("tf-fullscreen"); };
        document.addEventListener("fullscreenchange", h);
        return () => document.removeEventListener("fullscreenchange", h);
    }, []);

    // handlers
    const toggleTaskflow = () => { setAgentsOpen(false); setExpanded(v => !v); };
    const assignTask = (taskId: number) => setNewTasks(prev => prev.filter(t => t.id !== taskId));
    const toggleMyTask = (id: number) => setMyTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
    const runAgent = (id: number) => setMyAgents(prev => prev.map(a => a.id === id ? { ...a, status: "done" as const, result: `Выполнено: "${a.desc.substring(0, 40)}..."` } : a));
    const closeAgent = (id: number) => setMyAgents(prev => prev.filter(a => a.id !== id));
    const createAgent = () => {
        if (!agentDesc.trim()) return;
        const icons = ["📧", "💬", "📊", "🔔", "📝", "⚙️", "🔍", "📋"];
        const id = Math.max(0, ...myAgents.map(a => a.id)) + 1;
        setMyAgents(prev => [...prev, { id, icon: icons[Math.floor(Math.random() * icons.length)], desc: agentDesc.trim(), status: "active", result: null }]);
        setAgentDesc("");
        setCreatorOpen(false);
    };

    // календарь (вычисляется на каждом рендере)
    const calDays = (() => {
        if (!calDate) return [];
        const today = new Date();
        const year = calDate.getFullYear(), month = calDate.getMonth();

        // Логика для сворачивания (только текущая неделя)
        if (calCollapsed) {
            const currentDayOfWeek = (today.getDay() + 6) % 7; // 0 - Пн, 6 - Вс
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - currentDayOfWeek);

            const weekDays = [];
            for (let i = 0; i < 7; i++) {
                const d = new Date(startOfWeek);
                d.setDate(startOfWeek.getDate() + i);
                const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                let cls = "cal-day";
                if (d.getDate() === today.getDate() && d.getMonth() === today.getMonth()) cls += " today";
                else if (i === 5 || i === 6) cls += " weekend";
                if (calEvents[ds]) cls += " has-event";
                weekDays.push({ label: String(d.getDate()), cls, title: calEvents[ds]?.join(", ") || "", dateStr: ds });
            }
            return weekDays;
        }

        // Обычный вид (весь месяц)
        const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const days: { label: string; cls: string; title: string; dateStr: string }[] = [];
        for (let i = 0; i < firstDay; i++) days.push({ label: "", cls: "cal-day", title: "", dateStr: "" });
        for (let d = 1; d <= daysInMonth; d++) {
            const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const dow = (firstDay + d - 1) % 7;
            const we = dow === 5 || dow === 6;
            const hol = HOLIDAYS.includes(ds.slice(5)); // ds.slice(5) отрезает год и оставляет MM-DD
            const tod = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
            const ev = calEvents[ds];
            let cls = "cal-day";
            if (tod) cls += " today"; else if (hol) cls += " holiday"; else if (we) cls += " weekend";
            if (ev) cls += " has-event";
            days.push({ label: String(d), cls, title: ev ? ev.join(", ") : "", dateStr: ds });
        }
        return days;
    })();

    // группировка воркеров
    const workerGroups = WORKERS.reduce<Record<number, Worker[]>>((acc, w) => {
        (acc[w.group] ||= []).push(w);
        return acc;
    }, {});

    const n = NOTIFS[curNotif];

    return (
        <aside ref={rpRef} className={`right-panel${agentsOpen ? " agents-open" : ""}`} id="rightPanel">
            {/* ══════════ СВЁРНУТЫЙ ВИД ══════════ */}
            <div className="rp-normal">
                <div className="rp-neuro">
                    <div className="section-title" style={{ marginBottom: 0 }}>Нейрозадачник (руководитель)</div>
                    <button className="expand-btn" onClick={toggleTaskflow}>
                        Развернуть задачник
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" /></svg>
                    </button>
                    <div className="neuro-card">
                        <div className="neuro-header"><span>🏢</span><span>Отдел: Строительство</span><div className="neuro-status" /></div>
                        <div className="neuro-grid">
                            <div className="neuro-metric"><span className="label">👷 Работников</span><span className="value">6</span></div>
                            <div className="neuro-metric"><span className="label">📋 Задач</span><span className="value">60</span></div>
                            <div className="neuro-metric"><span className="label">✅ Закрыто</span><span className="value">45</span></div>
                            <div className="neuro-metric"><span className="label">⏱ Сэкономл.</span><span className="value">12ч 40м</span></div>
                            <div className="neuro-metric"><span className="label">🚀 Эфф.</span><span className="value" style={{ color: "var(--status-active)" }}>89%</span></div>
                            <div className="neuro-metric"><span className="label">⚠️ Просроч.</span><span className="value" style={{ color: "var(--status-error)" }}>2</span></div>
                        </div>
                    </div>
                    <div className="mini-task" onClick={toggleTaskflow}>
                        <div className="mini-task-title">👷 Иванов — Проверка объекта</div>
                        <div className="mini-task-meta"><span>🟢 В работе</span><span>⏱ 2ч 15мин</span></div>
                    </div>
                    <div className="ai-oneliner">⚠️ <b>ИИ:</b> у Петрова дедлайн через 40 мин — он не успеет</div>
                </div>
                <div className="agents-trigger" onClick={() => setAgentsOpen(true)}>
                    <span className="at-icon">🤖</span>
                    <div className="at-info">
                        <span className="at-name">Агенты отдела</span>
                        <span className="at-count"><span className="at-dot" /><span>{DEPT_AGENTS.length} агентов · активны</span></span>
                    </div>
                    <span className="at-arrow"><svg viewBox="0 0 24 24"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" /></svg></span>
                </div>
            </div>

            {/* ══════════ СПИСОК АГЕНТОВ ОТДЕЛА ══════════ */}
            <div className="rp-agents-list">
                <div className="ral-header">
                    <button className="icon-btn" onClick={() => setAgentsOpen(false)}>
                        <svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" /></svg>
                    </button>
                    <span className="ral-title">🤖 Агенты отдела</span>
                </div>
                <div className="ral-scroll">
                    {DEPT_AGENTS.map((a, i) => (
                        <div className="agent-card" key={i}>
                            <div className="agent-header">
                                <span className="agent-icon">{a.icon}</span>
                                <span className="agent-name">{a.name}</span>
                                <div className={`agent-status${a.paused ? " pause" : ""}`} />
                            </div>
                            <div className="agent-last-action">{a.last}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ══════════ РАЗВЁРНУТЫЙ ЗАДАЧНИК ══════════ */}
            <div className="expanded-view" id="expandedView">
                <div className="expanded-inner">

                    <div className="tf-header">
                        <button className="icon-btn" onClick={toggleTaskflow}>
                            <svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
                        </button>

                        <div className="notif-bar">
                            <button className="notif-btn has-new" id="tfNotifBtn" onClick={(e) => { e.stopPropagation(); setNotifOpen(v => !v); }}>
                                🔔 Уведомления <span className="notif-badge">{NOTIFS.length}</span>
                            </button>
                            <button className="write-btn" onClick={() => setWriteOpen(true)}>✉️ Написать</button>
                        </div>

                        <button className="icon-btn" onClick={toggleFullscreen}>
                            <svg className="icon-fs-enter" viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" /></svg>
                            <svg className="icon-fs-exit" viewBox="0 0 24 24"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z" /></svg>
                        </button>

                        {notifOpen && (
                            <div className="notif-popover open" id="tfNotifPopover">
                                <div className="np-head">
                                    <span className="np-title">Уведомления</span>
                                    <span className="np-counter">{curNotif + 1} / {NOTIFS.length}</span>
                                    <button className="np-close" onClick={() => setNotifOpen(false)}>✕</button>
                                </div>
                                <div className={`np-card ${n.priority}`}>
                                    <span className={`np-priority ${n.priority}`}>{n.pText}</span>
                                    <div className="np-from">От: {n.from}</div>
                                    <div className="np-text">{n.text}</div>
                                    <div className="np-time">{n.time}</div>
                                </div>
                                <div className="np-nav">
                                    <button className="np-nav-btn" onClick={() => setCurNotif(v => Math.max(0, v - 1))} disabled={curNotif === 0}>← Назад</button>
                                    <div className="np-dots">
                                        {NOTIFS.map((_, i) => <div key={i} className={`np-dot${i === curNotif ? " active" : ""}`} />)}
                                    </div>
                                    <button className="np-nav-btn" onClick={() => setCurNotif(v => Math.min(NOTIFS.length - 1, v + 1))} disabled={curNotif === NOTIFS.length - 1}>Далее →</button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="tf-greeting-row">
                        <div>
                            <div className="tf-greeting">Добрый день, Андрей! 🏢</div>
                            <div className="tf-subgreeting">Отдел: <b>Строительство</b> · 6 работников · Вторник, 24 ноября 2026</div>
                        </div>
                        <div className="tf-efficiency">
                            <div className="eff-stat"><div className="eff-val">45/60</div><div className="eff-label">Закрыто</div></div>
                            <div className="eff-stat"><div className="eff-val">12ч 40м</div><div className="eff-label">Сэкономлено</div></div>
                            <div className="eff-stat"><div className="eff-val">89%</div><div className="eff-label">Точность</div></div>
                        </div>
                    </div>

                    <div className="tf-main-grid">
                        <div className="tf-left-col">

                            {/* ─── НАЧАЛО ОБЕРТКИ ДЛЯ СКРОЛЛА ─── */}
                            <div className="tf-left-scroll">

                                {leftOrder.map((blockId) => {
                                    if (blockId === 'workers') {
                                        return (
                                            <div
                                                key="workers"
                                                draggable
                                                onDragStart={() => handleDragStart('workers')}
                                                onDragEnter={() => handleDragEnter('workers')}
                                                onDragEnd={handleDragEnd}
                                                className={`tf-section ${draggedItem === 'workers' ? 'dragging' : ''}`}
                                            >
                                                <div className="tf-section-title">
                                                    👷 Сейчас в работе <span className="drag-handle">⋮⋮</span>
                                                </div>
                                                <div className="workers-row">
                                                    {Object.values(workerGroups).map((group, gi) => {
                                                        const stackCount = group.find(w => w.stackCount)?.stackCount;
                                                        return (
                                                            <div className="worker-stack" key={gi}>
                                                                {stackCount && <div className="stack-count">{stackCount}</div>}
                                                                {group.map(w => (
                                                                    <div key={w.id} className={`worker-card status-${w.status}`} style={w.transform ? { transform: w.transform, zIndex: w.zIndex } : undefined}>
                                                                        <div className="worker-header">
                                                                            <div className="worker-avatar">{w.avatar}</div>
                                                                            <div><div className="worker-name">{w.name}</div><div className="worker-role">{w.role}</div></div>
                                                                        </div>
                                                                        <div className="worker-task">{w.task}</div>
                                                                        <div className="worker-stage">{w.stage}</div>
                                                                        <div className="worker-time">⏱ {w.time}</div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    }

                                    if (blockId === 'newTasks') {
                                        return (
                                            <div
                                                key="newTasks"
                                                draggable
                                                onDragStart={() => handleDragStart('newTasks')}
                                                onDragEnter={() => handleDragEnter('newTasks')}
                                                onDragEnd={handleDragEnd}
                                                className={`tf-section tasks-col ${draggedItem === 'newTasks' ? 'dragging' : ''}`}
                                            >
                                                <div className="tf-section-title">📥 Новые задачи <span className="drag-handle">⋮⋮</span></div>
                                                <div className="tasks-col-scroll">
                                                    {newTasks.map(t => (
                                                        <div key={t.id} className={`new-task-item ${t.priority}`}>
                                                            <span className="new-task-priority">{t.priorityLabel}</span>
                                                            <div className="new-task-body">
                                                                <div className="new-task-name">{t.name}</div>
                                                                <div className="new-task-from">{t.from}</div>
                                                            </div>
                                                            <div className="new-task-actions">
                                                                {t.assignees.map((a, i) => (
                                                                    <button key={i} className="btn-assign" onClick={() => assignTask(t.id)}>{a}</button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    }

                                    if (blockId === 'myTasks') {
                                        return (
                                            <div
                                                key="myTasks"
                                                draggable
                                                onDragStart={() => handleDragStart('myTasks')}
                                                onDragEnter={() => handleDragEnter('myTasks')}
                                                onDragEnd={handleDragEnd}
                                                className={`tf-section tasks-col ${draggedItem === 'myTasks' ? 'dragging' : ''}`}
                                            >
                                                <div className="tf-section-title">👤 Мои задачи <span className="drag-handle">⋮⋮</span></div>
                                                <div className="tasks-col-scroll">
                                                    {myTasks.map(t => (
                                                        <div key={t.id} className={`my-task-item${t.done ? " done" : ""}`}>
                                                            <div className={`my-task-check${t.done ? " done" : ""}`} onClick={() => toggleMyTask(t.id)} />
                                                            <div className="my-task-body">
                                                                <div className="my-task-name">{t.name}</div>
                                                                <div className="my-task-meta">{t.meta}</div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    }

                                    if (blockId === 'agents') {
                                        return (
                                            <div
                                                key="agents"
                                                draggable
                                                onDragStart={() => handleDragStart('agents')}
                                                onDragEnter={() => handleDragEnter('agents')}
                                                onDragEnd={handleDragEnd}
                                                className={`my-agents-section ${draggedItem === 'agents' ? 'dragging' : ''}`}
                                            >
                                                <div className="tf-section-title" style={{ marginBottom: 8 }}>
                                                    🤖 Мои агенты ({myAgents.length}) <span className="drag-handle">⋮⋮</span>
                                                </div>
                                                <div className="my-agents-grid">
                                                    {myAgents.length === 0 && <div style={{ gridColumn: "1/-1", fontSize: 11, color: "var(--text-dim)", textAlign: "center", padding: 12 }}>Нет агентов</div>}
                                                    {myAgents.map(a => a.status === "active" ? (
                                                        <div key={a.id} className="my-agent-card">
                                                            <span className="my-agent-icon">{a.icon}</span>
                                                            <div className="my-agent-body"><div className="my-agent-desc">{a.desc}</div></div>
                                                            <div className="my-agent-status active" />
                                                            <button className="my-agent-run" onClick={() => runAgent(a.id)}>▶</button>
                                                            <button className="my-agent-close" onClick={() => closeAgent(a.id)}>✕</button>
                                                        </div>
                                                    ) : (
                                                        <div key={a.id} className="my-agent-card">
                                                            <span className="my-agent-icon">✅</span>
                                                            <div className="my-agent-body"><div className="my-agent-result">{a.result}</div></div>
                                                            <div className="my-agent-status done" />
                                                            <button className="my-agent-close" onClick={() => closeAgent(a.id)}>✕</button>
                                                        </div>
                                                    ))}
                                                </div>
                                                <button className="btn-add-agent" onClick={() => setCreatorOpen(true)}>+ Создать агента</button>
                                            </div>
                                        );
                                    }
                                    return null;
                                })}

                            </div>
                            {/* ─── КОНЕЦ ОБЕРТКИ ДЛЯ СКРОЛЛА ─── */}

                            <div className="ai-input-bar">
                                <span style={{ color: "var(--text-dim)", fontSize: 14 }}>🔍</span>
                                <input type="text" id="tfAiQuickInput" placeholder='Опишите задачу или спросите ИИ (напр. «отчет за квартал»)...' />
                                <button className="icon-btn" title="Голосовой ввод"><svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5zm6 6c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" /></svg></button>
                                <button className="icon-btn" title="Отправить"><svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" /></svg></button>
                            </div>

                        </div>

                        <div className="tf-right-col">
                            <div className="calendar-widget">
                                <div className="cal-header">
                                    <div
                                        className="cal-title"
                                        onClick={() => setYearViewOpen(true)}
                                        style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        title="Открыть календарь на год"
                                    >
                                        📅 {calCollapsed ? 'Неделя' : (calDate ? calDate.toLocaleString('ru', { month: 'long' }) : 'Календарь')} ↗
                                    </div>
                                    <div className="cal-nav">
                                        <button onClick={() => setCalDate(d => { const x = new Date(d!); x.setMonth(x.getMonth() - 1); return x; })}>‹</button>
                                        <button onClick={() => setCalDate(d => { const x = new Date(d!); x.setMonth(x.getMonth() + 1); return x; })}>›</button>
                                    </div>
                                </div>

                                <div className="cal-grid">
                                    {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map(d => <div key={d} className="cal-day-header">{d}</div>)}
                                    {calDays.map((d, i) => (
                                        <div
                                            key={i}
                                            className={d.cls}
                                            title={d.title}
                                            onClick={() => d.dateStr && setEventEditorDate(d.dateStr)}
                                        >
                                            {d.label}
                                        </div>
                                    ))}
                                </div>

                                {/* Стрелочка для сворачивания */}
                                <div style={{ textAlign: 'center', marginTop: '8px', cursor: 'pointer', color: 'var(--text-dim)', fontSize: '12px' }} onClick={() => setCalCollapsed(!calCollapsed)}>
                                    {calCollapsed ? '▼ Развернуть месяц' : '▲ Свернуть до недели'}
                                </div>

                                {/* Мини-редактор событий (чат) */}
                                {eventEditorDate && (
                                    <div className="cal-inline-editor">
                                        <div className="cie-events">
                                            {(calEvents[eventEditorDate] || []).map((ev, i) => (
                                                <div key={i} className="cie-bubble">{ev}</div>
                                            ))}
                                            {(!calEvents[eventEditorDate] || calEvents[eventEditorDate].length === 0) && (
                                                <div style={{ fontSize: '10px', color: 'var(--text-dim)', textAlign: 'center' }}>Нет записей</div>
                                            )}
                                        </div>
                                        <div className="cie-input-row">
                                            <input
                                                type="text"
                                                placeholder="Добавить..."
                                                value={newEventText}
                                                onChange={e => setNewEventText(e.target.value)}
                                                onKeyDown={e => {
                                                    if (e.key === 'Enter' && newEventText.trim()) {
                                                        setCalEvents(prev => ({ ...prev, [eventEditorDate]: [...(prev[eventEditorDate] || []), newEventText.trim()] }));
                                                        setNewEventText("");
                                                    }
                                                }}
                                            />
                                            <button onClick={() => {
                                                if (newEventText.trim() && eventEditorDate) {
                                                    setCalEvents(prev => ({ ...prev, [eventEditorDate]: [...(prev[eventEditorDate] || []), newEventText.trim()] }));
                                                    setNewEventText("");
                                                }
                                            }}>▶</button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="tf-section">
                                <div className="tf-section-title">⚠️ ИИ предупреждает</div>
                                {WARNINGS.map((w, i) => (
                                    <div key={i} className={`ai-warn-card ${w.type}`}>
                                        <span className="ai-warn-icon">{w.icon}</span>
                                        <div className="ai-warn-body">
                                            <div className="ai-warn-text">{w.text}</div>
                                            <div className="ai-warn-actions">
                                                <button className="btn-sm btn-sm-yes">{w.yesLabel}</button>
                                                <button className="btn-sm btn-sm-no">{w.noLabel}</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {/* ══════════ МОДАЛКА: СОЗДАТЬ АГЕНТА ══════════ */}
            {creatorOpen && (
                <div className="agent-creator-overlay open">
                    <div className="agent-creator-modal">
                        <div className="ac-header">
                            <span style={{ fontSize: 22 }}>🤖</span>
                            <div className="ac-title">Создать агента</div>
                            <button className="icon-btn" onClick={() => setCreatorOpen(false)}><svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg></button>
                        </div>
                        <div className="ac-body">
                            <div>
                                <div className="ac-label">Опишите сценарий:</div>
                                <textarea className="ac-textarea" value={agentDesc} onChange={e => setAgentDesc(e.target.value)} placeholder="После того как задача X будет выполнена — составь письмо и отправь заказчику..." />
                            </div>
                            <div>
                                <div className="ac-label">Действие после выполнения:</div>
                                <select className="ac-select">
                                    <option>📌 Назначить новую задачу конкретному работнику</option>
                                    <option>👷 Назначить свободному работнику</option>
                                    <option>📁 Бросить в общую папку</option>
                                    <option>📧 Отправить письмо по шаблону</option>
                                    <option>🔔 Только уведомить меня</option>
                                </select>
                            </div>
                            <div>
                                <div className="ac-label">📎 Шаблон письма:</div>
                                <textarea className="ac-textarea" style={{ minHeight: 80 }} placeholder="Уважаемый [Заказчик]! Сообщаем о готовности..." />
                            </div>
                        </div>
                        <div className="ac-footer">
                            <button className="ac-btn-cancel" onClick={() => setCreatorOpen(false)}>Отмена</button>
                            <button className="ac-btn-create" onClick={createAgent}>Создать</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════ МОДАЛКА: НАПИСАТЬ ══════════ */}
            {writeOpen && (
                <div className="write-overlay open">
                    <div className="agent-creator-modal" style={{ width: 600, height: "auto", maxHeight: "80vh" }}>
                        <div className="write-header">
                            <span style={{ fontSize: 22 }}>✉️</span>
                            <div className="write-title">Написать сообщение</div>
                            <button className="icon-btn" onClick={() => setWriteOpen(false)}><svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg></button>
                        </div>
                        <div className="write-body">
                            <div className="write-row"><div className="write-label">Кому:</div><select className="write-input"><option>🔥 Иванов И.И. — 12 сообщений</option><option>🔥 Петров П.П. — 8 сообщений</option><option>👷 Сидоров С.С.</option><option>👷 Козлов К.К.</option><option>📢 Всем работникам отдела</option></select></div>
                            <div className="write-row"><div className="write-label">Тема:</div><input type="text" className="write-input" placeholder="Срочно по объекту Северный" /></div>
                            <div className="write-row"><div className="write-label">Сообщение:</div><textarea className="write-textarea" placeholder="Иванов, проверь акт..." /></div>
                        </div>
                        <div className="write-footer">
                            <button className="ac-btn-cancel" onClick={() => setWriteOpen(false)}>Отмена</button>
                            <button className="ac-btn-create" onClick={() => { setWriteOpen(false); alert("Отправлено!"); }}>Отправить</button>
                        </div>
                    </div>
                </div>
            )}
            {/* ══════════ КАЛЕНДАРЬ НА ГОД (ВЫПАДАЮЩИЙ) ══════════ */}
            {yearViewOpen && (
                <div className="calendar-dropdown">
                    <div className="ac-header" style={{ padding: '10px 16px', gap: '8px' }}>
                        <span style={{ fontSize: 18 }}>📅</span>
                        <button className="icon-btn" onClick={() => setCalDate(d => { const x = new Date(d!); x.setFullYear(x.getFullYear() - 1); return x; })}>‹</button>
                        <div className="ac-title" style={{ fontSize: '14px', textAlign: 'center', minWidth: '100px' }}>
                            {calDate?.getFullYear() || new Date().getFullYear()} год
                        </div>
                        <button className="icon-btn" onClick={() => setCalDate(d => { const x = new Date(d!); x.setFullYear(x.getFullYear() + 1); return x; })}>›</button>

                        <button className="icon-btn" onClick={() => setYearViewOpen(false)} style={{ marginLeft: 'auto' }}>
                            <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg>
                        </button>
                    </div>
                    <div className="year-view-body">
                        {Array.from({ length: 12 }).map((_, monthIdx) => {
                            const year = calDate?.getFullYear() || new Date().getFullYear();
                            const firstDay = (new Date(year, monthIdx, 1).getDay() + 6) % 7;
                            const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
                            const monthName = new Date(year, monthIdx).toLocaleString('ru', { month: 'long' });
                            const days = [];
                            for (let i = 0; i < firstDay; i++) days.push(null);
                            for (let d = 1; d <= daysInMonth; d++) days.push(d);

                            return (
                                <div key={monthIdx} className="year-month">
                                    <div className="year-month-title">{monthName}</div>
                                    <div className="year-month-grid">
                                        {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map(d => <div key={d} className="cal-day-header" style={{ fontSize: 8 }}>{d}</div>)}
                                        {days.map((d, i) => {
                                            if (!d) return <div key={i} />;
                                            const dateStr = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                                            const hasEvent = calEvents[dateStr] && calEvents[dateStr].length > 0;
                                            const dow = (firstDay + d - 1) % 7;
                                            const isWeekend = dow === 5 || dow === 6;
                                            const isHoliday = HOLIDAYS.includes(dateStr.slice(5));

                                            let cls = `cal-day year-day ${hasEvent ? 'has-event' : ''}`;
                                            if (isWeekend) cls += ' weekend';
                                            if (isHoliday) cls += ' holiday';

                                            return (
                                                <div
                                                    key={i}
                                                    className={cls}
                                                    onClick={() => {
                                                        setEventEditorDate(dateStr); // Просто выбираем день, не закрывая окно
                                                    }}
                                                >
                                                    {d}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    {/* Мини-редактор событий (чат) для годового вида */}
                    {eventEditorDate && (
                        <div className="cal-inline-editor" style={{ padding: '0 12px 12px 12px', borderTop: '1px dashed var(--panel-border)' }}>
                            <div className="cie-events">
                                {(calEvents[eventEditorDate] || []).map((ev, i) => (
                                    <div key={i} className="cie-bubble">{ev}</div>
                                ))}
                                {(!calEvents[eventEditorDate] || calEvents[eventEditorDate].length === 0) && (
                                    <div style={{ fontSize: '10px', color: 'var(--text-dim)', textAlign: 'center', padding: '4px 0' }}>Нет записей</div>
                                )}
                            </div>
                            <div className="cie-input-row">
                                <input
                                    type="text"
                                    placeholder="Добавить запись..."
                                    value={newEventText}
                                    onChange={e => setNewEventText(e.target.value)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' && newEventText.trim()) {
                                            setCalEvents(prev => ({ ...prev, [eventEditorDate]: [...(prev[eventEditorDate] || []), newEventText.trim()] }));
                                            setNewEventText("");
                                        }
                                    }}
                                />
                                <button onClick={() => {
                                    if (newEventText.trim() && eventEditorDate) {
                                        setCalEvents(prev => ({ ...prev, [eventEditorDate]: [...(prev[eventEditorDate] || []), newEventText.trim()] }));
                                        setNewEventText("");
                                    }
                                }}>▶</button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ══════════ ОКНО: ПРОСМОТР ДНЯ ══════════ */}
            {activeDay && (
                <div className="agent-creator-overlay open" onClick={() => setActiveDay(null)}>
                    <div className="agent-creator-modal" style={{ width: 400, height: 'auto', minHeight: 200 }} onClick={e => e.stopPropagation()}>
                        <div className="ac-header">
                            <span style={{ fontSize: 22 }}>📌</span>
                            <div className="ac-title">События на {activeDay.date.split('-').reverse().join('.')}</div>
                            <button className="icon-btn" onClick={() => setActiveDay(null)}><svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg></button>
                        </div>
                        <div className="ac-body">
                            {activeDay.events.map((ev, i) => (
                                <div key={i} className="cal-event-item" style={{ background: 'var(--input-bg)', padding: '10px', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
                                    {ev}
                                </div>
                            ))}
                        </div>
                        <div className="ac-footer">
                            <button className="ac-btn-create" onClick={() => setActiveDay(null)}>Понятно</button>
                        </div>
                    </div>
                </div>
            )}
        </aside>
    );
}