import { getCompanyLogo, resolveTagColor, resolveTagLabel } from '../../utils/constants';

const priority_cfg = {
  high:   { l: '高', c: 'bg-rose-100 text-rose-700', dot: 'bg-rose-400' },
  medium: { l: '中', c: 'bg-stone-100 text-stone-600', dot: 'bg-stone-400' },
  low:    { l: '低', c: 'bg-stone-100 text-stone-500', dot: 'bg-stone-300' },
};

export default function CompanyCard({ company, tags, onEdit, onDelete, statusMap, onClick }) {
  const info = (statusMap && statusMap[company.status]) || { label: company.status, color: 'bg-stone-300', badge: 'bg-stone-100 text-stone-600' };
  const isUrgent = company.deadline && (new Date(company.deadline) - new Date()) / (1000 * 60 * 60 * 24) < 3 && !['offer', 'closed'].includes(company.status);
  const isOffer = company.status === 'offer';
  const isClosed = company.status === 'closed';
  const pri = priority_cfg[company.priority] || priority_cfg.medium;

  return (
    <div
      className={`group bg-white border rounded-xl p-3 card-base ${onClick ? 'cursor-pointer' : ''} ${isOffer ? 'border-emerald-200 shadow-sm' : isUrgent ? 'border-rose-200 shadow-sm' : 'border-stone-200'} ${isClosed ? 'opacity-60' : ''}`}
      onClick={onClick ? () => onClick(company) : undefined}
    >
      {/* Row 1: logo + 名称 */}
      <div className="flex items-start gap-2 mb-1.5">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[12px] font-semibold text-white flex-shrink-0" style={{ backgroundColor: resolveTagColor(tags, company.industry) }}>
          {getCompanyLogo(company.name)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold text-stone-800 truncate leading-snug">{company.name}</div>
          <div className="text-[11.5px] text-stone-500 truncate">{company.position}</div>
        </div>
        {onEdit && onDelete && (
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={(e) => { e.stopPropagation(); onEdit(company); }} className="w-5 h-5 rounded flex items-center justify-center hover:bg-stone-100" title="编辑">
              <svg className="w-3 h-3 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
            </button>
            <button onClick={(e) => { e.stopPropagation(); onDelete(company.id); }} className="w-5 h-5 rounded flex items-center justify-center hover:bg-rose-50" title="删除">
              <svg className="w-3 h-3 text-stone-400 hover:text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"/></svg>
            </button>
          </div>
        )}
      </div>

      {/* Row 2: 城市 + 部门 */}
      {(company.city || company.department) && (
        <div className="flex items-center gap-1.5 mb-1.5 text-[11px] text-stone-500">
          {company.city && <span>📍 {company.city}</span>}
          {company.department && <span className="truncate">· {company.department}</span>}
        </div>
      )}

      {/* Row 3: 标签 */}
      <div className="flex items-center gap-1 mb-1.5 flex-wrap">
        {company.industry && (
          <span className="text-[10px] px-1.5 py-0.5 rounded font-medium text-white" style={{ backgroundColor: resolveTagColor(tags, company.industry) }}>
            {resolveTagLabel(tags, company.industry)}
          </span>
        )}
        {company.businessDirection && (
          <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-indigo-50 text-indigo-600">{resolveTagLabel(tags, company.businessDirection)}</span>
        )}
        {(company.tags || []).slice(0, 2).map(t => (
          <span key={t} className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-stone-100 text-stone-600">{resolveTagLabel(tags, t)}</span>
        ))}
      </div>

      {/* Row 4: 重要信息 */}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          {company.priority && company.priority !== 'medium' && (
            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-medium ${pri.c}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${pri.dot}`} />{pri.l}
            </span>
          )}
          {company.source && <span className="inline-flex items-center gap-1 text-stone-500">· {company.source}</span>}
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {company.deadline && (
            <span className={`text-[11px] font-medium ${isUrgent ? 'text-rose-500' : 'text-stone-500'}`}>
              {isUrgent ? '⚠️ ' : ''}{company.deadline.slice(5)}
            </span>
          )}
          {isOffer && <span className="text-[11px] px-1.5 py-0.5 rounded font-medium bg-emerald-100 text-emerald-700">🎉 Offer</span>}
        </div>
      </div>
    </div>
  );
}
