import {
  MouseSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import {
  MYSTERY_CARD_ID,
  TIMELINE_EMPTY_SLOT_ID,
} from '@/components/play/constants'
import { usePlayGameStoreApi } from '@/stores/play-game-store'
import type {
  DndContextProps,
  DragEndEvent,
  DragOverEvent,
  Modifier,
} from '@dnd-kit/core'

const DRAG_DISTANCE = { activationConstraint: { distance: 8 } }
const TOUCH_HOLD = { activationConstraint: { delay: 200, tolerance: 8 } }

/** Center the dragged card on the cursor. */
const snapCenterToCursor: Modifier = ({
  transform,
  activatorEvent,
  draggingNodeRect,
}) => {
  // A PointerEvent is a MouseEvent too.
  if (!draggingNodeRect || !(activatorEvent instanceof MouseEvent)) {
    return transform
  }
  const { left, top, width, height } = draggingNodeRect
  return {
    ...transform,
    x: transform.x + activatorEvent.clientX - (left + width / 2),
    y: transform.y + activatorEvent.clientY - (top + height / 2),
  }
}

const modifiers = [snapCenterToCursor]

/** Drag the mystery card into the timeline, or to another slot in it. */
export function useTimelineDnd(
  onPlace: (insertIndex: number) => Promise<void>,
): DndContextProps {
  const store = usePlayGameStoreApi()
  const sensors = useSensors(
    useSensor(PointerSensor, DRAG_DISTANCE),
    useSensor(MouseSensor, DRAG_DISTANCE),
    useSensor(TouchSensor, TOUCH_HOLD),
  )

  const getTargetIndex = ({ over }: DragOverEvent | DragEndEvent) => {
    if (!over) return -1
    if (over.id === TIMELINE_EMPTY_SLOT_ID) return 0
    return store.getState().dnd.items.indexOf(String(over.id))
  }

  return {
    sensors,
    modifiers,
    collisionDetection: closestCenter,

    onDragStart: ({ active }) => {
      store
        .getState()
        .updateDnd({ activeId: String(active.id), wasExternalDrag: false })
    },

    onDragOver: (event) => {
      const { dnd, updateDnd } = store.getState()
      const target = getTargetIndex(event)
      if (target === -1 || dnd.items.includes(MYSTERY_CARD_ID)) return
      updateDnd({
        items: dnd.items.toSpliced(target, 0, MYSTERY_CARD_ID),
        wasExternalDrag: true,
      })
    },

    onDragEnd: (event) => {
      const { dnd, action, updateDnd, resetDnd } = store.getState()
      const from = dnd.items.indexOf(MYSTERY_CARD_ID)
      const to = getTargetIndex(event)
      if (action.loading || from === -1 || to === -1) {
        resetDnd()
        return
      }

      updateDnd({
        items: arrayMove(dnd.items, from, to),
        activeId: null,
        wasExternalDrag: false,
      })
      if (from !== to || dnd.wasExternalDrag) void onPlace(to)
    },

    onDragCancel: () => store.getState().resetDnd(),
  }
}
