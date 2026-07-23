# Digit Puzzle Solver

Finds the longest chain of numeric fragments that connect via their
first/last 2 digits (e.g. `248460` + `608017` → `2484|60|8017`).

## Setup

Requires [Node.js](https://nodejs.org) (LTS version).

```bash
git clone <THIS_REPO_URL>
cd digit-puzzle-solver
npm install
```

## Usage

With the bundled example data (`data/source.txt`):

```bash
npm start
```

With your own fragments file (one number per line):

```bash
npm start -- path/to/your-source.txt
```

## Output

The script prints progress to the console: the fragments used, their order, the length of
the resulting sequence, and whether it's been proven to be the true
maximum (`provenOptimal: true`).

## How it works

The problem is modeled as finding the longest trail in a directed graph,
where nodes are 2-digit codes and each fragment is an edge. If the graph
is unbalanced (no single path exists through all fragments), an exact
branch-and-bound search is used, which not only finds the best result
but also proves that no better one exists.
