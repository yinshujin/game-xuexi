import React, { useState } from 'react';
import { BookMarked, Check, Lock, Sparkles, X } from 'lucide-react';
import { CurriculumData, PlayerSaveData, WardrobeSlot } from '../types/game';
import {
  WARDROBE_ITEMS,
  WARDROBE_SLOTS,
  createDefaultGirlWardrobe,
  getWardrobeItem
} from '../data/progressionData';
import { GirlDollPreview } from './GirlDollPreview';
import { DollPose } from '../game/girlDollSvg';
import { soundManager } from '../services/audio';

interface GirlWardrobeModalProps {
  curriculum: CurriculumData;
  saveData: PlayerSaveData;
  onUnlockOrEquip: (itemId: string) => void;
  onClose: () => void;
}

export const GirlWardrobeModal: React.FC<GirlWardrobeModalProps> = ({
  curriculum,
  saveData,
  onUnlockOrEquip,
  onClose
}) => {
  const [mainTab, setMainTab] = useState<'wardrobe' | 'units'>('wardrobe');
  const [activeSlot, setActiveSlot] = useState<WardrobeSlot>('outfit');
  const [pose, setPose] = useState<DollPose>('idle');

  const wardrobe = saveData.girlWardrobe || createDefaultGirlWardrobe();
  const completedSet = new Set(saveData.completedQuestionIds);
  const slotItems = WARDROBE_ITEMS.filter((item) => item.slot === activeSlot);

  return (
    <div className="modal-backdrop">
      <div className="modal-card modal-girl wardrobe-modal">
        <div className="modal-header-bar">
          <div className="header-with-sub">
            <h2>
              <Sparkles size={22} /> 星辰魔法衣橱 · 装扮小魔女 Luna
            </h2>
            <p className="modal-lead-inline">
              数学答题、开启宝箱都能获得 <strong>星愿丝缎 ({saveData.crystals})</strong> 与{' '}
              <strong>金币 ({saveData.gold})</strong>！换好装扮后，地图上的 Luna 也会同步变身！
            </p>
          </div>
          <button type="button" className="modal-close-btn inline-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="tab-switch-row">
          <button
            type="button"
            className={`tab-btn ${mainTab === 'wardrobe' ? 'active' : ''}`}
            onClick={() => {
              soundManager.playClick();
              setMainTab('wardrobe');
            }}
          >
            👗 换装魔法衣橱 ({wardrobe.unlockedIds.length}/{WARDROBE_ITEMS.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${mainTab === 'units' ? 'active' : ''}`}
            onClick={() => {
              soundManager.playClick();
              setMainTab('units');
            }}
          >
            <BookMarked size={14} /> 五年级数学单元 ({curriculum.units.length})
          </button>
        </div>

        {mainTab === 'wardrobe' ? (
          <div className="wardrobe-studio-layout">
            {/* Left: Large HD Paper-Doll Stage */}
            <div className="wardrobe-stage-col">
              <div className="wardrobe-stage-backdrop">
                <div className="stage-sparkles" />
                <GirlDollPreview wardrobe={wardrobe} pose={pose} size={230} />
                <div className="pose-toggle-row">
                  <button
                    type="button"
                    className={`pose-pill ${pose === 'idle' ? 'active' : ''}`}
                    onClick={() => setPose('idle')}
                  >
                    优雅站姿
                  </button>
                  <button
                    type="button"
                    className={`pose-pill ${pose === 'cheer' ? 'active' : ''}`}
                    onClick={() => setPose('cheer')}
                  >
                    ✨ 魔法欢呼
                  </button>
                </div>
              </div>

              <div className="equipped-summary-pills">
                {WARDROBE_SLOTS.map((slot) => {
                  const eqItem = getWardrobeItem(wardrobe.equipped[slot.key]);
                  return (
                    <button
                      key={slot.key}
                      type="button"
                      className={`mini-eq-chip ${activeSlot === slot.key ? 'active' : ''}`}
                      onClick={() => {
                        soundManager.playClick();
                        setActiveSlot(slot.key);
                      }}
                    >
                      <span>{slot.icon}</span>
                      <span>{eqItem.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Slot Tabs & Dress-up Cards */}
            <div className="wardrobe-picker-col">
              <div className="slot-tabs-row">
                {WARDROBE_SLOTS.map((slot) => (
                  <button
                    key={slot.key}
                    type="button"
                    className={`slot-tab-btn ${activeSlot === slot.key ? 'active' : ''}`}
                    onClick={() => {
                      soundManager.playClick();
                      setActiveSlot(slot.key);
                    }}
                  >
                    <span>{slot.icon}</span>
                    <span>{slot.label}</span>
                  </button>
                ))}
              </div>

              <div className="wardrobe-items-grid">
                {slotItems.map((item) => {
                  const isUnlocked = wardrobe.unlockedIds.includes(item.id);
                  const isEquipped = wardrobe.equipped[item.slot] === item.id;
                  const canAfford =
                    saveData.crystals >= item.costRibbons && saveData.gold >= item.costGold;

                  return (
                    <div
                      key={item.id}
                      className={`dress-item-card rarity-${item.rarity} ${isEquipped ? 'equipped' : ''}`}
                    >
                      <div className="dress-swatch-row">
                        <div className="dress-swatch-circle" style={{ background: item.primaryColor }}>
                          <span style={{ background: item.secondaryColor }} />
                          <i style={{ background: item.accentColor }} />
                        </div>
                        <div className="dress-title-col">
                          <div className="item-title-row">
                            <h4>{item.name}</h4>
                            <span className="rarity-tag">{item.rarity.toUpperCase()}</span>
                          </div>
                          <p>{item.description}</p>
                        </div>
                      </div>

                      {!isUnlocked && item.unlockHint && (
                        <div className="dress-unlock-hint">💡 {item.unlockHint}</div>
                      )}

                      <button
                        type="button"
                        disabled={!isUnlocked && !canAfford}
                        className={`dress-action-btn ${isEquipped ? 'is-equipped' : ''}`}
                        onClick={() => {
                          onUnlockOrEquip(item.id);
                          setPose('cheer');
                        }}
                      >
                        {isEquipped ? (
                          <>
                            <Check size={14} /> 当前穿戴中
                          </>
                        ) : isUnlocked ? (
                          '立即换上 ✨'
                        ) : canAfford ? (
                          `购买穿戴 (丝缎 ${item.costRibbons} + 金币 ${item.costGold})`
                        ) : (
                          <>
                            <Lock size={13} /> 需 丝缎 {item.costRibbons} + 金币 {item.costGold}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="mistake-list-scroll">
            <div className="units-list">
              {curriculum.units.map((unit) => {
                const unitQuestions = curriculum.questions.filter((q) => q.unitId === unit.id);
                const doneCount = unitQuestions.filter((q) => completedSet.has(q.id)).length;
                return (
                  <div key={unit.id} className="unit-card">
                    <div className="unit-card-head">
                      <h4>{unit.title}</h4>
                      <span className="unit-progress-pill">
                        已通关 {doneCount}/{unitQuestions.length} 题
                      </span>
                    </div>
                    <p className="unit-summary">{unit.summary}</p>
                    <div className="unit-tags">
                      {unit.keyFormulasOrWords.map((kw, idx) => (
                        <span key={idx} className="unit-kw-chip">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
