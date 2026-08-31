export default function Placeholder({ title, icon }) {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center">
      <div className="text-[48px] mb-4">{icon}</div>
      <h2 className="text-[18px] font-semibold text-stone-700 mb-1">{title}</h2>
      <p className="text-[13px] text-stone-400">即将开放，敬请期待</p>
    </div>
  );
}
