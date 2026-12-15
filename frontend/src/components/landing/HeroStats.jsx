const HeroStats = ({ items }) => (
  <div className="flex flex-wrap items-center gap-x-12 gap-y-6 pt-12 scroll-reveal">
    {items.map((item, index) => (
      <div
        key={item.label}
        className="flex flex-col count-up"
        style={{ animationDelay: `${index * 0.2}s` }}
      >
        <span className="text-3xl font-black text-gray-900">{item.value}</span>
        <span className="text-amber-500 font-bold text-xs uppercase tracking-widest">{item.label}</span>
      </div>
    ))}
  </div>
);

export default HeroStats;
