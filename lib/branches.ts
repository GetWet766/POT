export type Assignment = { branch_id: string; priority: number };
export function orderedIds(links: Assignment[]) {
  return [...links]
    .sort((a, b) => a.priority - b.priority)
    .map((l) => l.branch_id);
}
export function prioritize<T extends { id: string }>(
  all: T[],
  links: Assignment[],
) {
  const available = new Map(all.map((b) => [b.id, b]));
  const first: T[] = [];
  for (const id of orderedIds(links)) {
    const b = available.get(id);
    if (b) {
      first.push(b);
      available.delete(id);
    }
  }
  return [
    ...first.map((b, i) => ({ ...b, priority: i + 1 })),
    ...available.values(),
  ];
}
