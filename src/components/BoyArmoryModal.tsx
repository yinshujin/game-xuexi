import React, { useState } from 'react';
import { BookMarked, Check, Flame, Heart, Shield, Sparkles, Swords, X, Zap } from 'lucide-react';
import { CurriculumData, PlayerSaveData, WeaponEffectId } from '../types/game';
import {
  WEAPON_EFFECTS,
  WEAPON_EFFECT_ORDER,
  createDefaultBoyUpgrades,
  getBoyCombatMetrics,
  getStatUpgradeCost
} from '../data/progressionData';
import { soundManager } from '../services/audio';

interface BoyArmoryModalProps {
  curriculum: CurriculumData;
  saveData: PlayerSaveData;
  onUpgradeStat: (stat: 'attackLevel' | 'hpLevel' | 'fireRateLevel') => void;
  onUnlockOrEquipEffect: (effectId: WeaponEffectId) => void;
  onClose: () => void;
}

export const BoyArmoryModal: React.FC<BoyArmoryModalProps> = ({
  curriculum,
  saveData,
  onUpgradeStat,
  onUnlockOrEquipEffect,
  onClose
}) => {
  const [tab, setTab] = useState<'armory' | 'badges' | 'units'>('armory');
  const upgrades = saveData.boyUpgrades || createDefaultBoyUpgrades();
  const metrics = getBoyCombatMetrics(upgrades);
  const completedSet = new Set(saveData.completedQuestionIds);

  const statRows: {
    key: 'attackLevel' | 'hpLevel' | 'fireRateLevel';
    label: string;
    desc: string;
    level: number;
    valueText: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'attackLevel',
      label: '武器火力',
      desc: '提升每发子弹造成的恐龙伤害',
      level: upgrades.attackLevel,
      valueText: `单发伤害 ${metrics.projectileDamage}`,
      icon: <Swords size={18} />
    },
    {
      key: 'hpLevel',
      label: '护盾与生命',
      desc: '提升最大生命值并回满血，Lv.2+ 激活光盾环',
      level: upgrades.hpLevel,
      valueText: `生命上限 ${metrics.maxHp}`,
      icon: <Heart size={18} />
    },
    {
      key: 'fireRateLevel',
      label: '能量射速',
      desc: '缩短发射间隔，连射火力更凶猛',
      level: upgrades.fireRateLevel,
      valueText: `冷却 ${(metrics.fireCooldownMs / 1000).toFixed(2)}s`,
      icon: <Zap size={18} />
    }
  ];

  return (
    <div className="modal-backdrop">
      <div className="modal-card modal-boy armory-modal">
        <div className="modal-header-bar">
          <div className="header-with-sub">
            <h2>
              <Flame size={22} /> 游侠武器工坊与战力强化
            </h2>
            <p className="modal-lead-inline">
              答题学习与打怪掉落的 <strong>晶石 ({saveData.crystals})</strong> 和{' '}
              <strong>金币 ({saveData.gold})</strong> 可用来升级武器和解锁炫酷弹幕特效！
            </p>
          </div>
          <button type="button" className="modal-close-btn inline-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="tab-switch-row">
          <button
            type="button"
            className={`tab-btn ${tab === 'armory' ? 'active' : ''}`}
            onClick={() => {
              soundManager.playClick();
              setTab('armory');
            }}
          >
            🔫 武器强化与特效
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'badges' ? 'active' : ''}`}
            onClick={() => {
              soundManager.playClick();
              setTab('badges');
            }}
          >
            🏆 战利品 ({saveData.inventory.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'units' ? 'active' : ''}`}
            onClick={() => {
              soundManager.playClick();
              setTab('units');
            }}
          >
            <BookMarked size={14} /> 英语单元 ({curriculum.units.length})
          </button>
        </div>

        <div className="mistake-list-scroll">
          {tab === 'armory' && (
            <div className="armory-sections">
              <div className="armory-stats-grid">
                {statRows.map((row) => {
                  const isMax = row.level >= 6;
                  const cost = getStatUpgradeCost(row.level);
                  const canAfford = saveData.crystals >= cost.crystals && saveData.gold >= cost.gold;

                  return (
                    <div key={row.key} className="upgrade-stat-card">
                      <div className="upgrade-stat-head">
                        <span className="upgrade-stat-icon">{row.icon}</span>
                        <div>
                          <h4>
                            {row.label} <span className="lv-pill">Lv.{row.level}/6</span>
                          </h4>
                          <p>{row.desc}</p>
                        </div>
                      </div>

                      <div className="upgrade-level-bars">
                        {[1, 2, 3, 4, 5, 6].map((lv) => (
                          <span
                            key={lv}
                            className={`lv-seg ${lv <= row.level ? 'filled' : ''}`}
                          />
                        ))}
                      </div>

                      <div className="upgrade-stat-footer">
                        <span className="stat-val-text">{row.valueText}</span>
                        <button
                          type="button"
                          disabled={isMax || !canAfford}
                          className="upgrade-action-btn"
                          onClick={() => onUpgradeStat(row.key)}
                        >
                          {isMax ? '已满级' : `强化 (晶石 ${cost.crystals} + 金币 ${cost.gold})`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <h3 className="section-sub-heading">
                <Sparkles size={17} /> 攻击弹幕特效模组（切换立即可见不同枪械与子弹特效）
              </h3>

              <div className="effects-grid">
                {WEAPON_EFFECT_ORDER.map((effId) => {
                  const cfg = WEAPON_EFFECTS[effId];
                  const unlocked = upgrades.unlockedEffects.includes(effId);
                  const active = upgrades.activeEffectId === effId;
                  const canBuy =
                    saveData.crystals >= cfg.unlockCostCrystals &&
                    saveData.gold >= cfg.unlockCostGold;

                  return (
                    <div
                      key={effId}
                      className={`effect-card ${active ? 'effect-active' : ''}`}
                      style={{ borderColor: active ? cfg.color : undefined }}
                    >
                      <div className="effect-card-top">
                        <span className="effect-emoji" style={{ backgroundColor: `${cfg.color}25` }}>
                          {cfg.icon}
                        </span>
                        <div className="effect-titles">
                          <h4>{cfg.name}</h4>
                          <span style={{ color: cfg.color }}>{cfg.subtitle}</span>
                        </div>
                      </div>
                      <p className="effect-desc">{cfg.description}</p>
                      <div className="effect-meta-chips">
                        <span>弹道 ×{cfg.projectileCount}</span>
                        <span>伤害 ×{cfg.damageMultiplier}</span>
                        {cfg.aoeRadius > 0 && <span>爆破范围 {cfg.aoeRadius}</span>}
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked && !canBuy}
                        className={`effect-btn ${active ? 'is-equipped' : ''}`}
                        onClick={() => onUnlockOrEquipEffect(effId)}
                      >
                        {active ? (
                          <>
                            <Check size={14} /> 当前装配中
                          </>
                        ) : unlocked ? (
                          '切换使用该特效'
                        ) : (
                          `解锁 (晶石 ${cfg.unlockCostCrystals} + 金币 ${cfg.unlockCostGold})`
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'badges' && (
            <div className="inventory-grid">
              {saveData.inventory.map((item) => (
                <div key={item.id} className={`item-card rarity-${item.rarity}`}>
                  <div className="item-icon">{item.icon}</div>
                  <div className="item-info">
                    <div className="item-title-row">
                      <h4>{item.name}</h4>
                      <span className="rarity-tag">{item.rarity.toUpperCase()}</span>
                    </div>
                    <p>{item.description}</p>
                    <span className="unlocked-pill">
                      <Shield size={13} /> 已收藏荣誉道具
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'units' && (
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
          )}
        </div>
      </div>
    </div>
  );
};
