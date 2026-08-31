import { FileText, Target } from 'lucide-react';

export default function ResumeCard({ resume, version, onOpen }) {
  const isMaster = resume.type === 'master';
  const label = isMaster ? '基础简历' : '岗位定制';

  return (
    <div
      onClick={() => onOpen(resume)}
      className="bg-white border border-stone-200 rounded-xl p-5 hover:border-indigo-200 hover:shadow-sm transition-all cursor-pointer group"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-100 transition-colors">
          {isMaster
            ? <FileText className="w-5 h-5 text-indigo-600" />
            : <Target className="w-5 h-5 text-purple-600" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[15px] font-semibold text-stone-800 truncate">{resume.name}</span>
            <span className={`text-[11px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${
              isMaster
                ? 'bg-indigo-50 text-indigo-700'
                : 'bg-purple-50 text-purple-700'
            }`}>{label}</span>
          </div>
          <div className="text-[12px] text-stone-400">
            {version ? `v${version.versionNumber} · ${version.label}` : '无版本'}
          </div>
        </div>
      </div>

      {!isMaster && resume.linkedPositionName && (
        <div className="text-[12.5px] text-stone-500 bg-stone-50 rounded-lg px-3 py-2 mb-3">
          {resume.linkedPositionName}
        </div>
      )}

      {version && (
        <div className="text-[14px] text-stone-600 line-clamp-3 leading-relaxed">
          {version.content}
        </div>
      )}
    </div>
  );
}
