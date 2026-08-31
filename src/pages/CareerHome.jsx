import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { DEFAULT_STATUSES, getCompanyLogo, resolveTagLabel, resolveTagColor } from '../utils/constants';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import CompanyCard from '../components/career/CompanyCard';
import CompanyForm from '../components/career/CompanyForm';
import FunnelStats from '../components/career/FunnelStats';
import StatusManager from '../components/career/StatusManager';
import TagManager from '../components/career/TagManager';
import InterviewForm from '../components/career/InterviewForm';
import { Plus, Search, Settings2, Tag, Trash2 } from 'lucide-react';

const priorityCfg = { high:{l:'高',c:'bg-rose-100 text-rose-600'}, medium:{l:'中',c:'bg-stone-100 text-stone-500'}, low:{l:'低',c:'bg-stone-100 text-stone-400'} };
const priorityChip = (p) => {
  const cfg = priorityCfg[p] || priorityCfg.medium;
  return <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${cfg.c}`}>优先级:{cfg.l}</span>;
};

// ─── Main Career Page ───
export default function CareerHome() {
  const { state, dispatch } = useData();
  const { companies, tags } = state;
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('board');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterIndustry, setFilterIndustry] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [tagModalOpen, setTagModalOpen] = useState(false);
  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [editingInterview, setEditingInterview] = useState(null);
  const [filterInterviewCompany, setFilterInterviewCompany] = useState('');
  const [filterInterviewStatus, setFilterInterviewStatus] = useState('');
  const [filterInterviewSort, setFilterInterviewSort] = useState('date_desc');

  // ── Delete confirm modal state ──
  const [deleteCompanyModal, setDeleteCompanyModal] = useState(false);
  const [deleteCompanyTarget, setDeleteCompanyTarget] = useState(null);
  const [deleteInterviewModal, setDeleteInterviewModal] = useState(false);
  const [deleteInterviewTarget, setDeleteInterviewTarget] = useState(null);

  // ── Database table sort state ──
  const [dbSortKey, setDbSortKey] = useState('updatedAt');
  const [dbSortDir, setDbSortDir] = useState('desc');
  const toggleDbSort = (key) => {
    if (dbSortKey === key) setDbSortDir(dbSortDir === 'desc' ? 'asc' : 'desc');
    else { setDbSortKey(key); setDbSortDir('desc'); }
  };
  const SortIcon = ({ col }) => {
    if (dbSortKey !== col) return <span className="text-stone-300 ml-0.5">↕</span>;
    return <span className="text-indigo-500 ml-0.5">{dbSortDir === 'desc' ? '↓' : '↑'}</span>;
  };
  const priorityOrder = { high: 0, medium: 1, low: 2 };

  // Dynamic statuses from settings (V2) — fallback to static CAREER_STATUS keys
  const statusOptions = useMemo(() => {
    const src = state.settings?.statuses?.length ? state.settings.statuses : DEFAULT_STATUSES;
    return src.filter(s => s.id !== 'closed');
  }, [state.settings?.statuses]);
  const statusMap = useMemo(() => {
    const src = state.settings?.statuses?.length ? state.settings.statuses : DEFAULT_STATUSES;
    return Object.fromEntries(src.map(s => [s.id, { label: s.label, color: s.dot || 'bg-stone-300', badge: s.badge || 'bg-stone-100 text-stone-600' }]));
  }, [state.settings?.statuses]);

  const tabs = [
    { id: 'board', label: '岗位看板', count: companies.filter(c => c.status !== 'closed').length, icon: '📋' },
    { id: 'db', label: '岗位数据库', count: companies.length, icon: '📊' },
    { id: 'interview', label: '面试复盘', count: state.interviews.length, icon: '🎤' },
  ];

  // Industry options from live tag list (industry + auto-generated), prefixed by detect in companies
  const industryOptions = useMemo(() => {
    const inUse = new Set(companies.map(c => c.industry).filter(Boolean));
    const fromTags = tags.filter(t => t.category === 'industry' || inUse.has(t.id) || inUse.has(t.label));
    // Merge: labels match too, since legacy strings may point at label
    const merged = new Map();
    fromTags.forEach(t => merged.set(t.id, t));
    // Also capture any company.industry that is a raw label (legacy) not yet a tag id
    inUse.forEach(key => {
      if (!merged.has(key)) {
        const byLabel = tags.find(t => t.label === key);
        if (byLabel) merged.set(byLabel.id, byLabel);
        else merged.set(key, { id:key, label:key, category:'industry', color:'#9ca3af', isSystem:false });
      }
    });
    return [{ id:'all', label:'全部', category:'industry', color:'#9ca3af', isSystem:true }, ...merged.values()];
  }, [tags, companies]);

  // Filter companies
  const filteredCompanies = useMemo(() => {
    let result = companies;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.position.toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q) ||
        resolveTagLabel(tags, c.industry).toLowerCase().includes(q)
      );
    }
    if (filterIndustry !== 'all') {
      // Match either tag_id OR label (defensive)
      const opt = industryOptions.find(t => t.id === filterIndustry);
      const lbl = opt?.label || filterIndustry;
      result = result.filter(c => c.industry === filterIndustry || c.industry === lbl || resolveTagLabel(tags, c.industry) === lbl);
    }
    if (filterPriority !== 'all') {
      result = result.filter(c => (c.priority || 'medium') === filterPriority);
    }
    if (filterStatus !== 'all') {
      result = result.filter(c => c.status === filterStatus);
    }
    // Exclude 'closed' from board by default (still visible in db as a filter option)
    return result;
  }, [companies, searchQuery, filterIndustry, filterPriority, filterStatus, tags, industryOptions]);

  // Kanban columns (exclude 'closed' from board + safe info lookup via dynamic status map)
  const kanbanColumns = useMemo(() =>
    statusOptions.map(s => ({
      status: s.id,
      info: statusMap[s.id] || { label: s.label, color: s.dot || 'bg-stone-300', badge: s.badge || 'bg-stone-100 text-stone-500' },
      companies: filteredCompanies.filter(c => c.status === s.id),
    })),
    [filteredCompanies, statusOptions, statusMap]
  );

  // Closed companies
  const closedCompanies = filteredCompanies.filter(c => c.status === 'closed');

  // ── Sorted companies for Database table (MUST come after filteredCompanies) ──
  const sortedCompanies = useMemo(() => {
    const arr = [...filteredCompanies];
    arr.sort((a, b) => {
      let va = '', vb = '';
      switch (dbSortKey) {
        case 'name': va = a.name || ''; vb = b.name || ''; break;
        case 'industry': va = resolveTagLabel(tags, a.industry); vb = resolveTagLabel(tags, b.industry); break;
        case 'city': va = a.city || ''; vb = b.city || ''; break;
        case 'priority': va = priorityOrder[a.priority] ?? 9; vb = priorityOrder[b.priority] ?? 9; break;
        case 'status': va = a.status || ''; vb = b.status || ''; break;
        case 'deadline': va = a.deadline || '9999-12-31'; vb = b.deadline || '9999-12-31'; break;
        case 'appliedDate': va = a.appliedDate || ''; vb = b.appliedDate || ''; break;
        case 'updatedAt': default: va = a.updatedAt || ''; vb = b.updatedAt || ''; break;
      }
      if (typeof va === 'number') return dbSortDir === 'desc' ? vb - va : va - vb;
      return dbSortDir === 'desc' ? String(vb).localeCompare(String(va)) : String(va).localeCompare(String(vb));
    });
    return arr;
  }, [filteredCompanies, dbSortKey, dbSortDir, tags]);

  // Industries for filter (kept for compatibility with old callsites)
  const industries = useMemo(() => ['all', ...industryOptions.filter(t => t.id !== 'all').map(t => t.id)], [industryOptions]);

  // Handlers
  const handleAdd = (data) => {
    dispatch({ type: 'ADD_COMPANY', payload: data });
    setModalOpen(false);
  };

  const handleEdit = (data) => {
    dispatch({ type: 'UPDATE_COMPANY', payload: { ...editingCompany, ...data } });
    setEditingCompany(null);
    setModalOpen(false);
  };

  const handleDelete = (id) => {
    setDeleteCompanyTarget(id);
    setDeleteCompanyModal(true);
  };

  const confirmDeleteCompany = () => {
    if (deleteCompanyTarget) dispatch({ type: 'DELETE_COMPANY', payload: deleteCompanyTarget });
    setDeleteCompanyModal(false);
    setDeleteCompanyTarget(null);
  };

  const openEdit = (company) => {
    navigate(`/career/${company.id}`);
  };

  const openAdd = () => {
    setEditingCompany(null);
    setModalOpen(true);
  };

  const openInterviewAdd = () => { setEditingInterview(null); setInterviewModalOpen(true); };
  const openInterviewEdit = (iv) => { setEditingInterview(iv); setInterviewModalOpen(true); };
  const handleInterviewSave = (data) => {
    if (editingInterview) dispatch({ type: 'UPDATE_INTERVIEW', payload: { ...editingInterview, ...data } });
    else dispatch({ type: 'ADD_INTERVIEW', payload: data });
    setInterviewModalOpen(false);
    setEditingInterview(null);
  };
  const handleInterviewDelete = (id) => {
    setDeleteInterviewTarget(id);
    setDeleteInterviewModal(true);
  };

  const confirmDeleteInterview = () => {
    if (deleteInterviewTarget) dispatch({ type: 'DELETE_INTERVIEW', payload: deleteInterviewTarget });
    setDeleteInterviewModal(false);
    setDeleteInterviewTarget(null);
  };

  const filteredInterviews = useMemo(() => {
    let result = [...state.interviews];
    if (filterInterviewCompany) result = result.filter(iv => iv.companyId === filterInterviewCompany);
    if (filterInterviewStatus) result = result.filter(iv => iv.status === filterInterviewStatus);
    result.sort((a, b) => {
      if (filterInterviewSort === 'date_asc') return (a.interviewDate || '').localeCompare(b.interviewDate || '');
      return (b.interviewDate || '').localeCompare(a.interviewDate || '');
    });
    return result;
  }, [state.interviews, filterInterviewCompany, filterInterviewStatus, filterInterviewSort]);

  // ─── TAB: Kanban Board ───
  const renderBoard = () => (
    <div className="flex gap-3 overflow-x-auto pb-4">
      {kanbanColumns.map(col => (
        <div key={col.status} className="flex-shrink-0 w-[210px]">
          <div className="flex items-center gap-1.5 mb-3">
            <div className={`w-2 h-2 rounded-full ${col.info.color || 'bg-stone-300'}`} />
            <span className="text-[12px] font-semibold text-stone-700">{col.info.label || col.status}</span>
            <span className="text-[10px] text-stone-400 bg-stone-100 px-1.5 py-0.5 rounded font-mono ml-auto">{col.companies.length}</span>
          </div>
          <div className="space-y-2">
            {col.companies.length === 0 ? (
              <div className="text-[10px] text-stone-300 text-center py-3">—</div>
            ) : (
              col.companies.map(c => (
                <CompanyCard key={c.id} company={c} tags={tags} onEdit={openEdit} onDelete={handleDelete} statusMap={statusMap} onClick={(company) => navigate(`/career/${company.id}`)} />
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );

  // ─── TAB: Database ───
  const renderDatabase = () => (
    <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-[11.5px]">
          <thead>
            <tr className="bg-stone-50 text-stone-500 text-left">
              <th className="px-4 py-2 font-medium cursor-pointer select-none hover:text-stone-700" onClick={() => toggleDbSort('name')}>
                公司 <SortIcon col="name" />
              </th>
              <th className="px-4 py-2 font-medium cursor-pointer select-none hover:text-stone-700" onClick={() => toggleDbSort('industry')}>
                行业 <SortIcon col="industry" />
              </th>
              <th className="px-4 py-2 font-medium cursor-pointer select-none hover:text-stone-700" onClick={() => toggleDbSort('city')}>
                城市 <SortIcon col="city" />
              </th>
              <th className="px-4 py-2 font-medium cursor-pointer select-none hover:text-stone-700" onClick={() => toggleDbSort('priority')}>
                优先级 <SortIcon col="priority" />
              </th>
              <th className="px-4 py-2 font-medium cursor-pointer select-none hover:text-stone-700" onClick={() => toggleDbSort('status')}>
                状态 <SortIcon col="status" />
              </th>
              <th className="px-4 py-2 font-medium cursor-pointer select-none hover:text-stone-700" onClick={() => toggleDbSort('deadline')}>
                截止 <SortIcon col="deadline" />
              </th>
              <th className="px-4 py-2 font-medium cursor-pointer select-none hover:text-stone-700" onClick={() => toggleDbSort('updatedAt')}>
                最近更新 <SortIcon col="updatedAt" />
              </th>
              <th className="px-4 py-2 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {sortedCompanies.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-stone-400">暂无数据</td></tr>
            ) : (
              sortedCompanies.map(c => (
                <tr key={c.id} className="border-t border-stone-50 hover:bg-stone-50 transition-colors">
                  <td className="px-4 py-2">
                    <div className="font-medium text-stone-700">{c.name}</div>
                    <div className="text-[10px] text-stone-400 truncate max-w-[140px]">{c.position}</div>
                  </td>
                  <td className="px-4 py-2 text-stone-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: resolveTagColor(tags, c.industry) }} />
                      {resolveTagLabel(tags, c.industry) || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-stone-500">{c.city || '—'}</td>
                  <td className="px-4 py-2">
                    {c.priority && c.priority !== 'medium' ? (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${(priorityCfg[c.priority]||priorityCfg.medium).c}`}>
                        {(priorityCfg[c.priority]||priorityCfg.medium).l}
                      </span>
                    ) : <span className="text-stone-400 text-[10px]">—</span>}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${statusMap[c.status]?.badge || 'bg-stone-100 text-stone-500'}`}>
                      {statusMap[c.status]?.label || c.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-stone-500">
                    {c.deadline
                      ? <span className={new Date(c.deadline) < new Date() ? 'text-rose-500 font-medium' : ''}>{c.deadline}</span>
                      : <span className="text-stone-400">—</span>}
                  </td>
                  <td className="px-4 py-2 text-stone-400 text-[10px]">{(c.updatedAt || '').slice(0, 10) || '—'}</td>
                  <td className="px-4 py-2">
                    <button onClick={() => openEdit(c)} className="text-indigo-500 hover:underline mr-2">编辑</button>
                    <button onClick={() => handleDelete(c.id)} className="text-rose-400 hover:underline">删除</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  // ─── TAB: Interview ───
  const renderInterview = () => {
    if (state.interviews.length === 0) {
      return (
        <EmptyState icon="🎤" title="还没有面试记录" subtitle="面试结束后，及时记录复盘，形成自己的题库" actionLabel="添加面试复盘" onAction={openInterviewAdd} />
      );
    }
    return (
      <div className="space-y-3">
        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <select value={filterInterviewCompany} onChange={e => setFilterInterviewCompany(e.target.value)} className="text-[11px] border border-stone-200 rounded-md px-2 py-1 bg-white">
            <option value="">全部公司</option>
            {state.interviews.map((iv, i) => <option key={i} value={iv.companyId}>{iv.companyName}</option>)}
          </select>
          <select value={filterInterviewStatus} onChange={e => setFilterInterviewStatus(e.target.value)} className="text-[11px] border border-stone-200 rounded-md px-2 py-1 bg-white">
            <option value="">全部状态</option>
            <option value="preparing">准备中</option><option value="scheduled">已安排</option>
            <option value="passed">通过</option><option value="rejected">未通过</option><option value="pending">待反馈</option>
          </select>
          <select value={filterInterviewSort} onChange={e => setFilterInterviewSort(e.target.value)} className="text-[11px] border border-stone-200 rounded-md px-2 py-1 bg-white">
            <option value="date_desc">时间倒序</option><option value="date_asc">时间正序</option>
          </select>
          <button onClick={openInterviewAdd} className="ml-auto text-[11px] text-white bg-indigo-600 px-3 py-1 rounded-md flex items-center gap-1"><Plus className="w-3 h-3" />新增面试</button>
        </div>

        {filteredInterviews.length === 0 && <div className="text-[12px] text-stone-400 py-8 text-center">无符合条件的面试</div>}
        {filteredInterviews.map(iv => {
          const hasQuestions = iv.questions && iv.questions.length > 0;
          const avgScore = hasQuestions
            ? (iv.questions.reduce((sum, q) => {
                const s = q.scores || {};
                const vals = Object.values(s).filter(v => v > 0);
                return sum + (vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0);
              }, 0) / iv.questions.length).toFixed(1)
            : null;
          const borderColor = iv.status === 'passed' ? 'border-l-emerald-400' : iv.status === 'rejected' ? 'border-l-rose-400' : 'border-l-blue-400';
          const roundLabel = ({first:'一面',second:'二面',hr:'HR面',final:'终面'})[iv.round] || iv.round;
          const statusLabel = ({preparing:'准备中',scheduled:'已安排',passed:'通过',rejected:'未通过',pending:'待反馈'})[iv.status] || iv.status;

          return (
            <div key={iv.id} className={`bg-white border border-stone-200 rounded-xl p-5 border-l-4 ${borderColor}`}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center text-[12px] font-bold text-white" style={{ backgroundColor: resolveTagColor(tags, (companies.find(c => c.id === iv.companyId) || {}).industry) }}>
                    {getCompanyLogo(iv.companyName)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-semibold text-stone-800">{iv.companyName}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">{iv.position}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600">{roundLabel}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${({preparing:'bg-blue-50 text-blue-600',scheduled:'bg-amber-50 text-amber-600',passed:'bg-emerald-50 text-emerald-700',rejected:'bg-rose-50 text-rose-600',pending:'bg-stone-100 text-stone-600'})[iv.status] || 'bg-stone-100 text-stone-500'}`}>{statusLabel}</span>
                    </div>
                    <div className="text-[11px] text-stone-400 mt-0.5">{iv.interviewDate}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {avgScore && <div className="text-right"><div className="text-[9px] text-stone-400">五维均分</div><div className="text-[14px] font-bold font-mono text-amber-600">{avgScore}</div></div>}
                  <button onClick={() => openInterviewEdit(iv)} className="text-[10px] text-indigo-500 hover:underline">编辑</button>
                  <button onClick={() => handleInterviewDelete(iv.id)} className="text-[10px] text-rose-400 hover:underline">删除</button>
                  <button onClick={() => { handleInterviewSave({ ...iv, id: undefined, companyId: iv.companyId, companyName: iv.companyName }); }} className="text-[10px] text-stone-500 hover:underline">复制</button>
                  {iv.companyId && <button onClick={() => navigate(`/career/${iv.companyId}`)} className="text-[10px] text-indigo-600 hover:underline">跳转岗位</button>}
                </div>
              </div>

              {hasQuestions && (
                <div className="space-y-1.5 mt-2">
                  {iv.questions.map((q, qi) => (
                    <details key={qi} className="group">
                      <summary className="flex items-start gap-2 text-[12px] hover:bg-stone-50 p-2 rounded-lg cursor-pointer list-none">
                        <span className="w-4 h-4 rounded-full bg-stone-100 text-stone-500 text-[9px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">Q{qi+1}</span>
                        <span className="font-medium text-stone-800 flex-1">{q.question}</span>
                        {q.optimizedAnswer && <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600">已优化</span>}
                      </summary>
                      <div className="mt-1.5 ml-6 space-y-1.5">
                        {q.myAnswer && <div className="p-2 rounded-md bg-rose-50/40 border-l-2 border-l-rose-300"><div className="text-[9px] font-bold text-rose-400 uppercase tracking-wider mb-0.5">📝 我的回答</div><p className="text-[11px] text-stone-600 leading-relaxed">{q.myAnswer}</p></div>}
                        {q.weakness && <div className="p-2 rounded-md bg-amber-50/40 border-l-2 border-l-amber-300"><div className="text-[9px] font-bold text-amber-500 uppercase tracking-wider mb-0.5">⚠️ 不足</div><p className="text-[11px] text-stone-600 leading-relaxed">{q.weakness}</p></div>}
                        {q.optimizedAnswer && <div className="p-2 rounded-md bg-emerald-50/40 border-l-2 border-l-emerald-400"><div className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider mb-0.5">✨ 优化答案</div><p className="text-[11px] text-stone-700 leading-relaxed">{q.optimizedAnswer}</p></div>}
                      </div>
                    </details>
                  ))}
                </div>
              )}

              {iv.nextActions && (
                <div className="flex items-center gap-3 pt-2 mt-2 border-t border-stone-100">
                  <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-wider">📌 下次行动</span>
                  <p className="text-[11px] text-stone-700">{iv.nextActions}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-[18px] font-semibold text-stone-800 tracking-tight">Career 秋招中心</h1>
          <p className="text-[11px] text-stone-400 mt-0.5">{companies.length} 家公司 · {state.interviews.length} 场面试 · 重点关注 {companies.filter(c => !['closed','offer'].includes(c.status)).length} 家</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-stone-200 rounded-md px-2.5 py-1.5">
            <Search className="w-3 h-3 text-stone-400 mr-1.5" />
            <input type="text" placeholder="搜索公司/岗位" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="text-[11.5px] bg-transparent outline-none w-32" />
          </div>
          <button onClick={() => setTagModalOpen(true)} className="w-8 h-8 flex items-center justify-center rounded-md border border-stone-200 text-stone-500 hover:bg-stone-50" title="管理标签"><Tag className="w-3.5 h-3.5" /></button>
          <button onClick={() => setStatusModalOpen(true)} className="w-8 h-8 flex items-center justify-center rounded-md border border-stone-200 text-stone-500 hover:bg-stone-50" title="管理状态"><Settings2 className="w-3.5 h-3.5" /></button>
          <button onClick={openAdd} className="bg-gradient-to-r from-indigo-700 to-indigo-500 text-white text-[11.5px] font-medium px-3 py-1.5 rounded-md flex items-center gap-1 shadow-sm">
            <Plus className="w-3 h-3" />新增
          </button>
        </div>
      </div>

      {/* Funnel */}
      <FunnelStats companies={companies} interviews={state.interviews} />

      {/* Tabs */}
      <div className="flex items-center gap-0 border-b border-stone-200 mt-4 mb-4">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-[12.5px] flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === tab.id ? 'border-indigo-700 text-indigo-700 font-medium' : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}>
            <span>{tab.icon}</span><span>{tab.label}</span>
            <span className={`text-[10px] font-mono ${activeTab === tab.id ? 'text-indigo-500' : 'text-stone-400'}`}>({tab.count})</span>
          </button>
        ))}
      </div>

      {/* Filters (for board/db) */}
      {(activeTab === 'board' || activeTab === 'db') && (
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-stone-500 font-medium">行业</span>
            <select value={filterIndustry} onChange={e => setFilterIndustry(e.target.value)} className="text-[11px] border border-stone-200 rounded-md px-2 py-1 bg-white outline-none focus:border-indigo-400">
              {industryOptions.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-stone-500 font-medium">优先级</span>
            <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className="text-[11px] border border-stone-200 rounded-md px-2 py-1 bg-white outline-none focus:border-indigo-400">
              <option value="all">全部</option><option value="high">高</option><option value="medium">中</option><option value="low">低</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-stone-500 font-medium">状态</span>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="text-[11px] border border-stone-200 rounded-md px-2 py-1 bg-white outline-none focus:border-indigo-400">
              <option value="all">全部</option>
              {statusOptions.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          {(filterIndustry !== 'all' || filterPriority !== 'all' || filterStatus !== 'all') && (
            <button onClick={() => { setFilterIndustry('all'); setFilterPriority('all'); setFilterStatus('all'); }}
              className="text-[11px] text-indigo-600 hover:underline ml-1">清除筛选</button>
          )}
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'board' && renderBoard()}
      {activeTab === 'db' && renderDatabase()}
      {activeTab === 'interview' && renderInterview()}

      {/* Add/Edit Company Modal */}
      <Modal open={modalOpen} onClose={() => { setModalOpen(false); setEditingCompany(null); }} title={editingCompany ? '编辑岗位' : '新增岗位'}>
        <CompanyForm
          initial={editingCompany}
          statusOptions={state.settings.statuses.length ? state.settings.statuses : DEFAULT_STATUSES}
          industryTags={tags.filter(t => t.category === 'industry')}
          positionTypeTags={tags.filter(t => t.category === 'positionType')}
          directionTags={tags.filter(t => t.category === 'businessDirection')}
          dispatch={dispatch}
          allTagsForForm={tags}
          allStatusesForForm={state.settings.statuses}
          onSave={editingCompany ? handleEdit : handleAdd}
          onCancel={() => { setModalOpen(false); setEditingCompany(null); }}
        />
      </Modal>

      {/* Interview Form Modal */}
      <InterviewForm
        open={interviewModalOpen}
        onClose={() => { setInterviewModalOpen(false); setEditingInterview(null); }}
        initial={editingInterview}
        companies={companies}
        dispatch={dispatch}
      />

      {/* Status Manager */}
      <StatusManager
        open={statusModalOpen} onClose={() => setStatusModalOpen(false)}
        statuses={state.settings.statuses} dispatch={dispatch}
      />

      {/* Tag Manager */}
      <TagManager
        open={tagModalOpen} onClose={() => setTagModalOpen(false)}
        tags={tags} dispatch={dispatch}
      />

      {/* Delete Company Confirm Modal */}
      <Modal open={deleteCompanyModal} onClose={() => setDeleteCompanyModal(false)} title="⚠️ 确认删除岗位">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-rose-50 border border-rose-100">
            <Trash2 className="w-5 h-5 text-rose-500 flex-shrink-0" />
            <div>
              <div className="text-[13px] font-medium text-stone-800">确定删除这家公司的岗位？</div>
              <div className="text-[11px] text-stone-500 mt-0.5">所有准备清单、时间线、面试复盘将一并删除，不可恢复</div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleteCompanyModal(false)} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button onClick={confirmDeleteCompany} className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-rose-600 text-white hover:bg-rose-700 shadow-sm">确认删除</button>
          </div>
        </div>
      </Modal>

      {/* Delete Interview Confirm Modal */}
      <Modal open={deleteInterviewModal} onClose={() => setDeleteInterviewModal(false)} title="⚠️ 确认删除面试复盘">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-rose-50 border border-rose-100">
            <Trash2 className="w-5 h-5 text-rose-500 flex-shrink-0" />
            <div>
              <div className="text-[13px] font-medium text-stone-800">确定删除这条面试复盘？</div>
              <div className="text-[11px] text-stone-500 mt-0.5">删除后不可恢复</div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleteInterviewModal(false)} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button onClick={confirmDeleteInterview} className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-rose-600 text-white hover:bg-rose-700 shadow-sm">确认删除</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
