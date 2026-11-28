import { createRequirement } from '../data/exploration';
import { PANEL_EXAMPLE, panelJourney } from '../data/panelJourney';
﻿import { useEffect, useRef, useState } from 'react';
import type { Page } from '../components/Header';
import { answer, buildPlan, changeDirection, directions, nextQuestion, type Direction, type Field } from '../data/exploration';
import { useExploration } from '../state/ExplorationContext';
import { useDemo } from '../state/DemoContext';
import { useAuth } from '../auth/AuthContext';
import '../workbench/workbench.css';
import './exploration.css';
const labels: Record<Field, string> = { goal: '專案目標', scene: '使用情境', outcome: '預期交付成果', must: '必要功能', deadline: '期限', budget: '預算', operation: '操作方式', venue: '場地安排', risk: '整合策略' };
export default function Exploration({ hidden, onNavigate }: { hidden: boolean; onNavigate: (p: Page) => void }) {
  const { state, update, confirm, reset } = useExploration();
  const { setProjectTitle, startPlan, plan: originalPlan } = useDemo();
  const { notify, profile } = useAuth();
  const [other, setOther] = useState('');
  const [outlineOpen, setOutlineOpen] = useState(() => window.innerWidth > 850);
  useEffect(() => { const resize = () => setOutlineOpen(window.innerWidth > 850); window.addEventListener('resize', resize); return () => window.removeEventListener('resize', resize); }, []);
  const [compare, setCompare] = useState(false);
  const [editing, setEditing] = useState<Field | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const r = state.draft;
  const q = r ? nextQuestion(r) : null;
  useEffect(() => { setOther(''); if (!hidden) heading.current?.focus(); }, [q?.field, hidden, editing]);
  if (!r) return <main className="wb-page" hidden={hidden}><div className="wb-container"><h1>尚未開始探索</h1><button className="wb-btn" onClick={() => onNavigate('project-plan')}>回首頁輸入構想</button></div></main>;
  const plan = buildPlan(r);
  const choose = (d: Direction) => { update(changeDirection(r, d)); setCompare(false); setEditing(null); notify('已選擇方向，請確認建議與必要成果；不適用的後續回答已清除。'); };
  const apply = (field: Field, value: string) => { if (!value.trim()) return; if (editing === 'must' && r.explicit.some(x => !value.includes(x))) { if (!window.confirm('這會修改原本明確指定的必要功能，確定以新內容取代？')) return; update({ ...answer({ ...r, explicit: [] }, field, value.trim()), explicit: [value.trim()] }); } else update(answer(r, field, value.trim())); setEditing(null); setOther(''); };
  const generate = () => { confirm(); if (r.direction !== 'panel') { notify('方向草稿已保留。本階段完整工作區以互動展板為示例，請選擇下方示例繼續體驗。'); return; } setProjectTitle(r.title); startPlan({ mode: originalPlan.mode, prompt: r.input, files: originalPlan.files }); notify('已確認專案方向，進入原本的實作路徑工作區'); onNavigate('workbench'); };
  return <main className="wb-page" hidden={hidden}><div className="wb-container explore">
    <div className="wb-head"><div><p className="wb-eyebrow">// NCU / DIRECTION EXPLORATION</p><h1 className="wb-title">先找到方向，<span>再開工</span>。</h1><p className="wb-sub">構想輸入 → 專案方向探索 → 確認需求 → 實作路徑</p></div><span className="wb-chip">Demo 情境模擬 · 本機規則</span></div>
    <div className="explore-grid"><section className="explore-dialog" aria-label="探索對話">
      <article className="explore-card"><span className="wb-code">你的最初構想</span><p className="original-input">{r.input}</p><button className="wb-btn ghost" onClick={() => onNavigate('project-plan')}>返回構想輸入</button></article>
      <article className="explore-card">
        <h2 ref={heading} tabIndex={-1}>{!r.direction || compare ? '你想讓它完成哪一種體驗？' : editing ? `修改${labels[editing]}` : q?.title || '方向已足夠清楚，確認需求即可開工'}</h2>
        {!r.direction && !compare ? <><p>先選擇最想完成的體驗，不需要決定零件規格。</p><div className="explore-options">{(['manual', 'sort', 'gesture'] as Direction[]).map((d, i) => <button className="wb-btn" key={d} onClick={() => choose(d)}>{['搬移物品', '辨識並分類物品', '跟著人的操作或手勢移動'][i]}</button>)}</div><button className="wb-btn ghost" onClick={() => setCompare(true)}>還不確定，幫我比較方向</button></> : (!r.direction || compare) ? <><p>以下都是建議，選擇後仍可調整。硬體成本與工期尚未驗證。</p><button className="wb-btn ghost" onClick={() => setCompare(true)}>還不確定，幫我比較方向</button><div className="direction-list">{(['manual', 'sort', 'gesture'] as Direction[]).map(d => <article className="direction-option" key={d}><h3>{directions[d].title}</h3><p>想完成：{directions[d].goal}</p><p>最小展示：{directions[d].outcome}</p><p>已有資源：{plan.active.join('、') || '待盤點'}；可用於控制或測試，適用性待驗證。</p><p>主要缺口：{directions[d].gap}</p><p className="demo-note">初步可行性：{d === 'manual' ? '整合環節較少，仍需機構測試' : '整合環節較多，建議先驗證關鍵技術'}（Demo 假設）</p><button className="wb-btn accent" onClick={() => choose(d)}>選擇此方向</button></article>)}</div></> : <>
          {r.direction === 'custom' && <p className="demo-note">此自由輸入尚無對應模板。以下為可修改草稿，請自行確認目標與成果；系統未分析其技術可行性。</p>}
          {!editing && q && <><div className="explore-options">{q.choices.map(c => <button className="wb-btn" key={c} onClick={() => apply(q.field, c)}>{c}</button>)}</div><p className="demo-note">這個選擇會影響：{q.why}</p></>}
          {(editing || q) && <form onSubmit={e => { e.preventDefault(); apply(editing || q!.field, other); }}><label className="explore-label">{editing ? `新的${labels[editing]}` : '其他答案'}<input value={other} onChange={e => setOther(e.target.value)} placeholder={editing ? r.answers[editing] || '輸入修正內容' : '用自己的話描述'} /></label><button className="wb-btn" disabled={!other.trim()}>儲存回答</button>{editing && <button type="button" className="wb-btn ghost" onClick={() => setEditing(null)}>取消修改</button>}</form>}
          {!q && !editing && <p>請核對右側輪廓。未知的價格、設備與場地會列為待辦，不會當成已取得。</p>}
          {/機械手臂/.test(r.input) && <button className="wb-btn ghost" onClick={() => setCompare(true)}>還不確定，幫我比較方向／修改方向</button>}
          <p className="demo-note">切換方向會清除不適用的後續回答，保留已明確指定的必要功能、期限與預算。</p>
        </>}
      </article>
      <article className="explore-card"><h2>確認專案需求</h2>{r.direction === 'panel' ? <div className="explore-effect"><strong>你的選擇會這樣帶入計畫</strong><p>{panelJourney(r, 'pending').effect}</p><p>期限：{r.answers.deadline || '待確認'} · 預算上限：{r.answers.budget || '待確認'}。未知項目將保留為待辦。</p></div> : <div className="explore-effect"><strong>本方向目前提供探索草稿</strong><p>本階段完整工作區示例為「互動展板」，其他方向不會套用展板任務。</p><button className="wb-btn" onClick={() => { update(createRequirement(PANEL_EXAMPLE, profile)); setCompare(false); setEditing(null); }}>體驗互動展板完整流程</button></div>}<p>可隨時先建立草稿。校園線索不代表已取得協助，所有價格維持待確認。</p><button className="wb-btn accent" onClick={generate}>{r.direction !== 'panel' ? '儲存方向草稿' : r.answers.goal && r.answers.outcome && r.answers.deadline && r.answers.budget && !r.reconfirmMust ? '確認方向，生成實作路徑' : '保留未知條件，建立草稿路徑'}</button></article>
      <button className="wb-btn ghost" onClick={() => { if (window.confirm('重設本次探索？個人檔案、布告欄與其他專案資料會保留。')) { reset(); onNavigate('project-plan'); } }}>重設本次探索</button>
    </section>
    <details className="explore-outline" open={outlineOpen} onToggle={e => setOutlineOpen(e.currentTarget.open)}><summary>專案輪廓 · 點此展開／收合</summary><div className="explore-card"><small>方向與名稱為情境建議，可修改；確認下方需求後才會產生計畫。</small><label className="explore-label">專案名稱<input value={r.title} onChange={e => update({ ...r, title: e.target.value })} /></label>
      {(Object.keys(labels) as Field[]).map(field => <div className="outline-row" key={`${field}-${r.answers[field] || ''}`}><div><strong>{labels[field]}</strong><button className="wb-btn ghost" aria-label={`修改${labels[field]}`} onClick={() => { setEditing(field); setOther(r.answers[field] || ''); heading.current?.scrollIntoView({ block: 'center' }); }}>修改</button></div><p>{r.answers[field] || '待確認'}</p><small>{field === 'must' && r.reconfirmMust ? '方向已修改，待重新確認' : r.answers[field] && !/尚未|待確認/.test(r.answers[field]!) ? '使用者已確認' : '待確認'}</small></div>)}
      <div className="outline-row"><strong>本次使用的能力、設備與人力</strong><p className="demo-note">檔案代表可能資源，可取消本次不投入的項目；合作時間仍須確認。</p>{r.resources.map((resource, i) => <label className="resource-check" key={i}><input type="checkbox" checked={resource.active} onChange={() => update({ ...r, resources: r.resources.map((x, index) => index === i ? { ...x, active: !x.active } : x) })} /><span>{resource.label}<small>{resource.source}{resource.active ? ' · 本次預選' : ' · 本次不使用'}</small></span></label>)}{!r.resources.length && <p>待確認，可在個人檔案以外直接補充。</p>}<form onSubmit={e => { e.preventDefault(); const form = e.currentTarget; const label = String(new FormData(form).get('resource') || '').trim(); if (label) update({ ...r, resources: [...r.resources, { label, source: '使用者已確認', active: true }] }); form.reset(); }}><label className="explore-label">補充本次資源<input name="resource" /></label><button className="wb-btn">加入資源</button></form></div>
      <div className="outline-row"><strong>可調整的範圍</strong><p>外觀、展示順序與先後試作；必要功能須保留。</p><small>AI 建議，待確認</small></div>
      <div className="outline-row"><strong>校園資源線索</strong><p>技術社團、工作坊、共用桌（示例）</p><small>資源條件待查</small></div>
      <div className="outline-row"><strong>待確認事項</strong><ul>{plan.unknown.map(x => <li key={x}>{x}</li>)}</ul></div>
      <div className="outline-row"><strong>初步可行性摘要</strong><p>{directions[r.direction || 'custom'].gap}。先驗證最小成果；尚無真實工期或費用估算。</p><small>AI 建議，待確認 · Demo 假設</small></div>
    </div></details></div>
  </div></main>;
}
