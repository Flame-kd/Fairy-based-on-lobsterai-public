import React, { useCallback, useEffect, useRef, useState } from 'react';

import {
  DESKTOP_COMPANION_ORB_TEAR_MS,
  DesktopCompanionDragPhase,
  DesktopCompanionFileDragPhase,
  DesktopCompanionOrbTransition,
  DesktopCompanionSize,
  DesktopCompanionStageCommandType,
  DesktopCompanionStageKind,
  type DesktopCompanionState,
  DesktopCompanionTiming,
} from '../../../shared/desktopCompanion/constants';
import {
  PetAction,
  PetDragDirection,
  PetHoverBeat,
  resolvePetAction,
} from '../../../shared/desktopCompanion/petAtlas';
import { CompanionSkinKind, getCompanionSkin } from '../../../shared/desktopCompanion/skins';
import { i18nService } from '../../services/i18n';
import { CoworkSessionStatusValue } from '../../types/cowork';
import { fileKindsFromDataTransfer, filesToAttachments, hasFiles } from './companionTasks';
import CompanionCharacter from './mascot/CompanionCharacter';
import { CompanionMood, companionMood, companionMoodLabelKey } from './mascot/companionMood';
import { usePetAtlas } from './mascot/PetAtlasPlayer';
import { useCompanionSession } from './useCompanionSession';

const CHARACTER_SIZE = 128;
/** Movement under this tolerance still counts as a click, not a drag. */
const DRAG_THRESHOLD = 8;
const DRAG_RUN_THRESHOLD_PX = 2;
const DRAG_SETTLE_MS = 110;
const DRAG_MAX_TILT_DEG = 10;
const LAND_DURATION_MS = 380;

