/**
 * Fairy Ⅲ 眼睛徽标
 *
 * 视觉与动画取材自 dsh-fairy-zzz（MIT），SVG 本体注意 Apache-2.0 署名，
 * 见 E:\Fairy\dsh-fairy-zzz-main\NOTICE-fairy-dsh.md。
 *
 * 这个组件是自包含的：只依赖 CSS 变量，不读取任何宿主 DOM 结构，
 * 因此在 LobsterAI 里可以固定定位到任意位置。
 */
import React from 'react';

import { FAIRY_EYE_SVG } from './fairyEyeSvg';

export type FairyEyeMood = 'idle' | 'thinking' | 'working' | 'done';

interface FairyEyeProps {
  /** 情绪状态，驱动不同的动画组合 */
  mood?: FairyEyeMood;
  /** 眼睛直径，单位 px */
  size?: number;
  /** 是否显示外圈光环与波纹 */
  withHalo?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const FairyEye: React.FC<FairyEyeProps> = ({
  mood = 'idle',
  size = 64,
  withHalo = true,
  className,
  style,
}) => (
  <div
    className={['fz3-eye', className].filter(Boolean).join(' ')}
    data-mood={mood}
    style={{ width: size, height: size, ...style }}
    aria-hidden="true"
  >
    {withHalo && <span className="fz3-eye-halo" />}
    {withHalo && <span className="fz3-eye-ring" />}
    <span
      className="fz3-eye-svg"
      // SVG 是静态可信内容（本地打包资源），不是用户输入
      dangerouslySetInnerHTML={{ __html: FAIRY_EYE_SVG }}
    />
    {mood === 'working' && <span className="fz3-eye-scan" />}
    {mood === 'done' && <span className="fz3-eye-flash" />}
  </div>
);

export default FairyEye;
