import { useState } from 'react';
import HomeScreen, { type GameMode } from './screens/HomeScreen.js';
import LocalGameScreen from './screens/LocalGameScreen.js';
import OnlineScreen from './screens/OnlineScreen.js';
import VsAiScreen from './screens/VsAiScreen.js';

type Screen = 'home' | GameMode;

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');

  return (
    <div className="app-shell">
      {screen === 'home' && <HomeScreen onSelect={setScreen} />}
      {screen === 'local' && <LocalGameScreen onBack={() => setScreen('home')} />}
      {screen === 'vsai' && <VsAiScreen onBack={() => setScreen('home')} />}
      {screen === 'online' && <OnlineScreen onBack={() => setScreen('home')} />}
    </div>
  );
}
