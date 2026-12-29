import React from 'react';
import { Backpack, BookOpen, Coins, Heart, Users, Volume2, VolumeX } from 'lucide-react';
import { CurriculumData, PlayerSaveData } from '../types/game';
import { soundManager } from '../services/audio';

interface GameHUDProps {
  curriculum: CurriculumData;
  saveData: PlayerSaveData;
  activeMistakeCount: number;
  muted: boolean;
  onToggleMute: () => void;
  onOpenMistakeBook: () => void;
  onOpenInventory: () => void;
  onSwitchUser: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  curriculum,
  saveData,
  activeMistakeCount,
  muted,
  onToggleMute,
  onOpenMistakeBook,
  onOpenInventory,
  onSwitchUser
}) => {
  const expPercent = Math.min(100, Math.round((saveData.exp / saveData.nextLevelExp) * 100));
  const isBoy = curriculum.worldId === 'playerA';

  return (
    <header className={`game-hud ${isBoy ? 'hud-boy' : 'hud-girl'}`}>
      <div className="hud-left">
        <div className="hud-avatar-pill">
          <span className="hud-level">Lv.{saveData.level}</span>
          <div className="hud-name-col">
            <span className="hud-hero-name">{curriculum.heroName}</span>
            <div className="hud-exp-track" title={`经验 ${saveData.exp}/${saveData.nextLevelExp}`}>
              <div className="hud-exp-fill" style={{ width: `${expPercent}%` }} />
            </div>
          </div>
        </div>

        <div className="hud-metrics">
          <span className="metric-pill hp-pill">
            <Heart size={14} />
            {saveData.hp}/{saveData.maxHp}
          </span>
          <span className="metric-pill gold-pill">
            <Coins size={14} />
            {saveData.gold}
          </span>
        </div>
      </div>

      <div className="hud-center-title">
        <span>{curriculum.map.name}</span>
      </div>

      <div className="hud-right">
        <button
          type="button"
          className={`hud-btn ${activeMistakeCount > 0 ? 'hud-btn-alert' : ''}`}
          onClick={() => {
            soundManager.playClick();
            onOpenMistakeBook();
          }}
        >
          <BookOpen size={16} />
          <span className="hud-btn-label">错题本</span>
          {activeMistakeCount > 0 && <span className="badge-count">{activeMistakeCount}</span>}
        </button>

        <button
          type="button"
          className="hud-btn"
          onClick={() => {
            soundManager.playClick();
            onOpenInventory();
          }}
        >
          <Backpack size={16} />
          <span className="hud-btn-label">背包/单元</span>
        </button>

        <button
          type="button"
          className="hud-btn icon-only"
          onClick={onToggleMute}
          aria-label={muted ? '开启声音' : '静音'}
          title={muted ? '开启声音' : '静音'}
        >
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>

        <button
          type="button"
          className="hud-btn"
          onClick={() => {
            soundManager.playClick();
            onSwitchUser();
          }}
        >
          <Users size={16} />
          <span className="hud-btn-label">切换玩家</span>
        </button>
      </div>
    </header>
  );
};
