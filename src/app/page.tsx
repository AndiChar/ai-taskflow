"use client"; // «переключатель» переносит компонент в браузер
import { useState, useEffect, useRef } from 'react'; // Импортируем три "крючка" (hooks) из React:
import { AutoSizeTextarea } from '@/components/AutoSizeTextarea';


type Msg = { id: number; role: 'user' | 'ai'; text: string };
type Chat = { id: number; title: string; date: string };
type SysAgent = {
  id: number; icon: string; name: string; status: 'active' | 'pause' | 'error';
  summary: { label: string; value: string }[];
  actions: { time: string; text: string }[];
};

export default function Home() {   // главный компонент страницы
  const [themeMix, setThemeMix] = useState(0); // положение переключателя темы
  const [leftCollapsed, setLeftCollapsed] = useState(false); // Левая панель: false — развернута, true — свернута // Правая панель: false — развернута, true — свернута
  const [rightCollapsed, setRightCollapsed] = useState(false); // Правая панель: false — развернута, true — свернута
  const [isTaskflowActive, setIsTaskflowActive] = useState(false); // Режим "Нейрозадачник на весь экран" — открыт или нет
  const [isAgentsOpen, setIsAgentsOpen] = useState(false); // Открыт ли список агентов в правой панели
  const [webActive, setWebActive] = useState(false); // Кнопка 🌐 "поиск в интернете" — включена или нет
  const [messages, setMessages] = useState<Msg[]>([ // messages — сам чат: массив сообщений.
    { id: 1, role: 'ai', text: 'Привет, Андрей! Я готов работать. Задай любой вопрос или опиши задачу.' },
  ]);
  const [copiedId, setCopiedId] = useState<number | null>(null); // id сообщения, которое сейчас "скопировано" (для вспышки)
  const [removingId, setRemovingId] = useState<number | null>(null);  // id сообщения, которое удаляется (для анимации исчезновения)
  const [openAgentId, setOpenAgentId] = useState<number | null>(null); // id агента, чья карточка открыта в центре
  const [inputText, setInputText] = useState('');  // что сейчас напечатано в поле ввода
  const [isLoading, setIsLoading] = useState(false); // ИИ сейчас печатает ответ?
  const [isAtBottom, setIsAtBottom] = useState(true);  // пользователь сейчас видит низ чата?
  const [appearingId, setAppearingId] = useState<number | null>(null); // id сообщения, которое "появляется" (анимация въезда)
  
  // ===== ЛЕВАЯ ПАНЕЛЬ: чаты и поиск =====
  const [chats, setChats] = useState<Chat[]>([
    { id: 1, title: 'Анализ договора поставки', date: '29.10' },
    { id: 2, title: 'Служебная записка ИТ', date: '28.10' },
  ]);
  const [activeChatId, setActiveChatId] = useState<number | null>(1);
  const [searchOpen, setSearchOpen] = useState(false);   // поиск раскрыт?
  const [searchQuery, setSearchQuery] = useState('');   // текст поиска


  // Счётчик вместо Date.now() — ключи гарантированно уникальны
  const idCounter = useRef(2);
  const appearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const removeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const nextId = () => idCounter.current++;  // функция "дай следующий номер сообщения"

  const isAtBottomRef = useRef(true);   // мгновенная копия флага "пользователь у дна"
  const chatAreaRef = useRef<HTMLDivElement>(null); // ссылка на DOM-элемент области чата

  const systemAgents: SysAgent[] = [   // systemAgents — демо-данные четырёх системных агентов (пока без БД, захардкожено)
    {
      id: 1, icon: '📧', name: 'Почтовый агент', status: 'active',
      summary: [{ label: 'Обработано', value: '47' }, { label: 'Отвечено', value: '32' }, { label: 'Очередь', value: '3' }],
      actions: [
        { time: '14:20', text: 'Автоответ отправлен заказчику по объекту "ЖК Северный"' },
        { time: '13:05', text: 'Письмо от директора переслано Иванову' },
        { time: '11:40', text: 'Помечено как важное: счёт от поставщика бетона' },
      ],
    },
    {
      id: 2, icon: '💬', name: 'Макс-агент', status: 'pause',
      summary: [{ label: 'Ответов', value: '18' }, { label: 'Эскалаций', value: '2' }, { label: 'Статус', value: 'Пауза' }],
      actions: [
        { time: '12:15', text: 'Ответил Петрову по графику съёмки' },
        { time: '10:30', text: 'Сложный кейс эскалирован на руководителя' },
      ],
    },
    {
      id: 3, icon: '📊', name: 'Табличный агент', status: 'active',
      summary: [{ label: 'Строк', value: '1 240' }, { label: 'Дубликатов', value: '0' }, { label: 'Синхр.', value: '5 табл.' }],
      actions: [
        { time: '15:00', text: 'Синхронизировал реестр объектов с 1С' },
        { time: '09:00', text: 'Проверил дубликаты в смете "Южный"' },
      ],
    },
    {
      id: 4, icon: '📝', name: 'Отчётный агент', status: 'error',
      summary: [{ label: 'Отчётов', value: '8' }, { label: 'Ошибок', value: '1' }, { label: 'Расписание', value: 'Пт 17:00' }],
      actions: [
        { time: '17:00', text: '❌ Не удалось отправить сводный отчёт: таймаут SMTP' },
        { time: 'Пт 17:00', text: 'Еженедельный отчёт директору отправлен' },
      ],
    },
  ];

  const globalDot = (() => { // globalDot — общая точка статуса всех агентов
    if (systemAgents.some(a => a.status === 'error')) return 'error';
    if (systemAgents.some(a => a.status === 'active')) return 'active';
    return 'pause';
  })();

  const activeAgent = systemAgents.find(a => a.id === openAgentId);  // activeAgent — тот агент, чья карточка сейчас открыта в центре экрана

  useEffect(() => { // Этот эффект синхронизирует состояния с CSS: меняет переменную темы
    document.documentElement.style.setProperty('--theme-mix', themeMix + '%');
    document.body.classList.toggle('taskflow-active', isTaskflowActive);
    document.body.classList.toggle('web-mode', webActive);
  }, [themeMix, isTaskflowActive, webActive]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {   // Этот эффект вешает обработчик клавиши Escape:
      if (e.key === 'Escape') {             // закрывает по очереди — сначала карточку агента, потом список агентов, потом задачник
        if (openAgentId !== null) setOpenAgentId(null);
        else if (isAgentsOpen) setIsAgentsOpen(false);
        else if (isTaskflowActive) setIsTaskflowActive(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openAgentId, isAgentsOpen, isTaskflowActive]);
  useEffect(() => { // Этот эффект срабатывает один раз при появлении компонента и возвращает функцию уборки: снимаем все три таймера, если пользователь ушёл со страницы
    return () => {
      if (appearTimerRef.current) clearTimeout(appearTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (removeTimerRef.current) clearTimeout(removeTimerRef.current);
    };
  }, []);

  // ===== АВТОСКРОЛЛ: следим за последним сообщением =====
  // Если пользователь и так внизу — держим окно прижатым к низу
  // на КАЖДОЕ изменение текста. Без таймеров и флагов — они и ломали прокрутку.
  const lastMsgText = messages[messages.length - 1]?.text;
  useEffect(() => {
  const el = chatAreaRef.current;
  if (!el || !isAtBottomRef.current) return;
  el.scrollTop = el.scrollHeight;
}, [messages.length]); // следим только за длиной массива, а не за текстом


  // ===== ВСЕ ФУНКЦИИ — В ОДНОМ МЕСТЕ =====
  // ===== ЛЕВАЯ ПАНЕЛЬ =====
  // Новый чат: очищаем область чата до приветствия, снимаем выделение истории
  const handleNewChat = () => {
    setMessages([{ id: nextId(), role: 'ai', text: 'Новый чат. Задай любой вопрос или опиши задачу.' }]);
    setActiveChatId(null);
    setInputText('');
  };

  // Раскрыть/свернуть поиск; при закрытии чистим запрос
  const toggleSearch = () => {
   if (searchOpen) setSearchQuery('');
    setSearchOpen(!searchOpen);
  };
// Переключение тёмной/светлой темы
  const toggleTheme = () => setThemeMix(prev => prev > 50 ? 0 : 100);

  // Фильтр истории по запросу
  const filteredChats = chats.filter(c =>
    c.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
 );

  const handleChatScroll = () => {
    const el = chatAreaRef.current;
    if (!el) return;
    // Если пользователь у дна — автоскролл продолжает работать.
    // Открутился выше 60px — перестаём таскать его вниз.
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    isAtBottomRef.current = atBottom;
    setIsAtBottom(atBottom);
  };
        // Появление сообщения: вешаем класс анимации "влёта" и снимаем его через 1.8 секунды
    const triggerAppear = (id: number) => { 
    if (appearTimerRef.current) clearTimeout(appearTimerRef.current);
    setAppearingId(id);
    appearTimerRef.current = setTimeout(() => {
      setAppearingId(null);
      appearTimerRef.current = null;
    }, 1800);
  };
        // Копирование текста сообщения в буфер обмена + короткая вспышка-подтверждение
  const copyMessage = async (m: Msg) => {
    try { await navigator.clipboard.writeText(m.text); } catch { /* fallback */ }
    setCopiedId(m.id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedId(null);
      copyTimerRef.current = null;
    }, 600);
  };
       // Удаление сообщения: сначала анимация исчезновения, потом реальное удаление из массива
  const deleteMessage = (id: number) => {
    setRemovingId(id);
    if (removeTimerRef.current) clearTimeout(removeTimerRef.current);
    removeTimerRef.current = setTimeout(() => {
      setMessages(prev => prev.filter(m => m.id !== id));
      setRemovingId(null);
      removeTimerRef.current = null;
    }, 400);
  };

         // Enter — отправить, Shift+Enter — новая строка
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
    // ===== ОТПРАВКА СООБЩЕНИЯ =====
  const handleSend = async () => {
    const text = inputText.trim(); //обрезает пробелы и переводы строк
    if (!text || isLoading) return;  //двойная проверка перед выходом

    const userMsg: Msg = { id: nextId(), role: 'user', text }; //собираем объект строго по типу
    const newMessages = [...messages, userMsg]; // не мутируем старый массив, а создаём новый: старый остаётся нетронутым — так React видит изменение и перерисовывает. Именно поэтому результат кладём в новую константу — она нам ещё понадобится для запроса
    setMessages(newMessages); //сообщение пользователя мгновенно появилось в чате (не дожидаясь ответа сервера);
    setInputText('');         //поле ввода очищается
    setIsLoading(true);       //включаем индикатор «ИИ обдумывает» и блокируем повторную отправку.
    // перед отправкой пользователь точно у низа — включаем автоскролл
    isAtBottomRef.current = true;
    setIsAtBottom(true);
    requestAnimationFrame(() => {
      const el = chatAreaRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });

    const aiMsgId = nextId(); // получаем уникальный номер для будущего ответа ИИ заранее
    setMessages(prev => [...prev, { id: aiMsgId, role: 'ai', text: '' }]); //добавляем в чат пустое сообщение ИИ прямо сейчас
    triggerAppear(aiMsgId); //запускаем анимацию «влёта» для этого сообщения

    try {     // Отправляем POST-запрос на наш API-роут, всю историю — в JSON
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.text })),
        }),
      });
           // Проверяем статус ответа и наличие потока данных
      if (!res.ok) throw new Error('API error');
      if (!res.body) throw new Error('Пустой ответ от сервера');
            // Открываем читателя потока и декодер байтов в текст
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let aiText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true }); //доклеиваем новый кусок к остатку прошлого;
        const lines = buffer.split('\n');    //режем всё по переводам строки
        buffer = lines.pop() ?? ''; // неполный JSON ждёт следующего чанка

        for (const line of lines) { //перебираем готовые строки
          if (!line.trim()) continue; //пропуск пустых строк
          try {
            const parsed = JSON.parse(line); //если строка всё-таки битая, молча пропускаем
            if (parsed.message?.content) {
              aiText += parsed.message.content; //накапливаем текст ответа
              setMessages(prev =>   //обновляет только пузырь  map возвращает прежние сообщения как есть ИИ растёт на экране по живому
                prev.map(m => (m.id === aiMsgId ? { ...m, text: aiText } : m))
              );
            }
          } catch { /* битая строка — пропускаем */ }
        }
      }
    } catch (e) { //настоящий объект ошибки
      setMessages(prev =>
        prev.map(m =>
          m.id === aiMsgId
            ? { ...m, text: `⚠️ Ошибка: ${e instanceof Error ? e.message : 'не удалось подключиться к Ollama'}. Убедись, что Ollama запущен.` }
            : m
        )
      );
    } finally { // блок, который выполнится в любом случае: и при успехе, и после ошибки
      setIsLoading(false); //гасим индикатор, разблокируем поле ввода
    }
  };

  // ===== РЕНДЕР =====

  return (
    <>
            <aside className={`left-panel${leftCollapsed ? ' collapsed' : ''}`}>
        {/* Кнопка-стрелка: сворачивает/разворачивает панель */}
        <button
          className="panel-collapse-btn"
          onClick={() => setLeftCollapsed(prev => !prev)}
          title={leftCollapsed ? 'Развернуть панель' : 'Свернуть панель'}
        >
          <svg viewBox="0 0 24 24">
            {leftCollapsed
              ? <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" />
              : <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" />}
          </svg>
        </button>
        <div className="left-top">

          <div className="new-chat-row"> {/* Ряд "Новый чат" с кнопкой-плюсиком */}
            <span className="new-chat-label">Новый чат</span>
            <button className="icon-btn" onClick={handleNewChat} aria-label="Новый чат">
              <svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
            </button>

          </div>
          <div className={`search-box${searchOpen ? ' open' : ''}`}> {/* Строка поиска по истории */}
            <input
              type="text"
              placeholder="Поиск по истории..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus={searchOpen}
            />
            <button className="icon-btn" onClick={toggleSearch} aria-label="Поиск">
              <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
            </button>
          </div>

          <div style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>История</div> {/* Заголовок секции истории */}
         <div className="chat-list">
           {filteredChats.length === 0 && (
             <div className="chat-item empty">Ничего не найдено</div>
            )}
            {filteredChats.map(c => (
              <div
                key={c.id}
                className={`chat-item${c.id === activeChatId ? ' active' : ''}`}
                onClick={() => setActiveChatId(c.id)}
              >
                <span>{c.title}</span>
                <span className="date">{c.date}</span>
             </div>
            ))}
          </div> 
        </div>
        <div className="left-bottom">
          <div className="section-title">Работа с документами</div>
          {['📄 Шаблоны', '✉️ Письма', '⚙️ Обработка', '👁️ Распознавание', '📥 Извлечение данных', '✍️ Заполнение', '🏷️ Классификация', '📝 Упрощение', '🔄 Преобразование'].map((item, i) => (
            <div key={i} className="doc-tool-text">{item}</div>
          ))}
        </div>
      </aside>

      <div className="center-wrap">
        <div className="center">
          <div className="top-bar">
            <select><option>Локальная сеть</option><option>OpenAI</option></select>
            <select><option>Qwen 3.7</option><option>Qwen 2.5</option></select>
            <div className={`toggle-btn ${themeMix > 50 ? 'active' : ''}`} onClick={toggleTheme}>
              <span>Тема</span><div className="switch"></div>
            </div>
          </div>

          <div className="chat-area" ref={chatAreaRef} onScroll={handleChatScroll}>
            {messages.map(m => (
              <div
                key={m.id}
                className={`message ${m.role} ${appearingId === m.id ? 'message-appearing' : ''} ${copiedId === m.id ? 'flash-copied' : ''} ${removingId === m.id ? 'removing' : ''}`}
              >
                {/* Без dangerouslySetInnerHTML: переносы делает whiteSpace: pre-wrap */}
                <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
                {m.text && (
                  <div className="msg-actions">
                    <button className="msg-action-btn" title="Копировать" onClick={() => copyMessage(m)}>
                      <svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
                    </button>
                    <button className="msg-action-btn" title="Удалить" onClick={() => deleteMessage(m.id)}>
                      <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
                    </button>
                  </div>
                )}
              </div>
            ))}

            {isLoading && lastMsgText === '' && (
              <div className="message ai">
                <div className="typing-indicator"><span></span><span></span><span></span></div>
              </div>
            )}

            {!isAtBottom && (
              <button className="scroll-top-btn visible" onClick={() => chatAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}>
                <svg viewBox="0 0 24 24"><path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z"/></svg>
              </button>
            )}

            {isLoading && (
              <div className="ai-thinking">
                <div className="thinking-orb"></div>
                <span>ИИ обдумывает ответ...</span>
              </div>
            )}
          </div>

          <div className="input-area">
            <button className="circle-btn"><svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg></button>
            <AutoSizeTextarea
              className="chat-input-area"
              placeholder="Напишите сообщение... (Enter — отправить, Shift+Enter — новая строка)"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              minRows={1}
              maxRows={10}
            />

            <button
              className={`circle-btn ${webActive ? 'web-active' : ''}`}
              title="Поиск в интернете"
              onClick={() => setWebActive(!webActive)}
            >
              <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
            </button>
            <button className="circle-btn"><svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5zm6 6c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg></button>
            <button className="circle-btn" onClick={handleSend} disabled={isLoading || !inputText.trim()} style={{ opacity: isLoading || !inputText.trim() ? 0.5 : 1 }}>
              <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </button>
          </div>
        </div>

        {activeAgent && (
          <div className="agent-report">
            <div className="ar-header">
              <span className="ar-icon">{activeAgent.icon}</span>
              <span className="ar-name">{activeAgent.name}</span>
              <div className={`agent-status ${activeAgent.status === 'pause' ? 'pause' : activeAgent.status === 'error' ? 'error' : ''}`}></div>
              <button className="icon-btn" onClick={() => setOpenAgentId(null)} style={{ marginLeft: 'auto' }}>
                <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
              </button>
            </div>
            <div className="ar-summary">
              {activeAgent.summary.map((s, i) => (
                <div key={i} className="ar-metric"><div className="ar-metric-val">{s.value}</div><div className="ar-metric-label">{s.label}</div></div>
              ))}
            </div>
            <div className="ar-feed-title">Лента действий</div>
            <div className="ar-feed">
              {activeAgent.actions.map((a, i) => (
                <div key={i} className="ar-feed-item"><span className="ar-feed-time">{a.time}</span><span className="ar-feed-text">{a.text}</span></div>
              ))}
            </div>
          </div>
        )}
      </div>

            <aside className={`right-panel ${isAgentsOpen ? 'agents-open' : ''}${rightCollapsed ? ' collapsed' : ''}`}>
        {/* Кнопка-стрелка для правой панели: направления зеркальные */}
        <button
          className="panel-collapse-btn left-side"
          onClick={() => setRightCollapsed(prev => !prev)}
          title={rightCollapsed ? 'Развернуть панель' : 'Свернуть панель'}
        >
          <svg viewBox="0 0 24 24">
            {rightCollapsed
              ? <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" />
              : <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" />}
          </svg>
        </button>
        <div className="rp-normal">
          <div className="rp-neuro">

            <div className="section-title" style={{ marginBottom: 10 }}>Нейрозадачник</div>
            <button className="expand-btn" onClick={() => setIsTaskflowActive(true)}>
              Развернуть задачник
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
            </button>
            <div className="neuro-card">
              <div className="neuro-header"><span>🏢</span><span>Отдел: Строительство</span><div className="neuro-status"></div></div>
              <div className="neuro-grid">
                <div className="neuro-metric"><span className="label">👷 Работников</span><span className="value">6</span></div>
                <div className="neuro-metric"><span className="label">📋 Задач</span><span className="value">60</span></div>
                <div className="neuro-metric"><span className="label">✅ Закрыто</span><span className="value">45</span></div>
                <div className="neuro-metric"><span className="label">⏱ Сэкономлено</span><span className="value">12ч 40м</span></div>
                <div className="neuro-metric"><span className="label">🚀 Эффективность</span><span className="value" style={{ color: 'var(--status-active)' }}>89%</span></div>
                <div className="neuro-metric"><span className="label">⚠️ Просрочено</span><span className="value" style={{ color: 'var(--status-error)' }}>2</span></div>
              </div>
            </div>
            <div className="mini-task" onClick={() => setIsTaskflowActive(true)}>
              <div className="mini-task-title">👷 Иванов — Проверка объекта</div>
              <div className="mini-task-meta"><span>🟢 В работе</span><span>⏱ 2ч 15мин</span></div>
            </div>
            <div className="ai-oneliner">⚠️ <b>ИИ:</b> у Петрова дедлайн через 40 мин — он не успеет</div>
          </div>

          <div className="agents-trigger" onClick={() => setIsAgentsOpen(true)}>
            <span className="at-icon">🤖</span>
            <div className="at-info">
              <span className="at-name">Агенты</span>
              <span className="at-count">
                <span className={`at-dot ${globalDot}`}></span>
                <span>{systemAgents.length} агента</span>
              </span>
            </div>
            <span className="at-arrow"><svg viewBox="0 0 24 24"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg></span>
          </div>
        </div>

        <div className="rp-agents-list">
          <div className="ral-header">
            <button className="icon-btn" onClick={() => setIsAgentsOpen(false)}>
              <svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
            </button>
            <span className="ral-title">🤖 Агенты</span>
          </div>
          <div className="ral-scroll">
            {systemAgents.map(a => (
              <div key={a.id} className="agent-card" onClick={() => setOpenAgentId(a.id)}>
                <div className="agent-header">
                  <span className="agent-icon">{a.icon}</span>
                  <span className="agent-name">{a.name}</span>
                  <div className={`agent-status ${a.status === 'pause' ? 'pause' : a.status === 'error' ? 'error' : ''}`}></div>
                </div>
                <div className="agent-last-action"><strong>{a.status === 'active' ? 'Активен' : a.status === 'pause' ? 'Пауза' : 'Ошибка'}</strong> — {a.actions[0].text}</div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}
