export type GameMode = 'local' | 'vsai' | 'online';

interface HomeScreenProps {
  onSelect: (mode: GameMode) => void;
}

const MODES: { mode: GameMode; icon: string; title: string; desc: string }[] = [
  { mode: 'local', icon: '👥', title: 'لعب محلي', desc: 'لاعبان على نفس الجهاز، يتبادلون الأدوار' },
  { mode: 'vsai', icon: '🤖', title: 'ضد الكمبيوتر', desc: 'اختر مستوى الصعوبة والعب ضد الذكاء الاصطناعي' },
  { mode: 'online', icon: '🌐', title: 'أونلاين', desc: 'أنشئ غرفة أو انضم بكود مع صديقك' },
];

export default function HomeScreen({ onSelect }: HomeScreenProps) {
  return (
    <>
      <h1 className="app-title">ملطاخ (أم تسع)</h1>
      <p className="app-subtitle">اللعبة التقليدية الشهيرة — كوّن خط من 3 قطع واسحب قطع خصمك</p>

      <div className="mode-grid">
        {MODES.map((m) => (
          <button key={m.mode} className="mode-card" onClick={() => onSelect(m.mode)}>
            <span className="mode-icon">{m.icon}</span>
            <span className="mode-title">{m.title}</span>
            <span className="mode-desc">{m.desc}</span>
          </button>
        ))}
      </div>
    </>
  );
}
