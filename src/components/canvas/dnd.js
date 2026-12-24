// dnd-kit setup for the canvas boards: which gestures start a drag, how a
// dragged card picks the card it is over, how the keyboard steps through
// positions, and what screen readers hear.

import { KeyboardCode, KeyboardSensor, MouseSensor } from "@dnd-kit/core";

export const INTERACTIVE = "a, button, [data-no-drag]";

// Dropping past the last card sends the dragged card to the end.
export const END_ID = "__end";

// Mouse (and pen) only. Touch never starts a drag, so a swipe still scrolls
// the page and a tap still selects. Links, buttons, pins and resize handles
// inside a card keep their own clicks.
export class CardMouseSensor extends MouseSensor {
  static activators = [
    {
      eventName: "onMouseDown",
      handler: (event, options) =>
        !event.nativeEvent.target.closest(INTERACTIVE) &&
        MouseSensor.activators[0].handler(event, options),
    },
  ];
}

export { KeyboardSensor };

// Space picks a card up (Enter is already "expand"), Space or Enter drops it.
export const keyboardCodes = {
  start: [KeyboardCode.Space],
  cancel: [KeyboardCode.Esc],
  end: [KeyboardCode.Space, KeyboardCode.Enter, KeyboardCode.Tab],
};

const STEP = {
  [KeyboardCode.Left]: -1,
  [KeyboardCode.Up]: -1,
  [KeyboardCode.Right]: 1,
  [KeyboardCode.Down]: 1,
};

/**
 * Arrow keys move a picked-up card one place earlier or later in reading
 * order. `planMove(active, target)` applies the move and returns where the
 * card's new spot is on screen, so the lifted copy lands exactly on its
 * outline. (Steering by collision instead would let the reflowing layout
 * slide other cards underneath it and trigger extra moves.)
 */
export function keyboardStepper(getOrder, planMove) {
  return (event, { active, currentCoordinates }) => {
    const step = STEP[event.code];
    if (!step) return undefined;
    event.preventDefault();

    const order = getOrder();
    const target = order[order.indexOf(active) + step];
    if (target == null) return currentCoordinates;
    return planMove(active, target) ?? currentCoordinates;
  };
}

const inside = (x, y, r) =>
  x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

/**
 * The card under the pointer; past the last card counts as "the end". Only
 * cards in this board are candidates.
 */
export function cardCollision(getOrder, getKeyboardTarget) {
  return ({ active, droppableRects, pointerCoordinates }) => {
    // Keyboard drags have no pointer; the stepper already chose the target.
    if (!pointerCoordinates) {
      const target = getKeyboardTarget();
      return target == null ? [] : [{ id: target }];
    }
    const point = pointerCoordinates;
    const order = getOrder();

    for (const id of order) {
      if (id === active.id) continue;
      const rect = droppableRects.get(id);
      if (rect && inside(point.x, point.y, rect)) return [{ id }];
    }

    // Past the end: below the last card, or to its right on the same row.
    const last = order
      .map((id) => ({ id, rect: droppableRects.get(id) }))
      .filter((c) => c.rect)
      .reduce(
        (a, c) =>
          !a ||
          c.rect.top > a.rect.top ||
          (c.rect.top === a.rect.top && c.rect.left > a.rect.left)
            ? c
            : a,
        null,
      );
    if (
      last &&
      last.id !== active.id &&
      (point.y > last.rect.bottom ||
        (point.y >= last.rect.top && point.x > last.rect.right))
    ) {
      return [{ id: END_ID }];
    }
    return [];
  };
}

export function announcements(getName, getOrder) {
  const position = (id) => {
    const order = getOrder();
    return `position ${order.indexOf(id) + 1} of ${order.length}`;
  };
  return {
    onDragStart: ({ active }) =>
      `Picked up ${getName(active.id)}, at ${position(active.id)}.`,
    // Said relative to the card it moved onto: the new position number isn't
    // settled yet when this is announced.
    onDragOver: ({ active, over }) => {
      if (!over) return "";
      if (over.id === END_ID) return `${getName(active.id)} moved to the end.`;
      return `${getName(active.id)} moved to ${getName(over.id)}'s place.`;
    },
    onDragEnd: ({ active }) =>
      `Dropped ${getName(active.id)} at ${position(active.id)}.`,
    onDragCancel: ({ active }) =>
      `Cancelled. ${getName(active.id)} went back to ${position(active.id)}.`,
  };
}

export const screenReaderInstructions = {
  draggable:
    "To move this card, press Space, use the arrow keys to change its place, then press Space again to drop it or Escape to cancel. Press Enter to expand or collapse it.",
};
