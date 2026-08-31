import { useState, useEffect } from 'react';
import Modal from '../Modal';
import VersionHistory from './VersionHistory';
import { exportResumeVersionToDocx } from '../../services/resumeExport';

export default function ViewResumeModal({ open, onClose, resume, version, onSaveVersion, resumeVersions, onSwitchVersion, onDeleteVersion, onAnalyze, companies }) {
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [viewVersion, setViewVersion] = useState(null); // null = viewing current

  // Reset state when modal opens or resume changes
  useEffect(() => {
    if (open) {
      setEditing(false);
      setEditContent('');
      setViewVersion(null);
    }
  }, [open, resume?.id]);

  const handleEdit = () => {
    // Always edit from current version, not from historical view
    setEditContent(version.content);
    setEditing(true);
  };

  const handleSaveVersion = () => {
    if (!editContent.trim()) return;
    onSaveVersion({
      resumeId: resume.id,
      content: editContent.trim(),
    });
    setEditing(false);
    setEditContent('');
    setViewVersion(null);
  };

  const handleClose = () => {
    setEditing(false);
    setEditContent('');
    setViewVersion(null);
    onClose();
  };

  const handleSwitchVersion = (resumeId, versionId) => {
    onSwitchVersion(resumeId, versionId);
    setViewVersion(null);
  };

  const handleDeleteVersion = (payload) => {
    onDeleteVersion(payload);
    setViewVersion(null);
  };

  if (!resume || !version) return null;

  const isMaster = resume.type === 'master';
  const label = isMaster ? '基础简历' : '岗位定制';

  // Determine which version is being displayed
  const displayVersion = viewVersion || version;
  const isViewingHistorical = viewVersion !== null && viewVersion.id !== version.id;

  // All versions for this resume
  const allVersions = resumeVersions.filter(v => v.resumeId === resume.id);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={editing ? '编辑简历' : resume.name}
      footer={
        editing ? (
          <>
            <button onClick={() => { setEditing(false); setEditContent(''); }} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button
              onClick={handleSaveVersion}
              disabled={!editContent.trim()}
              className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-40"
            >保存为新版本</button>
          </>
        ) : (
          <>
            {onAnalyze && resume.type === 'master' && (
              <button
                onClick={() => onAnalyze(resume)}
                className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
              >
                分析岗位
              </button>
            )}
            <button
              onClick={async () => {
                const positionName = companies?.find(c => c.id === resume.linkedPositionId)?.position;
                const result = await exportResumeVersionToDocx({
                  resume,
                  resumeVersion: displayVersion,
                  positionName,
                });
                if (!result.success) {
                  alert(result.error || '导出失败');
                }
              }}
              disabled={!displayVersion?.content?.trim()}
              className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm disabled:opacity-40"
            >
              导出 Word ({displayVersion?.label})
            </button>
            <button onClick={handleClose} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">关闭</button>
          </>
        )
      }
    >
      <div className="space-y-4">
        {/* Header info */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${
            isMaster ? 'bg-indigo-50 text-indigo-700' : 'bg-purple-50 text-purple-700'
          }`}>{label}</span>
          <span className="text-[12px] text-stone-400">
            v{displayVersion.versionNumber} · {displayVersion.label}
          </span>
        </div>

        {/* Linked position */}
        {!isMaster && resume.linkedPositionName && (
          <div className="text-[12.5px] text-stone-500 bg-stone-50 rounded-lg px-3 py-2">
            {resume.linkedPositionName}
          </div>
        )}

        {/* Historical view indicator */}
        {isViewingHistorical && !editing && (
          <div className="text-[12px] text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 flex items-center justify-between">
            <span>正在查看历史版本 v{displayVersion.versionNumber} · 当前使用版本仍为 v{version.versionNumber}</span>
            <button
              onClick={() => setViewVersion(null)}
              className="text-[11px] text-amber-700 hover:text-amber-800 font-medium flex-shrink-0 ml-2"
            >返回当前版本</button>
          </div>
        )}

        {/* Content */}
        {editing ? (
          <div>
            <label className="text-[12.5px] font-medium text-stone-700 mb-1 block">简历内容</label>
            <textarea
              value={editContent}
              onChange={e => setEditContent(e.target.value)}
              rows={10}
              className="w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[14px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all resize-none leading-relaxed"
            />
            <p className="text-[11px] text-stone-400 mt-1">保存后将创建新版本，当前版本不会被覆盖</p>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12.5px] font-medium text-stone-700">简历内容</span>
              {!isViewingHistorical && (
                <button
                  onClick={handleEdit}
                  className="text-[12px] text-indigo-600 hover:text-indigo-700 font-medium"
                >编辑</button>
              )}
            </div>
            <div className="bg-stone-50 rounded-lg p-4 text-[14px] text-stone-700 leading-relaxed whitespace-pre-wrap max-h-[300px] overflow-y-auto">
              {displayVersion.content}
            </div>
          </div>
        )}

        {/* Version history */}
        {!editing && (
          <div className="border-t border-stone-100 pt-4">
            <VersionHistory
              resumeId={resume.id}
              versions={allVersions}
              currentVersionId={version.id}
              onSwitch={handleSwitchVersion}
              onDelete={handleDeleteVersion}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
