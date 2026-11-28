import { createRequirement, type Requirement } from './exploration.ts';
import type { Todo } from '../state/DemoContext';
export const PANEL_EXAMPLE = '我想在兩週內做一塊社團成果展的互動展板，觀眾敲不同區塊會亮燈，預算 1,500 元。我會寫一點程式，但沒接過電路。';
export const PANEL_DRAFT_KEY = 'ncu.demo.panel-draft.v1';
export type Supply = 'pending' | 'available' | 'unavailable' | 'owned';
export const replyExamples = {
  available: '【Demo 情境】控制板和麵包板可借用，取件時間待約定，需押學生證，費用與攜出規則待確認。',
  unavailable: '【Demo 情境】控制板和麵包板暫時無法借用，目前沒有可借庫存，歸還時間待確認。',
};
export function parseSupply(text: string): Supply | null {
  if (/是否可借|能否借|尚未確認.*借|不確定.*借|借用狀態待確認|無法確認|可能可借/.test(text) && !/【Demo 情境】/.test(text)) return null;
  if (/無法借|不能借|不可借|沒有可借|無庫存|無法提供|借完/.test(text)) return 'unavailable';
  if (/可借|可以借|可提供/.test(text)) return 'available';
  return null;
}
export function defaultPanel() {
  const r = createRequirement(PANEL_EXAMPLE);
  r.answers.venue = '尚未安排';
  return r;
}
export function panelJourney(r: Requirement, supply: Supply) {
  const multi = /多區|不同區塊/.test(r.answers.must || '');
  const tasks = ['完成單區感測與亮燈測試', !r.answers.must ? '確認互動區塊數，再依必要成果整合' : multi ? '擴展多區互動，測試各區獨立觸發' : '整合單區展板與外觀', '記錄連續敲擊誤觸與展示測試'];
  const today = supply === 'owned' ? '使用現有控制板完成單區接線檢查' : supply === 'available' ? '約定控制板取件並確認借用條件' : supply === 'unavailable' ? '確認替代控制板來源與報價' : '確認控制板是否可借與取得時間';
  const limits = [
    ...(supply === 'unavailable' ? ['原控制板暫不可借：替代來源、費用與交期尚未確認'] : supply === 'available' ? ['已收到可借用的模擬回覆；取件、費用與規範仍須確認'] : supply === 'pending' ? ['控制板取得方式待確認'] : []),
    `場地：${r.answers.venue || '待確認'}`, '其餘材料費、資源資格及檔期均為示例，實際條件待確認',
  ];
  return { multi, tasks, today, limits, effect: !r.answers.must ? '互動區塊數待確認；先完成單區接線試作，交付範圍確認後再安排整合。' : multi ? '先以單區試作驗證接線，再擴展多區；多區互動保留為最終必要成果。' : '以單區亮燈為交付成果，先驗證接線與穩定觸發，再整合展示。' };
}
export type PanelDraft = {
  version: 1; savedAt: string; requirement: Requirement; todos: Todo[]; supply: Supply; reply: string;
  approach: 'fast' | 'durable'; ident: 'group' | 'club'; threeDay: boolean;
  mail: { subject: string; body: string }; texts: Record<'club' | 'audit' | 'quote', { subject: string; body: string }>;
  form: { name: string; org: string; date: string; people: string; setup: string }; nodeNotes: Record<string, string>;
};
const strings = (x: unknown): x is Record<string, string> => !!x && typeof x === 'object' && Object.values(x).every(v => typeof v === 'string');
export function parsePanelDraft(x: unknown): PanelDraft | null {
  if (!x || typeof x !== 'object') return null;
  const d = x as PanelDraft;
  if (d.version !== 1 || typeof d.savedAt !== 'string' || !Number.isFinite(Date.parse(d.savedAt)) || d.requirement?.direction !== 'panel' || !strings(d.requirement.answers) || typeof d.requirement.title !== 'string' || typeof d.requirement.input !== 'string'
    || !Array.isArray(d.requirement.resources) || !d.requirement.resources.every(r => r && typeof r.label === 'string' && typeof r.active === 'boolean' && ['使用者已確認', '個人檔案帶入'].includes(r.source)) || !Array.isArray(d.requirement.explicit) || !d.requirement.explicit.every(s => typeof s === 'string')
    || !Array.isArray(d.todos) || !d.todos.every(t => t && typeof t.id === 'string' && typeof t.text === 'string' && typeof t.source === 'string' && typeof t.done === 'boolean')
    || (d.ident !== undefined && !['group', 'club'].includes(d.ident)) || !['pending', 'available', 'unavailable', 'owned'].includes(d.supply) || typeof d.reply !== 'string' || !['fast', 'durable'].includes(d.approach) || typeof d.threeDay !== 'boolean'
    || !strings(d.mail) || typeof d.mail.subject !== 'string' || typeof d.mail.body !== 'string' || !strings(d.nodeNotes) || !strings(d.form) || !['name','org','date','people','setup'].every(k => typeof d.form[k as keyof typeof d.form] === 'string')
    || !d.texts || !['club','audit','quote'].every(k => strings(d.texts[k as keyof typeof d.texts]) && typeof d.texts[k as keyof typeof d.texts].subject === 'string' && typeof d.texts[k as keyof typeof d.texts].body === 'string')) return null;
  // Whitelist only project data; never persist profile or login/session details.
  return { version: 1, savedAt: d.savedAt, requirement: { version: 1, input: d.requirement.input, title: d.requirement.title, direction: 'panel', answers: d.requirement.answers, resources: d.requirement.resources, explicit: d.requirement.explicit }, todos: d.todos.map(({id,text,source,done})=>({id,text,source,done})), supply: d.supply, reply: d.reply, approach: d.approach, ident: d.ident || 'group', threeDay: d.threeDay, mail: {subject:d.mail.subject,body:d.mail.body}, texts:d.texts, form:d.form, nodeNotes:d.nodeNotes };
}
export function readPanelDraft() { try { return parsePanelDraft(JSON.parse(localStorage.getItem(PANEL_DRAFT_KEY) || 'null')); } catch { return null; } }
