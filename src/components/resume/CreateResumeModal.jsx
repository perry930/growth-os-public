import { useState, useRef } from 'react';
import Modal from '../Modal';
import CompanySelector from '../common/CompanySelector';

export default function CreateResumeModal({
  open,
  onClose,
  onSave,
  companies,
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState('master');
  const [linkedPositionId, setLinkedPositionId] = useState(null);
  const [linkedPositionName, setLinkedPositionName] = useState(null);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [docxLoading, setDocxLoading] = useState(false);
  const fileInputRef = useRef(null);

  const handleTypeChange = (newType) => {
    setType(newType);
    if (newType === 'master') {
      setLinkedPositionId(null);
      setLinkedPositionName(null);
    }
  };

  const handleCompanyChange = (company) => {
    setLinkedPositionId(company ? company.id : null);
    setLinkedPositionName(company ? company.position : null);
  };

  const handleDocxUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isDocx = file.name.toLowerCase().endsWith('.docx') ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (!isDocx) {
      setError('仅支持 .docx 文件');
      return;
    }

    setDocxLoading(true);
    setError('');

    try {
      const mammoth = await import('mammoth');
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });

      if (!result.value.trim()) {
        setError('DOCX 解析内容为空');
        setDocxLoading(false);
        return;
      }

      setContent(prev => prev ? prev + '\n\n' + result.value : result.value);
    } catch {
      setError('DOCX 解析失败，请尝试粘贴文本');
    } finally {
      setDocxLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = () => {
    if (!name.trim()) { setError('请输入简历名称'); return; }
    if (!content.trim()) { setError('请输入简历内容'); return; }
    if (type === 'targeted' && !linkedPositionId) { setError('请选择关联岗位'); return; }

    onSave({
      name: name.trim(),
      type,
      content: content.trim(),
      linkedPositionId: type === 'targeted' ? linkedPositionId : null,
      linkedPositionName: type === 'targeted' ? linkedPositionName : null,
      sourceResumeId: null,
    });

    setName('');
    setType('master');
    setLinkedPositionId(null);
    setLinkedPositionName(null);
    setContent('');
    setError('');
  };

  const handleClose = () => {
    setName('');
    setType('master');
    setLinkedPositionId(null);
    setLinkedPositionName(null);
    setContent('');
    setError('');
    setDocxLoading(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="创建简历"
      footer={
        <>
          <button onClick={handleClose} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
          <button
            onClick={handleSave}
            disabled={!name.trim() || !content.trim() || (type === 'targeted' && !linkedPositionId)}
            className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-40"
          >保存</button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="text-[12px] text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">{error}</div>
        )}

        <div>
          <label className="text-[12.5px] font-medium text-stone-700 mb-1 block">简历名称</label>
          <input
            type="text"
            value={name}
            onChange={e => { setName(e.target.value); setError(''); }}
            placeholder="如：我的基础简历、字节跳动产品经理定制版"
            className="w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all"
          />
        </div>

        <div>
          <label className="text-[12.5px] font-medium text-stone-700 mb-1 block">简历类型</label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleTypeChange('master')}
              className={`flex-1 px-3 py-2 rounded-lg text-[12px] font-medium border transition-all ${
                type === 'master'
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                  : 'border-stone-200 text-stone-500 hover:border-stone-300'
              }`}
            >
              基础简历
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('targeted')}
              className={`flex-1 px-3 py-2 rounded-lg text-[12px] font-medium border transition-all ${
                type === 'targeted'
                  ? 'border-purple-400 bg-purple-50 text-purple-700'
                  : 'border-stone-200 text-stone-500 hover:border-stone-300'
              }`}
            >
              岗位定制简历
            </button>
          </div>
          <div className="text-[11px] text-stone-400 mt-1.5 space-y-0.5">
            {type === 'master' && <p>长期维护的通用版本，用于沉淀你的核心经历</p>}
            {type === 'targeted' && <p>针对某个具体岗位调整的版本</p>}
          </div>
        </div>

        {type === 'targeted' && (
          <div>
            <label className="text-[12.5px] font-medium text-stone-700 mb-1 block">关联岗位</label>
            <CompanySelector
              value={linkedPositionId}
              onChange={handleCompanyChange}
              companies={companies}
              placeholder="选择岗位（可选）"
            />
            {linkedPositionId && (
              <p className="text-[11px] text-stone-400 mt-1">
                创建后可在该岗位详情中发起简历分析
              </p>
            )}
          </div>
        )}

        <div>
          <label className="text-[12.5px] font-medium text-stone-700 mb-1 block">简历内容</label>

          {/* DOCX upload */}
          <div className="mb-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".docx"
              onChange={handleDocxUpload}
              className="hidden"
              id="docx-upload"
            />
            <label
              htmlFor="docx-upload"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] cursor-pointer transition-all ${
                docxLoading
                  ? 'border-stone-200 text-stone-400 cursor-wait'
                  : 'border-stone-200 text-stone-600 hover:border-indigo-300 hover:bg-indigo-50/50'
              }`}
            >
              {docxLoading ? '解析中...' : '上传 DOCX'}
            </label>
            <span className="text-[11px] text-stone-400 ml-2">支持 .docx 文件</span>
          </div>

          <div className="text-[11px] text-stone-400 mb-2">—— 或 ——</div>

          <textarea
            value={content}
            onChange={e => { setContent(e.target.value); setError(''); }}
            placeholder="粘贴你的简历内容..."
            rows={10}
            className="w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[14px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all resize-none leading-relaxed"
          />
        </div>
      </div>
    </Modal>
  );
}
