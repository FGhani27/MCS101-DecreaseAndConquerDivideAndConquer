/**
 * Divide-and-conquer primitives used by the visualizations and the timing lab.
 * Pure functions. Safe to load in a browser (global Algos) or in Node.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Algos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function cross(o, a, b) {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  }

  function dist2(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  }

  function mergeSort(values) {
    const a = values.slice();
    const temp = new Array(a.length);
    function sort(lo, hi) {
      if (hi - lo <= 1) return;
      const mid = (lo + hi) >> 1;
      sort(lo, mid);
      sort(mid, hi);
      let i = lo;
      let j = mid;
      let k = lo;
      while (i < mid && j < hi) temp[k++] = a[i] <= a[j] ? a[i++] : a[j++];
      while (i < mid) temp[k++] = a[i++];
      while (j < hi) temp[k++] = a[j++];
      for (let t = lo; t < hi; t++) a[t] = temp[t];
    }
    sort(0, a.length);
    return a;
  }

  function insertionSort(values) {
    const a = values.slice();
    for (let i = 1; i < a.length; i++) {
      const key = a[i];
      let j = i - 1;
      while (j >= 0 && a[j] > key) {
        a[j + 1] = a[j];
        j--;
      }
      a[j + 1] = key;
    }
    return a;
  }

  /**
   * Simultaneous min and max.
   * Returns { min, max, comparisons }.
   * For n = 2^k the comparison count is 3n/2 - 2.
   */
  function minMaxDivide(values) {
    const a = values;
    let comparisons = 0;
    function rec(lo, hi) {
      if (lo === hi) return { min: a[lo], max: a[lo] };
      if (hi === lo + 1) {
        comparisons++;
        return a[lo] < a[hi]
          ? { min: a[lo], max: a[hi] }
          : { min: a[hi], max: a[lo] };
      }
      const mid = (lo + hi) >> 1;
      const left = rec(lo, mid);
      const right = rec(mid + 1, hi);
      comparisons++;
      const min = left.min < right.min ? left.min : right.min;
      comparisons++;
      const max = left.max > right.max ? left.max : right.max;
      return { min, max };
    }
    if (!a.length) return { min: undefined, max: undefined, comparisons: 0 };
    const result = rec(0, a.length - 1);
    result.comparisons = comparisons;
    return result;
  }

  /** One left-to-right scan. Worst case 2n - 2 comparisons (sorted ascending). */
  function minMaxScan(values) {
    let comparisons = 0;
    let min = values[0];
    let max = values[0];
    for (let i = 1; i < values.length; i++) {
      comparisons++;
      if (values[i] < min) min = values[i];
      else {
        comparisons++;
        if (values[i] > max) max = values[i];
      }
    }
    return { min, max, comparisons };
  }

  function dedupeHull(hull) {
    const out = [];
    for (const p of hull) {
      const prev = out[out.length - 1];
      if (!prev || prev.x !== p.x || prev.y !== p.y) out.push(p);
    }
    if (out.length > 1) {
      const first = out[0];
      const last = out[out.length - 1];
      if (first.x === last.x && first.y === last.y) out.pop();
    }
    return out;
  }

  /**
   * Merge two convex hulls separated by x (every point of L is left of
   * every point of R, or on the shared vertical line). Both polygons are
   * in counter-clockwise order. Combine step finds the upper and lower
   * tangents, then walks the outer chain.
   */
  function splitSorted(pts, lo, hi) {
    const mid = (lo + hi) >> 1;
    let split = mid;
    while (split > lo && pts[split].x === pts[split - 1].x) split--;
    if (split === lo) {
      split = mid;
      while (split < hi - 1 && pts[split].x === pts[mid].x) split++;
    }
    if (split <= lo || split >= hi) return -1;
    return split;
  }

  function mergeHullsDetailed(L, R) {
    if (!L.length) return { hull: R.slice(), upper: null, lower: null };
    if (!R.length) return { hull: L.slice(), upper: null, lower: null };
    if (L.length === 1 && R.length === 1) {
      return {
        hull: [L[0], R[0]],
        upper: { left: L[0], right: R[0] },
        lower: { left: L[0], right: R[0] }
      };
    }

    const ln = L.length;
    const rn = R.length;

    let i = 0;
    for (let k = 1; k < ln; k++) {
      if (L[k].x > L[i].x || (L[k].x === L[i].x && L[k].y < L[i].y)) i = k;
    }
    let j = 0;
    for (let k = 1; k < rn; k++) {
      if (R[k].x < R[j].x || (R[k].x === R[j].x && R[k].y < R[j].y)) j = k;
    }

    function walkTangent(upper) {
      let a = i;
      let b = j;
      let guard = 0;
      const limit = (ln + rn) * 4 + 8;
      let moved = true;
      while (moved && guard++ < limit) {
        moved = false;
        if (upper) {
          while (ln > 1 && cross(R[b], L[a], L[(a + 1) % ln]) < 0) {
            a = (a + 1) % ln;
            moved = true;
            if (++guard > limit) break;
          }
          while (rn > 1 && cross(L[a], R[b], R[(b - 1 + rn) % rn]) > 0) {
            b = (b - 1 + rn) % rn;
            moved = true;
            if (++guard > limit) break;
          }
        } else {
          while (ln > 1 && cross(R[b], L[a], L[(a - 1 + ln) % ln]) > 0) {
            a = (a - 1 + ln) % ln;
            moved = true;
            if (++guard > limit) break;
          }
          while (rn > 1 && cross(L[a], R[b], R[(b + 1) % rn]) < 0) {
            b = (b + 1) % rn;
            moved = true;
            if (++guard > limit) break;
          }
        }
      }
      return { a, b };
    }

    const upper = walkTangent(true);
    const lower = walkTangent(false);

    const hull = [];
    let k = upper.a;
    hull.push(L[k]);
    if (ln > 0) {
      let steps = 0;
      while (k !== lower.a && steps++ <= ln) {
        k = (k + 1) % ln;
        hull.push(L[k]);
      }
    }
    k = lower.b;
    hull.push(R[k]);
    if (rn > 0) {
      let steps = 0;
      while (k !== upper.b && steps++ <= rn) {
        k = (k + 1) % rn;
        hull.push(R[k]);
      }
    }
    return {
      hull: dedupeHull(hull),
      upper: { left: L[upper.a], right: R[upper.b] },
      lower: { left: L[lower.a], right: R[lower.b] }
    };
  }

  function mergeHulls(L, R) {
    return mergeHullsDetailed(L, R).hull;
  }

  function hullOfFew(pts) {
    const n = pts.length;
    if (n <= 1) return pts.slice();
    if (n === 2) {
      if (pts[0].x === pts[1].x && pts[0].y === pts[1].y) return [pts[0]];
      return pts.slice();
    }
    const ordered = pts.slice().sort((p, q) => p.x - q.x || p.y - q.y);
    const unique = [];
    for (const p of ordered) {
      const prev = unique[unique.length - 1];
      if (!prev || prev.x !== p.x || prev.y !== p.y) unique.push(p);
    }
    if (unique.length <= 2) return unique;
    const lower = [];
    for (const p of unique) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
        lower.pop();
      }
      lower.push(p);
    }
    const upper = [];
    for (let t = unique.length - 1; t >= 0; t--) {
      const p = unique[t];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
        upper.pop();
      }
      upper.push(p);
    }
    lower.pop();
    upper.pop();
    return lower.concat(upper);
  }

  function convexHullDivide(points) {
    const pts = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    function rec(lo, hi) {
      const count = hi - lo;
      if (count <= 8) return hullOfFew(pts.slice(lo, hi));
      const split = splitSorted(pts, lo, hi);
      if (split < 0) return hullOfFew(pts.slice(lo, hi));
      return mergeHulls(rec(lo, split), rec(split, hi));
    }
    if (!pts.length) return [];
    return rec(0, pts.length);
  }

  /** Andrew's monotone chain. Reference hull, also O(n log n) because of the sort. */
  function convexHullMonotone(points) {
    return hullOfFew(points);
  }

  /**
   * Jarvis march (gift wrapping). Decrease-style: each step adds one hull
   * vertex. Θ(nh), which becomes Θ(n²) when every point is on the hull.
   */
  function convexHullJarvis(points) {
    const n = points.length;
    if (n === 0) return [];
    const used = new Array(n).fill(false);
    let start = 0;
    for (let i = 1; i < n; i++) {
      if (points[i].y < points[start].y || (points[i].y === points[start].y && points[i].x < points[start].x)) {
        start = i;
      }
    }
    const hull = [];
    let p = start;
    do {
      hull.push(points[p]);
      used[p] = true;
      let q = -1;
      for (let i = 0; i < n; i++) {
        if (i === p) continue;
        if (q === -1) {
          q = i;
          continue;
        }
        const c = cross(points[p], points[q], points[i]);
        if (c > 0 || (c === 0 && dist2(points[p], points[i]) > dist2(points[p], points[q]))) q = i;
      }
      if (q === -1 || q === start) break;
      p = q;
      if (hull.length > n) break;
    } while (p !== start);
    return hull;
  }

  function closestPairDivide(points) {
    const n = points.length;
    if (n < 2) return { dist2: Infinity, pair: null };
    const byX = points.map((_, i) => i).sort((i, j) => points[i].x - points[j].x || points[i].y - points[j].y);
    const byY = points.map((_, i) => i).sort((i, j) => points[i].y - points[j].y || points[i].x - points[j].x);
    const mark = new Array(n).fill(0);
    let stamp = 1;

    function brute(xs) {
      let best = Infinity;
      let pair = null;
      for (let i = 0; i < xs.length; i++) {
        for (let j = i + 1; j < xs.length; j++) {
          const d = dist2(points[xs[i]], points[xs[j]]);
          if (d < best) {
            best = d;
            pair = [points[xs[i]], points[xs[j]]];
          }
        }
      }
      return { dist2: best, pair };
    }

    function rec(xs, ys) {
      const count = xs.length;
      if (count <= 3) return brute(xs);
      const mid = count >> 1;
      const midX = points[xs[mid]].x;
      const left = xs.slice(0, mid);
      const right = xs.slice(mid);
      stamp++;
      if (stamp === 0) {
        mark.fill(0);
        stamp = 1;
      }
      for (let i = 0; i < left.length; i++) mark[left[i]] = stamp;
      const ysL = [];
      const ysR = [];
      for (let i = 0; i < ys.length; i++) {
        if (mark[ys[i]] === stamp) ysL.push(ys[i]);
        else ysR.push(ys[i]);
      }
      const a = rec(left, ysL);
      const b = rec(right, ysR);
      let best = a.dist2 <= b.dist2 ? a : b;
      const strip = [];
      for (let i = 0; i < ys.length; i++) {
        const dx = points[ys[i]].x - midX;
        if (dx * dx < best.dist2) strip.push(ys[i]);
      }
      for (let i = 0; i < strip.length; i++) {
        for (let j = i + 1; j < strip.length; j++) {
          const dy = points[strip[j]].y - points[strip[i]].y;
          if (dy * dy >= best.dist2) break;
          const d = dist2(points[strip[i]], points[strip[j]]);
          if (d < best.dist2) best = { dist2: d, pair: [points[strip[i]], points[strip[j]]] };
        }
      }
      return best;
    }

    return rec(byX, byY);
  }

  function closestPairBrute(points) {
    let best = Infinity;
    let pair = null;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const d = dist2(points[i], points[j]);
        if (d < best) {
          best = d;
          pair = [points[i], points[j]];
        }
      }
    }
    return { dist2: best, pair };
  }

  function randomInts(n, seed) {
    let s = seed >>> 0;
    const a = new Array(n);
    for (let i = 0; i < n; i++) {
      s = (1664525 * s + 1013904223) >>> 0;
      a[i] = s % 100000;
    }
    return a;
  }

  function binarySearch(values, target) {
    let lo = 0;
    let hi = values.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (values[mid] === target) return mid;
      if (values[mid] < target) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  }

  function linearSearch(values, target) {
    for (let i = 0; i < values.length; i++) {
      if (values[i] === target) return i;
    }
    return -1;
  }

  function gcdEuclid(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const r = a % b;
      a = b;
      b = r;
    }
    return a;
  }

  /** Same problem as Euclid, but each step subtracts once: decrease by a constant. */
  function gcdSubtract(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    if (a === 0) return b;
    if (b === 0) return a;
    while (a !== b) {
      if (a > b) a -= b;
      else b -= a;
    }
    return a;
  }

  function pointsInSquare(n, seed) {
    let s = seed >>> 0;
    const pts = new Array(n);
    function next() {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 4294967296;
    }
    for (let i = 0; i < n; i++) pts[i] = { x: next(), y: next(), id: i };
    return pts;
  }

  /** Points on a circle: every point is a hull vertex, so Jarvis is quadratic. */
  function pointsOnCircle(n, seed) {
    let s = seed >>> 0;
    const pts = new Array(n);
    for (let i = 0; i < n; i++) {
      s = (1664525 * s + 1013904223) >>> 0;
      const angle = (i / n) * Math.PI * 2 + (s / 4294967296) * 0.0001;
      pts[i] = { x: Math.cos(angle), y: Math.sin(angle), id: i };
    }
    return pts;
  }

  return {
    cross,
    dist2,
    mergeSort,
    insertionSort,
    minMaxDivide,
    minMaxScan,
    splitSorted,
    mergeHulls,
    mergeHullsDetailed,
    convexHullDivide,
    convexHullMonotone,
    convexHullJarvis,
    closestPairDivide,
    closestPairBrute,
    binarySearch,
    linearSearch,
    gcdEuclid,
    gcdSubtract,
    randomInts,
    pointsInSquare,
    pointsOnCircle
  };
});
