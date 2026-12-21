/**
 * Fairy Ⅲ 眼睛徽标
 *
 * 视觉与动画取材自 dsh-fairy-zzz（MIT），SVG 本体注意 Apache-2.0 署名，
 * 见 E:\Fairy\dsh-fairy-zzz-main\NOTICE-fairy-dsh.md。
 *
 * 这个组件是自包含的：只依赖 CSS 变量，不读取任何宿主 DOM 结构，
 * 因此在 LobsterAI 里可以固定定位到任意位置。
 */
import './fairyEye.css';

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
  /** 状态切换时是否播放横向碎裂过渡，默认开启 */
  glitchOnMoodChange?: boolean;
  /** 是否叠加常态周期性细撕裂，默认关闭（效果还需打磨） */
  tearEnabled?: boolean;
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
 *
 * ── 状态切换的横向碎裂过渡 ──
 *
 * `mood` 变化时不直接切样式，而是先播一段 160ms 的横向错位：
 * 旧状态压在底层，新状态叠在上层，两层各自被 clip-path 切成若干
 * 高度不等的横条并朝相反方向错开，中途再抖一次，最后归位。
 * 视觉上是「旧画面被撕碎、新画面重新对齐」，而不是硬切。
 *
 * 实现要点：
 * - `displayMood` 在过渡期间仍然指向旧状态，过渡结束才追上新状态，
 *   所以底层始终是真正的旧画面
 * - 过渡期间冻结呼吸/旋转（CSS 侧处理），干扰感更明确
 * - `prefers-reduced-motion` 下跳过过渡，直接切换
 */
const isWorkingMode = (mood: FairyEyeMood) => mood === 'working_mode';
const isRelaxedMode = (mood: FairyEyeMood) => mood === 'relaxed_mode';

/** 过渡总时长，与 CSS 里 fz3-glitch-* 的 animation-duration 保持一致 */
const GLITCH_DURATION_MS = 160;

const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/** 仅对 <defs> 内的渐变/裁切 ID 加实例前缀，避免多实例同屏渲染时发生 ID 冲突 */
const SVG_DEFS_IDS = [
  'outer-gradient',
  'sclera-halo-gradient',
  'outer-halo-gradient',
  'highlight-halo-gradient',
  'fz3-lid-cover-clip',
] as const;

const scopeSvgDefsIds = (svg: string, prefix: string): string => {
  let scoped = svg;
  for (const id of SVG_DEFS_IDS) {
    const nextId = `${prefix}-${id}`;
    scoped = scoped
      .split(`id="${id}"`)
      .join(`id="${nextId}"`)
      .split(`url(#${id})`)
      .join(`url(#${nextId})`);
  }
  return scoped;
};

const FairyEye: React.FC<FairyEyeProps> = ({
  mood = 'idle',
  size = 64,
  withHalo = true,
  glitchOnMoodChange = true,
  tearEnabled = true,
  className,
  style,
}) => {
  const rawId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const eyeSvg = React.useMemo(
    () => scopeSvgDefsIds(FAIRY_EYE_SVG, `fz3-${rawId}`),
    [rawId],
  );
  // 底层实际渲染的状态：过渡期间停留在旧值，让旧画面留在底层
  const [displayMood, setDisplayMood] = React.useState<FairyEyeMood>(mood);
  // 是否正在播放碎裂过渡
  const [glitching, setGlitching] = React.useState(false);
  // 本次过渡要呈现的新状态，供上层叠层使用
  const [incomingMood, setIncomingMood] = React.useState<FairyEyeMood | null>(null);

  React.useEffect(() => {
    if (mood === displayMood) return;

    if (!glitchOnMoodChange || prefersReducedMotion()) {
      setDisplayMood(mood);
      setGlitching(false);
      setIncomingMood(null);
      return;
    }

    // 开始过渡：新状态挂到叠层，底层继续显示旧状态
    setIncomingMood(mood);
    setGlitching(true);

    const timer = window.setTimeout(() => {
      // 过渡结束：底层追上新状态，撤掉叠层
      setDisplayMood(mood);
      setGlitching(false);
      setIncomingMood(null);
    }, GLITCH_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [mood, displayMood, glitchOnMoodChange]);

  const relaxed = isRelaxedMode(displayMood);
  // 叠层用新状态的外观；不在过渡中时为 null
  const overlayMood = glitching ? incomingMood : null;
  const overlayRelaxed = overlayMood ? isRelaxedMode(overlayMood) : false;

  return (
    <div
      className={['fz3-eye', className].filter(Boolean).join(' ')}
      data-mood={displayMood}
      data-working-mode={isWorkingMode(displayMood) ? 'true' : undefined}
      data-relaxed-mode={relaxed ? 'true' : undefined}
      data-glitching={glitching ? 'true' : undefined}
      data-incoming-mood={overlayMood ?? undefined}
      style={{ width: size, height: size, ...style }}
      aria-hidden="true"
    >
      {withHalo && <span className="fz3-eye-halo" />}
      {/* 松弛态不显示扩散波纹 */}
      {withHalo && !relaxed && <span className="fz3-eye-ring" />}
      <span
        className="fz3-eye-svg"
        // SVG 是静态可信内容（本地打包资源），不是用户输入
        dangerouslySetInnerHTML={{ __html: eyeSvg }}
      />
      {displayMood === 'working' && <span className="fz3-eye-scan" />}
      {displayMood === 'done' && <span className="fz3-eye-flash" />}

      {/* 常态周期性撕裂（默认关闭，效果待打磨）。
          主画面完全不动，A 层只显示偶数位横带、B 层只显示奇数位横带，
          两层反向位移，于是相邻横带各自错开。
          注意：CSS 里没有对应规则时这两层会以完整眼睛显示，
          改这里必须同步改 fairyEye.css。 */}
      {tearEnabled && (
        <>
          <span
            className={[
              'fz3-eye-svg',
              'fz3-eye-svg--tear',
              'fz3-eye-svg--tear-a',
              relaxed ? 'fz3-eye-svg--tear-relaxed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            dangerouslySetInnerHTML={{ __html: eyeSvg }}
          />
          <span
            className={[
              'fz3-eye-svg',
              'fz3-eye-svg--tear',
              'fz3-eye-svg--tear-b',
              relaxed ? 'fz3-eye-svg--tear-relaxed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            dangerouslySetInnerHTML={{ __html: eyeSvg }}
          />
        </>
      )}

      {/* 切换碎裂：叠一层新状态的画面，被 CSS 切成多条错位横带。
          叠层自己带 data-incoming-mood，CSS 用
          .fz3-eye-svg--incoming[data-relaxed-mode='true'] 这类后代选择器
          驱动它的图层样式，这样新状态的外观在叠层里也成立。 */}
      {overlayMood && (
        <span
          className="fz3-eye-svg fz3-eye-svg--incoming"
          data-incoming-mood={overlayMood}
          data-relaxed-mode={overlayRelaxed ? 'true' : undefined}
          dangerouslySetInnerHTML={{ __html: eyeSvg }}
        />
      )}
    </div>
  );
};

export default FairyEye;