export default function CompanionOrb({ state }: { state: DesktopCompanionState }) {
  const api = window.electron.desktopCompanion;
  const pointer = useRef<{
    x: number;
    y: number;
    lastX: number;
    dragging: boolean;
    /** Whether the panel/result surface was already showing when the press began. */
    pressedWhileOpen: boolean;
  } | null>(null);
  const dragDepth = useRef(0);
  const dropTimer = useRef<ReturnType<typeof setTimeout>>();
  const landTimer = useRef<ReturnType<typeof setTimeout>>();
  const dragSettleTimer = useRef<ReturnType<typeof setTimeout>>();

  const [dropHover, setDropHover] = useState(false);
  const [moving, setMoving] = useState(false);
  const [dragDirection, setDragDirection] = useState<PetDragDirection>(PetDragDirection.None);
  const [dragTiltDeg, setDragTiltDeg] = useState(0);
  const [landing, setLanding] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [hoverBeat, setHoverBeat] = useState<PetHoverBeat>(PetHoverBeat.Waving);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  /** Which tear transition the orb is currently playing, if any. */
  const [orbTransition, setOrbTransition] = useState<DesktopCompanionOrbTransition | null>(null);

  const expanded = state.panelVisible || state.result.visible;
  const { session, pending } = useCompanionSession(state.sessionId, state.panelVisible);
  const status = session?.status ?? null;
  const taskRecord = state.result.recentTasks.find(task => task.sessionId === state.sessionId);
  const unseenResult = !!taskRecord && status === CoworkSessionStatusValue.Completed
    && (session?.updatedAt ?? 0) > taskRecord.viewedAt;

  const mood = companionMood({
    status,
    waiting: pending,
    unseenResult,
    snoozed: !!state.snooze,
    dropHover,
    dropStage: state.stage.kind === DesktopCompanionStageKind.Drop,
  });

  const skin = getCompanionSkin(state.preferences.skin);
  const skinKind = skin.kind;
  const atlas = usePetAtlas(
    skinKind === CompanionSkinKind.Image ? skin.petManifest : undefined,
    skinKind === CompanionSkinKind.Image ? skin.asset ?? undefined : undefined,
  );

  const action = resolvePetAction({
    skinKind,
    hasAtlas: !!atlas,
    mood,
    dragDirection,
    landing,
    hovering,
    reducedMotion,
    hoverBeat,
  });

  const label = i18nService.t(state.result.visible ? 'desktopCompanionCloseResults'
    : state.panelVisible ? 'desktopCompanionClosePanel' : companionMoodLabelKey(mood));
  const canDrop = state.preferences.enabled && !state.snooze;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // The orb window is created on demand: a freshly mounted page plays its
  // tear-in immediately, and the main process announces later show/hide
  // transitions for a window it reuses. Removing the attribute for a frame and
  // putting it back restarts the CSS keyframes even for a repeated transition.
  useEffect(() => {
    let clearTimer: ReturnType<typeof setTimeout> | undefined;
    let restartFrame: number | undefined;
    const cancelRestart = () => {
      if (restartFrame !== undefined) cancelAnimationFrame(restartFrame);
      restartFrame = undefined;
    };
    const play = (transition: DesktopCompanionOrbTransition) => {
      clearTimeout(clearTimer);
      cancelRestart();
      setOrbTransition(null);
      restartFrame = requestAnimationFrame(() => {
        restartFrame = undefined;
        setOrbTransition(transition);
        // tear-out ends with the window being destroyed, so the torn state
        // stays until then: clearing it would flash the intact picture for a
        // frame right before the orb disappears.
        if (transition === DesktopCompanionOrbTransition.TearIn) {
          clearTimer = setTimeout(() => setOrbTransition(null), DESKTOP_COMPANION_ORB_TEAR_MS);
        }
      });
    };
    play(DesktopCompanionOrbTransition.TearIn);
    const unsubscribe = window.electron.desktopCompanion.onOrbTransition(play);
    return () => {
      clearTimeout(clearTimer);
      cancelRestart();
      unsubscribe();
    };
  }, []);


  useEffect(() => {
    if (!canDrop) {
      clearTimeout(dropTimer.current);
      dragDepth.current = 0;
      setDropHover(false);
    }
    return () => clearTimeout(dropTimer.current);
  }, [canDrop]);

  useEffect(() => () => {
    clearTimeout(landTimer.current);
    clearTimeout(dragSettleTimer.current);
  }, []);

  // Reset hover beat choreography whenever the pointer leaves the orb.
  const isHoverEngaged = hovering;
  useEffect(() => {
    if (!isHoverEngaged) {
      setHoverBeat(PetHoverBeat.Waving);
    }
  }, [isHoverEngaged]);

  // Alternate cleanly between friendly waving and joyful jumping while hovered.
  const handleActionCycleComplete = useCallback((completed: PetAction) => {
    if (!isHoverEngaged) return;
    if (completed === PetAction.Waving) {
      setHoverBeat(PetHoverBeat.Jumping);
    } else if (completed === PetAction.Jumping) {
      setHoverBeat(PetHoverBeat.Waving);
    }
  }, [isHoverEngaged]);

  // News brings compact task bubbles back without expanding them or taking focus.
  const taskNews = state.sessionId && (mood === CompanionMood.Done || mood === CompanionMood.Attention || mood === CompanionMood.Error)
    ? `${state.sessionId}:${mood}`
    : '';
  useEffect(() => { if (taskNews) api.taskUpdated(); }, [api, taskNews]);

  const toggle = async (fromPointer = false, pressedWhileOpen?: boolean) => {
    try {
      await api.toggleOrb(fromPointer, pressedWhileOpen);
    } catch (error) { console.warn('[DesktopCompanion] Failed to toggle task entry', error); }
  };

  const triggerLandBounce = () => {
    if (skinKind !== CompanionSkinKind.Image || reducedMotion) return;
    clearTimeout(landTimer.current);
    setLanding(true);
    landTimer.current = setTimeout(() => setLanding(false), LAND_DURATION_MS);
  };

  const finishDrag = (event: React.PointerEvent<HTMLElement>, canceled = false) => {
    const start = pointer.current;
    pointer.current = null;
    clearTimeout(dragSettleTimer.current);
    setDragDirection(PetDragDirection.None);
    setDragTiltDeg(0);
    setMoving(false);
    if (!start) return;
    api.drag(start.dragging ? DesktopCompanionDragPhase.End : DesktopCompanionDragPhase.Cancel);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (start.dragging) {
      setHovering(false);
      triggerLandBounce();
    } else if (!canceled) {
      void toggle(true, start.pressedWhileOpen);
    }
  };

  const leaveFileDrag = () => {
    clearTimeout(dropTimer.current);
    dragDepth.current = 0;
    setDropHover(false);
  };

  return (
    <div
      className="orb-surface"
      data-moving={moving}
      data-orb-transition={orbTransition ?? undefined}
      onDragEnter={event => {
        if (!canDrop || !hasFiles(event.dataTransfer)) return;
        event.preventDefault();
        dragDepth.current += 1;
        if (dragDepth.current === 1) {
          setDropHover(true);
          const kinds = fileKindsFromDataTransfer(event.dataTransfer);
          dropTimer.current = setTimeout(() => {
            api.orbFileDrag(DesktopCompanionFileDragPhase.Enter, kinds);
          }, DesktopCompanionTiming.DropExpandDelayMs);
        }
      }}
      onDragOver={event => {
        if (!canDrop || !hasFiles(event.dataTransfer)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }}
      onDragLeave={() => {
        if (!canDrop) return;
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) {
          leaveFileDrag();
          api.orbFileDrag(DesktopCompanionFileDragPhase.Leave, []);
        }
      }}
      onDrop={event => {
        if (!canDrop || !hasFiles(event.dataTransfer)) return;
        event.preventDefault();
        leaveFileDrag();
        api.orbFileDrag(DesktopCompanionFileDragPhase.Drop, []);
        const files = Array.from(event.dataTransfer.files);
        if (!files.length) return;
        // Dropping on the character itself means "ask about these".
        void filesToAttachments(files).then(attachments => {
          if (attachments.length) void api.stageCommand({ type: DesktopCompanionStageCommandType.DropAsk, attachments });
        });
      }}
      // Presses and drags belong to the whole orb window: every pixel of it should toggle
      // or move the orb, not just the character's own bounding box.
      onPointerDown={event => {
        if (event.button !== 0) return;
        clearTimeout(landTimer.current);
        setLanding(false);
        pointer.current = {
          x: event.screenX,
          y: event.screenY,
          lastX: event.screenX,
          dragging: false,
          pressedWhileOpen: expanded,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
        api.drag(DesktopCompanionDragPhase.Start, { x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight });
      }}
      onPointerMove={event => {
        const start = pointer.current;
        if (!start) return;
        // The release never reached this window; stop instead of following a free pointer.
        // Only a drag being followed is cancelled here: a stray move must not swallow a click.
        if ((event.buttons & 1) === 0) {
          if (start.dragging) finishDrag(event, true);
          return;
        }
        if (!start.dragging && Math.hypot(event.screenX - start.x, event.screenY - start.y) > DRAG_THRESHOLD) {
          start.dragging = true;
          start.lastX = event.screenX;
          setMoving(true);
          setDragDirection(PetDragDirection.Hold);
        }
        if (start.dragging) {
          const dx = event.screenX - start.lastX;
          start.lastX = event.screenX;
          if (skinKind === CompanionSkinKind.Image && !reducedMotion) {
            if (Math.abs(dx) >= DRAG_RUN_THRESHOLD_PX) {
              setDragDirection(dx > 0 ? PetDragDirection.Right : PetDragDirection.Left);
            }
            const targetTilt = Math.max(-DRAG_MAX_TILT_DEG, Math.min(DRAG_MAX_TILT_DEG, dx * 0.6));
            setDragTiltDeg(current => Math.round((current * 0.65 + targetTilt * 0.35) * 10) / 10);
            clearTimeout(dragSettleTimer.current);
            dragSettleTimer.current = setTimeout(() => {
              setDragDirection(PetDragDirection.Hold);
              setDragTiltDeg(0);
            }, DRAG_SETTLE_MS);
          }
          api.drag(DesktopCompanionDragPhase.Move);
        }
      }}
      onPointerUp={event => finishDrag(event)}
      onPointerCancel={event => finishDrag(event, true)}
      onLostPointerCapture={event => finishDrag(event, true)}
      onContextMenu={event => { event.preventDefault(); void api.showContextMenu(); }}
    >
      <button
        type="button"
        className="orb-button"
        data-kind={skinKind}
        data-moving={moving}
        data-drop-hover={dropHover}
        style={skinKind === CompanionSkinKind.Brand ? { width: DesktopCompanionSize.BrandMark + 8, height: DesktopCompanionSize.BrandMark + 8 } : undefined}
        aria-expanded={expanded}
        aria-label={label}
        // The hover launcher is gone; a tooltip is only useful once the panel is open.
        title={expanded ? label : undefined}
        // A held button is a drag passing over, not a visit.
        onPointerEnter={event => {
          if (event.buttons !== 0) return;
          setHovering(true);
        }}
        onPointerLeave={() => {
          setHovering(false);
        }}
        // Keyboard activation only: pointer presses are handled by the orb surface.
        onClick={event => { if (event.detail === 0) void toggle(); }}
      >
        <CompanionCharacter
          skin={state.preferences.skin}
          mood={mood}
          size={skinKind === CompanionSkinKind.Brand ? DesktopCompanionSize.BrandMark : CHARACTER_SIZE}
          atlas={atlas}
          action={action}
          landing={landing}
          dragTiltDeg={moving && skinKind === CompanionSkinKind.Image ? dragTiltDeg : 0}
          onActionCycleComplete={handleActionCycleComplete}
        />
        {orbTransition && (
          <>
            {/* Tear layers: even/odd narrow bands of the same character offset in
                opposite directions (same idea as the home Fairy eye's state
                switch). Decorative copies, so they stay out of the hit-testing
                and accessibility trees. */}
            <span className="orb-tear orb-tear-a" aria-hidden="true">
              <CompanionCharacter
                skin={state.preferences.skin}
                mood={mood}
                size={skinKind === CompanionSkinKind.Brand ? DesktopCompanionSize.BrandMark : CHARACTER_SIZE}
                atlas={atlas}
                action={action}
                landing={landing}
                dragTiltDeg={0}
                showBadge={false}
              />
            </span>
            <span className="orb-tear orb-tear-b" aria-hidden="true">
              <CompanionCharacter
                skin={state.preferences.skin}
                mood={mood}
                size={skinKind === CompanionSkinKind.Brand ? DesktopCompanionSize.BrandMark : CHARACTER_SIZE}
                atlas={atlas}
                action={action}
                landing={landing}
                dragTiltDeg={0}
                showBadge={false}
              />
            </span>
          </>
        )}
      </button>
    </div>
  );
}
