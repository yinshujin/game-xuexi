import React, { useRef, useState } from 'react';
import { BookOpen, Hand } from 'lucide-react';
import { NearbyTarget } from '../game/WorldScene';
import { soundManager } from '../services/audio';

interface VirtualControlsProps {
  nearbyTarget: NearbyTarget | null;
  activeMistakeCount: number;
  theme: 'playerA' | 'playerB';
  onMoveVector: (x: number, y: number) => void;
  onInteract: () => void;
  onQuickReview: () => void;
}

export const VirtualControls: React.FC<VirtualControlsProps> = ({
  nearbyTarget,
  activeMistakeCount,
  theme,
  onMoveVector,
  onInteract,
  onQuickReview
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const maxRadius = 42;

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
      {/* Left: Virtual Joystick */}
      <div
        ref={baseRef}
        className={`joystick-base ${theme === 'playerA' ? 'joy-boy' : 'joy-girl'}`}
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

      {/* Center hint pill on mobile/tablet */}
      <div className="controls-center-hint">
        {nearbyTarget ? (
          <span className="nearby-pill">📍 已靠近：{nearbyTarget.label}</span>
        ) : (
          <span className="idle-pill">拖动摇杆或方向键移动 · 靠近角色/宝箱答题</span>
        )}
      </div>

      {/* Right: Big Interact / Quiz Action Buttons */}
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
            <BookOpen size={18} />
            <span>错题试炼 ({activeMistakeCount})</span>
          </button>
        )}

        <button
          type="button"
          disabled={!nearbyTarget}
          className={`interact-big-btn ${
            nearbyTarget
              ? theme === 'playerA'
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
          <Hand size={24} />
          <span className="interact-main-text">
            {nearbyTarget ? nearbyTarget.actionText : '交互 / 答题'}
          </span>
        </button>
      </div>
    </div>
  );
};
