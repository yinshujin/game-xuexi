import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Sparkles, Volume2, X, XCircle } from 'lucide-react';
import { Question, RewardItem } from '../types/game';
import { soundManager } from '../services/audio';
import { ttsManager } from '../services/tts';

interface QuizModalProps {
  title: string;
  subtitle?: string;
  questions: Question[];
  isReviewMode?: boolean;
  bonusGold?: number;
  bonusExp?: number;
  bonusCrystals?: number;
  rewardItem?: RewardItem;
  unlockedWardrobeNames?: string[];
  theme: 'playerA' | 'playerB';
  onQuestionResult: (question: Question, isCorrect: boolean) => void;
  onCompleteEncounter: (allCorrect: boolean, correctCount: number) => void;
  onClose: () => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  title,
  subtitle,
  questions,
  isReviewMode = false,
  bonusGold = 0,
  bonusExp = 0,
  bonusCrystals = 15,
  rewardItem,
  unlockedWardrobeNames = [],
  theme,
  onQuestionResult,
  onCompleteEncounter,
  onClose
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});
  const [showHint, setShowHint] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<'correct' | 'wrong' | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[currentIndex];
  const isBoy = theme === 'playerA';

  const shuffledRightOptions = useMemo(() => {
    if (!currentQuestion?.pairs) return [];
    const rights = currentQuestion.pairs.map((p) => p.right);
    return [...rights].sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [currentQuestion]);

  if (!currentQuestion) {
    return null;
  }

  const resetQuestionInputs = () => {
    setSelectedChoice(null);
    setInputValue('');
    setSelectedLeft(null);
    setMatchedPairs({});
    setShowHint(false);
    setSubmittedResult(null);
  };

  const canSubmit = (): boolean => {
    if (submittedResult !== null) return false;
    if (currentQuestion.type === 'choice') return selectedChoice !== null;
    if (currentQuestion.type === 'input') return inputValue.trim().length > 0;
    if (currentQuestion.type === 'match') {
      return Object.keys(matchedPairs).length === (currentQuestion.pairs?.length ?? 0);
    }
    return false;
  };

  const handleSubmit = () => {
    if (!canSubmit()) return;
    let isCorrect = false;

    if (currentQuestion.type === 'choice') {
      isCorrect = selectedChoice === currentQuestion.correctIndex;
    } else if (currentQuestion.type === 'input') {
      const normalized = inputValue.trim().toLowerCase();
      isCorrect = (currentQuestion.acceptableAnswers ?? []).some(
        (ans) => ans.trim().toLowerCase() === normalized
      );
    } else if (currentQuestion.type === 'match') {
      isCorrect = (currentQuestion.pairs ?? []).every(
        (pair) => matchedPairs[pair.left] === pair.right
      );
    }

    if (isCorrect) {
      soundManager.playCorrect();
      setCorrectCount((prev) => prev + 1);
    } else {
      soundManager.playWrong();
    }

    setSubmittedResult(isCorrect ? 'correct' : 'wrong');
    onQuestionResult(currentQuestion, isCorrect);
  };

  const handleNext = () => {
    soundManager.playClick();
    ttsManager.stop();
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      resetQuestionInputs();
    } else {
      const allCorrect = correctCount === questions.length;
      if (allCorrect && rewardItem) {
        soundManager.playChest();
      }
      setFinished(true);
      onCompleteEncounter(allCorrect, correctCount);
    }
  };

  const handlePairRightClick = (rightText: string) => {
    if (submittedResult !== null || !selectedLeft) return;
    soundManager.playClick();
    setMatchedPairs((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (next[k] === rightText) delete next[k];
      });
      next[selectedLeft] = rightText;
      return next;
    });
    setSelectedLeft(null);
  };

  if (finished) {
    const allCorrect = correctCount === questions.length;
    return (
      <div className="modal-backdrop">
        <div className={`modal-card quiz-card ${isBoy ? 'modal-boy' : 'modal-girl'}`}>
          <div className="summary-screen">
            <div className="summary-icon">{allCorrect ? '🏆' : '🌟'}</div>
            <h2>{allCorrect ? '完美通关！' : '挑战完成！'}</h2>
            <p className="summary-score">
              本次答对 {correctCount} / {questions.length} 题
            </p>
            {allCorrect && (bonusExp > 0 || bonusGold > 0 || bonusCrystals > 0 || rewardItem) ? (
              <div className="reward-showcase">
                <h4>
                  <Sparkles size={16} /> 成长资源已入账！
                </h4>
                <div className="reward-chips">
                  {bonusExp > 0 && <span className="reward-chip">+{bonusExp} 经验值</span>}
                  {bonusGold > 0 && <span className="reward-chip">+{bonusGold} 🪙 金币</span>}
                  {bonusCrystals > 0 && (
                    <span className="reward-chip">
                      +{bonusCrystals} {isBoy ? '💠 能量晶石' : '🎀 星愿丝缎'}
                    </span>
                  )}
                  {rewardItem && (
                    <span className="reward-chip reward-item-chip">
                      {rewardItem.icon} {rewardItem.name}
                    </span>
                  )}
                  {unlockedWardrobeNames.map((wName) => (
                    <span key={wName} className="reward-chip reward-item-chip">
                      👗 解锁装扮：{wName}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="summary-tip">
                {allCorrect
                  ? isReviewMode
                    ? '太棒了！错题已成功巩固！'
                    : '继续探索地图或去强化装备/换装吧！'
                  : '答错的题目已收入「错题本」，再次答对就能拿全额奖励！'}
              </p>
            )}
            <button
              type="button"
              className={`primary-btn ${isBoy ? 'btn-boy' : 'btn-girl'}`}
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
            >
              返回冒险地图
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop">
      <div className={`modal-card quiz-card ${isBoy ? 'modal-boy' : 'modal-girl'}`}>
        <div className="quiz-top-bar">
          <div>
            <span className="quiz-tag">
              {isReviewMode ? '📖 间隔复习试炼' : title} · 第 {currentIndex + 1}/{questions.length} 题
            </span>
            {subtitle && <p className="quiz-subtitle">{subtitle}</p>}
          </div>
          <button
            type="button"
            className="modal-close-btn inline-close"
            onClick={() => {
              ttsManager.stop();
              onClose();
            }}
            aria-label="退出答题"
          >
            <X size={20} />
          </button>
        </div>

        <div className="quiz-prompt-box">
          <h3 className="quiz-prompt-text">{currentQuestion.prompt}</h3>
          <div className="quiz-helper-row">
            {currentQuestion.speechText && (
              <button
                type="button"
                className="tts-btn"
                onClick={() => {
                  soundManager.playClick();
                  ttsManager.speak(
                    currentQuestion.speechText!,
                    currentQuestion.speechLang || 'en-US'
                  );
                }}
              >
                <Volume2 size={16} />
                <span>朗读语音</span>
              </button>
            )}
            {currentQuestion.hint && (
              <button
                type="button"
                className="hint-btn"
                onClick={() => {
                  soundManager.playClick();
                  setShowHint((v) => !v);
                }}
              >
                <HelpCircle size={16} />
                <span>{showHint ? '隐藏提示' : '查看提示'}</span>
              </button>
            )}
          </div>
          {showHint && currentQuestion.hint && (
            <div className="hint-banner">{currentQuestion.hint}</div>
          )}
        </div>

        {currentQuestion.type === 'choice' && currentQuestion.options && (
          <div className="choice-grid">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedChoice === idx;
              const isRightOpt = submittedResult !== null && idx === currentQuestion.correctIndex;
              const isWrongSelected =
                submittedResult === 'wrong' && isSelected && idx !== currentQuestion.correctIndex;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={submittedResult !== null}
                  className={`choice-option-btn ${isSelected ? 'selected' : ''} ${
                    isRightOpt ? 'correct' : ''
                  } ${isWrongSelected ? 'wrong' : ''}`}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedChoice(idx);
                  }}
                >
                  <span className="choice-letter">{String.fromCharCode(65 + idx)}</span>
                  <span className="choice-text">{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.type === 'input' && (
          <div className="input-answer-box">
            <input
              type="text"
              className="quiz-text-input"
              value={inputValue}
              disabled={submittedResult !== null}
              placeholder={currentQuestion.placeholder || '请输入你的答案...'}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canSubmit()) {
                  handleSubmit();
                }
              }}
            />
          </div>
        )}

        {currentQuestion.type === 'match' && currentQuestion.pairs && (
          <div className="match-area">
            <p className="match-instruction">先点击左侧卡片，再点击右侧对应含义进行配对：</p>
            <div className="match-columns">
              <div className="match-col">
                {currentQuestion.pairs.map((pair) => {
                  const pairedRight = matchedPairs[pair.left];
                  const isActive = selectedLeft === pair.left;
                  return (
                    <button
                      key={pair.left}
                      type="button"
                      disabled={submittedResult !== null}
                      className={`match-card ${isActive ? 'active' : ''} ${
                        pairedRight ? 'paired' : ''
                      }`}
                      onClick={() => {
                        soundManager.playClick();
                        setSelectedLeft(pair.left);
                      }}
                    >
                      <span>{pair.left}</span>
                      {pairedRight && <small>→ {pairedRight}</small>}
                    </button>
                  );
                })}
              </div>
              <div className="match-col">
                {shuffledRightOptions.map((rightText) => {
                  const isUsed = Object.values(matchedPairs).includes(rightText);
                  return (
                    <button
                      key={rightText}
                      type="button"
                      disabled={submittedResult !== null || !selectedLeft}
                      className={`match-card right-card ${isUsed ? 'paired' : ''}`}
                      onClick={() => handlePairRightClick(rightText)}
                    >
                      <span>{rightText}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            {submittedResult === null && Object.keys(matchedPairs).length > 0 && (
              <button
                type="button"
                className="clear-match-btn"
                onClick={() => {
                  setMatchedPairs({});
                  setSelectedLeft(null);
                }}
              >
                重新配对
              </button>
            )}
          </div>
        )}

        {submittedResult !== null && (
          <div className={`feedback-box ${submittedResult === 'correct' ? 'fb-ok' : 'fb-err'}`}>
            <div className="fb-title">
              {submittedResult === 'correct' ? (
                <>
                  <CheckCircle2 size={20} />
                  <span>
                    回答正确！+{currentQuestion.rewardExp} 经验，+{currentQuestion.rewardGold} 金币，+12{' '}
                    {isBoy ? '💠能量晶石' : '🎀星愿丝缎'}
                  </span>
                </>
              ) : (
                <>
                  <XCircle size={20} />
                  <span>差一点点！已加入「错题本」以便稍后复习</span>
                </>
              )}
            </div>
            <p className="fb-explanation">解析：{currentQuestion.explanation}</p>
          </div>
        )}

        <div className="modal-footer-actions">
          {submittedResult === null ? (
            <button
              type="button"
              disabled={!canSubmit()}
              className={`primary-btn full-width ${isBoy ? 'btn-boy' : 'btn-girl'}`}
              onClick={handleSubmit}
            >
              提交答案
            </button>
          ) : (
            <button
              type="button"
              className={`primary-btn full-width ${isBoy ? 'btn-boy' : 'btn-girl'}`}
              onClick={handleNext}
            >
              {currentIndex + 1 < questions.length ? '下一题 →' : '查看挑战总结 →'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
