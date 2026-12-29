import React from 'react';
import { Sparkles, Volume2, X } from 'lucide-react';
import { NpcConfig } from '../types/game';
import { ttsManager } from '../services/tts';
import { soundManager } from '../services/audio';

interface DialogueModalProps {
  npc: NpcConfig;
  theme: 'playerA' | 'playerB';
  onStartQuiz: () => void;
  onClose: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  npc,
  theme,
  onStartQuiz,
  onClose
}) => {
  const { lesson } = npc;

  return (
    <div className="modal-backdrop">
      <div className={`modal-card dialogue-card ${theme === 'playerA' ? 'modal-boy' : 'modal-girl'}`}>
        <button type="button" className="modal-close-btn" onClick={onClose} aria-label="关闭">
          <X size={20} />
        </button>

        <div className="dialogue-header">
          <div className="dialogue-badge">{npc.title}</div>
          <h2>{npc.name}</h2>
          <p className="dialogue-greeting">“{npc.greeting}”</p>
        </div>

        <div className="lesson-box">
          <div className="lesson-title-row">
            <h3>
              <Sparkles size={17} /> {lesson.title}
            </h3>
            {lesson.speechText && (
              <button
                type="button"
                className="tts-btn"
                onClick={() => {
                  soundManager.playClick();
                  ttsManager.speak(lesson.speechText!, lesson.speechLang || 'en-US');
                }}
              >
                <Volume2 size={16} />
                <span>朗读跟读</span>
              </button>
            )}
          </div>
          <ul className="lesson-points">
            {lesson.points.map((pt, idx) => (
              <li key={idx}>{pt}</li>
            ))}
          </ul>
        </div>

        <div className="modal-footer-actions">
          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              soundManager.playClick();
              ttsManager.stop();
              onClose();
            }}
          >
            先逛逛地图
          </button>
          <button
            type="button"
            className={`primary-btn ${theme === 'playerA' ? 'btn-boy' : 'btn-girl'}`}
            onClick={() => {
              soundManager.playClick();
              ttsManager.stop();
              onStartQuiz();
            }}
          >
            开始闯关答题 ({npc.questionIds.length} 题) →
          </button>
        </div>
      </div>
    </div>
  );
};
