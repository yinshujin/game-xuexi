import React from 'react';
import { BookOpen, Coins, Flame, Gem, Heart, Ribbon, Sparkles, Users, Volume2, VolumeX } from 'lucide-react';
import { CurriculumData, PlayerSaveData } from '../types/game';
import { createDefaultGirlWardrobe } from '../data/progressionData';
import { GirlDollPreview } from './GirlDollPreview';
import { soundManager } from '../services/audio';

interface GameHUDProps {
  curriculum: CurriculumData;
  saveData: PlayerSaveData;
  activeMistakeCount: number;
  muted: boolean;
  onToggleMute: () => void;
  onOpenMistakeBook: () => void;
  onOpenProgression: () => void;
  onSwitchUser: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  curriculum,
  saveData,
  activeMistakeCount,
  muted,
  onToggleMute,
  onOpenMistakeBook,
  onOpenProgression,
  onSwitchUser
}) => {
  const expPercent = Math.min(100, Math.round((saveData.exp / saveData.nextLevelExp) * 100));
  const hpPercent = Math.min(100, Math.round((saveData.hp / saveData.maxHp) * 100));
  const isBoy = curriculum.worldId === 'playerA';
  const wardrobe = saveData.girlWardrobe || createDefaultGirlWardrobe();

  return (
    <header className={`game-hud ${isBoy ? 'hud-boy' : 'hud-girl'}`}>
      <div className="hud-left">
        <div className="hud-avatar-pill">
          <div className="hud-portrait-frame">
            {isBoy ? (
              <img src="assets/kenney/chars/male_adv_idle.png" alt="Leo" />
            ) : (
              <GirlDollPreview wardrobe={wardrobe} size={36} />
            )}
          </div>
          <div className="hud-name-col">
            <div className="hud-name-top">
              <span className="hud-level">Lv.{saveData.level}</span>
              <span className="hud-hero-name">{curriculum.heroName}</span>
            </div>
            <div className="hud-exp-track" title={`经验 ${saveData.exp}/${saveData.nextLevelExp}`}>
              <div className="hud-exp-fill" style={{ width: `${expPercent}%` }} />
            </div>
          </div>
        </div>

        <div className="hud-metrics">
          {isBoy && (
            <div className="metric-pill hp-pill" title={`生命值 ${saveData.hp}/${saveData.maxHp}`}>
              <Heart size={14} className="icon-heart" />
              <div className="mini-hp-bar">
                <div className="mini-hp-fill" style={{ width: `${hpPercent}%` }} />
              </div>
              <span>
                {saveData.hp}/{saveData.maxHp}
              </span>
            </div>
          )}

          <span
            className={`metric-pill ${isBoy ? 'crystal-pill' : 'ribbon-pill'}`}
            title={isBoy ? '能量晶石（强化武器）' : '星愿丝缎（购买装扮）'}
          >
            {isBoy ? <Gem size={14} /> : <Ribbon size={14} />}
            <span>{saveData.crystals}</span>
          </span>

          <span className="metric-pill gold-pill" title="冒险金币">
            <Coins size={14} />
            <span>{saveData.gold}</span>
          </span>
        </div>
      </div>

      <div className="hud-center-title">
        <span>{curriculum.map.name}</span>
      </div>

      <div className="hud-right">
        <button
          type="button"
          className={`hud-btn ${isBoy ? 'hud-btn-boy-primary' : 'hud-btn-girl-primary'}`}
          onClick={() => {
            soundManager.playClick();
            onOpenProgression();
          }}
        >
          {isBoy ? <Flame size={16} /> : <Sparkles size={16} />}
          <span className="hud-btn-label">{isBoy ? '武器强化' : '魔法衣橱'}</span>
        </button>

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
