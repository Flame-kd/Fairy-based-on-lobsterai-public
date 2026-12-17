import React from 'react';
import { createPortal } from 'react-dom';
import { type ModelThinkingConfig, type ModelThinkingLevel } from '@shared/providers/modelThinking';

import FairyEye, { type FairyEyeMood } from './FairyEye';
import FairyThinkingMenu from './FairyThinkingMenu';
import './fairyEyeDock.css';

/**
 * Fairy 眼睛的停靠层
 *
 * 眼睛在两种视图下位置不同：
 * - 首页：大尺寸（240px），居中在输入框上方的内容空白区
 * - 对话：小尺寸（76px），停在左上角的空白处
 *
 * ── 为什么两态共用同一个节点 ──
 * 如果分别写在两个视图分支里，切换时 React 会卸载重建，
 * 任何过渡动画都无从谈起，只会看到「消失 + 出现」。
 * 做成同一个节点、只改定位和尺寸，transition 才有连续的对象可插值。
 *
 * ── 位置的三层叠加 ──
 * 最终位置 = 自适应基准（CSS 变量）+ 用户拖拽偏移（内联变量）
 *   1. 基准位置由 [data-fairy-view] 上的 --fairy-eye-x / -y 决定，
 *      同一组变量也决定背景光源的位置，所以光晕始终贴着眼睛。
 *   2. 拖拽产生的位移记在 --fairy-eye-drag-x / -y 里，叠加在基准之上。
 *      这样窗口缩放时基准仍会自适应，拖拽只是相对偏移。
 *
 * ── 拖拽实现要点 ──
 * 用原生 pointer 事件 + setPointerCapture，并监听 window 上的
 * pointermove / pointerup。为什么不只在元素上监听：
 * 快速拖动时指针很容易离开那个 76px 的小热区，
 * 只绑元素会导致拖到一半就断掉；指针捕获 + window 兜底才跟得住。
 *
 * 拖拽期间给 <html> 加一个类，全局禁掉文本选中：
 * 否则按住拖动会被浏览器当成选区操作，
 * 即使指针没碰到文字也会把旁边的文本一起选上。
 */
interface FairyEyeDockProps {
  /** 是否已进入对话视图 */
  docked: boolean;
  /** 眼睛状态 */
  mood: FairyEyeMood;
  /**
   * 拖拽偏移变化回调。
   *
   * 为什么需要往上报：
   * 背景层是眼睛的兄弟节点，读不到眼睛节点上的内联变量，
   * 所以拖拽位移必须由父级持有并写到共同祖先上，
   * 背景的光源才能跟着眼睛一起移动。
   */
  onDragChange?: (offset: { x: number; y: number }) => void;
  /**
   * 右键菜单的思考强度数据。当当前模型可调时传入，为 null 时不显示菜单。
   * 由 CoworkView 提供：它知道当前会话/首页用的是哪个模型和档位。
   */
  thinkingMenu?: {
    modelName: string;
    config: ModelThinkingConfig;
    selectedLevel?: ModelThinkingLevel;
    onSelect: (level: ModelThinkingLevel) => void;
  } | null;
}

/** 缩放/位移过渡总时长，与 fairyEyeDock.css 里的 620ms 保持一致 */
const DOCK_TRANSITION_MS = 620;

/** 拖拽边界：眼睛中心距视口边缘至少留这么多，避免拖到看不见的地方 */
const DRAG_EDGE_MARGIN = 28;

/** 拖拽期间加在 documentElement 上的类名，用于全局禁用选中 */
const DRAG_BODY_CLASS = 'fairy-eye-dragging';

