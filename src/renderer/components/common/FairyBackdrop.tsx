import React from 'react';

/**
 * Fairy 首页背景
 *
 * 在原本纯色的 `--lobster-background`（#060b16）之上铺一层径向渐变，
 * 以眼睛所在的中心为光源，向外由青蓝过渡到深蓝再收进底色，
 * 让首页不再是单调的纯黑。
 *
 * 为什么单独做一个组件、而不改主题的 background token：
 * - 主题的 background 是全局的（设置页、侧栏、弹窗都在用），
 *   改成渐变色会影响那些本该是纯色的地方
 * - 这里只用于首页空白态，会话开始后不渲染，避免干扰阅读
 *
 * 渐变焦点用百分比的 `at 50% 38%`，比正中心略高：
 * 首页大眼徽在输入框上方的空白区居中，视线中心偏上一点更贴合。
 */
interface FairyBackdropProps {
  /** 是否可见，通常传 !shouldPresentConversation */
  visible?: boolean;
}

const FairyBackdrop: React.FC<FairyBackdropProps> = ({ visible = true }) => {
  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      data-fairy-backdrop="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {/* 主光源：围绕眼睛的蓝色光晕，最亮的一层 */}
      <div className="fairy-backdrop-core" />

      {/* 次级扩散：更大范围的深蓝过渡，拉出层次 */}
      <div className="fairy-backdrop-halo" />

      {/* 缓慢漂移的辉光斑块，让背景不死板 */}
      <div className="fairy-backdrop-drift fairy-backdrop-drift-a" />
      <div className="fairy-backdrop-drift fairy-backdrop-drift-b" />

      {/* 极淡的横向扫描纹理，呼应 H.D.D 终端感 */}
      <div className="fairy-backdrop-scanlines" />

      {/* 四角压暗，把注意力收拢到中心 */}
      <div className="fairy-backdrop-vignette" />
    </div>
  );
};

export default FairyBackdrop;
