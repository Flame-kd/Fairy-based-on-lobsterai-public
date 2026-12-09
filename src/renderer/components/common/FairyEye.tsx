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

export type FairyEyeMood =
  | 'idle'
  | 'thinking'
  | 'working'
  | 'done'
  | 'working_mode'
  | 'relaxed_mode';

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

/**
 * `working_mode` —— 工作态的标准外观。
 *
 * 定义为「AI 正在干活时眼睛应该呈现的样子」，与 `working` 的区别：
 * - `working` 是瞬时的忙碌脉冲（扫描线 + 加速旋转），用完即走
 * - `working_mode` 是长时间作业时的稳态：呼吸、光晕、波纹、角标旋转全部照常，
 *   不叠加扫描线，避免长时间闪烁造成视觉疲劳
 *
 * `relaxed_mode` —— 松弛态。
 *
 * 在 `working_mode` 基础上做减法：
 * - 去掉外圈波纹扩散（`.fz3-eye-ring` 不渲染）
 * - 去掉上眼皮遮片（SVG 内 `#fz3-lid-cover` 隐藏），眼神更敞亮
 */
const isWorkingMode = (mood: FairyEyeMood) => mood === 'working_mode';
const isRelaxedMode = (mood: FairyEyeMood) => mood === 'relaxed_mode';

const FairyEye: React.FC<FairyEyeProps> = ({
  mood = 'idle',
  size = 64,
  withHalo = true,
  className,
  style,
}) => {
  const relaxed = isRelaxedMode(mood);

  return (
    <div
      className={['fz3-eye', className].filter(Boolean).join(' ')}
      data-mood={mood}
      data-working-mode={isWorkingMode(mood) ? 'true' : undefined}
      data-relaxed-mode={relaxed ? 'true' : undefined}
      style={{ width: size, height: size, ...style }}
      aria-hidden="true"
    >
      {withHalo && <span className="fz3-eye-halo" />}
      {/* 松弛态不显示扩散波纹 */}
      {withHalo && !relaxed && <span className="fz3-eye-ring" />}
      <span
        className="fz3-eye-svg"
        // SVG 是静态可信内容（本地打包资源），不是用户输入
        dangerouslySetInnerHTML={{ __html: FAIRY_EYE_SVG }}
      />
      {mood === 'working' && <span className="fz3-eye-scan" />}
      {mood === 'done' && <span className="fz3-eye-flash" />}
    </div>
  );
};

export default FairyEye;
