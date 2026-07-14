import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ArrowLeftRight, HelpCircle } from 'lucide-react';
import { ListNode, PointerState, ListType } from '../types';

interface VisualizerProps {
  nodes: ListNode[];
  pointers: PointerState;
  listType: ListType;
  targetNodeId: string | null;
  actionType: string;
}

export const Visualizer: React.FC<VisualizerProps> = ({
  nodes,
  pointers,
  listType,
  targetNodeId,
  actionType,
}) => {
  // Helper to find which pointers are pointing to a specific node ID
  const getPointersForNode = (nodeId: string) => {
    const list: { name: string; color: string }[] = [];
    if (pointers.head === nodeId) list.push({ name: 'head', color: 'bg-rose-950 text-rose-400 border border-rose-800' });
    if (pointers.tail === nodeId) list.push({ name: 'tail', color: 'bg-indigo-950 text-indigo-400 border border-indigo-800' });
    if (pointers.curr === nodeId) list.push({ name: 'curr', color: 'bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono' });
    if (pointers.prev === nodeId) list.push({ name: 'prev', color: 'bg-amber-950 text-amber-400 border border-amber-800 font-mono' });
    if (pointers.temp === nodeId) list.push({ name: 'temp', color: 'bg-sky-950 text-sky-400 border border-sky-800 font-mono' });
    if (pointers.newNode === nodeId) list.push({ name: 'new', color: 'bg-violet-950 text-violet-400 border border-violet-800' });
    return list;
  };

  // Check if a node is active or being highlighted
  const isNodeActive = (nodeId: string) => {
    return (
      nodeId === targetNodeId ||
      pointers.curr === nodeId ||
      pointers.temp === nodeId ||
      pointers.newNode === nodeId
    );
  };

  return (
    <div className="relative w-full min-h-[300px] flex flex-col justify-center items-center bg-[#090C10] border border-[#1F2937] p-6 overflow-x-auto select-none rounded-none" id="linked-list-visualizer-container">
      {/* Legend */}
      <div className="absolute top-3 left-4 flex flex-wrap gap-4 text-[10px] text-slate-500 font-mono" id="legend">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-rose-500 rounded-none"></span> HEAD
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-indigo-500 rounded-none"></span> TAIL
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-emerald-500 rounded-none"></span> ITERATOR
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-violet-500 rounded-none"></span> NEW_ALLOC
        </span>
      </div>

      {nodes.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center text-slate-500 py-10 font-mono"
          id="empty-list-placeholder"
        >
          <HelpCircle className="w-12 h-12 stroke-1 text-slate-700 mb-2" />
          <p className="font-bold text-slate-400 text-xs">LIST_EMPTY</p>
          <p className="text-[10px] text-slate-600 mt-1">ALLOCATE_NODES_TO_START_SIMULATION</p>
        </motion.div>
      ) : (
        <div className="relative flex flex-row items-center justify-start gap-x-2 py-16 px-4 min-w-max" id="visualizer-nodes-row">
          <AnimatePresence mode="popLayout">
            {nodes.map((node, index) => {
              const nodePointers = getPointersForNode(node.id);
              const isActive = isNodeActive(node.id);
              const isTarget = node.id === targetNodeId;
              const isNew = pointers.newNode === node.id;

              // Compute custom border / shadow styling
              let nodeStyle = 'border-slate-700 bg-slate-900/40 text-slate-300';
              if (isNew) {
                nodeStyle = 'border-violet-500 bg-violet-950/40 text-violet-200';
              } else if (isTarget) {
                nodeStyle = 'border-amber-500 bg-amber-950/40 text-amber-200';
              } else if (isActive) {
                nodeStyle = 'border-emerald-500 bg-emerald-950/40 text-emerald-300';
              }

              return (
                <React.Fragment key={node.id}>
                  {/* Node Wrapper containing Floating Pointers + Memory Box */}
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 30, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6, y: -20 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                    className="relative flex flex-col items-center"
                    id={`node-wrapper-${node.id}`}
                  >
                    {/* Floating Pointers (Head, Tail, temp, etc.) */}
                    <div className="absolute -top-12 flex flex-col gap-1 items-center z-10 min-h-[40px] justify-end" id={`pointers-${node.id}`}>
                      <AnimatePresence>
                        {nodePointers.map((ptr) => (
                          <motion.span
                            key={ptr.name}
                            initial={{ scale: 0, y: 5 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0 }}
                            className={`px-1.5 py-0.5 rounded-none text-[9px] font-bold uppercase tracking-widest ${ptr.color}`}
                          >
                            {ptr.name}
                          </motion.span>
                        ))}
                      </AnimatePresence>
                      {nodePointers.length > 0 && (
                        <motion.div
                          animate={{ y: [0, 2, 0] }}
                          transition={{ repeat: Infinity, duration: 1.5 }}
                          className="w-1.5 h-1.5 bg-slate-500 rotate-45 mt-0.5"
                        ></motion.div>
                      )}
                    </div>

                    {/* Node Box */}
                    <div className={`flex flex-col rounded-none border-2 overflow-hidden transition-all duration-300 ${nodeStyle}`} id={`node-card-${node.id}`}>
                      {/* Memory Address Tag (Above data) */}
                      <div className="bg-[#161B22] border-b border-[#1F2937] px-3 py-1 text-center font-mono text-[10px] text-slate-400">
                        {node.address}
                      </div>

                      {/* Text-book visual layout */}
                      <div className="flex flex-row items-stretch h-14 font-mono text-sm">
                        {/* Prev Pointer Field (Only for Doubly) */}
                        {listType === 'doubly' && (
                          <div className="flex items-center justify-center px-2 bg-black/40 border-r border-[#1F2937] text-slate-400 text-xs w-10">
                            {node.prevId ? (
                              <span className="text-indigo-400 font-semibold">•</span>
                            ) : (
                              <span className="text-slate-600 text-[9px]">NULL</span>
                            )}
                          </div>
                        )}

                        {/* Node Value Panel */}
                        <div className="flex items-center justify-center px-4 font-bold text-slate-200 bg-transparent text-base min-w-[50px]">
                          {node.value}
                        </div>

                        {/* Next Pointer Field */}
                        <div className="flex items-center justify-center px-2 bg-black/40 border-l border-[#1F2937] text-slate-400 text-xs w-10">
                          {node.nextId ? (
                            <span className="text-emerald-400 font-semibold">
                              {nodes.find((n) => n.id === node.nextId)?.address.slice(2) || '•'}
                            </span>
                          ) : (
                            <span className="text-slate-600 text-[9px]">NULL</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Index Tag */}
                    <div className="text-[9px] font-mono font-bold text-slate-500 mt-2">
                      IDX_{index.toString().padStart(2, '0')}
                    </div>
                  </motion.div>

                  {/* Connection Arrows between adjacent nodes */}
                  {index < nodes.length - 1 && (
                    <motion.div
                      layout
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      className="flex items-center justify-center px-2 h-20"
                      id={`arrow-${index}`}
                    >
                      {listType === 'doubly' ? (
                        <div className="flex flex-col items-center">
                          <ArrowLeftRight className="w-5 h-5 text-indigo-500 animate-pulse" />
                          <span className="text-[8px] font-mono text-indigo-400 mt-0.5">prev_next</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center">
                          <ArrowRight className="w-5 h-5 text-emerald-500 animate-pulse" />
                          <span className="text-[8px] font-mono text-emerald-400 mt-0.5">next</span>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Final NULL indicator (Only for non-circular) */}
                  {index === nodes.length - 1 && listType !== 'circular' && (
                    <motion.div
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-1 pl-2 h-20"
                      id="null-pointer-indicator"
                    >
                      <ArrowRight className="w-5 h-5 text-slate-700" />
                      <div className="px-2 py-1 bg-amber-950/30 border border-amber-600 text-amber-500 rounded-none text-xs font-mono font-bold">
                        NULL
                      </div>
                    </motion.div>
                  )}
                </React.Fragment>
              );
            })}
          </AnimatePresence>

          {/* Curved return arrow for Circular Linked List */}
          {listType === 'circular' && nodes.length > 0 && (
            <div className="absolute left-0 right-0 -bottom-10 h-10 flex items-center justify-center z-0 pointer-events-none" id="circular-return-container">
              <svg className="w-full h-12" style={{ overflow: 'visible' }}>
                <defs>
                  <marker
                    id="arrowhead"
                    markerWidth="6"
                    markerHeight="6"
                    refX="5"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0,0 L0,6 L6,3 Z" fill="#e11d48" />
                  </marker>
                </defs>
                {/* Visual loop connection path */}
                <path
                  d={`M ${nodes.length * 110 + (nodes.length - 1) * 32 - 40} 0 
                     C ${nodes.length * 110 + (nodes.length - 1) * 32} 50, 
                       -20 50, 
                       40 0`}
                  fill="none"
                  stroke="#e11d48"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  markerEnd="url(#arrowhead)"
                  className="animate-pulse"
                />
                <text
                  x="50%"
                  y="35"
                  textAnchor="middle"
                  fill="#e11d48"
                  className="text-[9px] font-bold font-mono uppercase tracking-wider"
                >
                  {`CIRCULAR_LOOP -> BACK TO HEAD (${nodes[0].address})`}
                </text>
              </svg>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