const FairyEyeDock: React.FC<FairyEyeDockProps> = ({
  docked,
  mood,
  onDragChange,
  thinkingMenu,
}) => {
  // 拖拽偏移量，相对自适应基准位置的增量
  const [drag, setDrag] = React.useState({ x: 0, y: 0 });
  // 缩放动画是否已结束；只有结束才允许拖拽
  const [settled, setSettled] = React.useState(false);
  // 拖拽过程数据放 ref，避免每帧 setState 触发额外渲染
  const dragRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  // 用 ref 同步当前偏移，供 window 上的事件回调读取最新值
  const dragOffsetRef = React.useRef({ x: 0, y: 0 });
  // 右键思考强度菜单：记录打开位置（视口坐标），null 表示关闭
  const [thinkingMenuAnchor, setThinkingMenuAnchor] = React.useState<{ x: number; y: number } | null>(null);

  // 右键菜单关闭或数据消失时，把锚点清掉
  React.useEffect(() => {
    if (!thinkingMenu) setThinkingMenuAnchor(null);
  }, [thinkingMenu]);

  const handleContextMenu = React.useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (!thinkingMenu) return;
    event.preventDefault();
    event.stopPropagation();
    setThinkingMenuAnchor({ x: event.clientX, y: event.clientY });
  }, [thinkingMenu]);

  React.useEffect(() => {
    dragOffsetRef.current = drag;
  }, [drag]);

  // 把偏移同步给父级，背景光源据此跟随
  React.useEffect(() => {
    onDragChange?.(drag);
  }, [drag, onDragChange]);

  React.useEffect(() => {
    if (!docked) {
      // 回到首页：清掉拖拽偏移，让大眼回到基准的居中位置
      setDrag({ x: 0, y: 0 });
      setSettled(false);
      return;
    }
    // 进入对话：等缩放与位移动画结束后再开放拖拽
    const timer = window.setTimeout(() => setSettled(true), DOCK_TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [docked]);

  const canDrag = docked && settled;

  // 拖拽期间禁用全局选中与光标样式
  React.useEffect(() => {
    if (!dragRef.current) return;
    const root = document.documentElement;
    root.classList.add(DRAG_BODY_CLASS);
    return () => root.classList.remove(DRAG_BODY_CLASS);
  }, [drag]);

  const handlePointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!canDrag) return;
      if (event.button !== 0) return;

      // 阻止默认行为：避免浏览器把它当成文本选区的起点
      event.preventDefault();

      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: dragOffsetRef.current.x,
        originY: dragOffsetRef.current.y,
      };

      // 全局禁用选中，双保险
      document.documentElement.classList.add(DRAG_BODY_CLASS);
    },
    [canDrag]
  );

  // window 级监听：指针离开热区后仍能继续拖动
  React.useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const state = dragRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      event.preventDefault();

      const nextX = state.originX + (event.clientX - state.startX);
      const nextY = state.originY + (event.clientY - state.startY);

      const limitX = window.innerWidth / 2 - DRAG_EDGE_MARGIN;
      const limitY = window.innerHeight / 2 - DRAG_EDGE_MARGIN;

      setDrag({
        x: Math.max(-limitX, Math.min(limitX, nextX)),
        y: Math.max(-limitY, Math.min(limitY, nextY)),
      });
    };

    const onUp = (event: PointerEvent) => {
      const state = dragRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      dragRef.current = null;
      document.documentElement.classList.remove(DRAG_BODY_CLASS);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.documentElement.classList.remove(DRAG_BODY_CLASS);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-fairy-eye-dock={docked ? 'docked' : 'hero'}
      /* z-index 必须高于对话内容层（content 那一层是 z-10）：
         否则眼睛虽然在视觉上浮着，命中测试却会被上面的内容层吃掉，
         鼠标永远碰不到眼睛，也就不会有抓手光标、更谈不上拖拽。
         眼睛本身是 pointer-events: none，只在可拖拽时才局部放开，
         所以提到最上层不会挡住下面任何交互。 */
      className="pointer-events-none absolute inset-0 z-[40]"
    >
      <div
        className="fairy-eye-dock-anchor"
        data-draggable={canDrag ? 'true' : undefined}
        /* 这里不再写 --fairy-eye-drag-*：
           拖拽偏移已由父级（CoworkView 根节点）统一持有并写入，
           锚点作为子节点直接继承，和背景读到的是同一个值。
           如果在本地再写一份，父级那份反而是多余的，
           两边也容易再次不同步。 */
        onPointerDown={handlePointerDown}
        onContextMenu={handleContextMenu}
      >
        {/* 固定按最大尺寸 240 渲染，靠外层 transform: scale() 缩到停靠尺寸。
            为什么不用 size 属性在两态间切换：
            size 会写成内联 width/height，内联样式没有 transition，
            切换时是一帧内的硬跳变。而 transform 可以平滑插值。 */}
        <FairyEye mood={mood} size={240} className="fairy-eye-dock" />
      </div>
      {thinkingMenu && thinkingMenuAnchor && createPortal(
        <FairyThinkingMenu
          modelName={thinkingMenu.modelName}
          config={thinkingMenu.config}
          selectedLevel={thinkingMenu.selectedLevel}
          anchor={thinkingMenuAnchor}
          onSelect={(level) => {
            thinkingMenu.onSelect(level);
            setThinkingMenuAnchor(null);
          }}
          onClose={() => setThinkingMenuAnchor(null)}
        />,
        document.body,
      )}
    </div>
  );
};

export default FairyEyeDock;
