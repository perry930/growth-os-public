import { useState } from 'react';

export default function VersionHistory({
  resumeId,
  versions,
  currentVersionId,
  onSwitch,
  onDelete,
}) {
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Sort newest first
  const sorted = [...versions].sort((a, b) => b.versionNumber - a.versionNumber);

  const handleDelete = (versionId) => {
    onDelete({ resumeId, versionId });
    setDeleteConfirm(null);
  };

  return (
    <div>
      <div className="text-[12.5px] font-medium text-stone-700 mb-2">版本历史</div>
      <div className="space-y-1.5 max-h-[240px] overflow-y-auto">
        {sorted.map(v => {
          const isCurrent = v.id === currentVersionId;
          return (
            <div
              key={v.id}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] ${
                isCurrent
                  ? 'bg-indigo-50/70 border border-indigo-100'
                  : 'bg-stone-50 border border-transparent'
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-stone-800">{v.label}</span>
                  {isCurrent && (
                    <span className="text-[10px] px-1 py-0.5 rounded bg-indigo-100 text-indigo-700 font-medium">
                      当前使用
                    </span>
                  )}
                </div>
                <div className="text-[10.5px] text-stone-400 mt-0.5">
                  {v.createdAt ? v.createdAt.slice(0, 10) : ''}
                </div>
              </div>

              {!isCurrent && (
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => onSwitch(resumeId, v.id)}
                    className="text-[11px] text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    设为当前版本
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(v.id)}
                    className="text-[11px] text-rose-500 hover:text-rose-600 font-medium"
                  >
                    删除
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Delete confirmation */}
      {deleteConfirm && (
        <div className="mt-3 p-3 bg-rose-50 border border-rose-100 rounded-lg">
          <div className="text-[12px] text-rose-700 mb-2">
            确认删除此版本？此操作不可恢复。
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleDelete(deleteConfirm)}
              className="px-3 py-1 rounded text-[11px] font-medium bg-rose-600 text-white hover:bg-rose-700"
            >
              确认删除
            </button>
            <button
              onClick={() => setDeleteConfirm(null)}
              className="px-3 py-1 rounded text-[11px] text-stone-600 hover:bg-stone-100"
            >
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
