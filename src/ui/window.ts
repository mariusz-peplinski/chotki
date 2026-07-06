/** Slice `items` to a viewport of `height`, keeping the selected index visible. */
export function windowSlice<T>(
  items: T[],
  selectedIndex: number,
  height: number,
): {start: number; visible: T[]} {
  if (height <= 0) return {start: 0, visible: []};
  if (items.length <= height) return {start: 0, visible: items};
  let start = Math.max(0, selectedIndex) - Math.floor(height / 2);
  start = Math.max(0, Math.min(start, items.length - height));
  return {start, visible: items.slice(start, start + height)};
}
