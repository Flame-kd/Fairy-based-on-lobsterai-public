import React from 'react';

import FairyEye, { type FairyEyeMood } from './FairyEye';
import './fairyEyeDock.css';

/**
 * Fairy 眼睛的停靠层
 *
 * 眼睛在两种视图下位置不同：
 * - 首页：大尺寸（240px），居中在输入框上方的内容空白区
 * - 对话：小尺寸（76px），停在输入框左侧的空白处，与输入框垂直居中
 *
 * 为什么不把眼睛分别写在两个视图分支里：
 * 那样切换时是两个不同节点，React 会卸载重建，任何过渡动画都无从谈起，
 * 只会看到「消失 + 出现」。做成同一个节点、只改定位和尺寸，
 * transition 才有连续的对象可以插值。
 *
 * 输入框宽度约束来自 COWORK_DETAIL_CONTENT_CLASS（max-w-[760px] 且居中），
 * 所以输入框两侧的空白宽度 = (容器宽 - 760) / 2。
 * 这里用 CSS calc + clamp 计算，窗口越宽眼睛离输入框越远，但不超过上限，
 * 避免超宽屏上眼睛飘到远处。
 */
interface FairyEyeDockProps {
  /** 是否已进入对话视图 */
  docked: boolean;
  /** 眼睛状态 */
  mood: FairyEyeMood;
}

const FairyEyeDock: React.FC<FairyEyeDockProps> = ({ docked, mood }) => {
  return (
    <div
      aria-hidden="true"
      data-fairy-eye-dock={docked ? 'docked' : 'hero'}
      className="pointer-events-none absolute inset-0 z-[5]"
    >
      <div className="fairy-eye-dock-anchor">
        {/* size 必须显式传：FairyEye 会把它写成内联 width/height，
            内联样式优先级高于 class，不传就会退回默认的 64px，
            导致首页大眼被压小。两态尺寸都交给这里的 size 控制，
            class 只负责过渡与滤镜。 */}
        <FairyEye
          mood={mood}
          size={docked ? 76 : 240}
          className="fairy-eye-dock"
        />
      </div>
    </div>
  );
};

export default FairyEyeDock;
