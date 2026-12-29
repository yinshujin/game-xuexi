import React from 'react';
import { BookOpen, CheckCircle, Flame, X } from 'lucide-react';
import { CurriculumData, PlayerSaveData } from '../types/game';
import { soundManager } from '../services/audio';

interface MistakeBookModalProps {
  curriculum: CurriculumData;
  saveData: PlayerSaveData;
  onStartReview: (questionIds: string[]) => void;
  onClose: () => void;
}

export const MistakeBookModal: React.FC<MistakeBookModalProps> = ({
  curriculum,
  saveData,
  onStartReview,
  onClose
}) => {
  const records = Object.values(saveData.mistakes).sort((a, b) => b.lastWrongAt - a.lastWrongAt);
  const pendingRecords = records.filter((r) => !r.mastered);
  const masteredRecords = records.filter((r) => r.mastered);

  const findQuestion = (id: string) => curriculum.questions.find((q) => q.id === id);
  const findUnitTitle = (unitId: string) =>
    curriculum.units.find((u) => u.id === unitId)?.title || unitId;

  return (
    <div className="modal-backdrop">
      <div
        className={`modal-card list-modal ${
          curriculum.worldId === 'playerA' ? 'modal-boy' : 'modal-girl'
        }`}
      >
        <div className="modal-header-bar">
          <h2>
            <BookOpen size={20} /> {curriculum.heroName} 的专属错题本
          </h2>
          <button type="button" className="modal-close-btn inline-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <p className="modal-lead">
          答错的题目会自动进入这里，并在地图中央生成「复习小怪 / 魔法试炼」。连续答对即可标记为已掌握！
        </p>

        {pendingRecords.length > 0 && (
          <div className="mistake-cta-banner">
            <span>当前有 {pendingRecords.length} 道错题等待间隔复习</span>
            <button
              type="button"
              className={`primary-btn ${curriculum.worldId === 'playerA' ? 'btn-boy' : 'btn-girl'}`}
              onClick={() => {
                soundManager.playClick();
                onStartReview(pendingRecords.map((r) => r.questionId));
              }}
            >
              ⚔️ 立即开启复习试炼
            </button>
          </div>
        )}

        <div className="mistake-list-scroll">
          {records.length === 0 ? (
            <div className="empty-state">
              <div className="empty-emoji">🎉</div>
              <p>太棒了！目前错题本是空的，继续保持高准确率吧！</p>
            </div>
          ) : (
            <>
              {pendingRecords.map((rec) => {
                const q = findQuestion(rec.questionId);
                if (!q) return null;
                return (
                  <div key={rec.questionId} className="mistake-item pending">
                    <div className="mistake-meta">
                      <span className="mistake-unit">{findUnitTitle(rec.unitId)}</span>
                      <span className="mistake-badge-pending">
                        <Flame size={13} /> 待复习 · 错 {rec.wrongCount} 次
                      </span>
                    </div>
                    <p className="mistake-q">{q.prompt}</p>
                    <p className="mistake-exp">💡 {q.explanation}</p>
                  </div>
                );
              })}

              {masteredRecords.map((rec) => {
                const q = findQuestion(rec.questionId);
                if (!q) return null;
                return (
                  <div key={rec.questionId} className="mistake-item mastered">
                    <div className="mistake-meta">
                      <span className="mistake-unit">{findUnitTitle(rec.unitId)}</span>
                      <span className="mistake-badge-ok">
                        <CheckCircle size={13} /> 已掌握
                      </span>
                    </div>
                    <p className="mistake-q">{q.prompt}</p>
                    <p className="mistake-exp">💡 {q.explanation}</p>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
