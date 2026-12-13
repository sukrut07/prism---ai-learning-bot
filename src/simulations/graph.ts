export type Algorithm = 'BFS' | 'DFS' | 'Dijkstra' | 'Prim';
export type Edge = [string, string, number];
export interface Frame {
  message: string;
  line: string;
  visited: string[];
  values: Record<string, number>;
  selected: Edge[];
  frontier: string[];
}

export function simulate(mode: Algorithm, vertices: string[], edges: Edge[], source: string) {
  const names = new Set(vertices);
  if (
    names.size !== vertices.length ||
    !names.has(source) ||
    names.size > 12 ||
    vertices.some((v) => !/^[A-Za-z0-9]{1,4}$/.test(v))
  ) {
    throw Error('Use up to 12 unique names of 1–4 letters or digits and choose an existing start vertex.');
  }
  const graph = new Map(vertices.map((v) => [v, [] as Edge[]]));
  const pairs = new Set<string>();
  for (const [a, b, w] of edges) {
    const key = [a, b].sort().join(' ');
    if (
      !names.has(a) ||
      !names.has(b) ||
      a === b ||
      pairs.has(key) ||
      !Number.isFinite(w) ||
      Math.abs(w) > 1e6
    )
      throw Error(
        'Each line needs two different existing vertices and a finite weight up to one million. Use one edge per pair.',
      );
    if (mode === 'Dijkstra' && w < 0) throw Error('Dijkstra requires nonnegative weights.');
    pairs.add(key);
    graph.get(a)!.push([a, b, w]);
    graph.get(b)!.push([b, a, w]);
  }
  const values: Record<string, number> = Object.fromEntries(vertices.map((v) => [v, Infinity]));
  values[source] = 0;
  const visited = new Set<string>();
  const parent = new Map<string, Edge>();
  const frontier = [source];
  const frames: Frame[] = [];
  const weighted = mode === 'Dijkstra' || mode === 'Prim';
  function snapshot(line: string, message: string) {
    frames.push({
      line,
      message,
      visited: [...visited],
      values: { ...values },
      selected: [...parent.values()],
      frontier: frontier.map((v) => (weighted ? v + ' (' + values[v] + ')' : v)),
    });
  }
  snapshot('initialize(source)', 'Start at ' + source + '. Other vertices are undiscovered.');
  while (frontier.length) {
    const u = mode === 'DFS' ? frontier.pop()! : frontier.shift()!;
    visited.add(u);
    snapshot(
      weighted ? 'extractMin()' : mode === 'DFS' ? 'stack.pop()' : 'queue.shift()',
      'Visit ' + u + '.',
    );
    const neighbors = graph
      .get(u)!
      .slice()
      .sort((a, b) => a[1].localeCompare(b[1]));
    if (mode === 'DFS') neighbors.reverse();
    for (const edge of neighbors) {
      const [, v, w] = edge;
      if (visited.has(v)) continue;
      const candidate = mode === 'Prim' ? w : values[u] + (weighted ? w : 1);
      if (mode === 'DFS' && frontier.includes(v)) {
        // Move an unvisited sibling to the top when reached through a deeper branch.
        frontier.splice(frontier.indexOf(v), 1);
      } else if (weighted ? candidate >= values[v] : Number.isFinite(values[v])) continue;
      values[v] = candidate;
      parent.set(v, edge);
      if (!frontier.includes(v)) frontier.push(v);
      if (weighted) frontier.sort((a, b) => values[a] - values[b] || a.localeCompare(b));
      snapshot(
        weighted ? 'updateKey(v, candidate)' : 'discover(v)',
        u + ' → ' + v + ' gives ' + candidate + (weighted ? '.' : ' hops in the traversal tree.'),
      );
    }
  }
  const missing = vertices.filter((v) => !visited.has(v));
  let message = 'All reachable vertices visited.';
  if (missing.length)
    message =
      'Unreachable: ' + missing.join(', ') + '.' + (mode === 'Prim' ? ' No spanning tree exists.' : '');
  else if (mode === 'Prim')
    message = 'Minimum spanning tree cost: ' + Object.values(values).reduce((a, b) => a + b, 0) + '.';
  snapshot('return result', message);
  return frames;
}
