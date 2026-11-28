import { useExploration } from '../state/ExplorationContext';
import { defaultPanel, panelJourney, parseSupply, readPanelDraft, PANEL_DRAFT_KEY, replyExamples, type Supply, type PanelDraft } from '../data/panelJourney';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeftRight, BookMarked, Bookmark, BookOpen, Building2, Check, ChevronsRight,
  ClipboardPaste, Clock, Copy, Download, ExternalLink, Eye, FileSpreadsheet, FileText,
  Flag, HelpCircle, Mail, Paperclip, Pin, Plus, Save, Send, Sparkles, Sun, Trophy,
  Users, Wallet, Wrench, X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import Modal from '../components/Modal';
import { ContactModal, HandoffModal } from '../components/ProjectModals';
import type { BulletinProject, ClosedProject, ResourceCategory } from '../data/bulletinProjects';
import {
  approaches as baseApproaches, borrowRules, flow as baseFlow, identities, quickPrompts, resourceGroups as baseGroups,
  teacherMail, textDrafts, wideDrafts,
  type Action, type ActionIcon, type ApproachId, type DraftId, type FlowNode, type Identity, type Info, type ResGroup, type ResItem, type Status,
} from '../data/workbench';
import { useDemo } from '../state/DemoContext';
import LockedPanel from './LockedPanel';
import './workbench.css';

const groupIcons: Record<ResourceCategory, typeof Users> = { people: Users, learn: BookOpen, equip: Wrench, space: Building2, award: Trophy, exp: BookMarked };
const actionIcons: Record<ActionIcon, typeof Mail> = {
  mail: Mail, pin: Pin, form: FileSpreadsheet, plus: Plus, book: BookMarked,
  reply: ClipboardPaste, eye: Eye, file: FileText, users: Users, bookmark: Bookmark,
};
const statusIcons: Record<Status, typeof Check> = { ok: Check, wait: HelpCircle, no: X, pending: Clock };

type Msg = { id: number; role: 'ai' | 'me'; text: string; options?: string[]; step?: string; used?: boolean };
type MailVariant = 'default' | 'formal' | 'short';

