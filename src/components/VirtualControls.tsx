import React, { useRef, useState } from 'react';
import { BookOpen, Crosshair, Hand, Sparkles } from 'lucide-react';
import { NearbyTarget } from '../game/WorldScene';
import { soundManager } from '../services/audio';

interface VirtualControlsProps {
  nearbyTarget: NearbyTarget | null;
  activeMistakeCount: number;
  theme: 'playerA' | 'playerB';
  onMoveVector: (x: number, y: number) => void;
  onInteract: () => void;
  onFiringChange: (held: boolean) => void;
  onQuickReview: () => void;
  onOpenProgression: () => void;
}

export const VirtualControls: React.FC<VirtualControlsProps> = ({
  nearbyTarget,
  activeMistakeCount,
  theme,
  onMoveVector,
  onInteract,
  onFiringChange,
  onQuickReview,
  onOpenProgression
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const maxRadius = 42;
  const isBoy = theme === 'playerA';

  const updateStick = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });
    onMoveVector(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMoveVector(0, 0);
  };

  return (
    <div className="touch-controls-layer">
      {/* Left: Virtual Joystick (shown on touchscreens/small screens, hidden on fine desktop pointer) */}
      <div
        ref={baseRef}
        className={`joystick-base touch-only-joystick ${isBoy ? 'joy-boy' : 'joy-girl'}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            resetStick();
          }
        }}
        onPointerCancel={() => resetStick()}
      >
        <div className="joystick-crosshair" />
        <div
          className="joystick-knob"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`
          }}
        />
      </div>

      {/* Top center floating hint pill */}
      <div className="controls-center-hint">
        {nearbyTarget ? (
          <button
            type="button"
            className={`nearby-pill ${isBoy ? 'pill-boy' : 'pill-girl'}`}
            onClick={onInteract}
          >
            📍 {nearbyTarget.label} · 点击或按空格「{nearbyTarget.actionText}」
          </button>
        ) : (
          <span className="idle-pill">
            {isBoy
              ? 'WASD/摇杆移动 · J或左键射击恐龙 · 靠近NPC学习升级武器'
              : 'WASD/摇杆探索广场 · 靠近导师/宝箱答题解锁新装扮'}
          </span>
        )}
      </div>

      {/* Right: Action Buttons */}
      <div className="action-buttons-group">
        {activeMistakeCount > 0 && (
          <button
            type="button"
            className="quick-review-btn"
            onClick={() => {
              soundManager.playClick();
              onQuickReview();
            }}
          >
            <BookOpen size={16} />
            <span>错题试炼 ({activeMistakeCount})</span>
          </button>
        )}

        <div className="action-pair-row">
          {!isBoy && (
            <button
              type="button"
              className="wardrobe-shortcut-btn"
              onClick={() => {
                soundManager.playClick();
                onOpenProgression();
              }}
            >
              <Sparkles size={20} />
              <span>换装衣橱</span>
            </button>
          )}

          <button
            type="button"
            disabled={!nearbyTarget}
            className={`interact-big-btn ${
              nearbyTarget
                ? isBoy
                  ? 'interact-ready-boy'
                  : 'interact-ready-girl'
                : 'interact-disabled'
            }`}
            onClick={() => {
              if (nearbyTarget) {
                onInteract();
              }
            }}
          >
            <Hand size={22} />
            <span className="interact-main-text">
              {nearbyTarget ? nearbyTarget.actionText : '对话 / 互动'}
            </span>
          </button>

          {isBoy && (
            <button
              type="button"
              className="shoot-big-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                onFiringChange(true);
              }}
              onPointerUp={() => onFiringChange(false)}
              onPointerLeave={() => onFiringChange(false)}
              onPointerCancel={() => onFiringChange(false)}
            >
              <Crosshair size={24} />
              <span>射击 (J)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
