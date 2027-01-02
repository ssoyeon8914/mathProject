import { type Graph, curveValue, GRAPH_SIZE, graphLayout, isFunction, type Point, tracePoints } from "@/lib/graph";

const INK = "#26283b";
const CURVE = "#1971c2";
const MARK = "#e03131";
const GUIDE = "#868e96";

const path = (points: Point[]) => points.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
/** 글자가 그림 밖으로 잘리지 않게 */
const clamp = (v: number, size: number, margin: number) => Math.min(size - margin, Math.max(margin, v));

function Text({ at, children, color = INK, size = 12 }: { at: Point; children: string; color?: string; size?: number }) {
  return (
    // 선과 겹쳐도 읽히게 글자 둘레를 희게 한다
    <text
      x={clamp(at.x, GRAPH_SIZE.width, 4 + children.length * size * 0.3)} y={clamp(at.y, GRAPH_SIZE.height, 8)}
      textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight="700" fill={color}
      stroke="white" strokeWidth="3" paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** 함수의 그래프·이차곡선. 눈금 없이 모양과 점·직선의 이름만 보여 준다 */
export function GraphFigure({ graph }: { graph: Graph }) {
  const { x, y, at } = graphLayout(graph);
  const { width, height } = GRAPH_SIZE;
  const origin = at({ x: 0, y: 0 });
  const [showX, showY] = [origin.y >= 0 && origin.y <= height, origin.x >= 0 && origin.x <= width];
  const [nameX, nameY] = graph.axes ?? ["x", "y"];
  const { curve, shade } = graph;
  /** 칠하는 부분의 다른 쪽 경계 */
  const edge = (v: number) => (graph.shadeTo ?? []).reduce((acc, c) => acc * v + c, 0);
  const shaded = shade && isFunction(curve)
    ? [{ x: shade[0], y: edge(shade[0]) }, ...Array.from({ length: 61 }, (_, i) => shade[0] + ((shade[1] - shade[0]) * i) / 60).map((v) => ({ x: v, y: curveValue(curve, v) })), { x: shade[1], y: edge(shade[1]) }]
    : undefined;
  /** 세로선의 이름은 위와 아래 중 x축과 곡선에서 더 먼 쪽에 적는다 */
  const besideLine = (v: number): Point => {
    const line = at({ x: v, y: 0 }).x;
    // 오른쪽에 y축이 바로 붙어 있으면 왼쪽에 적는다
    const right = !(origin.x > line && origin.x < line + 42);
    const beside = line + (right ? 20 : -20);
    // 점근선의 오른쪽 곡선은 k > 0이면 위로, k < 0이면 아래로 뻗고 왼쪽은 그 반대다
    if (curve.type === "rational") return { x: beside, y: curve.k > 0 === right ? height - 8 : 22 };
    const taken = [origin.y, ...(isFunction(curve) ? [at({ x: v, y: curveValue(curve, v) }).y] : [])].filter(Number.isFinite);
    const room = (q: number) => Math.min(...taken.map((t) => Math.abs(t - q)));
    return { x: beside, y: room(22) >= room(height - 8) ? 22 : height - 8 };
  };
  return (
    <svg viewBox={`-6 -6 ${width + 12} ${height + 12}`} className="mx-auto w-full max-w-sm" role="img" aria-label="그래프">
      <svg width={width} height={height}>
        {shaded && <polygon points={path(shaded.map(at))} fill={CURVE} fillOpacity="0.2" />}
        {showX && <line x1="0" x2={width} y1={origin.y} y2={origin.y} stroke={INK} strokeWidth="1.3" />}
        {showY && <line x1={origin.x} x2={origin.x} y1="0" y2={height} stroke={INK} strokeWidth="1.3" />}
        {graph.guides?.map((guide, i) => {
          const ends = "x" in guide ? [{ x: guide.x, y: y[0] }, { x: guide.x, y: y[1] }]
            : "y" in guide ? [{ x: x[0], y: guide.y }, { x: x[1], y: guide.y }]
              : x.map((v) => ({ x: v, y: guide.through.y + guide.slope * (v - guide.through.x) }));
          const [from, to] = ends.map(at);
          return <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={"slope" in guide ? MARK : GUIDE} strokeWidth="1.6" strokeDasharray={"slope" in guide && graph.points ? undefined : "5 4"} />;
        })}
        {tracePoints(curve, x, y).map((part, i) => (
          <polyline key={i} points={path(part.map(at))} fill="none" stroke={CURVE} strokeWidth="2.5" strokeLinejoin="round" />
        ))}
        {graph.segments?.map(([from, to], i) => {
          const [a, b] = [at(from), at(to)];
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={MARK} strokeWidth="1.8" />;
        })}
      </svg>
      {showX && <Text at={{ x: width - 2, y: origin.y + (origin.y > height - 16 ? -10 : 10) }} size={11}>{nameX}</Text>}
      {showY && <Text at={{ x: origin.x + 9, y: 4 }} size={11}>{nameY}</Text>}
      {showX && showY && <Text at={{ x: origin.x - 8, y: origin.y + 9 }} size={10}>O</Text>}
      {graph.guides?.map((guide, i) => {
        if (!guide.label) return null;
        const q = "x" in guide ? besideLine(guide.x) : "y" in guide ? { x: 24, y: at({ x: 0, y: guide.y }).y - 9 } : at(guide.through);
        return <Text key={i} at={q}>{guide.label}</Text>;
      })}
      {graph.points?.map((point) => {
        const q = at(point);
        return (
          <g key={point.label}>
            <circle cx={q.x} cy={q.y} r="4" fill={MARK} />
            <Text at={point.x === 0 && curve.type !== "poly" ? { x: q.x + 13, y: q.y } : { x: q.x, y: q.y + (point.y > 0 ? -13 : 14) }} color={MARK} size={13}>{point.label}</Text>
          </g>
        );
      })}
    </svg>
  );
}
