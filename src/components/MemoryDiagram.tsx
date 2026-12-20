import { useId, useLayoutEffect, useRef, useState } from 'react';
import { CircleHelp, Database, Layers3 } from 'lucide-react';
import type { MemoryState } from '../types';

type CardKind = 'stack' | 'borrow' | 'heap';
const cardGradients: Record<CardKind, [string, string]> = {
  stack: ['#f8fcfd', '#d9e6ec'],
  borrow: ['#f2f8f4', '#d1e2d9'],
  heap: ['#fff3d2', '#e9cd8c'],
};

function CardSurface({ width, height, radius, kind, marker }: { width: number; height: number; radius: number; kind: CardKind; marker: string }) {
  return <>
    <rect y="3" width={width} height={height} rx={radius} className={`svg-card-depth svg-${kind}-depth`} />
    <rect width={width} height={height} rx={radius} className={`svg-${kind}-card`} style={{ fill: `url(#${marker}-${kind}-face)` }} />
    <path d={`M 7 3 H ${width - 7}`} className="svg-card-highlight" />
  </>;
}

export default function MemoryDiagram({ memory, isError, sectionNumber }: { memory: MemoryState; isError: boolean; sectionNumber: string }) {
  const marker = useId().replace(/:/g, '');
  const [showKey, setShowKey] = useState(false);
  const [compact, setCompact] = useState(false);
  const [dense, setDense] = useState(() => window.matchMedia('(min-width: 801px)').matches);
  const canvas = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const desktop = window.matchMedia('(min-width: 801px)').matches;
      setDense(desktop);
      setCompact(!desktop && entry.contentRect.width < 360);
    });
    if (canvas.current) observer.observe(canvas.current);
    return () => observer.disconnect();
  }, []);
  let nextY = dense ? 30 : 87;
  const rows = memory.stack.map((slot) => {
    const height = dense ? slot.fields ? 48 : slot.type.startsWith('&') ? 26 : 38 : slot.fields ? 109 : 64;
    const row = { slot, y: nextY, height };
    nextY += height + (dense ? 9 : 13);
    return row;
  });
  if (rows.length === 0) nextY = dense ? 85 : 175;
  const stackX = compact ? 24 : dense ? 18 : 38;
  const stackWidth = dense ? 210 : 235;
  const heapX = compact ? 24 : dense ? 300 : 355;
  const heapWidth = compact ? 235 : dense ? 152 : 174;
  const heapStart = compact ? nextY + 77 : dense ? 30 : 94;
  const heapHeading = compact ? nextY + 14 : dense ? 14 : 31;
  const heapHeight = dense ? 58 : 104;
  const heapStride = dense ? 68 : 131;
  const viewWidth = compact ? 360 : dense ? 470 : 560;
  const height = compact ? heapStart + Math.max(1, memory.heap.length) * heapStride + 8 : dense ? Math.max(110, nextY + 4, heapStart + Math.max(1, memory.heap.length) * heapStride + 4) : Math.max(330, nextY + 32, 104 + memory.heap.length * heapStride);
  const liveStack = memory.stack.filter((s) => s.status !== 'moved' && s.status !== 'inactive').length;
  const liveHeap = memory.heap.filter((h) => !h.freed).length;
  const modelLabel = isError ? 'Compiler model · does not execute' : 'Conceptual memory';

  return <section className="memory-pane" aria-label="Memory visualization">
    <div className="pane-heading"><span><Layers3 size={16} /> Layout view <span className="pane-location">{sectionNumber}</span></span><button className="icon-button" aria-label="Explain the memory diagram" aria-expanded={showKey} aria-controls={`${marker}-help`} onClick={() => setShowKey(!showKey)}><CircleHelp size={16} /></button></div>
    {showKey && <div className="memory-key" id={`${marker}-help`}><strong>{modelLabel}</strong><p>{isError ? 'The compiler rejects this program. The diagram explains the error; no code executes.' : 'This is a conceptual model; optimized programs may use registers or a different layout.'}</p><p>Brown connectors show ownership of heap data. Blue dashed connectors are references to a stack value. Faded cards show moved or dropped bindings.</p></div>}
    <div className="diagram-canvas" ref={canvas}>
      <svg viewBox={`0 0 ${viewWidth} ${height}`} preserveAspectRatio="xMinYMin meet" role="img" aria-labelledby={`${marker}-title ${marker}-desc`} className={`memory-svg ${compact ? 'is-compact' : ''} ${dense ? 'is-dense' : ''}`}>
        <title id={`${marker}-title`}>Stack and heap at the current step</title>
        <desc id={`${marker}-desc`}>{modelLabel}. {memory.note} Stack: {memory.stack.map((s) => `${s.name}: ${s.type}, ${s.status ?? 'valid'}, ${s.value ?? s.fields?.map((f) => `${f.label} ${f.value}`).join(', ')}`).join('; ') || 'empty'}. Heap: {memory.heap.map((h) => `${h.id}: ${h.freed ? 'released' : h.value}, owner ${h.owner}`).join('; ') || 'empty'}.</desc>
        <defs>
          {Object.entries(cardGradients).map(([kind, [top, bottom]]) => <linearGradient key={kind} id={`${marker}-${kind}-face`} x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stopColor={top} /><stop offset="100%" stopColor={bottom} /></linearGradient>)}
          <marker id={`${marker}-owner`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7" fill="var(--rust)" /></marker>
          <marker id={`${marker}-borrow`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7" fill="var(--blue)" /></marker>
          <pattern id={`${marker}-grid`} width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.7" fill="var(--grid-dot)" /></pattern>
        </defs>
        <rect x="0" y="0" width={viewWidth} height={height} fill={`url(#${marker}-grid)`} />
        <text x={stackX} y={dense ? 14 : 31} className="svg-heading">STACK</text>{dense ? <text x={stackX + 62} y="14" className="svg-type svg-frame">{memory.frame ?? 'main()'}</text> : <text x={stackX} y="53" className="svg-subtitle">{memory.frame ?? 'main()'} frame</text>}
        <text x={heapX} y={heapHeading} className="svg-heading">HEAP</text>{!dense && <text x={heapX} y={heapHeading + 22} className="svg-subtitle">dynamic allocation</text>}
        <line x1={stackX} x2={stackX + stackWidth} y1={dense ? 21 : 67} y2={dense ? 21 : 67} className="svg-divider" /><line x1={heapX} x2={heapX + heapWidth} y1={heapHeading + (dense ? 7 : 36)} y2={heapHeading + (dense ? 7 : 36)} className="svg-divider" />
        {memory.stack.length === 0 && <g><rect x={stackX} y={dense ? 30 : 88} width={stackWidth} height={dense ? 48 : 74} rx="7" className="svg-empty" /><text x={stackX + stackWidth / 2} y={dense ? 59 : 131} textAnchor="middle" className="svg-subtitle svg-card-label">No local values here</text></g>}
        {rows.map(({ slot, y, height: rowHeight }) => {
          const faded = slot.status === 'moved' || slot.status === 'inactive';
          const borrowed = slot.status === 'borrowed' || slot.type.startsWith('&');
          return <g key={slot.id} className={`memory-node ${faded ? 'memory-faded' : ''}`} style={{ transform: `translate(${stackX}px, ${y}px)` }}>
            <g key={JSON.stringify(slot)} className="memory-card">
            <CardSurface width={stackWidth} height={rowHeight} radius={dense ? 6 : 9} kind={borrowed ? 'borrow' : 'stack'} marker={marker} />
            <text x={dense ? 11 : 15} y={dense ? 16 : 25} className="svg-variable">{slot.name}</text>
            <text x={stackWidth - (dense ? 11 : 15)} y={dense ? 16 : 25} textAnchor="end" className="svg-type">{slot.type}</text>
            {slot.fields ? dense ? <>
              <line x1="1" x2={stackWidth - 1} y1="22" y2="22" className="svg-divider" />
              {slot.fields.map((field, index) => <text key={field.label} x={11 + index * 66} y="37" className="svg-dense-field"><tspan className="svg-field">{field.label} </tspan>{field.value.replace('heap ', '')}</text>)}
            </> : <>
              <line x1="1" x2={stackWidth - 1} y1="39" y2="39" className="svg-divider" />
              {slot.fields.map((field, index) => <g key={field.label}><text x={15 + index * 77} y="63" className="svg-field">{field.label}</text><text x={15 + index * 77} y="87" className="svg-value">{field.value}</text></g>)}
            </> : (!dense || !borrowed) && <text x={dense ? 11 : 15} y={dense ? 31 : 49} className="svg-value">{slot.value}</text>}
            {faded && <><line x1="10" y1="10" x2={stackWidth - 10} y2={rowHeight - 10} className="svg-strike" /><rect x={(stackWidth - 82) / 2} y={rowHeight / 2 - 10} width="82" height="20" rx="4" className="svg-status-bg" /><text x={stackWidth / 2} y={rowHeight / 2 + 4} textAnchor="middle" className="svg-status">{slot.status === 'moved' ? 'MOVED' : 'DROPPED'}</text></>}
            </g>
          </g>;
        })}
        {memory.heap.length === 0 && <g><rect x={heapX} y={heapStart} width={heapWidth} height={heapHeight} rx="7" className="svg-empty" /><text x={heapX + heapWidth / 2} y={heapStart + (dense ? 29 : 46)} textAnchor="middle" className="svg-subtitle svg-card-label">No allocations</text><text x={heapX + heapWidth / 2} y={heapStart + (dense ? 49 : 69)} textAnchor="middle" className="svg-field">Nothing to free.</text></g>}
        {memory.heap.map((allocation, index) => <g key={allocation.id} className={`memory-node ${allocation.freed ? 'memory-faded' : ''}`} style={{ transform: `translate(${heapX}px, ${heapStart + index * heapStride}px)` }}>
          <g key={JSON.stringify(allocation)} className="memory-card">
          <CardSurface width={heapWidth} height={heapHeight} radius={dense ? 6 : 9} kind="heap" marker={marker} />
          <text x={dense ? 10 : 14} y={dense ? 15 : 25} className="svg-type">BUFFER {allocation.id}</text><text x={heapWidth - (dense ? 10 : 14)} y={dense ? 15 : 25} textAnchor="end" className="svg-owner-label">{allocation.freed ? 'released' : 'owned'}</text>
          <text x={heapWidth / 2} y={dense ? 34 : 60} textAnchor="middle" className="svg-heap-value">{allocation.value === '42' ? '42' : `"${allocation.value}"`}</text>
          <text x={heapWidth / 2} y={dense ? 49 : 86} textAnchor="middle" className="svg-field">{allocation.freed ? 'no longer accessible' : `owner: ${allocation.owner}`}</text>
          {allocation.freed && <line x1="8" y1="8" x2={heapWidth - 8} y2={heapHeight - 8} className="svg-strike" />}
          </g>
        </g>)}
        {rows.map(({ slot, y, height: rowHeight }) => {
          if (!slot.pointsTo) return null;
          const heapIndex = memory.heap.findIndex((h) => h.id === slot.pointsTo && !h.freed);
          if (heapIndex >= 0) {
            const fromY = y + rowHeight / 2;
            const toY = heapStart + heapHeight / 2 + heapIndex * heapStride;
            const sourceX = stackX + stackWidth + 3;
            const bendX = (sourceX + heapX) / 2;
            const path = compact ? `M ${sourceX} ${fromY} C 340 ${fromY}, 340 ${toY}, ${heapX + heapWidth + 8} ${toY}` : `M ${sourceX} ${fromY} C ${bendX} ${fromY}, ${bendX} ${toY}, ${heapX - 8} ${toY}`;
            return <path key={`link-${slot.id}`} d={path} className="owner-connector" markerEnd={`url(#${marker}-owner)`} />;
          }
          const target = rows.find((r) => r.slot.id === slot.pointsTo);
          if (!target) return null;
          const fromY = y + rowHeight / 2;
          const toY = target.y + target.height / 2;
          const controlX = stackX + stackWidth + (dense ? 18 : 21) + rows.findIndex((r) => r.slot.id === slot.id) * (dense ? 12 : 19);
          return <path key={`link-${slot.id}`} d={`M ${stackX + stackWidth + 4} ${fromY} C ${controlX} ${fromY}, ${controlX} ${toY}, ${stackX + stackWidth + 7} ${toY}`} className="borrow-connector" markerEnd={`url(#${marker}-borrow)`} />;
        })}
      </svg>
      <div className="memory-legend"><span><i className="legend-line owner" /> Owns</span><span><i className="legend-line borrow" /> Borrows</span><span className="allocation-count">{liveStack} local {liveStack === 1 ? 'value' : 'values'} · {liveHeap} {liveHeap === 1 ? 'allocation' : 'allocations'}</span></div>
    </div>
    <div className="memory-note"><Database size={15} /><span>{memory.note}</span></div>
  </section>;
}
