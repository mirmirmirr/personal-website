// Pointer gestures for the canvas: one helper for drag and resize, so both
// behave the same. Movement is measured in page space, so scrolling mid-gesture
// (wheel, trackpad, or the auto-scroll below) keeps things under the pointer.

const EDGE = 64; // px from the viewport edge where auto-scroll kicks in
const MAX_SPEED = 18; // px per frame at the very edge

/**
 * Track a pointer gesture that began with `e`.
 *
 *   onMove(dx, dy, client)  page-space offset from the start, plus the current
 *                           client position (for hit-testing)
 *   onEnd(completed)        false when the browser cancelled the gesture,
 *                           e.g. a touch that turned into a scroll
 */
export function trackPointer(
  e,
  { onMove, onEnd, cursor, autoScroll = false, threshold = 0 },
) {
  const start = {
    x: e.clientX + window.scrollX,
    y: e.clientY + window.scrollY,
  };
  let client = { x: e.clientX, y: e.clientY };
  let active = threshold === 0;
  let frame = 0;

  const update = () => {
    const dx = client.x + window.scrollX - start.x;
    const dy = client.y + window.scrollY - start.y;
    if (!active) {
      if (Math.hypot(dx, dy) < threshold) return;
      active = true;
      begin();
    }
    onMove(dx, dy, client);
  };

  const begin = () => {
    document.body.style.userSelect = "none";
    if (cursor) document.body.style.cursor = cursor;
    window.getSelection()?.removeAllRanges();
    if (autoScroll) frame = requestAnimationFrame(scrollStep);
  };

  const scrollStep = () => {
    const { y } = client;
    let speed = 0;
    if (y < EDGE) speed = -MAX_SPEED * (1 - y / EDGE);
    else if (y > window.innerHeight - EDGE)
      speed = MAX_SPEED * (1 - (window.innerHeight - y) / EDGE);
    if (speed) window.scrollBy(0, speed);
    frame = requestAnimationFrame(scrollStep);
  };

  const onPointerMove = (ev) => {
    client = { x: ev.clientX, y: ev.clientY };
    update();
  };

  const finish = (completed) => () => {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("scroll", update);
    cancelAnimationFrame(frame);
    document.body.style.userSelect = "";
    document.body.style.cursor = "";
    onEnd(completed, active);
  };
  const up = finish(true);
  const cancel = finish(false);

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("scroll", update, { passive: true });
  if (active) begin();
}
