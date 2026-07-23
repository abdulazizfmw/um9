export type GameMode = 'local' | 'vsai' | 'online';

interface HomeScreenProps {
  onSelect: (mode: GameMode) => void;
}

// `online` is disabled for now — the site is deployed as a static build (GitHub
// Pages), which can't run the persistent Socket.IO server that mode needs. Flip
// `enabled` back to true once it's paired with a real backend again.
const MODES: { mode: GameMode; icon: string; title: string; desc: string; enabled: boolean }[] = [
  { mode: 'local', icon: '👥', title: 'لعب محلي', desc: 'لاعبان على نفس الجهاز، يتبادلون الأدوار', enabled: true },
  {
    mode: 'vsai',
    icon: '🤖',
    title: 'ضد الكمبيوتر',
    desc: 'اختر مستوى الصعوبة والعب ضد الذكاء الاصطناعي',
    enabled: true,
  },
  { mode: 'online', icon: '🌐', title: 'أونلاين', desc: 'أنشئ غرفة أو انضم بكود مع صديقك', enabled: false },
];

export default function HomeScreen({ onSelect }: HomeScreenProps) {
  return (
    <>
      <h1 className="app-title">ملطاخ (أم تسع)</h1>
      <p className="app-subtitle">اللعبة التقليدية الشهيرة — كوّن خط من 3 قطع واسحب قطع خصمك</p>

      <div className="mode-grid">
        {MODES.filter((m) => m.enabled).map((m) => (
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
