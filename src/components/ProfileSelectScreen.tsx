import React, { useState } from 'react';
import { BookOpen, Coins, RotateCcw, Shield, Sparkles, Sword, Trophy } from 'lucide-react';
import { getAllCurricula } from '../data/curricula';
import { getActiveMistakeIds } from '../services/storage';
import { soundManager } from '../services/audio';
import { PlayerId, PlayerSaveData } from '../types/game';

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
          <span>100% 离线运行 · 双用户独立存档 · 手机/平板自适应</span>
        </div>
        <h1 className="profile-title">星光冒险学园</h1>
        <p className="profile-subtitle">请选择今天要出发的小小学习冒险家（进度、金币、装备与错题本完全隔离）</p>
      </header>

      <main className="profile-grid">
        {curricula.map((curriculum) => {
          const save = saves[curriculum.worldId];
          const isBoy = curriculum.worldId === 'playerA';
          const activeMistakes = getActiveMistakeIds(save).length;
          const totalQuestions = curriculum.questions.length;
          const completedCount = save.completedQuestionIds.length;

          return (
            <section
              key={curriculum.worldId}
              className={`profile-card ${isBoy ? 'card-boy' : 'card-girl'}`}
            >
              <div className="card-top-badge">
                <span>{curriculum.gradeLabel} · {curriculum.subjectLabel}</span>
                <span className="card-ref">{curriculum.textbookRef}</span>
              </div>

              <div className="card-hero-row">
                <div className={`hero-avatar ${isBoy ? 'avatar-boy' : 'avatar-girl'}`}>
                  {isBoy ? <Sword size={34} /> : <Sparkles size={34} />}
                </div>
                <div>
                  <h2 className="card-world-title">{curriculum.worldTitle}</h2>
                  <p className="card-hero-name">角色：{save.nickname}</p>
                </div>
              </div>

              <p className="card-desc">{curriculum.worldSubtitle}</p>

              <div className="card-stats-grid">
                <div className="stat-box">
                  <Trophy size={15} />
                  <span>Lv.{save.level}</span>
                </div>
                <div className="stat-box">
                  <Coins size={15} />
                  <span>{save.gold} 金币</span>
                </div>
                <div className="stat-box">
                  <BookOpen size={15} />
                  <span>题库 {completedCount}/{totalQuestions}</span>
                </div>
                <div className={`stat-box ${activeMistakes > 0 ? 'stat-alert' : ''}`}>
                  <span>错题待复习: {activeMistakes}</span>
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
                  {isBoy ? '🗡️ 进入恐龙岛冒险' : '🪄 进入星辰魔法学院'}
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
            </section>
          );
        })}
      </main>
    </div>
  );
};
