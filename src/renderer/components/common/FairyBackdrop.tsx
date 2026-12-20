import React from 'react';

import backdropVideoUrl from '../../assets/fairy-backdrop/home-backdrop.mp4';

/**
 * Fairy 背景
 *
 * 在原本纯色的 `--lobster-background`（#060b16）之上铺一层径向渐变，
 * 以眼睛所在位置为光源，向外由青蓝过渡到深蓝再收进底色。
 *
 * 两种形态共用同一套渐变与动画，只改光源焦点与强度：
 *   hero   —— 首页：眼睛 240px 居中偏上，光源大而亮，铺满视野
 *   docked —— 会话：眼睛缩到左上角 76px，光源随之缩小并移向左上，
 *              强度减弱，避免整片对话区被照亮影响阅读
 *
 * 为什么要跟随眼睛：
 * 光源和眼睛如果不在同一位置，看起来就是两个不相干的东西；
 * 光源跟着眼睛移动，才像是「眼睛在发光照亮周围」。
 * 焦点位置与 fairyEyeDock.css 里的定位规则保持一致。
 */
interface FairyBackdropProps {
  /** 是否显示 */
  visible?: boolean;
  /** 形态：首页大眼 / 会话小眼。默认 hero */
  variant?: 'hero' | 'docked';
}

const FairyBackdrop: React.FC<FairyBackdropProps> = ({ visible = true, variant = 'hero' }) => {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  // 减少动态效果时把视频定住：和 CSS 里停掉 @keyframes 的约定保持一致。
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      if (query.matches) {
        video.pause();
      } else {
        void video.play().catch(() => {
          // 自动播放被拦截时保持静帧，不影响其余背景层
        });
      }
    };
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      data-fairy-backdrop="true"
      data-fairy-backdrop-variant={variant}
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {/* 底层材质：模糊处理的循环视频，光晕/扫描线等都叠在它上面 */}
      <video
        ref={videoRef}
        className="fairy-backdrop-video"
        src={backdropVideoUrl}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
      />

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