function rich(text: string): ReactNode {
  return text.split('\n').map((line, lineIndex) => <Fragment key={lineIndex}>{lineIndex > 0 && <br />}{line.split(/\*\*(.+?)\*\*/g).map((part, index) => index % 2 ? <strong key={index}>{part}</strong> : part)}</Fragment>);
}
const gmailUrl = (subject: string, body: string) => `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

function StatusBadge({ status, label, className = '' }: { status: Status; label: string; className?: string }) {
  const Icon = statusIcons[status];
  return <span className={`st st-${status}${className ? ` ${className}` : ''}`}><Icon aria-hidden="true" />{label}</span>;
}

function InfoModal({ info, onClose }: { info: Info; onClose: () => void }) {
  return <Modal title={info.title} eyebrow={`${info.eyebrow} · DEMO DATA`} onClose={onClose}>
    <ul className="info-list">{info.lines.map(line => <li key={line}>{line}</li>)}</ul>
    {info.source && <p className="demo-note">來源：{info.source}。實際資格、費用與檔期請以官方公告為準。</p>}
    <div className="dialog-actions"><button className="board-button" type="button" onClick={onClose}>返回工作台</button></div>
  </Modal>;
}

export default function Workbench({ hidden }: { hidden: boolean }) {
  const { signedIn, notify, profile } = useAuth();
  const {
    projectTitle, setProjectTitle, todos, restoreTodos, startPlan, addTodo, toggleTodo, removeTodo, hasTodo, publishProject,
    boardProjects, plan, aiQueue, consumeAi, resourceTarget, clearResourceTarget,
  } = useDemo();
  const { state: exploration, restore: restoreRequirement, update: updateRequirement } = useExploration();
  const requirement = exploration.confirmed?.direction === 'panel' && exploration.confirmed.title === projectTitle ? exploration.confirmed : { ...defaultPanel(), title: projectTitle };
  const [supply, setSupply] = useState<Supply>('pending');
  const owned = requirement.resources.some(r => r.active && /控制板/.test(r.label));
  const effectiveSupply = owned ? 'owned' : supply;
  const journey = panelJourney(requirement, effectiveSupply);
  const [savedDraft, setSavedDraft] = useState(readPanelDraft);
  const restoring = useRef<PanelDraft | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [openDrafts, setOpenDrafts] = useState<Set<DraftId>>(new Set());
  const [revealed, setRevealed] = useState<Set<ResourceCategory>>(new Set());
  const [searching, setSearching] = useState<ResourceCategory | null>(null);
  const [flashKey, setFlashKey] = useState<ResourceCategory | null>(null);
  const [approach, setApproach] = useState<ApproachId>('fast');
  const [threeDay, setThreeDay] = useState(false);
  const [ident, setIdent] = useState<Identity>('group');
  const [mailVariant, setMailVariant] = useState<MailVariant>('default');
  const [mail, setMail] = useState({ subject: teacherMail.subject, body: teacherMail.default });
  const [texts, setTexts] = useState(textDrafts);
  const [form, setForm] = useState({ name: '互動展板試玩展', org: identities.group.org, date: '2026/12/11（五）13:00–17:00', people: '約 60 人（流動）', setup: '展板 1 座、桌子 2 張、插座 1 組' });
  const [reply, setReply] = useState('');
  const replyApplied = effectiveSupply === 'available';
  const [nodeNotes, setNodeNotes] = useState<Record<string, string>>({});
  const [dockOpen, setDockOpen] = useState(() => window.innerWidth > 1040);
  const [view, setView] = useState<'overview' | 'resources' | 'compare'>('overview');
  const [resourceFilter, setResourceFilter] = useState<ResourceCategory | 'all'>('all');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [chat, setChat] = useState('');
  const [todoOpen, setTodoOpen] = useState(false);
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 1040px)');
    const resize = () => setDockOpen(!mobile.matches);
    mobile.addEventListener('change', resize);
    return () => mobile.removeEventListener('change', resize);
  }, []);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && window.innerWidth <= 1040 && dockOpen) { setDockOpen(false); window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.wb-fab')?.focus()); } };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [dockOpen]);
  const [newTodo, setNewTodo] = useState('');
  const [info, setInfo] = useState<Info | null>(null);
  const [handoff, setHandoff] = useState<ClosedProject | null>(null);
  const [contactProject, setContactProject] = useState<BulletinProject | null>(null);
  const msgId = useRef(0);
  const msgList = useRef<HTMLDivElement>(null);
  const chatFile = useRef<HTMLInputElement>(null);
  const todoInput = useRef<HTMLInputElement>(null);

  const approaches = baseApproaches.map(a => ({ ...a, summary: `${a.id === 'fast' ? '先完成單區試作，再依必要成果整合。' : '以可重複使用外殼與穩定走線整合。'} ${journey.effect}`, budgetChip: `Demo 估算 ${a.id === 'fast' ? 'NT$490' : 'NT$930+'} / 上限 ${requirement.answers.budget || '待確認'}` }));
  const flow = baseFlow.map(step => { const adapt = (n: FlowNode) => ({ ...n, title: n.goal ? projectTitle : n.id === 'sensor' ? !requirement.answers.must ? '單區試作（範圍待確認）' : journey.multi ? '單區試作→多區整合' : '單區感測亮燈' : n.title, note: n.id === 'show' ? requirement.answers.deadline || '期限待確認' : n.note }); return Array.isArray(step) ? step.map(adapt) : adapt(step); });
  const resourceGroups = baseGroups.map(g => ({ ...g, items: g.items.map(item => item.id === 'board' && owned ? { ...item, title: '本次已有控制板', meta: '優先使用已確認投入的設備；先檢查接線與相容性，無需重複借用。', actions: [{ label: '加入接線檢查待辦', kind: 'todo' as const, todo: '檢查現有控制板接線與相容性' }] } : item) }));
  const push = (role: Msg['role'], text: string, options?: string[], step?: string) => setMessages(previous => [...previous, { id: ++msgId.current, role, text, options, step }]);
  const later = (fn: () => void, delay = 450) => window.setTimeout(fn, delay);

  useEffect(() => {
    const nextJourney = panelJourney(requirement, owned ? 'owned' : restoring.current?.supply || 'pending');
    const initial: Msg[] = [];
    const add = (role: Msg['role'], text: string, options?: string[], step?: string) => initial.push({ id: ++msgId.current, role, text, options, step });
    if (plan.prompt) add('me', plan.prompt);
    if (plan.files.length) add('me', `已附上文件：${plan.files.join('、')}`);
    add('ai', `Demo 計畫：${projectTitle}。期限：${requirement.answers.deadline || '待確認'}；預算上限：${requirement.answers.budget || '待確認'}。\n必要成果：${requirement.answers.must || '待確認'}。\n${nextJourney.effect}\n下一步：${nextJourney.today}。左側資源是示例線索，尚未實際查詢或取得協助。`);
    setMessages(initial);
    restoreTodos(todos.map(t => t.id === 'seed-borrow' ? { ...t, text: nextJourney.today } : t));
    setNodeNotes({});
    setView('overview'); setResourceFilter('all');
    setApproach('fast'); setIdent('group'); setChat(''); setThreeDay(false); setSupply('pending'); setReply(''); setSummaryOpen(false); setSaveNotice('');
    setOpenDrafts(new Set());
    const body = `您好，我們正在準備「${projectTitle}」，用途為${requirement.answers.scene || '待確認'}。\n必要成果：${requirement.answers.must || '待確認'}\n預期交付：${requirement.answers.outcome || '待確認'}\n期限：${requirement.answers.deadline || '待確認'}；預算上限：${requirement.answers.budget || '待確認'}。\n本次已有：${requirement.resources.filter(r => r.active).map(r => r.label).join('、') || '待盤點'}。\n想請問相關資源的資格、費用、檔期與操作注意事項。尚未申請或取得協助。\n（Demo 草稿，未寄出）`;
    setMail({ subject: `詢問「${projectTitle}」接線與觸發測試`, body });
    setTexts({ club: { subject: `詢問「${projectTitle}」技術協助`, body }, audit: { subject: `詢問「${projectTitle}」相關課程旁聽`, body }, quote: { subject: `詢問「${projectTitle}」材料報價`, body } });
    setForm({ name: projectTitle, org: identities.group.org, date: requirement.answers.deadline || '待確認', people: '待確認', setup: requirement.answers.outcome || '待確認' });
    if (restoring.current) { const d = restoring.current; setApproach(d.approach); setIdent(d.ident); setThreeDay(d.threeDay); setSupply(d.supply); setReply(d.reply); setMail(d.mail); setTexts(d.texts); setForm(d.form); setNodeNotes(d.nodeNotes); restoring.current = null; setSaveNotice('已開啟本機草稿，需求、待辦與草稿內容已還原。'); }
    // Reset only when a new plan is started from the home page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.version]);
  useEffect(() => { if (aiQueue.length) { aiQueue.forEach(text => push('ai', text)); consumeAi(); setDockOpen(true); } }, [aiQueue]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { msgList.current?.scrollTo({ top: msgList.current.scrollHeight }); }, [messages]);

  // Deep-link from header notifications to a specific resource card & draft.
  useEffect(() => {
    if (hidden || !signedIn || !resourceTarget) return;
    const { key, draft } = resourceTarget;
    clearResourceTarget();
    setSelected(null);
    setView('resources'); setResourceFilter(key);
    if (draft) toggleDraft(draft, true);
    setFlashKey(key);
    window.setTimeout(() => document.getElementById(`r-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    const timer = window.setTimeout(() => setFlashKey(null), 1800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden, signedIn, resourceTarget?.version]);

  const changeIdent = (next: Identity) => { setIdent(next); setForm(previous => ({ ...previous, org: identities[next].org })); };
  const toggleDraft = (draft: DraftId, force?: boolean) => setOpenDrafts(previous => { const next = new Set(previous); const open = force ?? !next.has(draft); if (open) next.add(draft); else next.delete(draft); return next; });
  const copy = (text: string, message = '已複製草稿；尚未寄送') => { navigator.clipboard?.writeText(text).then(() => notify(message)).catch(() => notify('無法使用剪貼簿，請選取文字自行複製')); };
  const todo = (id: string, text: string, source: string) => { setTodoOpen(true); notify(addTodo(id, text, source) ? `已加入我的待辦：${text}` : '這件事已經在待辦裡了'); };

  const applyThreeDay = (enabled: boolean) => {
    setThreeDay(enabled);
    if (enabled) {
      setApproach('fast');
      setNodeNotes(previous => ({ ...previous, board: '改用紙板 ✎', test: '桌面試玩 ✎', show: '3 天後 ✎' }));
      push('ai', '已切換為 **3 天急件重排**：以紙板進行前期試作，最終必要成果維持；多區與公開展出若來不及完成，會保留為風險，不會自動降為單區交付。');
    } else {
      setNodeNotes(previous => { const next = { ...previous }; delete next.board; delete next.test; delete next.show; return next; });
      push('ai', `已還原原定期限：${requirement.answers.deadline || '待確認'}。必要成果維持。`);
    }
  };

  const selectApproach = (id: ApproachId) => {
    setApproach(id);
    const chosen = approaches.find(item => item.id === id)!;
    setNodeNotes(previous => ({ ...previous, board: `${chosen.boardNote} ✎` }));
    notify(`已切換為「${chosen.title}」`);
  };

  const pick = (message: Msg, choice: string) => {
    setMessages(previous => previous.map(item => item.id === message.id ? { ...item, used: true } : item));
    push('me', choice);
    later(() => {
      if (message.step === 'multi') {
        const multi = choice === '一定要多區';
        setNodeNotes(previous => ({ ...previous, sensor: multi ? '單區→4 區 ✎' : '單區先行 ✎' }));
        push('ai', multi ? '了解。多區保留為交付條件，我把「單區測試」排在第 1 週當試作，第 2 週擴到 4 區，並把感測片數量改為 ×6。' : '好，我把「單區能亮」設為第一個里程碑，多區列為加分項。路徑已更新 ✎');
        push('ai', '**展出場地由誰主辦？**這會改變游藝館展覽室能不能借。', ['一般學生小組', '社團主辦', '還沒安排'], 'host');
      } else if (message.step === 'host') {
        changeIdent(choice === '社團主辦' ? 'club' : 'group');
        push('ai', choice === '社團主辦' ? '已切換為「社團主辦」，空間場地那格的借用單已幫你填好主辦單位，可以直接下載。' : '已記錄。空間場地那格有兩條路：先問課外組，或找社團共同主辦。我也可以幫你寫詢問信。');
      } else if (message.step === 'three') {
        if (choice === '套用這個調整') applyThreeDay(true);
        else push('ai', '好的，維持原計畫。');
      }
    });
  };
  const sendChat = (preset?: string) => {
    const text = (preset ?? chat).trim(); if (!text) return;
    push('me', text);
    if (preset === undefined) setChat('');
    later(() => {
      if (/三天|3\s*天|縮短|期限/.test(text)) push('ai', '如果期限縮成三天：建議先做單區試作來驗證接線，最終必要成果維持；多區整合與場地若來不及確認，保留為風險。\n（Demo 回覆）', ['套用這個調整', '先不要'], 'three');
      else if (/預算|省錢|500|花費/.test(text)) {
        setApproach('fast');
        push('ai', 'Demo 估算：部分耗材約 **NT$290**，控制板借用費、其他材料與加工費仍待確認，不能視為零元。建議先詢價；預算上限維持已確認需求，必要功能不變。');
      } else if (/信|mail|老師|詢問/i.test(text)) {
        jumpTo('people', 'mail');
        setFlashKey('people');
        window.setTimeout(() => setFlashKey(null), 1600);
        push('ai', '我幫你打開了「人才與合作」格裡寫給陳〇〇老師的詢問信，可以先改成更正式或更短的版本再複製。');
      } else push('ai', `收到：「${text}」。這段自由文字尚未套用到計畫。可使用上方操作確認資源條件，或返回探索修改需求。\n（Demo 回覆）`);
    }, 450);
  };
  const applyReply = () => {
    const result = parseSupply(reply);
    if (!result) { notify('資訊不足，未更新計畫。請補充是否可借，或使用明確標示的 Demo 範例。'); return; }
    restoreTodos(todos.map(t => t.id === 'seed-borrow' ? { ...t, text: panelJourney(requirement, result).today, done: false } : t));
    setSupply(result); toggleDraft('reply', false);
    const next = panelJourney(requirement, result);
    push('ai', `已套用本機規則：${result === 'available' ? '模擬回覆顯示可借，仍需約定取件與確認費用' : '模擬回覆顯示暫不可借，保留必要成果並先找替代來源'}。下一步：${next.today}。必要功能不變：${requirement.answers.must || '待確認'}。`);
    setSaveNotice(`計畫已更新：${next.today}。記得儲存本機草稿。`); setDockOpen(true);
  };
  const jumpTo = (key: ResourceCategory, draft?: DraftId) => {
    setView('resources'); setResourceFilter(key); setSelected(null);
    window.setTimeout(() => document.getElementById(`r-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    if (draft) toggleDraft(draft, true);
  };
  const runAction = (action: Action, item: ResItem, group: ResGroup) => {
    switch (action.kind) {
      case 'draft': toggleDraft(action.draft); break;
      case 'todo': todo(`wb-${item.id}`, action.todo, group.name); break;
      case 'toast': notify(action.message); break;
      case 'info': setInfo(action.info); break;
      case 'handoff': { const project = boardProjects.find(entry => entry.id === action.project && entry.status === 'closed'); if (project && project.status === 'closed') setHandoff(project); break; }
      case 'publish': notify(publishProject(projectTitle) ? `已模擬刊登「${projectTitle}」到本頁布告欄，未對外發布，可到布告欄查看` : '這個專案已經在布告欄上了'); break;
    }
  };
  const downloadForm = () => {
    const content = `游藝館展覽室借用申請（草稿・Demo）\n\n活動名稱：${form.name}\n主辦單位：${form.org}\n使用日期：${form.date}\n預估人數：${form.people}\n設置需求：${form.setup}\n申請人：${profile.name}\n\n※ 指定日期的檔期、費用與核准狀態仍需向課外活動組確認。`;
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = '場地借用申請草稿.txt'; anchor.click();
    URL.revokeObjectURL(url); notify('已下載申請表草稿');
  };

  const selectedNode = (flow.flat() as FlowNode[]).find(node => node.id === selected);
  const dimmed = (key: ResourceCategory) => !!selectedNode && selectedNode.res.length > 0 && !selectedNode.res.includes(key);
  const statusOf = (item: ResItem): [Status, string] | undefined => item.id === 'board' ? effectiveSupply === 'owned' ? ['ok', '本次已有'] : effectiveSupply === 'available' ? ['ok', '模擬回覆：可借'] : effectiveSupply === 'unavailable' ? ['no', '模擬回覆：暫不可借'] : ['pending', '等待確認'] : item.ident ? identities[ident].status : item.status;
  const metaOf = (item: ResItem) => item.id === 'board' && reply ? `本次模擬回覆：${reply}` : item.meta;
  const today = { title: journey.today, note: journey.limits[0] };
  const activeApproach = approaches.find(item => item.id === approach)!;
  const openTodos = todos.filter(item => !item.done).length;

  const saveDraft = () => {
    const draft: PanelDraft = { version: 1, savedAt: new Date().toISOString(), requirement: structuredClone(requirement), todos, supply, reply, approach, ident, threeDay, mail, texts, form, nodeNotes };
    try { localStorage.setItem(PANEL_DRAFT_KEY, JSON.stringify(draft)); setSavedDraft(draft); setSaveNotice('草稿已儲存在此瀏覽器。可用「開啟已存草稿」還原；不含登入或個人聯絡資料。'); notify('本機草稿已儲存'); }
    catch { setSaveNotice('瀏覽器無法儲存草稿，請先複製開工摘要保留本次資料。'); }
  };
  const openSavedDraft = () => {
    const d = readPanelDraft();
    if (!d) { notify('找不到有效的本機草稿，請先儲存。'); return; }
    if (!window.confirm('開啟已存草稿會取代目前未儲存的工作區內容，確定繼續？')) return;
    restoring.current = d; restoreRequirement(d.requirement); setProjectTitle(d.requirement.title); restoreTodos(d.todos);
    startPlan({ mode: 'idea', prompt: d.requirement.input, files: [] });
  };
  const summaryText = [projectTitle, `我要完成：${requirement.answers.must || '待確認'}`, `交付成果：${requirement.answers.outcome || '待確認'}`, `期限：${threeDay ? '3 天（風險試算，必要成果維持）' : requirement.answers.deadline || '待確認'}；預算上限：${requirement.answers.budget || '待確認'}`, `今天先做：${journey.today}`, ...journey.tasks.map((x,i) => `${i+1}. ${x}`), ...journey.limits, 'Demo 情境模擬，未實際申請或寄送。'].join('\n');
  const renderDraft = (draft: DraftId) => {
    switch (draft) {
      case 'mail': return <div className="wb-draft" key={draft}>
        <label>主旨<input value={mail.subject} onChange={event => setMail({ ...mail, subject: event.target.value })} /></label>
        <label>內容（可直接修改）<textarea value={mail.body} onChange={event => setMail({ ...mail, body: event.target.value })} /></label>
        <div className="wb-draft-acts">
          <button type="button" className="wb-btn primary" onClick={() => copy(`${mail.subject}\n\n${mail.body}`)}><Copy aria-hidden="true" />複製到 Gmail</button>
          <a className="wb-btn" href={gmailUrl(mail.subject, mail.body)} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />在 Gmail 開啟</a>
          {(['formal', 'short', 'default'] as const).filter(variant => variant !== mailVariant).map(variant => <button type="button" className="wb-btn" key={variant} onClick={() => { setMailVariant(variant); setMail({ ...mail, body: `${variant === 'formal' ? '敬啟者：\n' : ''}${mail.body}${variant === 'formal' ? '\n敬祝 順心' : ''}` }); }}>{variant === 'formal' ? '更正式一點' : variant === 'short' ? '更短' : '還原原稿'}</button>)}
          <button type="button" className="wb-btn ghost" onClick={() => toggleDraft('mail', false)}>收起</button>
        </div>
      </div>;
      case 'club': case 'audit': case 'quote': { const value = texts[draft]; return <div className="wb-draft" key={draft}>
        <label>主旨<input value={value.subject} onChange={event => setTexts({ ...texts, [draft]: { ...value, subject: event.target.value } })} /></label>
        <label>內容（可直接修改）<textarea className="short" value={value.body} onChange={event => setTexts({ ...texts, [draft]: { ...value, body: event.target.value } })} /></label>
        <div className="wb-draft-acts"><button type="button" className="wb-btn primary" onClick={() => copy(`${value.subject}\n\n${value.body}`)}><Copy aria-hidden="true" />複製內容</button><button type="button" className="wb-btn ghost" onClick={() => toggleDraft(draft, false)}>收起</button></div>
      </div>; }
      case 'sent': return <div className="wb-draft" key={draft}><p className="wb-draft-label">本機詢問紀錄示例・未實際寄出</p><p className="wb-sent">{`「${projectTitle}」本機詢問草稿：${requirement.answers.must || '必要功能待確認'}；${requirement.answers.deadline || '期限待確認'}。想請問控制板取得方式、受訓要求、攜出規範、費用與押金。（Demo 示意，未實際寄出）`}</p><div className="wb-draft-acts"><button type="button" className="wb-btn ghost" onClick={() => toggleDraft('sent', false)}>收起</button></div></div>;
      case 'reply': return <div className="wb-draft" key={draft}>
        <label>貼上收到的回覆<textarea className="short" value={reply} placeholder="把器材室、場地窗口或店家的回覆貼在這裡" onChange={event => setReply(event.target.value)} /></label>
        <div className="wb-draft-acts"><button type="button" className="wb-btn primary" onClick={applyReply}><Sparkles aria-hidden="true" />擷取並重新規劃</button><button type="button" className="wb-btn" onClick={() => setReply(replyExamples.available)}>貼上範例回覆</button><button type="button" className="wb-btn" onClick={() => setReply(replyExamples.unavailable)}>貼上暫不可借範例</button><p className="demo-note">只在你按下套用後更新計畫；未聯繫器材室。自由文字無法判定時會保留待確認。</p><button type="button" className="wb-btn ghost" onClick={() => toggleDraft('reply', false)}>收起</button></div>
      </div>;
      case 'form': return <div className="wb-draft" key={draft}>
        <div className="wb-two">
          <label>活動名稱<input value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
          <label>主辦單位<input value={form.org} onChange={event => setForm({ ...form, org: event.target.value })} /></label>
          <label>使用日期<input value={form.date} onChange={event => setForm({ ...form, date: event.target.value })} /></label>
          <label>預估人數<input value={form.people} onChange={event => setForm({ ...form, people: event.target.value })} /></label>
        </div>
        <label>設置需求<input value={form.setup} onChange={event => setForm({ ...form, setup: event.target.value })} /></label>
        <div className="wb-draft-acts"><button type="button" className="wb-btn primary" onClick={downloadForm}><Download aria-hidden="true" />下載申請表</button><button type="button" className="wb-btn" onClick={() => copy(Object.values(form).join('\n'), '已複製申請內容')}><Copy aria-hidden="true" />複製內容</button><button type="button" className="wb-btn ghost" onClick={() => toggleDraft('form', false)}>收起</button></div>
      </div>;
    }
  };

  const renderItem = (item: ResItem, group: ResGroup) => {
    const status = statusOf(item);
    const drafts = item.actions.flatMap(action => action.kind === 'draft' && openDrafts.has(action.draft) ? [action.draft] : []);
    return <div className="wb-item" key={item.id}>
      <div className="wb-item-title">{item.title}{status && <StatusBadge status={status[0]} label={status[1]} />}</div>
      <div className="wb-item-meta">{metaOf(item)}</div>
      {item.ident && <>
        <div className="wb-ident">主辦身分<div className="wb-seg" role="group" aria-label="主辦身分">{(['group', 'club'] as const).map(key => <button type="button" key={key} className={ident === key ? 'on' : ''} aria-pressed={ident === key} onClick={() => changeIdent(key)}>{key === 'group' ? '一般學生小組' : '社團主辦'}</button>)}</div></div>
        <div className="wb-next">{identities[ident].next}</div>
      </>}
      <div className="wb-item-acts">{item.actions.map(action => {
        const done = action.kind === 'todo' && hasTodo(`wb-${item.id}`);
        const open = action.kind === 'draft' && openDrafts.has(action.draft);
        const ActionIconComponent = action.icon ? actionIcons[action.icon] : null;
        return <button type="button" key={action.label} className={`wb-btn${action.primary ? ' res' : ''}${open ? ' is-open' : ''}`} disabled={done} aria-expanded={action.kind === 'draft' ? open : undefined} onClick={() => runAction(action, item, group)}>
          {done ? <><Check aria-hidden="true" />已加入待辦</> : <>{ActionIconComponent && <ActionIconComponent aria-hidden="true" />}{action.label}</>}
        </button>;
      })}</div>
      {drafts.map(renderDraft)}
    </div>;
  };

  return (
    <main className="wb-page wb-organized" hidden={hidden} aria-labelledby="wb-title">
      <div className="wb-container">
        {!signedIn ? <LockedPanel /> : <>
              <div className="wb-head">
                <div>
                  <p className="wb-eyebrow"><span aria-hidden="true">//</span> NCU / PROJECT WORKBENCH<span className="wb-demo-label">Demo 情境模擬</span></p>
                  <h1 id="wb-title" className="wb-title"><span>{projectTitle}</span></h1>
                  <div className="wb-chips">
                    <button type="button" className={`wb-chip wb-chip-btn${threeDay ? ' is-active' : ''}`} aria-pressed={threeDay} title="點擊模擬期限變更重排" onClick={() => applyThreeDay(!threeDay)}>
                      <Clock aria-hidden="true" />{threeDay ? '期限 3 天（風險試算）' : `期限 ${requirement.answers.deadline || '待確認'}`}<ArrowLeftRight aria-hidden="true" />
                    </button>
                    <span className="wb-chip"><Wallet aria-hidden="true" />{activeApproach.budgetChip}</span>
                    <span className="wb-chip"><Users aria-hidden="true" />{ident === 'club' ? '社團主辦・2 人' : '一般學生小組・2 人'}</span>
                    <span className="wb-chip"><Flag aria-hidden="true" />{requirement.answers.scene || '情境待確認'}</span>
                  </div>
                </div>
                <div className="wb-head-acts">
                  <button type="button" className="wb-btn" onClick={() => { setTodoOpen(true); window.setTimeout(() => todoInput.current?.focus(), 0); }}><Plus aria-hidden="true" />新增任務</button>
                  <button type="button" className="wb-btn" onClick={() => notify(publishProject(projectTitle) ? `已將「${projectTitle}」刊登到布告欄` : '這個專案已經在布告欄上了')}><Pin aria-hidden="true" />刊登到布告欄</button>
                  <button type="button" className="wb-btn primary" onClick={saveDraft}><Save aria-hidden="true" />儲存專案</button><button type="button" className="wb-btn" disabled={!savedDraft} title={savedDraft ? `儲存時間：${new Date(savedDraft.savedAt).toLocaleString('zh-TW')}` : '尚無本機草稿'} onClick={openSavedDraft}>開啟已存草稿</button>
                </div>
              </div>

          {saveNotice && <p className="wb-save-notice" role="status">{saveNotice}</p>}
          <details className="wb-confirmed-needs"><summary>本次已確認需求 · {!requirement.answers.must ? '必要成果待確認' : journey.multi ? '多區互動為必要成果' : '單區互動成果'}<span>查看需求與計畫的對應</span></summary><div><p><strong>必要功能：</strong>{requirement.answers.must || '待確認'}</p><p><strong>交付成果：</strong>{requirement.answers.outcome || '待確認'}</p><p><strong>計畫怎麼安排：</strong>{journey.effect}</p><p><strong>本次投入：</strong>{requirement.resources.filter(r => r.active).map(r => r.label).join('、') || '待盤點'}</p><button type="button" className="wb-btn" onClick={() => { updateRequirement(structuredClone(requirement)); window.location.hash = 'explore'; }}>返回修改需求</button></div></details>
          <div className={`wb-layout${dockOpen ? '' : ' dock-off'}`}>
            <div className="wb-main">
              <section className="bp-card wb-today c-equip" aria-label="今天先做這一件">
                <div className="bp-card-body">
                  <div className="wb-today-row">
                    <div>
                      <p className="wb-code"><Sun aria-hidden="true" />TODAY / 今天先做這一件</p>
                      <p className="wb-today-title">{today.title}</p>
                      <p className="wb-today-note">{today.note}</p>
                    </div>
                    <div className="wb-today-acts">
                      <button type="button" className="wb-btn" onClick={() => setInfo(borrowRules)}>看借用規則</button>
                      <button type="button" className="wb-btn res" onClick={() => jumpTo('equip', replyApplied ? 'sent' : 'reply')}>{replyApplied ? '看器材室回覆' : '貼上回覆'}</button>
                      <button type="button" className="wb-btn" onClick={() => todo('wb-buy', '備案：自購控制板＋麵包板（約 NT$390）', '設備與材料')}>替代：自購 約 NT$390</button>
                    </div>
                  </div>
                  <button type="button" className="wb-todo-toggle" aria-expanded={todoOpen} onClick={() => setTodoOpen(!todoOpen)}>{todoOpen ? '收起其他待辦' : `其他待辦與備案（${openTodos}）`}</button>
                  {todoOpen && <div className="wb-todos">
                    <ul>{todos.map(item => <li key={item.id} className={item.done ? 'done' : ''}>
                      <label><input type="checkbox" checked={item.done} onChange={() => toggleTodo(item.id)} /><span>{item.text}</span></label>
                      <small>{item.source}</small>
                      <button type="button" aria-label={`刪除 ${item.text}`} onClick={() => removeTodo(item.id)}><X aria-hidden="true" /></button>
                    </li>)}</ul>
                    <form className="wb-todo-add" onSubmit={event => { event.preventDefault(); const text = newTodo.trim(); if (!text) return; addTodo(`custom-${Date.now()}`, text, '自訂任務'); setNewTodo(''); }}>
                      <input ref={todoInput} value={newTodo} onChange={event => setNewTodo(event.target.value)} placeholder="新增任務，例如：週三前買好麵包板" aria-label="新增任務" />
                      <button type="submit" className="wb-btn primary"><Plus aria-hidden="true" />加入</button>
                    </form>
                  </div>}
                </div>
              </section>

<div className="wb-summary-entry"><span>已整理需求與下一步，準備開工</span><button type="button" className="wb-btn" onClick={() => setSummaryOpen(true)}><FileText aria-hidden="true" />查看開工摘要</button></div>
              <nav className="wb-view-nav" aria-label="工作區內容切換">
                {([{ id: 'overview', name: '實作總覽', detail: '掌握步驟與下一步' }, { id: 'resources', name: '資源與下一步', detail: '找器材、合作與場地' }, { id: 'compare', name: '做法比較', detail: '比較成本與時間' }] as const).map((item, index) => <button type="button" key={item.id} aria-pressed={view === item.id} aria-controls={`wb-panel-${item.id}`} onClick={() => setView(item.id)}><span className="wb-nav-number">0{index + 1}</span><span><strong>{item.name}</strong><small>{item.detail}</small></span></button>)}
              </nav>
              <div className="wb-current-approach" hidden={view !== 'overview'}><span><Check aria-hidden="true" />目前做法：<strong>{activeApproach.title}</strong></span><button type="button" className="wb-btn ghost" onClick={() => setView('compare')}>比較其他做法 <ChevronsRight aria-hidden="true" /></button></div>
              <section id="wb-panel-compare" hidden={view !== 'compare'} className="wb-compare-wrap" aria-labelledby="compare-title">
                <div className="wb-sec-title"><h2 id="compare-title">做法比較</h2><small>依預算與展出需求，隨時切換主路線</small></div>
                <div className="wb-compare-grid">
                  {approaches.map(item => {
                    const active = item.id === approach;
                    return <article key={item.id} className={`bp-card wb-approach${active ? ' is-active' : ''}`}>
                      <div className="bp-card-body">
                        <div className="wb-approach-top">
                          <span className="wb-code">{item.badge}</span>
                          <button type="button" className={`wb-btn${active ? ' primary' : ''}`} aria-pressed={active} onClick={() => selectApproach(item.id)}>
                            {active ? <><Check aria-hidden="true" />目前採用</> : '改用此方案'}
                          </button>
                        </div>
                        <h3>{item.title}</h3>
                        <p className="wb-approach-sum">{item.summary}</p>
                        <dl className="wb-approach-meta">
                          <div><dt>示例材料估算</dt><dd>{item.knownCost}</dd></div>
                          <div><dt>待報價</dt><dd>{item.pendingQuote}</dd></div>
                          <div><dt>所需時間</dt><dd>{item.timeNeeded}</dd></div>
                          <div><dt>最容易卡住</dt><dd>{item.risk}</dd></div>
                        </dl>
                      </div>
                    </article>;
                  })}
                </div>
              </section>

              <section id="wb-panel-overview" hidden={view !== 'overview'} className="bp-card wb-flow-wrap" aria-labelledby="flow-title">
                <div className="bp-card-body">
                  <div className="wb-sec-title"><h2 id="flow-title">實作路徑</h2><small>點節點，只亮出這一步用得到的資源</small></div>
                  <div className="wb-flow">
                    {flow.map((step, index) => <Fragment key={index}>
                      {index > 0 && <span className="wb-arrow" aria-hidden="true" />}
                      {Array.isArray(step) ? <div className="wb-stack">{step.map(node => <FlowButton key={node.id} node={node} note={nodeNotes[node.id]} selected={selected === node.id} onSelect={() => { setSelected(selected === node.id || !node.res.length ? null : node.id); if (node.res.length) { setResourceFilter('all'); setView('resources'); } }} />)}</div>
                        : <FlowButton node={step} note={nodeNotes[step.id]} selected={selected === step.id} onSelect={() => { setSelected(selected === step.id || !step.res.length ? null : step.id); if (step.res.length) { setResourceFilter('all'); setView('resources'); } }} />}
                    </Fragment>)}
                  </div>
                </div>
              </section>

              <section className="wb-resource-overview" hidden={view !== 'overview'} aria-label="六類資源入口"><div className="wb-sec-title"><h2>你可能需要的資源</h2><small>選擇一類，查看可採取的行動</small></div><div className="wb-category-grid">{resourceGroups.map(group => { const Icon = groupIcons[group.key]; return <button type="button" key={group.key} className={`wb-category-tile c-${group.key}`} onClick={() => { setSelected(null); setResourceFilter(group.key); setView('resources'); }}><Icon aria-hidden="true" /><span><strong>{group.name}</strong><small>{group.key === 'equip' && effectiveSupply === 'pending' ? '1 件待回覆 · 優先處理' : group.countLabel}</small></span><ChevronsRight aria-hidden="true" /></button>; })}</div></section>
              <section id="wb-panel-resources" hidden={view !== 'resources'} aria-label="資源與下一步">
                <div className="wb-resource-nav" aria-label="資源類別篩選"><button type="button" aria-pressed={resourceFilter === 'all'} onClick={() => { setSelected(null); setResourceFilter('all'); }}>全部資源</button>{resourceGroups.map(group => { const Icon = groupIcons[group.key]; return <button type="button" className={`c-${group.key}`} key={group.key} aria-pressed={resourceFilter === group.key} onClick={() => { setSelected(null); setResourceFilter(group.key); }}><Icon aria-hidden="true" />{group.name}</button>; })}</div>
              <div className="wb-sec-title">
                <h2>資源與下一步</h2>
                <small>以下為示例資料；費用、日期與資格尚未實查</small>
                {selectedNode && <button type="button" className="wb-filter-pill" onClick={() => setSelected(null)}>
                  篩選：{selectedNode.title}<span>顯示全部</span><X aria-hidden="true" />
                </button>}
              </div>
              <div className={`wb-res-grid${resourceFilter !== 'all' ? ' is-filtered' : ''}`}>
                {resourceGroups.map((group, index) => {
                  const Icon = groupIcons[group.key];
                  const wide = group.items.concat(revealed.has(group.key) ? group.more : []).some(item => item.actions.some(action => action.kind === 'draft' && openDrafts.has(action.draft) && wideDrafts.includes(action.draft)));
                  const items = revealed.has(group.key) ? [...group.items, ...group.more] : group.items;
                  return <section hidden={resourceFilter !== 'all' && resourceFilter !== group.key} key={group.key} id={`r-${group.key}`} className={`bp-card wb-res c-${group.key}${wide ? ' wide' : ''}${dimmed(group.key) ? ' dim' : ''}${flashKey === group.key ? ' is-flash' : ''}`} aria-labelledby={`res-${group.key}`}>
                    <div className="bp-card-body">
                      <header className="wb-res-head">
                        <span className="wb-res-ico"><Icon aria-hidden="true" /></span>
                        <div><h3 id={`res-${group.key}`}>{group.name}</h3><small>{group.countLabel}</small></div>
                        {group.key === 'equip' && !replyApplied && <StatusBadge status="pending" label="1 件等回覆" className="wb-res-flag" />}
                        <span className="wb-res-code">R / 0{index + 1}</span>
                      </header>
                      <div className="wb-items">{items.map(item => renderItem(item, group))}</div>
                      <footer className="wb-res-foot">
                        <span>{revealed.has(group.key) ? '已顯示全部' : `還有 ${group.more.length} 筆`}</span>
                        {!revealed.has(group.key) && <button type="button" disabled={searching === group.key} onClick={() => { setSearching(group.key); window.setTimeout(() => { setRevealed(previous => new Set(previous).add(group.key)); setSearching(null); }, 650); }}>{searching === group.key ? 'AI 搜尋中…' : '＋ 讓 AI 再找'}</button>}
                      </footer>
                    </div>
                  </section>;
                })}
              </div>
              </section>
            </div>

            <aside id="wb-ai-panel" className="bp-card wb-dock" aria-label="詢問 AI">
              <div className="bp-card-body">
                <div className="wb-dock-head"><Sparkles aria-hidden="true" /><h2>詢問 AI</h2><button type="button" className="wb-btn ghost" onClick={() => { setDockOpen(false); window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.wb-fab')?.focus()); }}>收合<ChevronsRight aria-hidden="true" /></button></div>
                <div className="wb-msgs" ref={msgList} aria-live="polite">
                  {messages.map(message => <div key={message.id} className={`wb-msg ${message.role}`}>
                    {rich(message.text)}
                    {message.options && <div className={`wb-opts${message.used ? ' used' : ''}`}>{message.options.map(option => <button type="button" key={option} disabled={message.used} onClick={() => pick(message, option)}>{option}</button>)}</div>}
                  </div>)}
                </div>
                <div className="wb-quick-prompts" aria-label="快速提問">
                  {quickPrompts.map(text => <button type="button" key={text} onClick={() => sendChat(text)}>{text}</button>)}
                </div>
                <div className="wb-dock-in">
                  <button type="button" className="wb-btn" aria-label="附上文件" title="附上文件" onClick={() => chatFile.current?.click()}><Paperclip aria-hidden="true" /></button>
                  <input ref={chatFile} type="file" multiple hidden onChange={event => { const names = Array.from(event.target.files || []).map(file => file.name); event.target.value = ''; if (!names.length) return; push('me', `已附上文件：${names.join('、')}`); later(() => push('ai', `收到 ${names.length} 份文件，目前只記錄檔名，未讀取內容或更新需求。\n（Demo 回覆）`)); }} />
                  <textarea value={chat} aria-label="輸入給 AI 的訊息" placeholder="例如：期限改成三天會怎樣？" onChange={event => setChat(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendChat(); } }} />
                  <button type="button" className="wb-btn primary" onClick={() => sendChat()}><Send aria-hidden="true" />送出</button>
                </div>
              </div>
            </aside>
          </div>
          {!dockOpen && <button type="button" className="wb-btn primary wb-fab" aria-controls="wb-ai-panel" aria-expanded={dockOpen} onClick={() => setDockOpen(true)}><Sparkles aria-hidden="true" />詢問 AI</button>}
        </>}
      </div>
      {summaryOpen && <Modal title="你的開工摘要" eyebrow="DEMO / READY TO START" onClose={() => setSummaryOpen(false)}><div className="wb-launch-summary"><p className="wb-code">{projectTitle}</p><h3>我要完成什麼</h3><p>{requirement.answers.must || '必要功能待確認'}</p><p>交付：{requirement.answers.outcome || '待確認'}</p><h3>今天先做什麼</h3><p className="wb-summary-today">{journey.today}</p><h3>接下來三件事</h3><ol>{journey.tasks.map(task => <li key={task}>{task}</li>)}</ol><h3>還需要確認什麼</h3><ul>{journey.limits.map(item => <li key={item}>{item}</li>)}</ul><p className="demo-note">Demo 情境模擬 · 未實際申請、寄送或取得協助。期限：{threeDay ? '3 天（風險試算）' : requirement.answers.deadline || '待確認'}；預算上限：{requirement.answers.budget || '待確認'}。</p></div><div className="dialog-actions"><button className="wb-btn" onClick={() => copy(summaryText, '已複製開工摘要')}>複製摘要</button><button className="wb-btn primary" onClick={saveDraft}>儲存本機草稿</button></div></Modal>}
      {info && <InfoModal info={info} onClose={() => setInfo(null)} />}
      {handoff && <HandoffModal project={handoff} saved={hasTodo(`board-${handoff.id}`)} onClose={() => setHandoff(null)} onSave={() => todo(`board-${handoff.id}`, `參考交接卡：${handoff.title}`, '作品與經驗')} onContact={() => { setContactProject(handoff); setHandoff(null); }} closeLabel="返回工作台" />}
      {contactProject && <ContactModal project={contactProject} onClose={() => setContactProject(null)} onSubmit={() => { setContactProject(null); notify(`已完成「${contactProject.title}」聯絡流程模擬，未實際傳送或交換聯絡方式`); }} />}
    </main>
  );
}

function FlowButton({ node, note, selected, onSelect }: { node: FlowNode; note?: string; selected: boolean; onSelect: () => void }) {
  return <button type="button" className={`wb-node${node.goal ? ' goal' : ''}${node.done ? ' done' : ''}${selected ? ' sel' : ''}${note ? ' changed' : ''}`} aria-pressed={selected} onClick={onSelect}>
    {node.title}<small>{note || node.note}</small>
    {node.res.length > 0 && <span className="wb-node-dots">{node.res.map(key => <i key={key} className={`res-dot c-${key}`} />)}</span>}
  </button>;
}
