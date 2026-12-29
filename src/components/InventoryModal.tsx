import React, { useState } from 'react';
import { Backpack, BookMarked, Check, X } from 'lucide-react';
import { CurriculumData, PlayerSaveData } from '../types/game';
import { soundManager } from '../services/audio';

interface InventoryModalProps {
  curriculum: CurriculumData;
  saveData: PlayerSaveData;
  onEquipItem: (itemId: string) => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  curriculum,
  saveData,
  onEquipItem,
  onClose
}) => {
  const [tab, setTab] = useState<'items' | 'units'>('items');
  const completedSet = new Set(saveData.completedQuestionIds);

  return (
    <div className="modal-backdrop">
      <div
        className={`modal-card list-modal ${
          curriculum.worldId === 'playerA' ? 'modal-boy' : 'modal-girl'
        }`}
      >
        <div className="modal-header-bar">
          <h2>
            {tab === 'items' ? <Backpack size={20} /> : <BookMarked size={20} />}{' '}
            {tab === 'items' ? '冒险背包与装备' : `${curriculum.gradeLabel}${curriculum.subjectLabel} · 课程单元图鉴`}
          </h2>
          <button type="button" className="modal-close-btn inline-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="tab-switch-row">
          <button
            type="button"
            className={`tab-btn ${tab === 'items' ? 'active' : ''}`}
            onClick={() => {
              soundManager.playClick();
              setTab('items');
            }}
          >
            🎒 背包装备 ({saveData.inventory.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'units' ? 'active' : ''}`}
            onClick={() => {
              soundManager.playClick();
              setTab('units');
            }}
          >
            📚 课程单元 ({curriculum.units.length})
          </button>
        </div>

        <div className="mistake-list-scroll">
          {tab === 'items' ? (
            <div className="inventory-grid">
              {saveData.inventory.map((item) => {
                const isEquipped = saveData.equippedItemId === item.id;
                return (
                  <div key={item.id} className={`item-card rarity-${item.rarity}`}>
                    <div className="item-icon">{item.icon}</div>
                    <div className="item-info">
                      <div className="item-title-row">
                        <h4>{item.name}</h4>
                        <span className="rarity-tag">{item.rarity.toUpperCase()}</span>
                      </div>
                      <p>{item.description}</p>
                      <button
                        type="button"
                        className={`equip-btn ${isEquipped ? 'equipped' : ''}`}
                        onClick={() => {
                          soundManager.playClick();
                          onEquipItem(item.id);
                        }}
                      >
                        {isEquipped ? (
                          <>
                            <Check size={14} /> 已装备
                          </>
                        ) : (
                          '装备使用'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="units-list">
              {curriculum.units.map((unit) => {
                const unitQuestions = curriculum.questions.filter((q) => q.unitId === unit.id);
                const doneCount = unitQuestions.filter((q) => completedSet.has(q.id)).length;
                return (
                  <div key={unit.id} className="unit-card">
                    <div className="unit-card-head">
                      <h4>{unit.title}</h4>
                      <span className="unit-progress-pill">
                        {unitQuestions.length > 0
                          ? `已通关 ${doneCount}/${unitQuestions.length} 题`
                          : '知识卡片'}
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
          )}
        </div>
      </div>
    </div>
  );
};
