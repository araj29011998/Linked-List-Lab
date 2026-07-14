import React from 'react';
import { BookOpen, CheckCircle, Award, RefreshCw, Star } from 'lucide-react';
import { LabTask, ListNode } from '../types';
import { LAB_TASKS } from '../constants';

interface LabManualProps {
  nodes: ListNode[];
  currentTaskId: string | null;
  selectTask: (taskId: string) => void;
  resetToTaskDefault: (task: LabTask) => void;
}

export const LabManual: React.FC<LabManualProps> = ({
  nodes,
  currentTaskId,
  selectTask,
  resetToTaskDefault,
}) => {
  const activeTask = LAB_TASKS.find((t) => t.id === currentTaskId) || null;

  // Helper to format the current node list as a string
  const getCurrentListString = () => {
    if (nodes.length === 0) return 'Empty';
    return nodes.map((n) => n.value).join(' -> ');
  };

  // Check if current list state matches the expected output of active task
  const isTaskCompleted = () => {
    if (!activeTask) return false;

    // Check by values
    const currentValues = nodes.map((n) => n.value);
    
    if (activeTask.id === 'task_1') {
      // expected: 42 -> 10 -> 20 -> 30
      return JSON.stringify(currentValues) === JSON.stringify([42, 10, 20, 30]);
    }
    if (activeTask.id === 'task_2') {
      // expected: 5 -> 12 -> 8 -> 99
      return JSON.stringify(currentValues) === JSON.stringify([5, 12, 8, 99]);
    }
    if (activeTask.id === 'task_3') {
      // expected: 4 -> 3 -> 2 -> 1 (assuming start from [1,2,3,4] and reverse)
      return JSON.stringify(currentValues) === JSON.stringify([4, 3, 2, 1]);
    }
    if (activeTask.id === 'task_4') {
      // expected delete head of [100,200,300] -> [200, 300]
      return JSON.stringify(currentValues) === JSON.stringify([200, 300]);
    }

    return false;
  };

  const taskCompleted = isTaskCompleted();

  return (
    <div className="bg-[#0D1117] border border-[#1F2937] p-4 shadow-none h-full flex flex-col rounded-none" id="lab-manual-container">
      {/* Title */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 mb-3" id="lab-manual-header">
        <BookOpen className="w-4 h-4 text-emerald-400" />
        <div>
          <h3 className="font-bold text-slate-300 text-xs font-mono uppercase tracking-wider">Lab Assignment Desk</h3>
          <p className="text-[9px] text-slate-500 font-mono uppercase">Solve tasks to confirm memory references</p>
        </div>
      </div>

      {/* Task Selector List */}
      <div className="grid grid-cols-2 gap-2 mb-3" id="lab-tasks-grid">
        {LAB_TASKS.map((task) => {
          const isActive = task.id === currentTaskId;
          return (
            <button
              key={task.id}
              onClick={() => selectTask(task.id)}
              className={`flex flex-col text-left p-2 rounded-none border text-xs transition-all cursor-pointer ${
                isActive
                  ? 'border-emerald-500 bg-emerald-950/30 shadow-none ring-1 ring-emerald-900'
                  : 'border-slate-800 bg-[#161B22]/50 hover:bg-[#1F2937]/50'
              }`}
              id={`task-btn-${task.id}`}
            >
              <div className="flex justify-between items-center w-full mb-1">
                <span className={`font-semibold font-mono text-[10px] ${isActive ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {task.title.split(': ')[1]}
                </span>
                <span className={`px-1.5 py-0.5 rounded-none text-[8px] font-mono font-bold uppercase ${
                  task.difficulty === 'Easy' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900' :
                  task.difficulty === 'Medium' ? 'bg-amber-950 text-amber-400 border border-amber-900' : 'bg-rose-950 text-rose-400 border border-rose-900'
                }`}>
                  {task.difficulty}
                </span>
              </div>
              <span className="text-[9px] text-slate-500 font-mono line-clamp-1 uppercase">{task.description}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Task Details */}
      {activeTask ? (
        <div className="flex-1 flex flex-col justify-between" id="lab-task-details">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-300 text-[10px] uppercase font-mono tracking-wider flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 animate-pulse" />
                Task: {activeTask.title}
              </h4>
              <button
                onClick={() => resetToTaskDefault(activeTask)}
                className="flex items-center gap-1 text-[9px] font-mono text-emerald-400 hover:text-emerald-300 font-bold px-2 py-0.5 bg-[#161B22] hover:bg-[#1F2937] border border-slate-800 transition-all rounded-none cursor-pointer"
                id="reset-task-btn"
              >
                <RefreshCw className="w-3 h-3 text-emerald-400" /> [LOAD_INIT]
              </button>
            </div>

            <div className="space-y-1.5 text-xs text-slate-400 font-mono">
              <p><strong>[OBJECTIVE]:</strong> {activeTask.objective}</p>
              <p className="bg-black/40 p-2 border border-slate-900 rounded-none font-mono text-[9px] text-slate-400">
                <strong>[EXPECTED]:</strong> {activeTask.expectedResult}
              </p>
            </div>

            {/* Live comparison bar */}
            <div className="border-t border-slate-800 pt-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
                <span className="text-slate-500">YOUR_HEAP_STATE:</span>
                <span className={`font-mono font-bold ${taskCompleted ? 'text-emerald-400' : 'text-amber-500'}`}>
                  {getCurrentListString()}
                </span>
              </div>

              {/* Progress Indicator */}
              <div className="w-full bg-[#161B22] border border-slate-800 h-2 rounded-none overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    taskCompleted ? 'w-full bg-emerald-500' : 'w-2/3 bg-amber-500'
                  }`}
                ></div>
              </div>
            </div>
          </div>

          {/* Validation Banner */}
          <div className="mt-4">
            {taskCompleted ? (
              <div className="flex items-center gap-2.5 p-3 bg-emerald-950/20 border border-emerald-800/40 rounded-none animate-bounce" id="success-badge-banner">
                <Award className="w-7 h-7 text-emerald-400 shrink-0" />
                <div>
                  <h5 className="font-bold text-emerald-300 text-xs font-mono">VERIFICATION_SUCCESSFUL</h5>
                  <p className="text-[10px] text-emerald-500 font-mono">MEMORY_REFERENCES_VALIDATED_OK.</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 p-3 bg-black/40 border border-slate-900 rounded-none" id="pending-badge-banner">
                <CheckCircle className="w-5 h-5 text-slate-700 shrink-0" />
                <div>
                  <h5 className="font-bold text-slate-500 text-xs font-mono">ASSIGNMENT_PENDING</h5>
                  <p className="text-[10px] text-slate-600 font-mono">RUN_OPERATIONS_TO_RESOLVE_POINTER_MAP.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-500 py-6 font-mono text-[10px]" id="no-task-placeholder">
          <p className="uppercase tracking-wider">SELECT_CHALLENGE_TO_BEGIN_EVAL</p>
        </div>
      )}
    </div>
  );
};
