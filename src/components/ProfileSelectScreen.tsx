import React, { useState } from 'react';
import { BookOpen, Coins, Gem, Ribbon, RotateCcw, Shield, Sparkles, Swords, Trophy } from 'lucide-react';
import { getAllCurricula } from '../data/curricula';
import { createDefaultGirlWardrobe } from '../data/progressionData';
import { getActiveMistakeIds } from '../services/storage';
import { soundManager } from '../services/audio';
import { PlayerId, PlayerSaveData } from '../types/game';
import { GirlDollPreview } from './GirlDollPreview';

interface ProfileSelectScreenProps {
  saves: Record<PlayerId, PlayerSaveData>;
  onSelectPlayer: (playerId: PlayerId) => void;
  onResetPlayer: (playerId: PlayerId) => void;
}

export const ProfileSelectScreen: React.FC<ProfileSelectScreenProps> = ({
  saves,
  onSelectPlayer,
  onResetPlayer
}) => {
  const curricula = getAllCurricula();
  const [confirmResetId, setConfirmResetId] = useState<PlayerId | null>(null);

  return (
    <div className="profile-screen">
      <div className="profile-bg-glow" />
      <header className="profile-header">
        <div className="offline-pill">
          <Shield size={14} />
          <span>100% 离线本地运行 · 双角色独立冒险与成长档案</span>
        </div>
        <h1 className="profile-title">星光冒险学园</h1>
        <p className="profile-subtitle">
          选择一位小小冒险家出发！边学习英语/数学，边升级炫酷武器或收集华丽装扮！
        </p>
      </header>

      <main className="profile-grid">
        {curricula.map((curriculum) => {
          const save = saves[curriculum.worldId];
          const isBoy = curriculum.worldId === 'playerA';
          const activeMistakes = getActiveMistakeIds(save).length;
          const totalQuestions = curriculum.questions.length;
          const completedCount = save.completedQuestionIds.length;
          const wardrobe = save.girlWardrobe || createDefaultGirlWardrobe();

          return (
            <section
              key={curriculum.worldId}
              className={`profile-card ${isBoy ? 'card-boy' : 'card-girl'}`}
            >
              <div className="card-banner-wrap">
                <img
                  src={isBoy ? 'assets/banners/dino-ranger.svg' : 'assets/banners/star-academy.jpg'}
                  alt={curriculum.worldTitle}
                  className="card-banner-img"
                />
                <div className="card-banner-overlay">
                  <span className="banner-grade-chip">
                    {curriculum.gradeLabel} · {curriculum.subjectLabel}
                  </span>
                  <span className="banner-mode-chip">
                    {isBoy ? '🔫 探索射击打怪' : '👗 魔法换装养成'}
                  </span>
                </div>
              </div>

              <div className="card-body-pad">
                <div className="card-hero-row">
                  <div className={`hero-avatar ${isBoy ? 'avatar-boy' : 'avatar-girl'}`}>
                    {isBoy ? (
                      <img src="assets/kenney/chars/male_adv_cheer0.png" alt="Leo" />
                    ) : (
                      <GirlDollPreview wardrobe={wardrobe} pose="cheer" size={56} />
                    )}
                  </div>
                  <div>
                    <div className="card-ref">{curriculum.textbookRef}</div>
                    <h2 className="card-world-title">{curriculum.worldTitle}</h2>
                    <p className="card-hero-name">{save.nickname}</p>
                  </div>
                </div>

                <p className="card-desc">
                  {isBoy
                    ? '探索热带恐龙岛，实时发射能量武器打败巡逻恐龙，用英语答题与学习赚取能量晶石强化攻击力、血量和炫酷弹幕特效！'
                    : '漫步星辰魔法广场，通过解答五年级数学谜题收集星愿丝缎与宝箱珍宝，在魔法衣橱为 Luna 搭配发型、礼服、蝶翼与星光光环！'}
                </p>

                <div className="card-stats-grid">
                  <div className="stat-box">
                    <Trophy size={15} />
                    <span>等级 Lv.{save.level}</span>
                  </div>
                  <div className="stat-box">
                    {isBoy ? <Gem size={15} /> : <Ribbon size={15} />}
                    <span>{isBoy ? `晶石 ${save.crystals}` : `丝缎 ${save.crystals}`}</span>
                    <Coins size={14} style={{ marginLeft: 4, color: '#d97706' }} />
                    <span>{save.gold}</span>
                  </div>
                  <div className="stat-box">
                    <BookOpen size={15} />
                    <span>
                      题目 {completedCount}/{totalQuestions}
                    </span>
                  </div>
                  <div className={`stat-box ${activeMistakes > 0 ? 'stat-alert' : ''}`}>
                    {isBoy ? <Swords size={15} /> : <Sparkles size={15} />}
                    <span>
                      {activeMistakes > 0
                        ? `待复习错题: ${activeMistakes}`
                        : isBoy
                          ? `武器 Lv.${save.boyUpgrades?.attackLevel || 1}`
                          : `装扮 ${wardrobe.unlockedIds.length} 件`}
                    </span>
                  </div>
                </div>

                <div className="card-actions">
                  <button
                    type="button"
                    className={`enter-btn ${isBoy ? 'btn-boy' : 'btn-girl'}`}
                    onClick={() => {
                      soundManager.playClick();
                      onSelectPlayer(curriculum.worldId);
                    }}
                  >
                    {isBoy ? '🔫 进入恐龙岛射击冒险' : '👗 进入星辰学院换装探索'}
                  </button>

                  {confirmResetId === curriculum.worldId ? (
                    <div className="reset-confirm-row">
                      <button
                        type="button"
                        className="reset-confirm-yes"
                        onClick={() => {
                          soundManager.playClick();
                          onResetPlayer(curriculum.worldId);
                          setConfirmResetId(null);
                        }}
                      >
                        确认重置
                      </button>
                      <button
                        type="button"
                        className="reset-confirm-no"
                        onClick={() => setConfirmResetId(null)}
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="reset-btn"
                      title="重置当前玩家存档"
                      onClick={() => {
                        soundManager.playClick();
                        setConfirmResetId(curriculum.worldId);
                      }}
                    >
                      <RotateCcw size={15} />
                    </button>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
};
