import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Cpu, HelpCircle, Layers, Grid } from 'lucide-react';
import { ListNode } from '../types';

interface MemoryMapProps {
  nodes: ListNode[];
}

export const MemoryMap: React.FC<MemoryMapProps> = ({ nodes }) => {
  const [activeTab, setActiveTab] = useState<'ram' | 'comparison'>('ram');

  // Simulated 48 blocks of RAM (6 columns x 8 rows)
  // We'll generate stable simulated addresses and map our nodes to specific cells
  const totalBlocks = 48;
  const generateRamGrid = () => {
    const grid = [];
    const baseAddress = 0x1A40;

    for (let i = 0; i < totalBlocks; i++) {
      const addressHex = `0x${(baseAddress + i * 4).toString(16).toUpperCase()}`;
      
      // Check if a list node is simulated at this address
      // We map node index to a fixed position in the RAM grid to look realistically fragmented
      const nodeIndex = nodes.findIndex((n) => n.address === addressHex);
      const isAllocated = nodeIndex !== -1;
      const associatedNode = isAllocated ? nodes[nodeIndex] : null;

      grid.push({
        index: i,
        address: addressHex,
        isAllocated,
        node: associatedNode,
      });
    }
    return grid;
  };

  const ramGrid = generateRamGrid();

  return (
    <div className="bg-[#0D1117] border border-[#1F2937] p-4 shadow-none rounded-none" id="memory-map-container">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3" id="memory-map-header">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-emerald-400" />
          <div>
            <h3 className="font-bold text-slate-300 text-xs font-mono uppercase tracking-wider">Hardware Memory Simulator</h3>
            <p className="text-[9px] text-slate-500 font-mono uppercase">Heap Allocation & Pointer Map</p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex gap-1 p-0.5 bg-black/40 border border-slate-800 rounded-none text-[10px] font-mono" id="memory-map-tabs">
          <button
            onClick={() => setActiveTab('ram')}
            className={`px-2.5 py-0.5 rounded-none font-medium transition-all cursor-pointer ${
              activeTab === 'ram'
                ? 'bg-[#1F2937] text-emerald-400 border border-slate-700 font-bold'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            RAM_MAP
          </button>
          <button
            onClick={() => setActiveTab('comparison')}
            className={`px-2.5 py-0.5 rounded-none font-medium transition-all cursor-pointer ${
              activeTab === 'comparison'
                ? 'bg-[#1F2937] text-emerald-400 border border-slate-700 font-bold'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            ARRAY_VS_LIST
          </button>
        </div>
      </div>

      {activeTab === 'ram' ? (
        <div id="ram-tab-content">
          <p className="text-[11px] text-slate-400 mb-3 leading-relaxed font-mono">
            A **Linked List** resides non-contiguously in the Heap. Notice how nodes are randomly scattered
            across memory addresses. Each node stores the pointer address pointing to the next node, linking them logically.
          </p>

          {/* Grid Layout */}
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 bg-black/40 p-2 rounded-none border border-slate-900 max-h-[220px] overflow-y-auto" id="ram-grid">
            {ramGrid.map((cell) => (
              <div
                key={cell.address}
                className={`flex flex-col items-center justify-between p-1 rounded-none border text-center transition-all ${
                  cell.isAllocated
                    ? 'bg-emerald-950/40 border-emerald-500 text-emerald-300 ring-1 ring-emerald-900 scale-[1.01]'
                    : 'bg-transparent border-slate-900 text-slate-600 hover:bg-[#161B22]'
                }`}
                title={`Address: ${cell.address}`}
                id={`ram-cell-${cell.index}`}
              >
                {/* Simulated address snippet */}
                <span className={`text-[8px] font-mono font-medium ${cell.isAllocated ? 'text-emerald-400' : 'text-slate-600'}`}>
                  {cell.address.slice(2)}
                </span>

                {/* Simulated contents */}
                {cell.isAllocated ? (
                  <div className="flex flex-col mt-0.5">
                    <span className="font-bold text-[10px] text-emerald-300">{cell.node?.value}</span>
                    <span className="text-[6px] font-mono text-slate-500">
                      nxt:{cell.node?.nextId ? nodes.find(n => n.id === cell.node?.nextId)?.address.slice(2) : '00'}
                    </span>
                  </div>
                ) : (
                  <span className="text-[8px] font-mono text-slate-800 my-0.5">00</span>
                )}
              </div>
            ))}
          </div>

          {/* Key Indicators */}
          <div className="flex justify-between items-center mt-3 text-[9px] text-slate-500 font-medium font-mono uppercase tracking-wider" id="ram-key-indicators">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-emerald-950/40 border border-emerald-500 inline-block"></span>
              Allocated Node
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-transparent border border-slate-900 inline-block"></span>
              Free Heap (0x00)
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-3" id="comparison-tab-content">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" id="comparison-grids">
            {/* Array Box */}
            <div className="p-3 bg-red-950/20 rounded-none border border-red-900/40">
              <h4 className="font-bold text-red-400 flex items-center gap-1 mb-1.5 font-mono uppercase tracking-wider text-xs">
                <Grid className="w-3.5 h-3.5" /> Array (Contiguous)
              </h4>
              <ul className="space-y-1 text-slate-400 leading-relaxed list-disc list-inside font-mono text-[10px]">
                <li>Consecutive blocks in memory.</li>
                <li>O(1) Access via pointer arithmetic.</li>
                <li>O(N) Insertion/Deletion (shift).</li>
                <li>Static layout size.</li>
              </ul>
            </div>

            {/* Linked List Box */}
            <div className="p-3 bg-emerald-950/20 rounded-none border border-emerald-900/40">
              <h4 className="font-bold text-emerald-400 flex items-center gap-1 mb-1.5 font-mono uppercase tracking-wider text-xs">
                <Layers className="w-3.5 h-3.5" /> Linked List
              </h4>
              <ul className="space-y-1 text-slate-400 leading-relaxed list-disc list-inside font-mono text-[10px]">
                <li>Non-contiguous blocks in Heap.</li>
                <li>O(N) Access via sequential traversal.</li>
                <li>O(1) Insertion/Deletion (pointer only).</li>
                <li>Dynamic size expansion.</li>
              </ul>
            </div>
          </div>

          <div className="p-2 bg-black/40 border border-slate-900 rounded-none text-[10px] text-slate-400 leading-normal font-mono" id="complexity-lab-hint">
            <strong>[LAB_INSIGHT]:</strong> Because arrays are contiguous, CPU caching is extremely efficient. Linked lists suffer from cache misses because sequential nodes lie in unpredictable heap sectors.
          </div>
        </div>
      )}
    </div>
  );
};
