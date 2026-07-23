import * as fs from "fs";
import * as path from "path";

const inputPath = process.argv[2] ?? path.join(__dirname, "..", "data", "source.txt");

interface Edge {
  id: number;
  value: string;
  from: string;
  to: string;
}

const lines = fs
  .readFileSync(inputPath, "utf-8")
  .split(/\r?\n/)
  .map((s) => s.trim())
  .filter((s) => s.length > 0);

const allEdges: Edge[] = lines.map((v, id) => ({
  id,
  value: v,
  from: v.slice(0, 2),
  to: v.slice(-2),
}));

const adj = new Map<string, number[]>();
for (const e of allEdges) {
  if (!adj.has(e.from)) adj.set(e.from, []);
  adj.get(e.from)!.push(e.id);
}

const N = allEdges.length;
const used = new Array<boolean>(N).fill(false);

function assertValidTrail(edgeIds: number[]) {
  for (let i = 1; i < edgeIds.length; i++) {
    if (allEdges[edgeIds[i - 1]].to !== allEdges[edgeIds[i]].from) {
      throw new Error(
        `Invalid trail at position ${i}: ${allEdges[edgeIds[i - 1]].value} -> ${allEdges[edgeIds[i]].value}`
      );
    }
  }
  const seen = new Set(edgeIds);
  if (seen.size !== edgeIds.length) throw new Error("Duplicate edge used in trail!");
}

function randomWalk(startNode: string): number[] {
  const used2 = new Array<boolean>(N).fill(false);
  const path: number[] = [];
  let cur = startNode;
  while (true) {
      const options = (adj.get(cur) ?? []).filter((eid) => !used2[eid]);
      if (options.length === 0) break;
      
      options.sort((a, b) => {
        const na = (adj.get(allEdges[a].to) ?? []).filter((x) => !used2[x]).length;
        const nb = (adj.get(allEdges[b].to) ?? []).filter((x) => !used2[x]).length;
        return na - nb;
    });
    const k = Math.random() < 0.7 ? 0 : Math.min(1, options.length - 1);
    const choice = options[k];

    used2[choice] = true;
    path.push(choice);
    cur = allEdges[choice].to;
  }
  return path;
}

let bestLen = 0;
let bestPath: number[] = [];

const seedStart = Date.now();
const SEED_BUDGET_MS = 15000;
let trials = 0;
while (Date.now() - seedStart < SEED_BUDGET_MS) {
  for (const startNode of adj.keys()) {
    const path = randomWalk(startNode);
    trials++;
    if (path.length > bestLen) {
      bestLen = path.length;
      bestPath = path;
    }
  }
}
console.log(`Randomized greedy seed: ${bestLen} fragments (from ${trials} trials)`);
assertValidTrail(bestPath);

function reachableUnusedCount(node: string): number {
  const seenNodes = new Set<string>();
  const stack = [node];
  seenNodes.add(node);
  let count = 0;
  const visitedEdge = new Array<boolean>(N).fill(false);
  while (stack.length) {
    const n = stack.pop()!;
    const outs = adj.get(n) ?? [];
    for (const eid of outs) {
      if (used[eid] || visitedEdge[eid]) continue;
      visitedEdge[eid] = true;
      count++;
      const e = allEdges[eid];
      if (!seenNodes.has(e.to)) {
        seenNodes.add(e.to);
        stack.push(e.to);
      }
    }
  }
  return count;
}

const startTime = Date.now();
const TIME_BUDGET_MS = 150000;
let timedOut = false;
let callCounter = 0;

function dfs(node: string, path: number[]) {
  if (path.length > bestLen) {
    bestLen = path.length;
    bestPath = [...path];
  }
  callCounter++;
  if ((callCounter & 511) === 0 && Date.now() - startTime > TIME_BUDGET_MS) {
    timedOut = true;
    return;
  }

  const bound = path.length + reachableUnusedCount(node);
  if (bound <= bestLen) return;

  const options = (adj.get(node) ?? []).filter((eid) => !used[eid]);
  options.sort((a, b) => {
    const na = (adj.get(allEdges[a].to) ?? []).filter((x) => !used[x]).length;
    const nb = (adj.get(allEdges[b].to) ?? []).filter((x) => !used[x]).length;
    return na - nb;
  });

  for (const eid of options) {
    if (timedOut) return;
    used[eid] = true;
    path.push(eid);
    dfs(allEdges[eid].to, path);
    path.pop();
    used[eid] = false;
    if (timedOut) return;
  }
}

const outDeg = new Map<string, number>();
const inDeg = new Map<string, number>();
for (const e of allEdges) {
  outDeg.set(e.from, (outDeg.get(e.from) ?? 0) + 1);
  inDeg.set(e.to, (inDeg.get(e.to) ?? 0) + 1);
}
const startCandidates = [...adj.keys()].sort((a, b) => {
  const da = (outDeg.get(a) ?? 0) - (inDeg.get(a) ?? 0);
  const db = (outDeg.get(b) ?? 0) - (inDeg.get(b) ?? 0);
  return db - da;
});

for (const start of startCandidates) {
  if (Date.now() - startTime > TIME_BUDGET_MS) break;
  dfs(start, []);
}

console.log("Best trail length found:", bestLen);
console.log("Search fully completed (proves optimality):", !timedOut);

assertValidTrail(bestPath);

const orderedEdges = bestPath.map((eid) => allEdges[eid]);
let sequence = orderedEdges.length > 0 ? orderedEdges[0].value : "";
for (let i = 1; i < orderedEdges.length; i++) {
  sequence += orderedEdges[i].value.slice(2);
}

console.log("Fragments used:", orderedEdges.length, "/", N);
console.log("Sequence length:", sequence.length);
console.log("Order:", orderedEdges.map((e) => e.value).join(" -> "));
console.log("Sequence:", sequence);
