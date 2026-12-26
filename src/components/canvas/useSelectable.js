import { useCallback, useEffect, useState } from "react";
import { selection } from "./selection";

/**
 * Click-to-select for anything that isn't a full canvas card: press on it
 * and it becomes the page's one selection (so the rulers mark its edges);
 * press anywhere else or Escape to let go. Returns a callback ref for the
 * element, whether it's selected, and `select` for the keyboard.
 */
export default function useSelectable() {
  const [node, setNode] = useState(null);
  const [selected, setSelected] = useState(false);

  useEffect(
    () =>
      selection.subscribe(() =>
        setSelected(node !== null && selection.get() === node),
      ),
    [node],
  );

  // Selects on press, like Figma, so dragging something inside it (a photo)
  // selects it too.
  useEffect(() => {
    if (!node) return undefined;
    const onPress = () => selection.set(node);
    node.addEventListener("pointerdown", onPress);
    return () => node.removeEventListener("pointerdown", onPress);
  }, [node]);

  useEffect(() => {
    if (!selected || !node) return undefined;
    const onPointerDown = (e) => {
      if (!node.contains(e.target)) selection.clear(node);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") selection.clear(node);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [selected, node]);

  // Let go when it leaves the page, so the rulers don't keep marking it.
  useEffect(() => () => node && selection.clear(node), [node]);

  const select = useCallback(() => node && selection.set(node), [node]);

  return { ref: setNode, selected, select };
}
