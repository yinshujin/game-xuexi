import React, { useMemo } from 'react';
import { GirlWardrobeState } from '../types/game';
import { buildGirlCharacterSvg, DollPose } from '../game/girlDollSvg';

interface GirlDollPreviewProps {
  wardrobe: GirlWardrobeState;
  pose?: DollPose;
  className?: string;
  size?: number;
}

export const GirlDollPreview: React.FC<GirlDollPreviewProps> = ({
  wardrobe,
  pose = 'idle',
  className = '',
  size = 260
}) => {
  const svgMarkup = useMemo(
    () => buildGirlCharacterSvg(wardrobe, pose, size, Math.round(size * 1.22)),
    [wardrobe, pose, size]
  );

  return (
    <div
      className={`girl-doll-svg-wrap ${className}`}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
};
