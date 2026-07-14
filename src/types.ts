export type ListType = 'singly' | 'doubly' | 'circular';

export interface ListNode {
  id: string; // Unique ID for React rendering and motion animations
  value: number;
  address: string; // Memory address (e.g., '0x1A4C')
  nextId: string | null; // ID of the next node
  prevId: string | null; // ID of the previous node (for Doubly Linked List)
}

export interface PointerState {
  head: string | null;
  tail: string | null;
  curr: string | null;
  prev: string | null;
  temp: string | null;
  newNode: string | null;
}

export interface AnimationStep {
  nodes: ListNode[];
  pointers: PointerState;
  highlightedLine: number; // Line index in the code snippet
  explanation: string;
  actionType: 'traverse' | 'insert' | 'delete' | 'compare' | 'swap' | 'success' | 'idle';
  targetNodeId: string | null; // Node currently being processed/highlighted
}

export interface CodeSnippet {
  line: string;
  indent: number;
}

export type CodeLanguage = 'cpp' | 'java' | 'python' | 'javascript';

export interface CodeTemplates {
  singly: {
    insertHead: CodeSnippet[];
    insertTail: CodeSnippet[];
    insertIndex: CodeSnippet[];
    deleteHead: CodeSnippet[];
    deleteTail: CodeSnippet[];
    deleteValue: CodeSnippet[];
    reverse: CodeSnippet[];
    search: CodeSnippet[];
  };
  doubly: {
    insertHead: CodeSnippet[];
    insertTail: CodeSnippet[];
    insertIndex: CodeSnippet[];
    deleteHead: CodeSnippet[];
    deleteTail: CodeSnippet[];
    deleteValue: CodeSnippet[];
    reverse: CodeSnippet[];
    search: CodeSnippet[];
  };
  circular: {
    insertHead: CodeSnippet[];
    insertTail: CodeSnippet[];
    insertIndex: CodeSnippet[];
    deleteHead: CodeSnippet[];
    deleteTail: CodeSnippet[];
    deleteValue: CodeSnippet[];
    search: CodeSnippet[];
  };
}

export interface LabTask {
  id: string;
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  objective: string;
  initialList: number[];
  targetOperation: string;
  expectedResult: string;
}
