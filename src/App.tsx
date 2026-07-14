import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Trash2,
  Search,
  RefreshCw,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Info,
  Layers,
  Sparkles,
  ArrowRightLeft,
  ChevronRight,
  Lightbulb,
  Award
} from 'lucide-react';
import { ListNode, PointerState, AnimationStep, ListType, CodeLanguage, LabTask } from './types';
import { CODE_TEMPLATES, COMPLEXITY_INFO, LAB_TASKS, PRESET_LISTS } from './constants';
import { Visualizer } from './components/Visualizer';
import { CodePlayground } from './components/CodePlayground';
import { MemoryMap } from './components/MemoryMap';
import { LabManual } from './components/LabManual';

// Helper to generate memory addresses
const generateHexAddress = (): string => {
  return '0x' + (Math.floor(Math.random() * 24500) + 0x1A40).toString(16).toUpperCase();
};

export default function App() {
  // --- STATE DECLARATIONS ---
  const [listType, setListType] = useState<ListType>('singly');
  const [nodes, setNodes] = useState<ListNode[]>([]);
  const [pointers, setPointers] = useState<PointerState>({
    head: null,
    tail: null,
    curr: null,
    prev: null,
    temp: null,
    newNode: null,
  });

  // Simulator controls
  const [inputValue, setInputValue] = useState<string>('42');
  const [indexValue, setIndexValue] = useState<string>('1');
  const [searchValue, setSearchValue] = useState<string>('20');
  const [activeOperation, setActiveOperation] = useState<string>('idle');
  const [codeLanguage, setCodeLanguage] = useState<CodeLanguage>('cpp');

  // Animation queue state
  const [animationSteps, setAnimationSteps] = useState<AnimationStep[]>([]);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(1000); // Step delay

  // Active lab task assignment tracking
  const [activeTaskId, setActiveTaskId] = useState<string | null>('task_1');

  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  // --- INITIALIZER ---
  // Seed with standard Singly list for immediate visualization
  useEffect(() => {
    resetListWithValues([10, 20, 30], 'singly');
  }, []);

  // Helper to quickly rebuild a linked list from primitive values
  const resetListWithValues = (values: number[], type: ListType = listType) => {
    setIsPlaying(false);
    if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);

    if (values.length === 0) {
      setNodes([]);
      setPointers({ head: null, tail: null, curr: null, prev: null, temp: null, newNode: null });
      setAnimationSteps([]);
      setCurrentStepIdx(-1);
      setActiveOperation('idle');
      return;
    }

    const newNodes: ListNode[] = [];
    const addresses = Array.from({ length: values.length }, () => generateHexAddress());

    for (let i = 0; i < values.length; i++) {
      newNodes.push({
        id: `node-${Date.now()}-${i}`,
        value: values[i],
        address: addresses[i],
        nextId: i < values.length - 1 ? `node-placeholder-${i + 1}` : null,
        prevId: i > 0 ? `node-placeholder-${i - 1}` : null,
      });
    }

    // Resolve structural indices
    for (let i = 0; i < newNodes.length; i++) {
      if (i < newNodes.length - 1) {
        newNodes[i].nextId = newNodes[i + 1].id;
      } else {
        newNodes[i].nextId = type === 'circular' ? newNodes[0].id : null;
      }

      if (i > 0) {
        newNodes[i].prevId = newNodes[i - 1].id;
      } else {
        newNodes[i].prevId = null;
      }
    }

    setNodes(newNodes);
    setPointers({
      head: newNodes[0].id,
      tail: newNodes[newNodes.length - 1].id,
      curr: null,
      prev: null,
      temp: null,
      newNode: null,
    });
    setAnimationSteps([]);
    setCurrentStepIdx(-1);
    setActiveOperation('idle');
  };

  // Switch structure type
  const handleListTypeChange = (type: ListType) => {
    setListType(type);
    const currentVals = nodes.map((n) => n.value);
    resetListWithValues(currentVals.length > 0 ? currentVals : [10, 20, 30], type);
  };

  // Set preset list values
  const handleLoadPreset = (values: number[]) => {
    resetListWithValues(values, listType);
  };

  // --- ANIMATION GENERATORS ---

  // 1. Insert At Head Animation Steps
  const compileInsertHeadSteps = (val: number) => {
    const steps: AnimationStep[] = [];
    const newId = `new-node-${Date.now()}`;
    const newAddr = generateHexAddress();
    const currNodes = [...nodes];

    // Node blueprint
    const newlyCreatedNode: ListNode = {
      id: newId,
      value: val,
      address: newAddr,
      nextId: null,
      prevId: null,
    };

    // Step 0: Idle / Initial
    steps.push({
      nodes: [...currNodes],
      pointers: { head: nodes[0]?.id || null, tail: nodes[nodes.length - 1]?.id || null, curr: null, prev: null, temp: null, newNode: null },
      highlightedLine: 0,
      explanation: "Begin 'Insert at Head' function.",
      actionType: 'idle',
      targetNodeId: null,
    });

    // Step 1: Create new node on heap
    const stateAfterCreation = [newlyCreatedNode, ...currNodes];
    steps.push({
      nodes: stateAfterCreation,
      pointers: { head: nodes[0]?.id || null, tail: nodes[nodes.length - 1]?.id || null, curr: null, prev: null, temp: null, newNode: newId },
      highlightedLine: 1,
      explanation: `Allocated a new Node at dynamic Heap address ${newAddr} with storage value ${val}.`,
      actionType: 'insert',
      targetNodeId: newId,
    });

    // Step 2: Set newNode->next = head
    const stateAfterLinking = stateAfterCreation.map((node) => {
      if (node.id === newId) {
        return { ...node, nextId: nodes[0]?.id || (listType === 'circular' ? newId : null) };
      }
      return node;
    });
    steps.push({
      nodes: stateAfterLinking,
      pointers: { head: nodes[0]?.id || null, tail: nodes[nodes.length - 1]?.id || null, curr: null, prev: null, temp: null, newNode: newId },
      highlightedLine: 2,
      explanation: `Points new node's next link pointer to the current head (${nodes[0] ? nodes[0].address : 'NULL'}).`,
      actionType: 'insert',
      targetNodeId: newId,
    });

    // Step 3 (For doubly, link head->prev = newNode)
    if (listType === 'doubly' && nodes.length > 0) {
      const stateDoubleLink = stateAfterLinking.map((node) => {
        if (node.id === nodes[0].id) {
          return { ...node, prevId: newId };
        }
        return node;
      });
      steps.push({
        nodes: stateDoubleLink,
        pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: null, newNode: newId },
        highlightedLine: 3,
        explanation: `Since this is a Doubly list, link current head's previous pointer back to the new node.`,
        actionType: 'insert',
        targetNodeId: nodes[0].id,
      });
    }

    // Circular tail pointer update
    if (listType === 'circular' && nodes.length > 0) {
      const tailNode = nodes[nodes.length - 1];
      const stateCircularTail = stateAfterLinking.map((node) => {
        if (node.id === tailNode.id) {
          return { ...node, nextId: newId };
        }
        return node;
      });
      steps.push({
        nodes: stateCircularTail,
        pointers: { head: nodes[0].id, tail: tailNode.id, curr: null, prev: null, temp: null, newNode: newId },
        highlightedLine: 4,
        explanation: `For Circular Linked List, traverse to the tail and update its next link to wrap around back to the new head.`,
        actionType: 'insert',
        targetNodeId: tailNode.id,
      });
    }

    // Step 4: head = newNode
    const finalNodes = [...stateAfterLinking];
    if (listType === 'doubly' && nodes.length > 0) {
      finalNodes[1] = { ...finalNodes[1], prevId: newId };
    }
    if (listType === 'circular' && nodes.length > 0) {
      finalNodes[finalNodes.length - 1] = { ...finalNodes[finalNodes.length - 1], nextId: newId };
    }

    steps.push({
      nodes: finalNodes,
      pointers: { head: newId, tail: nodes.length > 0 ? nodes[nodes.length - 1].id : newId, curr: null, prev: null, temp: null, newNode: null },
      highlightedLine: listType === 'circular' ? 5 : listType === 'doubly' ? 4 : 3,
      explanation: `Set head reference variable to point directly to the new node. Insertion complete!`,
      actionType: 'success',
      targetNodeId: newId,
    });

    return steps;
  };

  // 2. Insert At Tail Animation Steps
  const compileInsertTailSteps = (val: number) => {
    const steps: AnimationStep[] = [];
    const newId = `new-node-${Date.now()}`;
    const newAddr = generateHexAddress();

    const newlyCreatedNode: ListNode = {
      id: newId,
      value: val,
      address: newAddr,
      nextId: listType === 'circular' ? (nodes[0]?.id || newId) : null,
      prevId: null,
    };

    // Step 0: Idle
    steps.push({
      nodes: [...nodes],
      pointers: { head: nodes[0]?.id || null, tail: nodes[nodes.length - 1]?.id || null, curr: null, prev: null, temp: null, newNode: null },
      highlightedLine: 0,
      explanation: "Begin 'Insert at Tail' function.",
      actionType: 'idle',
      targetNodeId: null,
    });

    // Step 1: Create newNode
    steps.push({
      nodes: [...nodes, newlyCreatedNode],
      pointers: { head: nodes[0]?.id || null, tail: nodes[nodes.length - 1]?.id || null, curr: null, prev: null, temp: null, newNode: newId },
      highlightedLine: 1,
      explanation: `Allocated a new tail Node at Heap address ${newAddr} with data ${val}.`,
      actionType: 'insert',
      targetNodeId: newId,
    });

    if (nodes.length === 0) {
      steps.push({
        nodes: [newlyCreatedNode],
        pointers: { head: newId, tail: newId, curr: null, prev: null, temp: null, newNode: null },
        highlightedLine: 3,
        explanation: "List was empty. Assigned head reference variable to the new node.",
        actionType: 'success',
        targetNodeId: newId,
      });
      return steps;
    }

    // Step 2: Initialize temp = head
    steps.push({
      nodes: [...nodes, newlyCreatedNode],
      pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: nodes[0].id, newNode: newId },
      highlightedLine: 5,
      explanation: "Set iterator 'temp' pointer to point to 'head' node.",
      actionType: 'traverse',
      targetNodeId: nodes[0].id,
    });

    // Traversal steps to find the tail node
    for (let i = 0; i < nodes.length - 1; i++) {
      steps.push({
        nodes: [...nodes, newlyCreatedNode],
        pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: nodes[i + 1].id, newNode: newId },
        highlightedLine: 7,
        explanation: `Since temp->next is not NULL, shift 'temp' pointer forward to node at address ${nodes[i + 1].address}.`,
        actionType: 'traverse',
        targetNodeId: nodes[i + 1].id,
      });
    }

    // Link temp->next = newNode
    const linkedNodes = nodes.map((node, idx) => {
      if (idx === nodes.length - 1) {
        return { ...node, nextId: newId };
      }
      return node;
    });

    const withNewNode = [...linkedNodes, newlyCreatedNode];

    steps.push({
      nodes: withNewNode,
      pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: nodes[nodes.length - 1].id, newNode: newId },
      highlightedLine: 9,
      explanation: `Found physical tail. Pointed tail node's next address link to the new node (${newAddr}).`,
      actionType: 'insert',
      targetNodeId: nodes[nodes.length - 1].id,
    });

    // If doubly, hook back link: newNode->prev = temp
    if (listType === 'doubly') {
      const doublyNodes = withNewNode.map((node) => {
        if (node.id === newId) {
          return { ...node, prevId: nodes[nodes.length - 1].id };
        }
        return node;
      });
      steps.push({
        nodes: doublyNodes,
        pointers: { head: nodes[0].id, tail: newId, curr: null, prev: null, temp: nodes[nodes.length - 1].id, newNode: null },
        highlightedLine: 10,
        explanation: `Pointed new node's previous link pointer back to the old tail.`,
        actionType: 'insert',
        targetNodeId: newId,
      });
    }

    // Final clean state with updated tail
    const finalNodes = withNewNode.map((node) => {
      if (node.id === newId) {
        return {
          ...node,
          prevId: listType === 'doubly' ? nodes[nodes.length - 1].id : null,
          nextId: listType === 'circular' ? nodes[0].id : null,
        };
      }
      return node;
    });

    steps.push({
      nodes: finalNodes,
      pointers: { head: nodes[0].id, tail: newId, curr: null, prev: null, temp: null, newNode: null },
      highlightedLine: 11,
      explanation: "Assigned tail variable pointer to newly appended node. Success!",
      actionType: 'success',
      targetNodeId: newId,
    });

    return steps;
  };

  // 3. Delete Head Animation Steps
  const compileDeleteHeadSteps = () => {
    const steps: AnimationStep[] = [];

    // Step 0: Initial
    steps.push({
      nodes: [...nodes],
      pointers: { head: nodes[0]?.id || null, tail: nodes[nodes.length - 1]?.id || null, curr: null, prev: null, temp: null, newNode: null },
      highlightedLine: 0,
      explanation: "Begin 'Delete Head' function.",
      actionType: 'idle',
      targetNodeId: null,
    });

    if (nodes.length === 0) {
      steps.push({
        nodes: [],
        pointers: { head: null, tail: null, curr: null, prev: null, temp: null, newNode: null },
        highlightedLine: 1,
        explanation: "List is already empty. Operation terminated.",
        actionType: 'idle',
        targetNodeId: null,
      });
      return steps;
    }

    // Step 1: temp = head
    steps.push({
      nodes: [...nodes],
      pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: nodes[0].id, newNode: null },
      highlightedLine: 2,
      explanation: `Preserved head node reference in 'temp' variable before disconnecting to prevent memory leak.`,
      actionType: 'traverse',
      targetNodeId: nodes[0].id,
    });

    if (nodes.length === 1) {
      steps.push({
        nodes: [],
        pointers: { head: null, tail: null, curr: null, prev: null, temp: null, newNode: null },
        highlightedLine: 3,
        explanation: "Only one node existed. Freeing it results in an empty list.",
        actionType: 'success',
        targetNodeId: null,
      });
      return steps;
    }

    // Step 2: head = head->next
    const secondNodeId = nodes[1].id;
    steps.push({
      nodes: [...nodes],
      pointers: { head: secondNodeId, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: nodes[0].id, newNode: null },
      highlightedLine: 3,
      explanation: `Advanced head pointer to the second node (${nodes[1].address}).`,
      actionType: 'delete',
      targetNodeId: secondNodeId,
    });

    // Step 3 (For Doubly list, link new head->prev = null)
    let stateDoubleClean = [...nodes];
    if (listType === 'doubly') {
      stateDoubleClean = nodes.map((node, idx) => {
        if (idx === 1) return { ...node, prevId: null };
        return node;
      });
      steps.push({
        nodes: stateDoubleClean,
        pointers: { head: secondNodeId, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: nodes[0].id, newNode: null },
        highlightedLine: 4,
        explanation: "Cleared previous link reference of new head node for Doubly List.",
        actionType: 'delete',
        targetNodeId: secondNodeId,
      });
    }

    // Step 4 (For Circular, traverse and update tail->next = head)
    let stateCircularClean = [...stateDoubleClean];
    if (listType === 'circular') {
      stateCircularClean = stateDoubleClean.map((node, idx) => {
        if (idx === nodes.length - 1) return { ...node, nextId: secondNodeId };
        return node;
      });
      steps.push({
        nodes: stateCircularClean,
        pointers: { head: secondNodeId, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: nodes[0].id, newNode: null },
        highlightedLine: 5,
        explanation: "Updated tail's next pointer in circular structure to seal loop around new head.",
        actionType: 'delete',
        targetNodeId: nodes[nodes.length - 1].id,
      });
    }

    // Step 5: free temp / remove from list state
    const finalListNodes = stateCircularClean.slice(1);
    steps.push({
      nodes: finalListNodes,
      pointers: { head: secondNodeId, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: null, newNode: null },
      highlightedLine: 4,
      explanation: `Deallocated memory of original head node. Head node deleted successfully.`,
      actionType: 'success',
      targetNodeId: null,
    });

    return steps;
  };

  // 4. Reverse Linked List Animation Steps
  const compileReverseSteps = () => {
    const steps: AnimationStep[] = [];

    // Step 0: Initial
    steps.push({
      nodes: [...nodes],
      pointers: { head: nodes[0]?.id || null, tail: nodes[nodes.length - 1]?.id || null, curr: null, prev: null, temp: null, newNode: null },
      highlightedLine: 0,
      explanation: "Begin list reversal algorithm.",
      actionType: 'idle',
      targetNodeId: null,
    });

    if (nodes.length <= 1) {
      steps.push({
        nodes: [...nodes],
        pointers: { head: nodes[0]?.id || null, tail: nodes[nodes.length - 1]?.id || null, curr: null, prev: null, temp: null, newNode: null },
        highlightedLine: 1,
        explanation: "Reversing a list of length <= 1 requires no operations.",
        actionType: 'success',
        targetNodeId: null,
      });
      return steps;
    }

    // Step 1: Initialize pointers
    // prev = null, curr = head, nextNode = null
    let prevPtrId: string | null = null;
    let currPtrId: string | null = nodes[0].id;
    let nextNodePtrId: string | null = null;

    steps.push({
      nodes: [...nodes],
      pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: currPtrId, prev: null, temp: null, newNode: null },
      highlightedLine: 1,
      explanation: "Set iterator 'curr' pointer to head and 'prev' pointer to NULL.",
      actionType: 'traverse',
      targetNodeId: currPtrId,
    });

    // Duplicate nodes to mutate connections step-by-step
    let mutatedNodes = nodes.map(n => ({ ...n }));

    // Loop through nodes
    let loopCount = 0;
    while (currPtrId !== null && loopCount < nodes.length) {
      const currentNodeIdx = mutatedNodes.findIndex(n => n.id === currPtrId);
      const currNode = mutatedNodes[currentNodeIdx];
      nextNodePtrId = currNode.nextId;

      // a. nextNode = curr->next
      steps.push({
        nodes: mutatedNodes.map(n => ({ ...n })),
        pointers: {
          head: nodes[0].id,
          tail: nodes[nodes.length - 1].id,
          curr: currPtrId,
          prev: prevPtrId,
          temp: nextNodePtrId, // using temp pointer for nextNode in UI
          newNode: null
        },
        highlightedLine: 5,
        explanation: `Stored address of successor node (${nextNodePtrId ? mutatedNodes.find(n => n.id === nextNodePtrId)?.address : 'NULL'}) in temporary variable.`,
        actionType: 'traverse',
        targetNodeId: currPtrId,
      });

      // b. curr->next = prev
      mutatedNodes = mutatedNodes.map((node) => {
        if (node.id === currPtrId) {
          return { ...node, nextId: prevPtrId };
        }
        return node;
      });

      steps.push({
        nodes: mutatedNodes.map(n => ({ ...n })),
        pointers: {
          head: nodes[0].id,
          tail: nodes[nodes.length - 1].id,
          curr: currPtrId,
          prev: prevPtrId,
          temp: nextNodePtrId,
          newNode: null
        },
        highlightedLine: 6,
        explanation: `Reversed pointer link. Current node's next field is now pointing to previous node (${prevPtrId ? mutatedNodes.find(n => n.id === prevPtrId)?.address : 'NULL'}).`,
        actionType: 'swap',
        targetNodeId: currPtrId,
      });

      // c. prev = curr
      prevPtrId = currPtrId;

      steps.push({
        nodes: mutatedNodes.map(n => ({ ...n })),
        pointers: {
          head: nodes[0].id,
          tail: nodes[nodes.length - 1].id,
          curr: currPtrId,
          prev: prevPtrId,
          temp: nextNodePtrId,
          newNode: null
        },
        highlightedLine: 7,
        explanation: `Shifted 'prev' iterator forward to current node.`,
        actionType: 'traverse',
        targetNodeId: currPtrId,
      });

      // d. curr = nextNode
      currPtrId = nextNodePtrId;

      steps.push({
        nodes: mutatedNodes.map(n => ({ ...n })),
        pointers: {
          head: nodes[0].id,
          tail: nodes[nodes.length - 1].id,
          curr: currPtrId,
          prev: prevPtrId,
          temp: null,
          newNode: null
        },
        highlightedLine: 8,
        explanation: `Shifted 'curr' iterator forward to successor node.`,
        actionType: 'traverse',
        targetNodeId: currPtrId,
      });

      loopCount++;
    }

    // Map correct reversed array ordering for neat layout rendering
    const reversedOrderedNodes: ListNode[] = [];
    let tracerId = prevPtrId;
    while (tracerId !== null) {
      const node = mutatedNodes.find(n => n.id === tracerId);
      if (node) {
        reversedOrderedNodes.push(node);
        tracerId = node.nextId;
      } else {
        break;
      }
    }

    // Set head = prev
    steps.push({
      nodes: reversedOrderedNodes,
      pointers: { head: prevPtrId, tail: nodes[0].id, curr: null, prev: null, temp: null, newNode: null },
      highlightedLine: 10,
      explanation: `Traversal complete. Re-linked head reference to point to ${prevPtrId ? reversedOrderedNodes[0]?.address : 'NULL'}. Reversal completed successfully!`,
      actionType: 'success',
      targetNodeId: prevPtrId,
    });

    return steps;
  };

  // 5. Linear Search Animation Steps
  const compileSearchSteps = (target: number) => {
    const steps: AnimationStep[] = [];

    // Step 0: Initial
    steps.push({
      nodes: [...nodes],
      pointers: { head: nodes[0]?.id || null, tail: nodes[nodes.length - 1]?.id || null, curr: null, prev: null, temp: null, newNode: null },
      highlightedLine: 0,
      explanation: `Begin linear search for target element: ${target}.`,
      actionType: 'idle',
      targetNodeId: null,
    });

    if (nodes.length === 0) {
      steps.push({
        nodes: [],
        pointers: { head: null, tail: null, curr: null, prev: null, temp: null, newNode: null },
        highlightedLine: 1,
        explanation: "Empty list. Target search failed immediately.",
        actionType: 'idle',
        targetNodeId: null,
      });
      return steps;
    }

    // Step 1: Initialize temp = head
    steps.push({
      nodes: [...nodes],
      pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: nodes[0].id, newNode: null },
      highlightedLine: 1,
      explanation: "Set iterator 'temp' variable to start at head node.",
      actionType: 'traverse',
      targetNodeId: nodes[0].id,
    });

    let foundId: string | null = null;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const isMatch = node.value === target;

      steps.push({
        nodes: [...nodes],
        pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: node.id, newNode: null },
        highlightedLine: 3,
        explanation: `Comparing node data (${node.value}) with target value (${target}).`,
        actionType: 'compare',
        targetNodeId: node.id,
      });

      if (isMatch) {
        foundId = node.id;
        steps.push({
          nodes: [...nodes],
          pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: node.id, newNode: null },
          highlightedLine: 3,
          explanation: `Match found! Element ${target} resides in Heap slot address ${node.address}.`,
          actionType: 'success',
          targetNodeId: node.id,
        });
        break;
      } else {
        if (i < nodes.length - 1) {
          steps.push({
            nodes: [...nodes],
            pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: nodes[i + 1].id, newNode: null },
            highlightedLine: 4,
            explanation: `No match. Shifting temp iterator to next address pointer link: ${nodes[i + 1].address}.`,
            actionType: 'traverse',
            targetNodeId: nodes[i + 1].id,
          });
        }
      }
    }

    if (!foundId) {
      steps.push({
        nodes: [...nodes],
        pointers: { head: nodes[0].id, tail: nodes[nodes.length - 1].id, curr: null, prev: null, temp: null, newNode: null },
        highlightedLine: 6,
        explanation: `Reached end of list. Element ${target} is not present. Search failed.`,
        actionType: 'idle',
        targetNodeId: null,
      });
    }

    return steps;
  };

  // --- TRIGGER METHODS ---

  const handleInsertHead = () => {
    const val = parseInt(inputValue, 10);
    if (isNaN(val)) return;
    const steps = compileInsertHeadSteps(val);
    executeAnimationPipeline(steps, 'insertHead');
  };

  const handleInsertTail = () => {
    const val = parseInt(inputValue, 10);
    if (isNaN(val)) return;
    const steps = compileInsertTailSteps(val);
    executeAnimationPipeline(steps, 'insertTail');
  };

  const handleDeleteHead = () => {
    if (nodes.length === 0) return;
    const steps = compileDeleteHeadSteps();
    executeAnimationPipeline(steps, 'deleteHead');
  };

  const handleReverse = () => {
    if (nodes.length <= 1) return;
    const steps = compileReverseSteps();
    executeAnimationPipeline(steps, 'reverse');
  };

  const handleSearch = () => {
    const val = parseInt(searchValue, 10);
    if (isNaN(val)) return;
    const steps = compileSearchSteps(val);
    executeAnimationPipeline(steps, 'search');
  };

  // Run the animated pipeline
  const executeAnimationPipeline = (steps: AnimationStep[], operation: string) => {
    setIsPlaying(false);
    if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);

    setAnimationSteps(steps);
    setCurrentStepIdx(0);
    setActiveOperation(operation);

    // Apply first step changes immediately
    const firstStep = steps[0];
    setNodes(firstStep.nodes);
    setPointers(firstStep.pointers);

    // Trigger autoplay
    setIsPlaying(true);
  };

  // --- ANIMATION CONTROLLER ENGINE ---
  useEffect(() => {
    if (isPlaying && animationSteps.length > 0) {
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);

      playbackTimerRef.current = setInterval(() => {
        setCurrentStepIdx((prevIdx) => {
          const nextIdx = prevIdx + 1;
          if (nextIdx < animationSteps.length) {
            const step = animationSteps[nextIdx];
            setNodes(step.nodes);
            setPointers(step.pointers);
            return nextIdx;
          } else {
            // Completed play queue
            setIsPlaying(false);
            if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
            return prevIdx;
          }
        });
      }, speedMs);
    } else {
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
    }

    return () => {
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
    };
  }, [isPlaying, animationSteps, speedMs]);

  // Handle single-step navigations
  const handleStepForward = () => {
    setIsPlaying(false);
    if (currentStepIdx < animationSteps.length - 1) {
      const nextIdx = currentStepIdx + 1;
      const step = animationSteps[nextIdx];
      setNodes(step.nodes);
      setPointers(step.pointers);
      setCurrentStepIdx(nextIdx);
    }
  };

  const handleStepBackward = () => {
    setIsPlaying(false);
    if (currentStepIdx > 0) {
      const prevIdx = currentStepIdx - 1;
      const step = animationSteps[prevIdx];
      setNodes(step.nodes);
      setPointers(step.pointers);
      setCurrentStepIdx(prevIdx);
    }
  };

  const handleJumpToStart = () => {
    setIsPlaying(false);
    if (animationSteps.length > 0) {
      const step = animationSteps[0];
      setNodes(step.nodes);
      setPointers(step.pointers);
      setCurrentStepIdx(0);
    }
  };

  const handleJumpToEnd = () => {
    setIsPlaying(false);
    if (animationSteps.length > 0) {
      const lastIdx = animationSteps.length - 1;
      const step = animationSteps[lastIdx];
      setNodes(step.nodes);
      setPointers(step.pointers);
      setCurrentStepIdx(lastIdx);
    }
  };

  // --- LAB ASSIGNMENT INTEGRATOR ---
  const handleSelectTask = (taskId: string) => {
    setActiveTaskId(taskId);
    const task = LAB_TASKS.find(t => t.id === taskId);
    if (task) {
      handleResetTask(task);
    }
  };

  const handleResetTask = (task: LabTask) => {
    resetListWithValues(task.initialList, 'singly');
    setActiveOperation('idle');
  };

  const activeStep = currentStepIdx >= 0 && currentStepIdx < animationSteps.length
    ? animationSteps[currentStepIdx]
    : null;

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#D1D5DB] font-mono flex flex-col overflow-hidden border-4 border-[#1F2937] selection:bg-emerald-950 selection:text-emerald-300" id="main-application-frame">
      {/* High Density Terminal Header */}
      <header className="h-auto md:h-14 border-b border-[#1F2937] bg-[#161B22] flex flex-col md:flex-row items-center justify-between px-6 py-3 md:py-0 shrink-0 sticky top-0 z-50 gap-4" id="app-header">
        <div className="flex items-center gap-4">
          <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse shrink-0"></div>
          <div>
            <h1 className="text-xs font-bold tracking-widest text-emerald-400 uppercase flex items-center gap-2">
              DS_LAB // LINKED_LIST_ENGINE_V2.4
            </h1>
            <span className="text-[9px] text-slate-500 block -mt-0.5">HEAP ALLOCATIONS & COMPLEXITY GRAPH_MONITOR</span>
          </div>
        </div>

        {/* Lab Stats & Selectors */}
        <div className="flex flex-wrap items-center gap-6 text-[10px] text-slate-500">
          <div className="flex flex-col">
            <span className="uppercase opacity-50 text-[8px] tracking-wider">Current_Structure</span>
            <span className="text-slate-300 font-bold uppercase">{listType}_LINKED_LIST</span>
          </div>
          <div className="flex flex-col">
            <span className="uppercase opacity-50 text-[8px] tracking-wider">Memory_Usage</span>
            <span className="text-slate-300 font-bold">{(nodes.length * 24 + 32).toString()} KB / 2048 KB</span>
          </div>
          <div className="flex flex-col">
            <span className="uppercase opacity-50 text-[8px] tracking-wider">Node_Count</span>
            <span className="text-emerald-400 font-bold">{nodes.length.toString().padStart(2, '0')}</span>
          </div>

          {/* Quick Structure Selectors */}
          <div className="flex bg-black border border-slate-800 p-0.5 rounded-none" id="list-type-toggle-group">
            <button
              onClick={() => handleListTypeChange('singly')}
              className={`px-3 py-1 text-[10px] font-bold font-mono transition-all cursor-pointer rounded-none ${
                listType === 'singly'
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              SINGLY
            </button>
            <button
              onClick={() => handleListTypeChange('doubly')}
              className={`px-3 py-1 text-[10px] font-bold font-mono transition-all cursor-pointer rounded-none ${
                listType === 'doubly'
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              DOUBLY
            </button>
            <button
              onClick={() => handleListTypeChange('circular')}
              className={`px-3 py-1 text-[10px] font-bold font-mono transition-all cursor-pointer rounded-none ${
                listType === 'circular'
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              CIRCULAR
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 bg-[#0F1115]" id="workspace-grid">
        
        {/* Left Side: Visualizer and Operations panel (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-4" id="workspace-left">
          
          {/* 1. Visualizer Stage Card */}
          <div className="bg-[#0D1117] border border-[#1F2937] p-4 shadow-none space-y-3 rounded-none" id="visualizer-card">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-500 animate-pulse" />
                Live Linked List Memory Stage
              </span>

              {/* Preset Loader */}
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Presets:</span>
                <div className="flex gap-1" id="presets-button-container">
                  {PRESET_LISTS.map((p) => (
                    <button
                      key={p.label}
                      onClick={() => handleLoadPreset(p.values)}
                      className="px-2 py-0.5 bg-[#161B22] hover:bg-[#1F2937] border border-slate-800 rounded-none text-[9px] text-slate-300 font-mono font-medium transition-all"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Visualizer
              nodes={nodes}
              pointers={pointers}
              listType={listType}
              targetNodeId={activeStep?.targetNodeId || null}
              actionType={activeStep?.actionType || 'idle'}
            />

            {/* Explanatory subtitle for current executing step */}
            {activeStep && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-emerald-950/20 border border-emerald-800/30 rounded-none flex items-start gap-2.5"
                id="live-explanation-banner"
              >
                <Info className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                <div className="text-xs text-emerald-300 font-mono leading-relaxed">
                  <strong>[TRACER_ENG]:</strong> {activeStep.explanation}
                </div>
              </motion.div>
            )}

            {/* Animation Steps Progress & controls */}
            {animationSteps.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-slate-800" id="playback-controls">
                
                {/* Step indicators */}
                <div className="text-[10px] text-slate-500 font-medium font-mono uppercase tracking-wider">
                  Step <span className="text-slate-300 font-bold">{currentStepIdx + 1}</span> / <span className="text-slate-300 font-bold">{animationSteps.length}</span>
                </div>

                {/* Control buttons */}
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleJumpToStart}
                    disabled={currentStepIdx <= 0}
                    className="p-1.5 bg-[#161B22] hover:bg-[#1F2937] text-slate-300 border border-slate-800 disabled:opacity-20 rounded-none transition-all cursor-pointer"
                    title="Jump to Start"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleStepBackward}
                    disabled={currentStepIdx <= 0}
                    className="p-1.5 bg-[#161B22] hover:bg-[#1F2937] text-slate-300 border border-slate-800 disabled:opacity-20 rounded-none transition-all cursor-pointer"
                    title="Previous Step"
                  >
                    <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                  </button>
                  
                  {/* Play/Pause */}
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="px-3 py-1 bg-emerald-900/20 hover:bg-emerald-900/40 border border-emerald-500 text-emerald-400 font-bold text-xs rounded-none flex items-center gap-1 transition-all cursor-pointer font-mono"
                  >
                    {isPlaying ? <Pause className="w-3 h-3 fill-emerald-400" /> : <Play className="w-3 h-3 fill-emerald-400" />}
                    {isPlaying ? 'PAUSE' : 'RUN_SIM'}
                  </button>

                  <button
                    onClick={handleStepForward}
                    disabled={currentStepIdx >= animationSteps.length - 1}
                    className="p-1.5 bg-[#161B22] hover:bg-[#1F2937] text-slate-300 border border-slate-800 disabled:opacity-20 rounded-none transition-all cursor-pointer"
                    title="Next Step"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleJumpToEnd}
                    disabled={currentStepIdx >= animationSteps.length - 1}
                    className="p-1.5 bg-[#161B22] hover:bg-[#1F2937] text-slate-300 border border-slate-800 disabled:opacity-20 rounded-none transition-all cursor-pointer"
                    title="Jump to End"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Speed Slider */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Speed:</span>
                  <input
                    type="range"
                    min="400"
                    max="2200"
                    step="200"
                    value={2600 - speedMs}
                    onChange={(e) => setSpeedMs(2600 - parseInt(e.target.value, 10))}
                    className="w-20 accent-emerald-500 cursor-pointer h-1 bg-[#161B22] border border-slate-800 rounded-none appearance-none"
                    id="animation-speed-slider"
                  />
                  <span className="text-[9px] text-slate-400 font-bold font-mono">
                    {speedMs}ms
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 2. Laboratory Operations Controller Panel */}
          <div className="bg-[#0D1117] border border-[#1F2937] p-4 shadow-none space-y-3 rounded-none" id="operations-card">
            <h3 className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1 border-b border-emerald-950 pb-1">
              <Lightbulb className="w-4 h-4 text-emerald-400" />
              Laboratory Operations Desk
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              
              {/* Insert Sector */}
              <div className="p-3 bg-black/30 rounded-none border border-slate-900 space-y-2">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">1. Node Insertions</span>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono font-bold">val:</span>
                    <input
                      type="number"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder="e.g. 42"
                      className="w-full bg-black border border-slate-800 pl-11 pr-3 py-1 text-xs text-emerald-400 focus:outline-none focus:border-emerald-600 font-mono rounded-none"
                      id="insert-val-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleInsertHead}
                    className="flex items-center justify-center gap-1 px-3 py-1.5 bg-[#1F2937] hover:bg-[#2D3748] border border-slate-700 text-slate-200 font-mono font-bold text-[11px] rounded-none transition-all cursor-pointer"
                    id="insert-head-btn"
                  >
                    <Plus className="w-3 h-3" />
                    [H] HEAD
                  </button>
                  <button
                    onClick={handleInsertTail}
                    className="flex items-center justify-center gap-1 px-3 py-1.5 bg-[#1F2937] hover:bg-[#2D3748] border border-slate-700 text-slate-200 font-mono font-bold text-[11px] rounded-none transition-all cursor-pointer"
                    id="insert-tail-btn"
                  >
                    <Plus className="w-3 h-3" />
                    [T] TAIL
                  </button>
                </div>
              </div>

              {/* Delete & Reverse Sector */}
              <div className="p-3 bg-black/30 rounded-none border border-slate-900 space-y-2">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">2. Mutators & Destructors</span>
                
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleDeleteHead}
                    disabled={nodes.length === 0}
                    className="flex flex-col items-center justify-center p-2 bg-[#7F1D1D]/40 hover:bg-[#7F1D1D]/70 border border-red-900 text-red-200 hover:text-white font-mono font-bold text-[10px] rounded-none disabled:opacity-20 transition-all cursor-pointer"
                    id="delete-head-btn"
                  >
                    <Trash2 className="w-3.5 h-3.5 mb-1 text-red-400" />
                    DELETE_HEAD
                  </button>
                  <button
                    onClick={handleReverse}
                    disabled={nodes.length <= 1}
                    className="flex flex-col items-center justify-center p-2 bg-[#1F2937] hover:bg-[#2D3748] border border-slate-700 text-slate-300 hover:text-white font-mono font-bold text-[10px] rounded-none disabled:opacity-20 transition-all cursor-pointer"
                    id="reverse-list-btn"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mb-1 text-emerald-400 animate-spin-slow" />
                    REVERSE_LIST
                  </button>
                </div>
              </div>

              {/* Search Sector */}
              <div className="p-3 bg-black/30 rounded-none border border-slate-900 space-y-2 md:col-span-2">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">3. Sequential Search</span>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-2 text-xs text-slate-500 font-mono font-bold">search:</span>
                    <input
                      type="number"
                      value={searchValue}
                      onChange={(e) => setSearchValue(e.target.value)}
                      placeholder="e.g. 20"
                      className="w-full bg-black border border-slate-800 pl-16 pr-3 py-1 text-xs text-emerald-400 focus:outline-none focus:border-emerald-600 font-mono rounded-none"
                      id="search-val-input"
                    />
                  </div>
                  <button
                    onClick={handleSearch}
                    className="flex items-center justify-center gap-1.5 px-4 py-1 bg-[#1F2937] hover:bg-[#2D3748] border border-slate-700 text-slate-200 hover:text-white font-mono font-bold text-[11px] rounded-none transition-all cursor-pointer"
                    id="search-start-btn"
                  >
                    <Search className="w-3.5 h-3.5 text-emerald-400" />
                    LOCATE_NODE
                  </button>
                </div>
              </div>

            </div>
          </div>

          {/* 3. Under-the-hood RAM allocator simulator */}
          <MemoryMap nodes={nodes} />

        </div>

        {/* Right Side: Educational Compiler/Debugger & Worksheet panels (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6" id="workspace-right">
          
          {/* 1. Lab Manual Worksheet Challenge Panel */}
          <LabManual
            nodes={nodes}
            currentTaskId={activeTaskId}
            selectTask={handleSelectTask}
            resetToTaskDefault={handleResetTask}
          />

          {/* 2. Educational Code Debugger */}
          <CodePlayground
            language={codeLanguage}
            setLanguage={setCodeLanguage}
            listType={listType}
            operation={activeOperation}
            highlightedLine={activeStep?.highlightedLine !== undefined ? activeStep.highlightedLine : -1}
          />

          {/* 3. Performance Complexity Details Card */}
          <div className="bg-[#0D1117] border border-[#1F2937] p-4 shadow-none space-y-3 rounded-none" id="complexity-details-card">
            <h4 className="font-bold text-emerald-400 text-xs uppercase tracking-widest flex items-center gap-1.5 border-b border-emerald-950 pb-1">
              <Layers className="w-4 h-4 text-emerald-500" />
              Asymptotic Time Complexity
            </h4>

            {/* Render table of complexities for active list type */}
            <div className="text-[11px] space-y-2 text-slate-400 font-mono" id="complexity-table">
              <div className="grid grid-cols-3 font-semibold border-b border-slate-800 pb-1 text-slate-500 uppercase tracking-wider text-[9px]">
                <span>Operation</span>
                <span>Time Comp</span>
                <span>Space Comp</span>
              </div>
              
              <div className="grid grid-cols-3 font-mono">
                <span className="text-slate-300">Insert Head</span>
                <span className="text-emerald-400 font-bold">{COMPLEXITY_INFO[listType].insertHead.time}</span>
                <span className="text-slate-500">{COMPLEXITY_INFO[listType].insertHead.space}</span>
              </div>
              <div className="grid grid-cols-3 font-mono">
                <span className="text-slate-300">Insert Tail</span>
                <span className="text-emerald-400 font-bold">{COMPLEXITY_INFO[listType].insertTail.time}</span>
                <span className="text-slate-500">{COMPLEXITY_INFO[listType].insertTail.space}</span>
              </div>
              <div className="grid grid-cols-3 font-mono">
                <span className="text-slate-300">Search Node</span>
                <span className="text-emerald-400 font-bold">{COMPLEXITY_INFO[listType].search.time}</span>
                <span className="text-slate-500">{COMPLEXITY_INFO[listType].search.space}</span>
              </div>
              <div className="grid grid-cols-3 font-mono">
                <span className="text-slate-300">Reverse List</span>
                <span className="text-emerald-400 font-bold">{COMPLEXITY_INFO[listType].reverse?.time || 'N/A'}</span>
                <span className="text-slate-500">{COMPLEXITY_INFO[listType].reverse?.space || 'N/A'}</span>
              </div>
            </div>

            <div className="p-2 bg-black/40 border border-slate-900 rounded-none text-[10px] text-slate-400 leading-normal" id="complexity-lab-insight">
              <strong>[LAB_INSIGHT]:</strong> Singly List Tail Insertions are O(N) unless a persistent tail pointer is maintained. Head insertions are always O(1).
            </div>
          </div>

        </div>

      </main>

      {/* Lab footer */}
      <footer className="h-10 bg-[#1F2937] border-t border-[#374151] px-6 flex items-center justify-between shrink-0 text-[10px] mt-6 select-none uppercase tracking-wider text-slate-400 font-mono" id="app-footer">
        <div className="flex gap-4">
          <span>STATUS: <span className="text-emerald-400">ACTIVE</span></span>
          <span className="text-slate-600">|</span>
          <span>MODE: <span className="text-sky-400">LAB_MANUAL_STEP</span></span>
        </div>
        <div className="hidden sm:block opacity-60">
          LAB_UNIT_04 // MEM_ALLOCATOR_ON // SECURE_RUN
        </div>
      </footer>
    </div>
  );
}
