import type { CuratedTopic, LanguageOption, RubricPoint, VivaQuestion } from '@/types/viva'

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    id: 'indian-english',
    label: 'Indian English',
    shortLabel: 'EN-IN',
    regionTag: 'Pan-India',
    sttLang: 'en-IN',
    example:
      'Sir, in hash tables, chaining uses a linked list at each bucket to handle collisions.',
    whisperHint:
      'Indian English engineering viva answer with computer science terms like hash table, chaining, linear probing, scheduler, deadlock, binary search, O(log n), normalization, B+ tree.',
  },
  {
    id: 'hinglish',
    label: 'Hinglish',
    shortLabel: 'HI+EN',
    regionTag: 'Hindi + English',
    sttLang: 'en-IN',
    example:
      'Sir, hash table mein collision hone par chaining mein linked list use hota hai.',
    whisperHint:
      'Hinglish code-mixed CS viva answer mixing Hindi conversational words (mein, hota hai, karte hain, matlab, agar) with English CS terms.',
  },
  {
    id: 'kanglish',
    label: 'Kanglish',
    shortLabel: 'KN+EN',
    regionTag: 'Kannada + English',
    sttLang: 'en-IN',
    example:
      'Sir, binary search alli array sorted irbeku matte middle element check madtare.',
    whisperHint:
      'Kanglish code-mixed CS viva answer mixing Kannada words (alli, irbeku, adre, matte, madutte, aagutte, andre) with English CS terms.',
  },
  {
    id: 'tanglish',
    label: 'Tanglish',
    shortLabel: 'TA+EN',
    regionTag: 'Tamil + English',
    sttLang: 'en-IN',
    example:
      'Sir, binary search la array sorted ah irukanum, aprom middle element compare pannum.',
    whisperHint:
      'Tanglish code-mixed CS viva answer mixing Tamil words (la, irukum, pannum, aprom, vandhu, aana) with English CS terms.',
  },
]

function makeQuestion(
  id: string,
  topicId: string,
  topicTitle: string,
  prompt: string,
  hint: string,
  rubric: Array<{ label: string; keywords: string[]; phoneticVariants?: string[] }>,
  sampleAnswers?: VivaQuestion['sampleAnswers']
): VivaQuestion {
  const formattedRubric: RubricPoint[] = rubric.map((r, idx) => ({
    id: `${id}-r${idx + 1}`,
    label: r.label,
    keywords: r.keywords,
    phoneticVariants: r.phoneticVariants,
  }))
  return {
    id,
    topicId,
    topicTitle,
    prompt,
    hint,
    rubric: formattedRubric,
    sampleAnswers,
  }
}

export const CURATED_TOPICS: CuratedTopic[] = [
  {
    id: 'dsa',
    title: 'Data Structures & Algorithms',
    shortTitle: 'DSA',
    subtitle: 'Hashing, Trees, Graphs, Binary Search, DP & Sorting',
    badge: 'Most Asked',
    accentColor: 'indigo',
    questions: [
      makeQuestion(
        'dsa-1',
        'dsa',
        'Data Structures & Algorithms',
        'Explain collision resolution in hash tables using chaining versus open addressing.',
        'Compare storing colliding keys in a linked list at each bucket vs probing for the next empty slot inside the table (linear/quadratic probing or double hashing) and mention load factor.',
        [
          {
            label: 'Separate chaining with linked lists / buckets',
            keywords: ['chaining', 'linked list', 'bucket', 'chain'],
            phoneticVariants: ['chain in', 'shaining', 'link list', 'linkedlist'],
          },
          {
            label: 'Open addressing stores entries inside the array itself',
            keywords: ['open addressing', 'same array', 'empty slot', 'in-place', 'table itself'],
            phoneticVariants: ['open address', 'open dressing'],
          },
          {
            label: 'Probing techniques (linear probing, quadratic probing, or double hashing)',
            keywords: ['linear probing', 'quadratic probing', 'double hashing', 'probing'],
            phoneticVariants: ['linear proving', 'proving', 'linear probe'],
          },
          {
            label: 'Load factor / clustering or time complexity impact',
            keywords: ['load factor', 'clustering', 'o(1)', 'worst case', 'o(n)', 'rehashing'],
            phoneticVariants: ['clastering', 'load facter', 'order of 1'],
          },
        ],
        {
          'indian-english':
            'Basically sir, in hash tables when two keys map to the same index, chaining uses a linked list at each bucket to store collisions. In open addressing, all elements stay in the same array and we find the next empty slot using linear probing, though clustering can happen if load factor is high.',
          hinglish:
            'Sir basically hash table mein jab collision hota hai, chaining mein har bucket par linked list use karte hain. Open addressing mein same array ke andar empty slot dhundte hain using linear probing, aur agar load factor badh jaye toh clustering hota hai.',
          kanglish:
            'Sir hash table alli collision aadaaga, chaining alli linked list use madtare each bucket alli. Open addressing alli same array olage empty slot check madtare using linear probing, load factor jasthi aadre clustering aagutte.',
          tanglish:
            'Sir hash table la collision vandha, chaining la linked list use pannuvom bucket la. Open addressing la same array la empty slot search pannum linear probing vachu, load factor high ah irundha clustering varum.',
        }
      ),
      makeQuestion(
        'dsa-2',
        'dsa',
        'Data Structures & Algorithms',
        'How does Binary Search work, what precondition does it require, and what is its time complexity?',
        'Mention sorted input, comparing against the middle element, halving the search space each step, and O(log n) complexity.',
        [
          {
            label: 'Requires the array / search space to be sorted',
            keywords: ['sorted', 'monotonic', 'ascending', 'descending', 'order'],
            phoneticVariants: ['shorted', 'sarted'],
          },
          {
            label: 'Compares target with middle element',
            keywords: ['middle', 'mid', 'midpoint', 'center'],
            phoneticVariants: ['middel', 'mid point'],
          },
          {
            label: 'Halves search space (divide and conquer)',
            keywords: ['half', 'halves', 'divide', 'discard', 'left', 'right'],
            phoneticVariants: ['haaf', 'divaid'],
          },
          {
            label: 'O(log n) worst-case time complexity',
            keywords: ['o(log n)', 'log n', 'logarithmic', 'log base 2'],
            phoneticVariants: ['log in', 'login', 'order of log n', 'o of log n'],
          },
        ],
        {
          'indian-english':
            'Sir, for binary search the array must be sorted first. We compare the target with the middle element and discard half of the array each step, giving O(log n) time complexity.',
          hinglish:
            'Sir binary search ke liye array sorted hona chahiye. Har step mein middle element se compare karke half array discard karte hain, toh time complexity O(log n) hoti hai.',
          kanglish:
            'Sir, binary search alli array sorted irbeku. Middle element jote compare madi half array discard madtare, so time complexity O(log n) aagutte.',
          tanglish:
            'Sir, binary search la array sorted ah irukanum. Middle element kooda compare panni half array eliminate pannum, so time complexity O(log n) irukum.',
        }
      ),
      makeQuestion(
        'dsa-3',
        'dsa',
        'Data Structures & Algorithms',
        'Compare Breadth-First Search (BFS) and Depth-First Search (DFS) in terms of data structures used and typical use cases.',
        'Contrast Queue (level-order, shortest path in unweighted graphs) vs Stack/Recursion (backtracking, cycle detection, topological sort) and mention O(V + E).',
        [
          {
            label: 'BFS uses a Queue and explores level by level',
            keywords: ['queue', 'level', 'fifo', 'breadth'],
            phoneticVariants: ['cue', 'q', 'leval'],
          },
          {
            label: 'DFS uses a Stack or recursion to go deep first',
            keywords: ['stack', 'recursion', 'recursive', 'lifo', 'deep'],
            phoneticVariants: ['recursan', 'stak'],
          },
          {
            label: 'BFS finds shortest path in unweighted graphs',
            keywords: ['shortest path', 'unweighted', 'minimum edges'],
            phoneticVariants: ['short test path', 'unwaited'],
          },
          {
            label: 'DFS use case (cycle detection, topological sort, backtracking) or O(V+E)',
            keywords: ['cycle', 'topological', 'backtracking', 'o(v+e)', 'v + e', 'visited'],
            phoneticVariants: ['v plus e', 'topolojical'],
          },
        ]
      ),
      makeQuestion(
        'dsa-4',
        'dsa',
        'Data Structures & Algorithms',
        'Explain the difference between Dynamic Programming and Greedy algorithms, including Memoization versus Tabulation.',
        'Mention optimal substructure + overlapping subproblems, top-down memoization vs bottom-up tabulation, and why greedy makes locally optimal choices without reconsidering.',
        [
          {
            label: 'Overlapping subproblems & optimal substructure in DP',
            keywords: ['overlapping', 'subproblem', 'optimal substructure', 'cache', 'store results'],
            phoneticVariants: ['sub problem', 'over lapping'],
          },
          {
            label: 'Memoization is top-down with recursion',
            keywords: ['memoization', 'top-down', 'top down', 'recursive'],
            phoneticVariants: ['memorization', 'memoisation'],
          },
          {
            label: 'Tabulation is bottom-up iterative using a table',
            keywords: ['tabulation', 'bottom-up', 'bottom up', 'iterative', 'table'],
            phoneticVariants: ['tabulashan', 'bottomup'],
          },
          {
            label: 'Greedy chooses locally optimal step without backtracking',
            keywords: ['greedy', 'local', 'locally optimal', 'never reconsiders', 'no backtracking'],
            phoneticVariants: ['lokal optimal'],
          },
        ]
      ),
      makeQuestion(
        'dsa-5',
        'dsa',
        'Data Structures & Algorithms',
        'Compare Merge Sort and Quick Sort on time complexity, space complexity, and stability.',
        'Discuss O(n log n) worst-case vs O(n²) pivot risk, O(n) extra array vs in-place partitioning, and which one is stable.',
        [
          {
            label: 'Merge Sort guarantees O(n log n) in all cases',
            keywords: ['merge sort', 'o(n log n)', 'n log n', 'worst case'],
            phoneticVariants: ['n login', 'murge sort'],
          },
          {
            label: 'Merge Sort requires O(n) auxiliary space and is stable',
            keywords: ['o(n)', 'extra space', 'auxiliary', 'stable'],
            phoneticVariants: ['auxilary', 'stabel'],
          },
          {
            label: 'Quick Sort partitions around a pivot (in-place)',
            keywords: ['pivot', 'partition', 'in-place', 'in place'],
            phoneticVariants: ['piwot', 'partishan'],
          },
          {
            label: 'Quick Sort worst-case is O(n²) with bad pivot selection',
            keywords: ['o(n^2)', 'n square', 'n squared', 'worst', 'bad pivot', 'already sorted'],
            phoneticVariants: ['n square', 'order of n square'],
          },
        ]
      ),
      makeQuestion(
        'dsa-6',
        'dsa',
        'Data Structures & Algorithms',
        'What is a Binary Heap, how is it represented in memory, and why is it used for Priority Queues?',
        'Cover complete binary tree, min/max heap property, array index mapping (2i+1, 2i+2), and O(log n) insert/extract-min.',
        [
          { label: 'Complete binary tree structure', keywords: ['complete binary tree', 'complete tree', 'binary tree'] },
          { label: 'Min-heap or Max-heap ordering property', keywords: ['min heap', 'max heap', 'parent', 'smaller', 'larger', 'root'] },
          { label: 'Stored compactly in an array using index formulas', keywords: ['array', '2i', 'index', 'contiguous'] },
          { label: 'O(log n) insertion/deletion and O(1) peek for priority queue', keywords: ['o(log n)', 'log n', 'o(1)', 'peek', 'priority queue', 'heapify'] },
        ]
      ),
      makeQuestion(
        'dsa-7',
        'dsa',
        'Data Structures & Algorithms',
        'How does Floyd’s Tortoise and Hare algorithm detect a cycle in a linked list and find its starting node?',
        'Explain slow pointer moving 1 step and fast pointer moving 2 steps, meeting inside the cycle in O(n) time and O(1) space, then resetting one pointer to head.',
        [
          { label: 'Uses slow (1 step) and fast (2 steps) pointers', keywords: ['slow', 'fast', 'two pointer', 'one step', 'two steps'] },
          { label: 'Pointers meet if and only if a cycle exists', keywords: ['meet', 'collide', 'cycle', 'loop', 'null'] },
          { label: 'Runs in O(n) time and O(1) extra space', keywords: ['o(n)', 'o(1)', 'constant space', 'no hash'] },
          { label: 'Reset one pointer to head and advance both by 1 to find cycle entry', keywords: ['head', 'reset', 'starting node', 'entry', 'same speed'] },
        ]
      ),
      makeQuestion(
        'dsa-8',
        'dsa',
        'Data Structures & Algorithms',
        'Compare a Binary Search Tree (BST) with a self-balancing AVL Tree and explain why balancing matters.',
        'Discuss BST skewed worst-case O(n), AVL balance factor (-1, 0, +1), LL/RR/LR/RL rotations, and guaranteed O(log n) lookup.',
        [
          { label: 'BST can become skewed like a linked list giving O(n) worst case', keywords: ['skewed', 'o(n)', 'unbalanced', 'sorted input', 'degenerate'] },
          { label: 'AVL maintains balance factor of -1, 0, or +1 at every node', keywords: ['balance factor', 'height difference', '-1', '1', 'balanced'] },
          { label: 'Uses rotations (LL, RR, LR, RL) after insert/delete', keywords: ['rotation', 'left rotation', 'right rotation', 'll', 'rr'] },
          { label: 'Guarantees O(log n) search, insert, and delete', keywords: ['o(log n)', 'log n', 'guaranteed', 'height'] },
        ]
      ),
      makeQuestion(
        'dsa-9',
        'dsa',
        'Data Structures & Algorithms',
        'Explain Dijkstra’s shortest path algorithm and why it fails on graphs with negative edge weights.',
        'Cover greedy relaxation with a min-heap / priority queue, O((V+E) log V), and why negative edges invalidate finalized shortest distances (suggesting Bellman-Ford).',
        [
          { label: 'Greedily picks unvisited vertex with smallest tentative distance (min-heap)', keywords: ['priority queue', 'min heap', 'smallest distance', 'greedy'] },
          { label: 'Relaxes outgoing edges to update neighbor distances', keywords: ['relax', 'relaxation', 'update', 'edge weight'] },
          { label: 'Fails with negative edges because finalized nodes are never revisited', keywords: ['negative', 'finalized', 'visited', 'invalidate', 'revisit'] },
          { label: 'Bellman-Ford handles negative edge weights or mentions O((V+E) log V)', keywords: ['bellman', 'bellman-ford', 'log v', 'e log v'] },
        ]
      ),
      makeQuestion(
        'dsa-10',
        'dsa',
        'Data Structures & Algorithms',
        'Explain the Sliding Window technique and distinguish between fixed-size and variable-size windows with an example.',
        'Talk about maintaining two pointers (left/right) over contiguous subarrays/substrings, avoiding O(n²) nested loops to achieve O(n), and expanding/shrinking the window.',
        [
          { label: 'Operates on contiguous subarrays or substrings using two pointers', keywords: ['contiguous', 'subarray', 'substring', 'two pointer', 'left', 'right'] },
          { label: 'Reduces brute-force O(n²) to linear O(n) by reusing previous window state', keywords: ['o(n)', 'linear', 'reuse', 'avoid recalculating'] },
          { label: 'Fixed window slides by adding entering element and removing leaving element', keywords: ['fixed', 'k elements', 'add', 'remove', 'subtract'] },
          { label: 'Variable window expands right and shrinks left when constraint breaks', keywords: ['variable', 'expand', 'shrink', 'constraint', 'longest'] },
        ]
      ),
      makeQuestion(
        'dsa-11',
        'dsa',
        'Data Structures & Algorithms',
        'What is a Trie (Prefix Tree) and when is it better than a HashMap for string problems?',
        'Mention character-by-character tree nodes, O(L) lookup by word length, prefix autocomplete/dictionary search, and space trade-off.',
        [
          { label: 'Tree storing characters along edges/nodes with end-of-word marker', keywords: ['character', 'prefix', 'node', 'end of word', 'children'] },
          { label: 'Supports fast prefix search and autocomplete (unlike HashMap)', keywords: ['autocomplete', 'prefix search', 'starts with', 'dictionary'] },
          { label: 'Lookup/insert takes O(L) time where L is word length', keywords: ['o(l)', 'word length', 'length of string', 'no collision'] },
          { label: 'Higher memory footprint due to child pointers per node', keywords: ['memory', 'space', 'pointers', '26', 'trade-off'] },
        ]
      ),
      makeQuestion(
        'dsa-12',
        'dsa',
        'Data Structures & Algorithms',
        'Explain Topological Sorting of a graph, its prerequisite condition, and Kahn’s algorithm using in-degree.',
        'State it only works on a DAG (Directed Acyclic Graph), explain tracking in-degrees, pushing 0-in-degree nodes into a queue, and detecting cycles if fewer than V nodes are processed.',
        [
          { label: 'Requires a Directed Acyclic Graph (DAG)', keywords: ['dag', 'directed acyclic', 'acyclic', 'no cycle'] },
          { label: 'Linear ordering where u appears before v for every directed edge u → v', keywords: ['ordering', 'dependency', 'before', 'prerequisite'] },
          { label: 'Kahn’s algorithm tracks in-degree and uses a Queue for 0-in-degree nodes', keywords: ['in-degree', 'indegree', 'zero', 'queue', 'kahn'] },
          { label: 'Detects a cycle if output count is less than total vertices V', keywords: ['cycle', 'less than', 'visited count', 'course schedule'] },
        ]
      ),
    ],
  },
  {
    id: 'os',
    title: 'Operating Systems',
    shortTitle: 'OS',
    subtitle: 'CPU Scheduling, Deadlocks, Virtual Memory & Sync',
    badge: 'Core Lab',
    accentColor: 'amber',
    questions: [
      makeQuestion(
        'os-1',
        'os',
        'Operating Systems',
        'Explain the role of the CPU scheduler and compare preemptive versus non-preemptive scheduling with examples.',
        'Mention ready queue selection, context switching, preemptive (Round Robin, SRTF) vs non-preemptive (FCFS, SJF), and starvation or time quantum.',
        [
          {
            label: 'Scheduler picks next process from the ready queue',
            keywords: ['scheduler', 'ready queue', 'allocate cpu', 'selects process'],
            phoneticVariants: ['isk-eduler', 'ischeduler', 'skeduler', 'sheduler'],
          },
          {
            label: 'Preemptive interrupts running process (e.g., Round Robin, SRTF)',
            keywords: ['preemptive', 'round robin', 'time quantum', 'interrupt', 'srtf'],
            phoneticVariants: ['pre-emptive', 'preemtive', 'round rabin'],
          },
          {
            label: 'Non-preemptive holds CPU until completion or I/O block (FCFS, SJF)',
            keywords: ['non-preemptive', 'non preemptive', 'fcfs', 'sjf', 'until completion'],
            phoneticVariants: ['non preemtive'],
          },
          {
            label: 'Context switching overhead or starvation / convoy effect',
            keywords: ['context switch', 'overhead', 'starvation', 'convoy'],
            phoneticVariants: ['kontext switch', 'starvashan'],
          },
        ]
      ),
      makeQuestion(
        'os-2',
        'os',
        'Operating Systems',
        'What is a deadlock in an operating system, and what are the four Coffman conditions required for it to occur?',
        'Name all four: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
        [
          { label: 'Mutual Exclusion (non-shareable resource)', keywords: ['mutual exclusion', 'exclusive', 'one process at a time'], phoneticVariants: ['muchual exclusion'] },
          { label: 'Hold and Wait', keywords: ['hold and wait', 'holding', 'waiting for another'], phoneticVariants: ['hold & wait'] },
          { label: 'No Preemption', keywords: ['no preemption', 'cannot be forcibly', 'voluntarily released'], phoneticVariants: ['no pre-emption', 'no preemtive'] },
          { label: 'Circular Wait', keywords: ['circular wait', 'cycle', 'waiting in a ring'], phoneticVariants: ['sircular wait'] },
        ]
      ),
      makeQuestion(
        'os-3',
        'os',
        'Operating Systems',
        'How does Virtual Memory work using Paging, and what happens during a Page Fault?',
        'Explain logical vs physical addresses, fixed-size pages/frames, page table + TLB, and fetching a missing page from disk on a page fault.',
        [
          { label: 'Divides memory into fixed-size pages and physical frames', keywords: ['page', 'frame', 'fixed size', 'logical', 'physical'] },
          { label: 'Page table (and TLB) translates virtual to physical address', keywords: ['page table', 'tlb', 'translate', 'mapping'] },
          { label: 'Page fault occurs when page is not in main RAM', keywords: ['page fault', 'not in memory', 'not in ram', 'disk', 'secondary'] },
          { label: 'OS loads page from disk and may run page replacement (LRU/FIFO)', keywords: ['load', 'swap', 'replacement', 'lru', 'thrashing'] },
        ]
      ),
      makeQuestion(
        'os-4',
        'os',
        'Operating Systems',
        'Differentiate between a Process and a Thread, and explain why context switching between threads is faster.',
        'Talk about isolated address space vs shared heap/code/open files, independent stack & registers per thread, and avoiding TLB flush.',
        [
          { label: 'Process has its own isolated address space / memory', keywords: ['isolated', 'separate address space', 'own memory', 'heavyweight'] },
          { label: 'Threads share code, data, heap, and open files', keywords: ['share', 'heap', 'code', 'address space', 'lightweight'] },
          { label: 'Each thread has its own stack, registers, and program counter', keywords: ['stack', 'register', 'program counter', 'pc'] },
          { label: 'Faster switch because page tables / memory map do not change', keywords: ['context switch', 'page table', 'tlb', 'faster', 'less overhead'] },
        ]
      ),
      makeQuestion(
        'os-5',
        'os',
        'Operating Systems',
        'Compare Mutex and Semaphore in process synchronization.',
        'Mention locking mechanism with ownership (mutex) vs signaling counter mechanism (counting/binary semaphore, wait/signal operations).',
        [
          { label: 'Mutex is a locking mechanism for mutual exclusion (binary)', keywords: ['mutex', 'lock', 'mutual exclusion', 'critical section'], phoneticVariants: ['mewtex'] },
          { label: 'Mutex has ownership (only locking thread can unlock)', keywords: ['ownership', 'owner', 'same thread', 'unlock'] },
          { label: 'Semaphore is a signaling counter (wait/P and signal/V)', keywords: ['semaphore', 'signaling', 'counter', 'wait', 'signal'], phoneticVariants: ['semafore'] },
          { label: 'Counting semaphore allows multiple concurrent resources', keywords: ['counting', 'multiple', 'pool', 'resources', 'binary semaphore'] },
        ]
      ),
      makeQuestion(
        'os-6',
        'os',
        'Operating Systems',
        'What is Thrashing in virtual memory, what causes it, and how does the OS recover from it?',
        'Define excessive paging/swapping over useful CPU work, low CPU utilization when multiprogramming degree is too high, and working set model / suspending processes.',
        [
          { label: 'System spends more time paging/swapping than executing instructions', keywords: ['paging', 'swapping', 'disk', 'page fault', 'excessive'] },
          { label: 'Caused by too many processes competing for insufficient RAM frames', keywords: ['multiprogramming', 'frames', 'insufficient', 'memory'] },
          { label: 'CPU utilization drops sharply while disk I/O spikes', keywords: ['cpu utilization', 'drops', 'slow', 'i/o'] },
          { label: 'Fixed via Working Set model, Page Fault Frequency, or suspending processes', keywords: ['working set', 'suspend', 'reduce degree', 'add ram'] },
        ]
      ),
      makeQuestion(
        'os-7',
        'os',
        'Operating Systems',
        'Compare Internal Fragmentation and External Fragmentation, and explain how Paging and Compaction address them.',
        'Contrast wasted space inside fixed partitions/last page vs scattered free holes between variable allocations, and how paging eliminates external fragmentation.',
        [
          { label: 'Internal fragmentation is wasted space inside an allocated fixed block', keywords: ['internal', 'inside', 'fixed', 'allocated', 'wasted'] },
          { label: 'External fragmentation is total free memory split into non-contiguous holes', keywords: ['external', 'holes', 'non-contiguous', 'scattered', 'contiguous'] },
          { label: 'Paging eliminates external fragmentation using fixed-size frames', keywords: ['paging', 'frame', 'eliminates external'] },
          { label: 'Compaction merges free holes but incurs runtime overhead', keywords: ['compaction', 'coalesce', 'relocate', 'overhead'] },
        ]
      ),
      makeQuestion(
        'os-8',
        'os',
        'Operating Systems',
        'Explain the Banker’s Algorithm for deadlock avoidance and what a Safe State means.',
        'Discuss max need, allocation, available vectors, checking if a safe execution sequence exists before granting a resource request.',
        [
          { label: 'Deadlock avoidance checks safety before granting resource requests', keywords: ['avoidance', 'before granting', 'simulate', 'request'] },
          { label: 'Tracks Allocation, Max, Need (Max - Allocation), and Available matrices', keywords: ['allocation', 'max', 'need', 'available'] },
          { label: 'Safe state means at least one sequence lets every process finish', keywords: ['safe state', 'safe sequence', 'finish', 'complete'] },
          { label: 'Unsafe state does not guarantee deadlock, but risks it so request waits', keywords: ['unsafe', 'wait', 'risk', 'deny'] },
        ]
      ),
      makeQuestion(
        'os-9',
        'os',
        'Operating Systems',
        'What is a System Call, and how does the CPU transition between User Mode and Kernel Mode?',
        'Explain dual-mode operation (mode bit), why user apps cannot touch hardware directly, software interrupt/trap instruction, and kernel handler returning control.',
        [
          { label: 'System call is the programmatic interface to request OS kernel services', keywords: ['interface', 'kernel', 'os service', 'read', 'write', 'fork'] },
          { label: 'Hardware enforces User Mode vs Kernel Mode using a mode bit', keywords: ['user mode', 'kernel mode', 'mode bit', 'privileged'] },
          { label: 'Triggered via software interrupt / trap instruction', keywords: ['trap', 'interrupt', 'syscall', 'switch'] },
          { label: 'Protects hardware/memory from buggy or malicious user programs', keywords: ['protect', 'security', 'hardware', 'isolation'] },
        ]
      ),
      makeQuestion(
        'os-10',
        'os',
        'Operating Systems',
        'Compare Inter-Process Communication (IPC) mechanisms: Shared Memory versus Message Passing.',
        'Contrast fast shared RAM region requiring explicit synchronization vs kernel-mediated send/receive queues/pipes that are easier to synchronize and work across networks.',
        [
          { label: 'Shared memory maps a common RAM region into both processes', keywords: ['shared memory', 'common region', 'ram', 'address space'] },
          { label: 'Shared memory is faster (no kernel copy per read/write) but needs sync', keywords: ['faster', 'no kernel', 'synchronization', 'mutex', 'semaphore'] },
          { label: 'Message passing uses kernel-managed pipes, queues, or sockets', keywords: ['message passing', 'pipe', 'queue', 'socket', 'send', 'receive'] },
          { label: 'Message passing avoids race conditions and works across distributed nodes', keywords: ['distributed', 'network', 'kernel handles', 'safer'] },
        ]
      ),
      makeQuestion(
        'os-11',
        'os',
        'Operating Systems',
        'What are Zombie Processes and Orphan Processes in Unix/Linux, and how does init/systemd handle them?',
        'Explain terminated child waiting for parent wait() to reap exit status (zombie) vs child whose parent died first and gets reparented to init/PID 1 (orphan).',
        [
          { label: 'Zombie process finished execution but still has a PCB entry', keywords: ['zombie', 'terminated', 'finished', 'process table', 'pcb'] },
          { label: 'Parent has not yet called wait() to read child exit status', keywords: ['wait', 'exit status', 'reap', 'parent'] },
          { label: 'Orphan process is still running after its parent terminates', keywords: ['orphan', 'parent died', 'parent exited', 'still running'] },
          { label: 'Orphan is adopted (reparented) by init / systemd (PID 1)', keywords: ['init', 'systemd', 'pid 1', 'adopted', 'reparent'] },
        ]
      ),
      makeQuestion(
        'os-12',
        'os',
        'Operating Systems',
        'Compare Page Replacement Algorithms: FIFO, LRU, and Optimal, and mention Belady’s Anomaly.',
        'Discuss evicting oldest page vs least recently used vs farthest future use, and how FIFO can suffer more page faults when given more frames (Belady’s Anomaly).',
        [
          { label: 'FIFO evicts the oldest loaded page in memory', keywords: ['fifo', 'oldest', 'first in', 'queue'] },
          { label: 'LRU evicts the page unused for the longest time (locality of reference)', keywords: ['lru', 'least recently used', 'locality', 'recent'] },
          { label: 'Optimal evicts page not needed for longest future time (benchmark only)', keywords: ['optimal', 'future', 'theoretical', 'benchmark'] },
          { label: 'Belady’s Anomaly: increasing frames can increase page faults in FIFO', keywords: ['belady', 'anomaly', 'more frames', 'more faults'] },
        ]
      ),
    ],
  },
  {
    id: 'dbms',
    title: 'DBMS & SQL',
    shortTitle: 'DBMS',
    subtitle: 'ACID, Normalization, Indexing, Joins & Concurrency',
    badge: 'Placement Favorite',
    accentColor: 'emerald',
    questions: [
      makeQuestion(
        'dbms-1',
        'dbms',
        'DBMS & SQL',
        'Explain the ACID properties of database transactions with a practical banking example.',
        'Cover Atomicity (all-or-nothing), Consistency (valid constraints), Isolation (concurrent transactions don’t corrupt each other), and Durability (committed data survives crashes).',
        [
          { label: 'Atomicity: all-or-nothing execution (commit or rollback)', keywords: ['atomicity', 'all or nothing', 'rollback', 'atomic'], phoneticVariants: ['atomisity'] },
          { label: 'Consistency: preserves database invariants / valid state', keywords: ['consistency', 'consistent', 'constraints', 'valid state', 'balance'], phoneticVariants: ['consistensy'] },
          { label: 'Isolation: concurrent transactions do not interfere', keywords: ['isolation', 'concurrent', 'interfere', 'dirty read'], phoneticVariants: ['isolashan'] },
          { label: 'Durability: committed changes persist after power/system crash', keywords: ['durability', 'persist', 'crash', 'disk', 'wal', 'log'], phoneticVariants: ['durabiliti'] },
        ]
      ),
      makeQuestion(
        'dbms-2',
        'dbms',
        'DBMS & SQL',
        'Explain database Normalization from 1NF to 3NF and why we normalize tables.',
        'Mention eliminating redundancy and update anomalies, 1NF atomic values, 2NF no partial dependency, 3NF no transitive dependency.',
        [
          { label: 'Reduces data redundancy and update/insert/delete anomalies', keywords: ['redundancy', 'anomaly', 'anomalies', 'duplicate'] },
          { label: '1NF: atomic column values (no repeating groups)', keywords: ['1nf', 'first normal', 'atomic', 'repeating'] },
          { label: '2NF: removes partial functional dependency', keywords: ['2nf', 'second normal', 'partial dependency', 'composite'] },
          { label: '3NF: removes transitive dependency on non-key attributes', keywords: ['3nf', 'third normal', 'transitive', 'non-key'] },
        ]
      ),
      makeQuestion(
        'dbms-3',
        'dbms',
        'DBMS & SQL',
        'Why do relational databases use B+ Trees for indexing instead of hash indexes or plain B-Trees?',
        'Explain balanced logarithmic lookup, leaf nodes storing all data pointers linked sequentially for range queries, and higher branching factor reducing disk I/O.',
        [
          { label: 'Supports efficient range queries via linked leaf nodes', keywords: ['range', 'leaf', 'linked list', 'sequential', 'between'] },
          { label: 'Internal nodes store only keys, giving higher fan-out / fewer disk I/Os', keywords: ['internal', 'branching', 'fan-out', 'disk i/o', 'block', 'shallow'] },
          { label: 'Balanced tree guarantees O(log n) search time', keywords: ['balanced', 'o(log n)', 'log n', 'height'] },
          { label: 'Hash indexes only support equality lookups, not ordering/range', keywords: ['hash', 'equality', 'not range', 'sorted'] },
        ]
      ),
      makeQuestion(
        'dbms-4',
        'dbms',
        'DBMS & SQL',
        'Explain the difference between Clustered and Non-Clustered Indexes in SQL.',
        'Discuss physical row ordering (only one clustered index per table) vs separate pointer structure (multiple non-clustered indexes) and write overhead.',
        [
          { label: 'Clustered index determines physical order of table rows', keywords: ['physical order', 'sorted physically', 'actual data', 'leaf holds rows'] },
          { label: 'Only one clustered index allowed per table', keywords: ['only one', 'single clustered', 'one per table', 'primary key'] },
          { label: 'Non-clustered index is a separate structure holding pointers to rows', keywords: ['separate', 'pointer', 'row id', 'lookup', 'multiple'] },
          { label: 'Speeds up reads/SELECT while adding overhead on INSERT/UPDATE', keywords: ['faster read', 'select', 'write overhead', 'insert', 'update'] },
        ]
      ),
      makeQuestion(
        'dbms-5',
        'dbms',
        'DBMS & SQL',
        'Differentiate between INNER JOIN, LEFT JOIN, RIGHT JOIN, and FULL OUTER JOIN in SQL.',
        'Explain matching rows only vs preserving unmatched rows from left, right, or both tables filled with NULLs.',
        [
          { label: 'INNER JOIN returns only rows matching in both tables', keywords: ['inner', 'matching', 'both tables', 'intersection'] },
          { label: 'LEFT JOIN keeps all left-table rows with NULLs for unmatched right rows', keywords: ['left', 'all left', 'null', 'unmatched'] },
          { label: 'RIGHT JOIN keeps all right-table rows with NULLs for unmatched left rows', keywords: ['right', 'all right'] },
          { label: 'FULL OUTER JOIN combines all rows from both tables', keywords: ['full', 'outer', 'both', 'union'] },
        ]
      ),
      makeQuestion(
        'dbms-6',
        'dbms',
        'DBMS & SQL',
        'Compare DELETE, TRUNCATE, and DROP statements in SQL in terms of rollback, triggers, and schema.',
        'Contrast DML row-by-row DELETE (WHERE clause, rollbackable, fires triggers) vs DDL TRUNCATE (fast deallocation, keeps schema) vs DROP (deletes table definition).',
        [
          { label: 'DELETE is DML, supports WHERE filtering, logs rows, and can be rolled back', keywords: ['delete', 'dml', 'where', 'rollback', 'trigger'] },
          { label: 'TRUNCATE is DDL, removes all rows quickly without WHERE clause', keywords: ['truncate', 'ddl', 'all rows', 'faster', 'reset'] },
          { label: 'TRUNCATE preserves table structure/columns while DROP deletes the table itself', keywords: ['structure', 'schema', 'drop', 'entire table'] },
          { label: 'Mentions transaction logging or auto-increment counter reset', keywords: ['log', 'auto increment', 'identity', 'deallocate'] },
        ]
      ),
      makeQuestion(
        'dbms-7',
        'dbms',
        'DBMS & SQL',
        'Explain the four SQL Transaction Isolation Levels and anomalies like Dirty Read and Phantom Read.',
        'Cover Read Uncommitted, Read Committed, Repeatable Read, Serializable, and map them to Dirty Read, Non-Repeatable Read, and Phantom Read.',
        [
          { label: 'Dirty Read reads uncommitted data from another transaction', keywords: ['dirty read', 'uncommitted', 'read uncommitted'] },
          { label: 'Non-Repeatable Read gets different values for the same row on re-read', keywords: ['non-repeatable', 'non repeatable', 'modified', 'read committed'] },
          { label: 'Phantom Read sees newly inserted/deleted rows matching a range query', keywords: ['phantom', 'new rows', 'range', 'repeatable read'] },
          { label: 'Serializable prevents all anomalies at the cost of lower concurrency', keywords: ['serializable', 'strictest', 'concurrency', 'locking'] },
        ]
      ),
      makeQuestion(
        'dbms-8',
        'dbms',
        'DBMS & SQL',
        'What is the difference between WHERE and HAVING clauses in SQL queries?',
        'Explain filtering individual rows before GROUP BY (WHERE) versus filtering aggregated groups after GROUP BY using aggregate functions like COUNT/SUM (HAVING).',
        [
          { label: 'WHERE filters individual rows before grouping', keywords: ['where', 'row', 'before', 'individual'] },
          { label: 'HAVING filters grouped results after GROUP BY', keywords: ['having', 'group by', 'after', 'groups'] },
          { label: 'HAVING works with aggregate functions (COUNT, SUM, AVG)', keywords: ['aggregate', 'count', 'sum', 'avg', 'max'] },
          { label: 'WHERE cannot directly use aggregate functions (better for index usage)', keywords: ['cannot use aggregate', 'index', 'faster'] },
        ]
      ),
      makeQuestion(
        'dbms-9',
        'dbms',
        'DBMS & SQL',
        'Explain Primary Key, Candidate Key, Super Key, and Foreign Key in relational databases.',
        'Clarify minimal unique identifiers (candidate/primary), supersets (super key), NOT NULL constraint, and referential integrity across tables (foreign key).',
        [
          { label: 'Super Key is any set of attributes that uniquely identifies a tuple', keywords: ['super key', 'uniquely', 'superset', 'attributes'] },
          { label: 'Candidate Key is a minimal Super Key with no redundant columns', keywords: ['candidate', 'minimal', 'no redundant'] },
          { label: 'Primary Key is the chosen Candidate Key (unique and NOT NULL)', keywords: ['primary key', 'not null', 'unique', 'chosen'] },
          { label: 'Foreign Key references another table’s primary key for referential integrity', keywords: ['foreign key', 'reference', 'referential integrity', 'relationship'] },
        ]
      ),
      makeQuestion(
        'dbms-10',
        'dbms',
        'DBMS & SQL',
        'When would you intentionally Denormalize a database, and what trade-offs does it introduce?',
        'Discuss speeding up read-heavy analytics/joins by duplicating columns vs extra storage and update/consistency overhead.',
        [
          { label: 'Denormalization intentionally adds controlled redundancy', keywords: ['redundancy', 'duplicate', 'combine tables', 'flatten'] },
          { label: 'Improves read performance by reducing expensive multi-table JOINs', keywords: ['faster read', 'join', 'read heavy', 'analytics', 'latency'] },
          { label: 'Makes writes/updates slower and risks inconsistent duplicate data', keywords: ['write overhead', 'update', 'inconsistency', 'sync'] },
          { label: 'Increases storage footprint', keywords: ['storage', 'disk space', 'memory'] },
        ]
      ),
      makeQuestion(
        'dbms-11',
        'dbms',
        'DBMS & SQL',
        'Explain Two-Phase Locking (2PL) and how Strict 2PL prevents cascading rollbacks.',
        'Mention Growing Phase (acquire locks only) and Shrinking Phase (release locks only), serializability, and holding exclusive locks until commit in Strict 2PL.',
        [
          { label: 'Growing phase acquires locks and never releases any', keywords: ['growing', 'acquire', 'lock'] },
          { label: 'Shrinking phase releases locks and cannot acquire new ones', keywords: ['shrinking', 'release', 'cannot acquire'] },
          { label: 'Guarantees conflict serializability', keywords: ['serializability', 'serializable', 'conflict'] },
          { label: 'Strict 2PL holds exclusive/write locks until commit/abort to avoid cascading rollbacks', keywords: ['strict', 'commit', 'cascading', 'rollback'] },
        ]
      ),
      makeQuestion(
        'dbms-12',
        'dbms',
        'DBMS & SQL',
        'Compare SQL (Relational) and NoSQL databases and explain when to choose each.',
        'Contrast rigid schema + ACID + joins (PostgreSQL/MySQL) vs flexible schema + horizontal scaling (MongoDB/Cassandra/Redis) depending on workload.',
        [
          { label: 'SQL uses structured tables, strict schemas, and strong ACID transactions', keywords: ['relational', 'schema', 'acid', 'table', 'join'] },
          { label: 'NoSQL offers flexible models (document, key-value, wide-column, graph)', keywords: ['document', 'key-value', 'flexible', 'unstructured', 'mongodb', 'redis'] },
          { label: 'NoSQL excels at horizontal scaling and high-throughput unstructured data', keywords: ['horizontal', 'scale', 'sharding', 'throughput'] },
          { label: 'Choose SQL for complex relations/finance; NoSQL for catalogs/logs/caching', keywords: ['finance', 'banking', 'catalog', 'cache', 'analytics'] },
        ]
      ),
    ],
  },
  {
    id: 'cn',
    title: 'Computer Networks',
    shortTitle: 'CN',
    subtitle: 'TCP/UDP, OSI Layers, HTTP/TLS, DNS & Routing',
    badge: 'Viva Classic',
    accentColor: 'sky',
    questions: [
      makeQuestion(
        'cn-1',
        'cn',
        'Computer Networks',
        'Differentiate between TCP and UDP, and briefly explain the TCP 3-way handshake.',
        'Cover connection-oriented reliable delivery (ACKs, flow/congestion control), SYN → SYN-ACK → ACK handshake, and UDP connectionless low-latency use cases.',
        [
          { label: 'TCP is connection-oriented and reliable (ACKs, retransmission, ordering)', keywords: ['connection-oriented', 'connection oriented', 'reliable', 'ack', 'retransmit', 'order'] },
          { label: 'TCP 3-way handshake: SYN, SYN-ACK, ACK', keywords: ['syn', 'syn-ack', 'syn ack', 'three-way', '3-way', 'handshake'] },
          { label: 'UDP is connectionless, faster, with lower header overhead', keywords: ['connectionless', 'faster', 'low latency', 'no handshake', 'unreliable'] },
          { label: 'Real-world use cases (HTTP/email for TCP; streaming/DNS/gaming for UDP)', keywords: ['http', 'streaming', 'video', 'gaming', 'dns', 'voip'] },
        ]
      ),
      makeQuestion(
        'cn-2',
        'cn',
        'Computer Networks',
        'What happens step by step when you type a URL like google.com in a browser and press Enter?',
        'Trace DNS lookup → TCP + TLS handshake → HTTP request → server response → browser DOM/CSSOM rendering.',
        [
          { label: 'DNS resolution converts domain name to IP address (cache/resolver)', keywords: ['dns', 'ip address', 'domain', 'resolve', 'cache'] },
          { label: 'Establishes TCP connection (and TLS handshake for HTTPS)', keywords: ['tcp', 'handshake', 'tls', 'ssl', 'https', 'encrypt'] },
          { label: 'Sends HTTP GET request and receives response (HTML/status code)', keywords: ['http', 'get', 'request', 'response', 'html', '200'] },
          { label: 'Browser parses HTML/CSS/JS and renders the DOM', keywords: ['parse', 'dom', 'render', 'css', 'javascript'] },
        ]
      ),
      makeQuestion(
        'cn-3',
        'cn',
        'Computer Networks',
        'Explain how HTTPS secures communication compared to HTTP using asymmetric and symmetric encryption.',
        'Cover TLS/SSL certificates (CA verification), asymmetric public/private key exchange for session key, and fast symmetric encryption for actual data transfer.',
        [
          { label: 'Uses TLS/SSL layer over TCP to encrypt HTTP traffic', keywords: ['tls', 'ssl', 'encrypt', 'port 443'] },
          { label: 'Digital certificate signed by a Certificate Authority (CA) verifies identity', keywords: ['certificate', 'ca', 'certificate authority', 'identity', 'authenticate'] },
          { label: 'Asymmetric keys (public/private) securely exchange a session key', keywords: ['asymmetric', 'public key', 'private key', 'session key', 'key exchange'] },
          { label: 'Symmetric encryption (AES) encrypts bulk payload for speed', keywords: ['symmetric', 'aes', 'faster', 'bulk', 'data transfer'] },
        ]
      ),
      makeQuestion(
        'cn-4',
        'cn',
        'Computer Networks',
        'Walk through the 7 layers of the OSI model and name a protocol or device for the key layers.',
        'Cover Physical, Data Link (MAC/Switch), Network (IP/Router), Transport (TCP/UDP), Session, Presentation, Application (HTTP/DNS).',
        [
          { label: 'Physical & Data Link layers handle bits, frames, MAC addresses, and switches', keywords: ['physical', 'data link', 'mac', 'frame', 'switch', 'ethernet'] },
          { label: 'Network layer handles IP addressing and routing across networks', keywords: ['network', 'ip', 'router', 'packet', 'routing'] },
          { label: 'Transport layer provides end-to-end delivery (TCP/UDP, ports)', keywords: ['transport', 'tcp', 'udp', 'port', 'segment'] },
          { label: 'Session, Presentation, and Application layers (HTTP, DNS, TLS)', keywords: ['session', 'presentation', 'application', 'http', 'dns'] },
        ]
      ),
      makeQuestion(
        'cn-5',
        'cn',
        'Computer Networks',
        'Compare TCP Flow Control and TCP Congestion Control, including Slow Start and Sliding Window.',
        'Contrast protecting the receiver buffer (rwnd / sliding window) vs protecting the network path (cwnd / slow start, AIMD, packet loss).',
        [
          { label: 'Flow control prevents a fast sender from overwhelming the receiver buffer (rwnd)', keywords: ['flow control', 'receiver', 'buffer', 'sliding window', 'rwnd'] },
          { label: 'Congestion control prevents overwhelming the shared network routers (cwnd)', keywords: ['congestion', 'network', 'router', 'cwnd', 'congestion window'] },
          { label: 'Slow Start grows cwnd exponentially until threshold (ssthresh)', keywords: ['slow start', 'exponential', 'threshold', 'ssthresh'] },
          { label: 'Congestion avoidance grows linearly (AIMD) and cuts cwnd on packet loss', keywords: ['linear', 'aimd', 'packet loss', 'timeout', 'duplicate ack'] },
        ]
      ),
      makeQuestion(
        'cn-6',
        'cn',
        'Computer Networks',
        'How does DNS resolution work across browser cache, recursive resolver, root, TLD, and authoritative servers?',
        'Trace local cache check → ISP/recursive resolver → Root (.) → TLD (.com) → Authoritative nameserver → IP returned & cached with TTL.',
        [
          { label: 'Checks local browser/OS cache and hosts file first', keywords: ['cache', 'browser', 'os', 'local'] },
          { label: 'Queries recursive DNS resolver (ISP / 8.8.8.8)', keywords: ['recursive', 'resolver', 'isp'] },
          { label: 'Traverses Root server → TLD server → Authoritative nameserver', keywords: ['root', 'tld', 'authoritative', 'hierarchy'] },
          { label: 'Caches resolved IP address according to TTL value', keywords: ['ttl', 'time to live', 'ip address'] },
        ]
      ),
      makeQuestion(
        'cn-7',
        'cn',
        'Computer Networks',
        'Explain the differences between HTTP/1.1, HTTP/2, and HTTP/3 (QUIC).',
        'Discuss persistent connections & head-of-line blocking in HTTP/1.1, binary multiplexing & HPACK in HTTP/2, and UDP-based QUIC removing TCP HoL blocking in HTTP/3.',
        [
          { label: 'HTTP/1.1 is text-based and suffers from HTTP head-of-line blocking', keywords: ['1.1', 'text', 'head of line', 'head-of-line', 'sequential'] },
          { label: 'HTTP/2 adds binary framing, multiplexing over one TCP connection, and header compression', keywords: ['http/2', 'http 2', 'multiplex', 'binary', 'header compression'] },
          { label: 'HTTP/2 still suffers from TCP-level packet loss blocking all streams', keywords: ['tcp', 'packet loss', 'still blocks', 'transport'] },
          { label: 'HTTP/3 runs over QUIC (UDP) for independent streams and faster handshakes', keywords: ['http/3', 'http 3', 'quic', 'udp', '0-rtt'] },
        ]
      ),
      makeQuestion(
        'cn-8',
        'cn',
        'Computer Networks',
        'What is NAT (Network Address Translation), why is it needed for IPv4, and how does it differ from IPv6?',
        'Explain IPv4 32-bit address exhaustion, mapping private LAN IPs + ports to a single public IP at the router, and IPv6’s 128-bit address space.',
        [
          { label: 'NAT maps private internal IP addresses to a public IP at the router', keywords: ['private', 'public ip', 'router', 'translate', 'mapping'] },
          { label: 'Uses port numbers (PAT) so many devices share one public IPv4 address', keywords: ['port', 'pat', 'multiple devices', 'share'] },
          { label: 'Solves IPv4 32-bit address exhaustion', keywords: ['ipv4', '32-bit', 'exhaustion', 'shortage'] },
          { label: 'IPv6 uses 128-bit addresses enabling direct end-to-end global addressing', keywords: ['ipv6', '128-bit', '128 bit', 'end-to-end'] },
        ]
      ),
      makeQuestion(
        'cn-9',
        'cn',
        'Computer Networks',
        'Differentiate between a Hub, a Switch, and a Router in a computer network.',
        'Map each to OSI layers: Hub (Layer 1 broadcast), Switch (Layer 2 MAC table unicast), Router (Layer 3 IP routing between subnets).',
        [
          { label: 'Hub operates at Physical layer (L1) and broadcasts to all ports', keywords: ['hub', 'layer 1', 'physical', 'broadcast', 'collision'] },
          { label: 'Switch operates at Data Link layer (L2) forwarding frames via MAC table', keywords: ['switch', 'layer 2', 'data link', 'mac', 'frame'] },
          { label: 'Router operates at Network layer (L3) routing packets by IP address', keywords: ['router', 'layer 3', 'network', 'ip', 'packet'] },
          { label: 'Router connects distinct subnets/networks while switch links local LAN hosts', keywords: ['subnet', 'lan', 'different network', 'broadcast domain'] },
        ]
      ),
      makeQuestion(
        'cn-10',
        'cn',
        'Computer Networks',
        'Explain ARP (Address Resolution Protocol) and how a host discovers a MAC address on a LAN.',
        'Explain mapping known IPv4 address to unknown Layer 2 MAC address using an Ethernet broadcast ARP Request and unicast ARP Reply cached in the ARP table.',
        [
          { label: 'ARP resolves an IP address to a physical MAC address on the local LAN', keywords: ['ip', 'mac', 'resolve', 'local', 'lan'] },
          { label: 'Sends a broadcast ARP Request to all devices on the subnet', keywords: ['broadcast', 'request', 'ff:ff', 'all devices'] },
          { label: 'Target host responds with a unicast ARP Reply containing its MAC', keywords: ['unicast', 'reply', 'responds'] },
          { label: 'Result is stored in the local ARP cache table', keywords: ['cache', 'arp table', 'store'] },
        ]
      ),
      makeQuestion(
        'cn-11',
        'cn',
        'Computer Networks',
        'Compare Cookies, LocalStorage, SessionStorage, and JWTs in web authentication and HTTP state.',
        'Explain stateless HTTP, cookies automatically sent with requests (HttpOnly/SameSite), browser-only storage, and self-contained signed JWT tokens.',
        [
          { label: 'HTTP is stateless so tokens/cookies maintain user sessions', keywords: ['stateless', 'session', 'state'] },
          { label: 'Cookies auto-attach to HTTP requests and support HttpOnly/Secure flags against XSS', keywords: ['cookie', 'httponly', 'secure', 'sent automatically', 'xss'] },
          { label: 'LocalStorage/SessionStorage stay client-side with larger capacity', keywords: ['localstorage', 'sessionstorage', 'client', 'tab'] },
          { label: 'JWT is a signed stateless token (Header.Payload.Signature) sent in Authorization header', keywords: ['jwt', 'signature', 'authorization', 'bearer', 'payload'] },
        ]
      ),
      makeQuestion(
        'cn-12',
        'cn',
        'Computer Networks',
        'What is CIDR subnetting, and how do you determine network ID and usable hosts from a /24 or /26 mask?',
        'Explain Classless Inter-Domain Routing prefix bits, bitwise AND with subnet mask, and 2^(host bits) - 2 usable host addresses.',
        [
          { label: 'CIDR allocates flexible prefix lengths (e.g., /24, /26) instead of fixed classes', keywords: ['cidr', 'prefix', 'classless', 'flexible'] },
          { label: 'Subnet mask separates network bits from host bits via bitwise AND', keywords: ['mask', 'network bits', 'host bits', 'and'] },
          { label: 'Usable hosts equal 2^(host bits) - 2 (excluding network and broadcast addresses)', keywords: ['2^', 'minus 2', 'broadcast', 'network address', 'usable'] },
          { label: 'Gives concrete count (e.g., /24 = 254 hosts or /26 = 62 hosts)', keywords: ['254', '62', '256', '64'] },
        ]
      ),
    ],
  },
  {
    id: 'oop',
    title: 'OOP & Java / C++',
    shortTitle: 'OOP',
    subtitle: 'Polymorphism, SOLID, Interfaces, Memory & Threads',
    badge: 'Interview Staple',
    accentColor: 'violet',
    questions: [
      makeQuestion(
        'oop-1',
        'oop',
        'OOP & Java / C++',
        'Explain compile-time versus runtime polymorphism with concrete examples.',
        'Contrast method overloading (same name, different parameter list resolved at compile time) vs method overriding (subclass overrides parent method via dynamic dispatch / vtable).',
        [
          { label: 'Compile-time polymorphism uses method/operator overloading', keywords: ['overloading', 'compile time', 'compile-time', 'static binding', 'parameters'] },
          { label: 'Runtime polymorphism uses method overriding via inheritance', keywords: ['overriding', 'runtime', 'run-time', 'inheritance', 'subclass'] },
          { label: 'Resolved dynamically using object type (dynamic dispatch / vtable)', keywords: ['dynamic dispatch', 'dynamic binding', 'vtable', 'virtual', 'parent reference'] },
          { label: 'Clear concrete example (e.g., Shape.draw() or add(int, int))', keywords: ['example', 'shape', 'animal', 'add(', 'calculate', 'child class'] },
        ]
      ),
      makeQuestion(
        'oop-2',
        'oop',
        'OOP & Java / C++',
        'When would you choose an Interface over an Abstract Class in Java or C++?',
        'Mention multiple inheritance of type/contract, state/instance fields & constructors in abstract classes, and is-a vs can-do design.',
        [
          { label: 'Abstract class can hold state (instance variables) and constructors', keywords: ['state', 'instance variable', 'field', 'constructor', 'concrete method'] },
          { label: 'Interface defines a pure contract / capability (can-do)', keywords: ['contract', 'capability', 'behavior', 'can-do', 'decouple'] },
          { label: 'A class can implement multiple interfaces (avoids diamond problem)', keywords: ['multiple', 'multiple inheritance', 'diamond', 'implement'] },
          { label: 'Abstract class models closely related classes (is-a relationship)', keywords: ['is-a', 'shared code', 'related', 'base class'] },
        ]
      ),
      makeQuestion(
        'oop-3',
        'oop',
        'OOP & Java / C++',
        'Compare Stack memory and Heap memory during program execution.',
        'Mention LIFO function call frames & local variables (fast, thread-local) vs dynamically allocated objects (shared across threads, garbage collected or manually freed).',
        [
          { label: 'Stack stores local variables and function call frames (LIFO)', keywords: ['local', 'call frame', 'function call', 'lifo', 'primitives'] },
          { label: 'Heap stores dynamically allocated objects (new / malloc)', keywords: ['object', 'dynamic', 'new', 'malloc', 'reference'] },
          { label: 'Stack is faster, smaller, and per-thread; Heap is shared globally', keywords: ['faster', 'per thread', 'thread', 'shared', 'larger'] },
          { label: 'Heap requires garbage collection or manual free (memory leak / StackOverflow)', keywords: ['garbage collection', 'gc', 'free', 'memory leak', 'stack overflow'] },
        ]
      ),
      makeQuestion(
        'oop-4',
        'oop',
        'OOP & Java / C++',
        'Explain Encapsulation versus Abstraction with a real-world software example.',
        'Contrast hiding internal data via private fields + getters/setters (Encapsulation = how) vs hiding implementation complexity behind a clean API (Abstraction = what).',
        [
          { label: 'Encapsulation bundles data and methods while restricting direct field access (private)', keywords: ['encapsulation', 'private', 'getter', 'setter', 'bundle', 'data hiding'] },
          { label: 'Abstraction hides internal implementation details and exposes only essential behavior', keywords: ['abstraction', 'essential', 'hide implementation', 'what not how', 'interface'] },
          { label: 'Encapsulation protects invariants/validation; Abstraction reduces coupling', keywords: ['validation', 'protect', 'coupling', 'complexity'] },
          { label: 'Concrete example (e.g., BankAccount balance validation or Car driving pedals)', keywords: ['bank', 'account', 'car', 'atm', 'example'] },
        ]
      ),
      makeQuestion(
        'oop-5',
        'oop',
        'OOP & Java / C++',
        'Walk through the SOLID principles of object-oriented design and highlight why Dependency Inversion helps testing.',
        'Briefly define S, O, L, I, D and explain depending on abstractions/interfaces so mock implementations can be injected in unit tests.',
        [
          { label: 'Single Responsibility & Open/Closed principles', keywords: ['single responsibility', 'one reason', 'open', 'closed', 'extension'] },
          { label: 'Liskov Substitution & Interface Segregation principles', keywords: ['liskov', 'substitute', 'interface segregation', 'small interfaces'] },
          { label: 'Dependency Inversion: high-level modules depend on abstractions, not concretions', keywords: ['dependency inversion', 'abstraction', 'interface', 'decouple'] },
          { label: 'Enables dependency injection and easy mocking in unit tests', keywords: ['inject', 'mock', 'test', 'unit test'] },
        ]
      ),
      makeQuestion(
        'oop-6',
        'oop',
        'OOP & Java / C++',
        'Why is Composition often preferred over Inheritance ("Favor Composition over Inheritance")?',
        'Explain fragile base class problem, tight coupling of hierarchy, runtime flexibility of swapping components, and avoiding deep inheritance trees.',
        [
          { label: 'Inheritance creates tight coupling and fragile base class issues', keywords: ['tight coupling', 'fragile', 'parent', 'hierarchy'] },
          { label: 'Composition builds behavior via "has-a" collaborator objects', keywords: ['has-a', 'has a', 'collaborator', 'delegate', 'component'] },
          { label: 'Allows changing behavior dynamically at runtime (Strategy pattern)', keywords: ['runtime', 'swap', 'flexible', 'strategy'] },
          { label: 'Easier to test and reuse without inheriting unwanted methods', keywords: ['reuse', 'unwanted', 'test', 'maintainable'] },
        ]
      ),
      makeQuestion(
        'oop-7',
        'oop',
        'OOP & Java / C++',
        'How does Garbage Collection work in Java (or Smart Pointers in C++), and how can memory leaks still happen?',
        'Discuss reachability from GC roots, Young/Old generations (mark-and-sweep), or RAII unique_ptr/shared_ptr, and lingering references like static collections or cyclic refs.',
        [
          { label: 'Reclaims unreachable objects starting from GC roots (or RAII scope in C++)', keywords: ['unreachable', 'gc root', 'mark', 'sweep', 'raii', 'smart pointer'] },
          { label: 'Generational GC separates Young (Eden/Survivor) and Old generations', keywords: ['young', 'old', 'generation', 'eden', 'minor gc', 'shared_ptr'] },
          { label: 'Memory leaks still occur when unused objects stay referenced (static maps/listeners/cycles)', keywords: ['static', 'listener', 'unclosed', 'reference', 'cycle', 'leak'] },
          { label: 'Mentions stop-the-world pauses or weak references to break cycles', keywords: ['pause', 'stop the world', 'weak', 'weak_ptr', 'close'] },
        ]
      ),
      makeQuestion(
        'oop-8',
        'oop',
        'OOP & Java / C++',
        'Explain the Singleton Design Pattern and how to make it thread-safe in Java or C++.',
        'Cover private constructor, single static instance, double-checked locking with volatile (or Meyer’s static local / enum singleton), and why overuse hurts testability.',
        [
          { label: 'Restricts class instantiation to a single shared instance via private constructor', keywords: ['private constructor', 'single instance', 'static', 'global'] },
          { label: 'Naive lazy initialization breaks under concurrent threads', keywords: ['race condition', 'two instances', 'concurrent', 'thread'] },
          { label: 'Thread-safe via synchronized double-checked locking + volatile / enum / Meyer’s singleton', keywords: ['double-checked', 'volatile', 'synchronized', 'enum', 'static local'] },
          { label: 'Use case (logger/config pool) or testability caveat', keywords: ['logger', 'config', 'connection pool', 'hard to test'] },
        ]
      ),
      makeQuestion(
        'oop-9',
        'oop',
        'OOP & Java / C++',
        'Compare Shallow Copy and Deep Copy, and explain the Rule of Three/Five or Clone pitfalls.',
        'Contrast copying object references pointing to the same nested memory vs duplicating nested objects recursively to prevent unintended mutation or double-free.',
        [
          { label: 'Shallow copy duplicates top-level fields and copies pointers/references as-is', keywords: ['shallow', 'reference', 'pointer', 'same memory', 'shared'] },
          { label: 'Mutating nested object in shallow copy affects the original (or causes double free)', keywords: ['mutate', 'original', 'side effect', 'double free'] },
          { label: 'Deep copy recursively allocates fresh copies of nested objects', keywords: ['deep', 'independent', 'allocate', 'new copy', 'recursive'] },
          { label: 'Requires custom copy constructor / clone / serialization for nested state', keywords: ['copy constructor', 'clone', 'rule of three', 'custom'] },
        ]
      ),
      makeQuestion(
        'oop-10',
        'oop',
        'OOP & Java / C++',
        'Explain the difference between Checked and Unchecked Exceptions in Java (or Exception Safety in C++).',
        'Contrast compile-time enforced recoverable errors (IOException, SQLException) vs runtime programming bugs (NullPointerException, ArrayIndexOutOfBounds) and finally/try-with-resources.',
        [
          { label: 'Checked exceptions are verified at compile time and must be caught or declared', keywords: ['checked', 'compile time', 'throws', 'ioexception', 'catch'] },
          { label: 'Unchecked exceptions inherit RuntimeException (e.g., NullPointerException)', keywords: ['unchecked', 'runtime', 'nullpointer', 'programming bug'] },
          { label: 'finally / try-with-resources guarantees cleanup like closing files/sockets', keywords: ['finally', 'try-with-resources', 'close', 'cleanup', 'raii'] },
          { label: 'Do not swallow exceptions silently; preserve stack trace', keywords: ['swallow', 'log', 'stack trace', 'recover'] },
        ]
      ),
      makeQuestion(
        'oop-11',
        'oop',
        'OOP & Java / C++',
        'How does Java’s HashMap work internally (including Java 8 treeification) and why must equals() and hashCode() agree?',
        'Explain bucket array, hashCode → index, equals() for collision resolution, linked list converting to Red-Black tree at threshold 8, and contract between equals & hashCode.',
        [
          { label: 'Uses array of buckets indexed by key’s hashCode()', keywords: ['bucket', 'array', 'hashcode', 'index'] },
          { label: 'Handles collisions via linked list, converting to Red-Black tree at threshold 8', keywords: ['collision', 'linked list', 'red-black', 'tree', '8'] },
          { label: 'Resizes (rehashes) when size exceeds capacity × load factor (0.75)', keywords: ['resize', 'rehash', 'load factor', '0.75'] },
          { label: 'Equal objects MUST return identical hashCode() so lookups find the right bucket', keywords: ['equals', 'same hashcode', 'contract', 'immutable'] },
        ]
      ),
      makeQuestion(
        'oop-12',
        'oop',
        'OOP & Java / C++',
        'What is the Diamond Problem in multiple inheritance and how do C++ and Java solve it?',
        'Explain class D inheriting B and C which both inherit A causing ambiguity/duplicate A subobjects, solved via virtual inheritance in C++ and interfaces/default override in Java.',
        [
          { label: 'Occurs when a class inherits two parents that share a common base class', keywords: ['two parents', 'common base', 'diamond', 'multiple inheritance'] },
          { label: 'Causes ambiguity over which parent method/copy of base state to use', keywords: ['ambiguity', 'duplicate', 'conflict', 'which method'] },
          { label: 'C++ solves it with virtual inheritance so only one shared base instance exists', keywords: ['virtual inheritance', 'c++', 'single copy'] },
          { label: 'Java avoids class multiple inheritance, using interfaces and explicit override for default methods', keywords: ['java', 'interface', 'default method', 'override'] },
        ]
      ),
    ],
  },
  {
    id: 'sysdesign',
    title: 'System Design Basics',
    shortTitle: 'SysDesign',
    subtitle: 'Caching, Load Balancers, CAP, Sharding & Queues',
    badge: 'SDE-1 Ready',
    accentColor: 'rose',
    questions: [
      makeQuestion(
        'sys-1',
        'sysdesign',
        'System Design Basics',
        'Explain how caching improves backend performance and describe the LRU cache eviction policy.',
        'Mention cache hit vs miss, storing hot data in RAM (Redis), cache-aside/TTL, and LRU evicting the least recently used item using HashMap + Doubly Linked List in O(1).',
        [
          { label: 'Stores frequently accessed data in fast RAM to cut DB load & latency', keywords: ['ram', 'in-memory', 'latency', 'database load', 'redis', 'fast'] },
          { label: 'Cache hit vs cache miss (cache-aside / TTL)', keywords: ['hit', 'miss', 'ttl', 'cache-aside', 'cache aside', 'expire'] },
          { label: 'LRU evicts the least recently used entry when full', keywords: ['lru', 'least recently used', 'evict', 'capacity'] },
          { label: 'Implemented in O(1) using HashMap + Doubly Linked List', keywords: ['hashmap', 'hash map', 'doubly linked list', 'o(1)'] },
        ]
      ),
      makeQuestion(
        'sys-2',
        'sysdesign',
        'System Design Basics',
        'What is the CAP Theorem in distributed systems, and give an example of CP versus AP trade-offs?',
        'Define Consistency, Availability, and Partition Tolerance; explain why network partitions force choosing between C (banking/strong consistency) and A (social feeds/eventual consistency).',
        [
          { label: 'Defines Consistency, Availability, and Partition Tolerance', keywords: ['consistency', 'availability', 'partition tolerance', 'partition'] },
          { label: 'Can only guarantee two of three; partition tolerance is mandatory in networks', keywords: ['two', 'network partition', 'trade-off', 'trade off', 'cannot guarantee all three'] },
          { label: 'CP prioritizes consistency over availability (e.g., banking, ZooKeeper)', keywords: ['cp', 'banking', 'strong consistency', 'reject request'] },
          { label: 'AP prioritizes availability with eventual consistency (e.g., Cassandra, social feed)', keywords: ['ap', 'eventual consistency', 'cassandra', 'social', 'stale'] },
        ]
      ),
      makeQuestion(
        'sys-3',
        'sysdesign',
        'System Design Basics',
        'Explain Horizontal vs Vertical scaling and the role of a Load Balancer.',
        'Compare upgrading one machine (scale up) vs adding more servers (scale out), and load balancer algorithms (Round Robin, Least Connections) + health checks.',
        [
          { label: 'Vertical scaling adds CPU/RAM to one server (hardware limit, SPOF)', keywords: ['vertical', 'scale up', 'cpu', 'ram', 'single machine', 'limit'] },
          { label: 'Horizontal scaling adds more server instances (scale out, resilient)', keywords: ['horizontal', 'scale out', 'multiple servers', 'instances', 'nodes'] },
          { label: 'Load balancer distributes incoming traffic across healthy servers', keywords: ['load balancer', 'distribute', 'traffic', 'health check'] },
          { label: 'Routing algorithm example (Round Robin, Least Connections, Consistent Hashing)', keywords: ['round robin', 'least connections', 'ip hash', 'consistent hashing'] },
        ]
      ),
      makeQuestion(
        'sys-4',
        'sysdesign',
        'System Design Basics',
        'How would you design a URL Shortener like Bitly (short code generation, storage, and redirect flow)?',
        'Discuss Base62 encoding or counter/hash IDs, read-heavy ratio (100:1), Redis caching for hot links, and HTTP 301 vs 302 redirects.',
        [
          { label: 'Generates compact unique key using Base62 encoding or distributed counter/hash', keywords: ['base62', 'hash', 'counter', 'unique', 'short code'] },
          { label: 'Stores shortKey → longUrl mapping indexed in DB', keywords: ['mapping', 'database', 'key', 'index', 'table'] },
          { label: 'Read-heavy workload benefits from Redis caching for popular URLs', keywords: ['read heavy', 'cache', 'redis', 'hot'] },
          { label: 'Uses HTTP 302 (tracks analytics) vs 301 (browser-cached permanent redirect)', keywords: ['301', '302', 'redirect', 'analytics'] },
        ]
      ),
      makeQuestion(
        'sys-5',
        'sysdesign',
        'System Design Basics',
        'Explain Database Sharding versus Replication and the main challenges sharding introduces.',
        'Contrast copying full data across replicas (read scaling + HA) vs splitting rows across shards by shard key (write/storage scaling), plus hot shards and cross-shard joins.',
        [
          { label: 'Replication copies data to leader/follower nodes for read scaling & failover', keywords: ['replication', 'replica', 'leader', 'follower', 'read scaling', 'failover'] },
          { label: 'Sharding horizontally partitions rows across independent DB instances', keywords: ['sharding', 'partition', 'shard key', 'horizontal', 'write scaling'] },
          { label: 'Cross-shard joins and distributed transactions become expensive/complex', keywords: ['cross-shard', 'join', 'distributed transaction', 'complex'] },
          { label: 'Poor shard key causes hot spots / uneven load or painful resharding', keywords: ['hot spot', 'hot shard', 'skew', 'rebalance', 'consistent hashing'] },
        ]
      ),
      makeQuestion(
        'sys-6',
        'sysdesign',
        'System Design Basics',
        'Why do distributed backends use Message Queues like Kafka or RabbitMQ, and what problems do they solve?',
        'Explain asynchronous decoupling of producer/consumer, traffic spike buffering (backpressure), retry/dead-letter queues, and scaling workers independently.',
        [
          { label: 'Decouples producers and consumers asynchronously', keywords: ['async', 'asynchronous', 'decouple', 'producer', 'consumer'] },
          { label: 'Smooths traffic spikes by buffering work (load leveling)', keywords: ['spike', 'buffer', 'burst', 'backpressure', 'smooth'] },
          { label: 'Improves reliability via retries, acknowledgments, and Dead Letter Queues', keywords: ['retry', 'dlq', 'dead letter', 'ack', 'durable'] },
          { label: 'Real use case (order emails, video processing, payment webhooks)', keywords: ['email', 'notification', 'video', 'order', 'log'] },
        ]
      ),
      makeQuestion(
        'sys-7',
        'sysdesign',
        'System Design Basics',
        'Explain API Rate Limiting and compare Token Bucket versus Sliding Window algorithms.',
        'Cover protecting APIs from abuse/DDoS, returning HTTP 429, Token Bucket allowing controlled bursts with refill rate, and Redis-backed distributed counters.',
        [
          { label: 'Protects servers from abuse/DDoS and returns HTTP 429 Too Many Requests', keywords: ['429', 'abuse', 'ddos', 'throttle', 'quota'] },
          { label: 'Token Bucket refills tokens at steady rate and allows short bursts', keywords: ['token bucket', 'refill', 'burst', 'capacity'] },
          { label: 'Sliding Window avoids fixed-window boundary spikes', keywords: ['sliding window', 'boundary', 'fixed window', 'spike'] },
          { label: 'Implemented centrally using Redis atomic operations / INCR + TTL', keywords: ['redis', 'atomic', 'distributed', 'ttl'] },
        ]
      ),
      makeQuestion(
        'sys-8',
        'sysdesign',
        'System Design Basics',
        'What is a CDN (Content Delivery Network) and how does it reduce latency for global users?',
        'Explain geographically distributed edge servers caching static assets/videos close to users, pull vs push cache population, and TTL/cache invalidation.',
        [
          { label: 'Geographically distributed edge servers serve content closer to users', keywords: ['edge', 'geographic', 'closer', 'latency', 'pop'] },
          { label: 'Caches static assets (images, JS/CSS, video) to offload origin servers', keywords: ['static', 'image', 'video', 'origin', 'offload'] },
          { label: 'On cache miss, edge fetches from origin and caches with TTL', keywords: ['miss', 'origin', 'ttl', 'pull'] },
          { label: 'Requires cache invalidation or versioned URLs when files update', keywords: ['invalidate', 'purge', 'version', 'stale'] },
        ]
      ),
      makeQuestion(
        'sys-9',
        'sysdesign',
        'System Design Basics',
        'Compare REST APIs, WebSockets, and Server-Sent Events (SSE) for real-time applications like chat or live cricket scores.',
        'Contrast stateless request/response REST vs full-duplex persistent WebSockets (chat/gaming) vs unidirectional server-to-client SSE (live scores/LLM streaming).',
        [
          { label: 'REST is stateless request-response (polling wastes bandwidth for live updates)', keywords: ['rest', 'stateless', 'request', 'polling'] },
          { label: 'WebSockets provide full-duplex bidirectional persistent TCP connection', keywords: ['websocket', 'bidirectional', 'full-duplex', 'persistent', 'chat'] },
          { label: 'SSE streams server-to-client updates over standard HTTP', keywords: ['sse', 'server-sent', 'one-way', 'unidirectional', 'stream'] },
          { label: 'Matches right tool to use case (WebSocket for chat; SSE for live scores/feeds)', keywords: ['cricket', 'score', 'notification', 'gaming', 'live'] },
        ]
      ),
      makeQuestion(
        'sys-10',
        'sysdesign',
        'System Design Basics',
        'Explain Consistent Hashing and why distributed caches prefer it over simple `hash(key) % N`.',
        'Explain modulo rehashing almost all keys when N changes vs placing nodes and keys on a hash ring so adding/removing a node only remaps ~1/N keys, plus virtual nodes.',
        [
          { label: 'Simple hash(key) % N remaps nearly all keys when a server is added/removed', keywords: ['modulo', '% n', 'remap', 'cache miss storm', 'all keys'] },
          { label: 'Maps both servers and keys onto a circular hash ring', keywords: ['ring', 'circle', 'clockwise', 'next server'] },
          { label: 'Adding/removing a node only moves roughly K/N neighboring keys', keywords: ['k/n', 'minimal', 'only neighbor', 'fraction'] },
          { label: 'Virtual nodes prevent hot spots and ensure balanced distribution', keywords: ['virtual node', 'vnode', 'balanced', 'skew'] },
        ]
      ),
      makeQuestion(
        'sys-11',
        'sysdesign',
        'System Design Basics',
        'Compare Monolithic versus Microservices architecture and explain when a startup should stay monolithic.',
        'Discuss single deployable unit (simple dev, local ACID transactions) vs independently deployable domain services (independent scaling/teams, network latency & observability overhead).',
        [
          { label: 'Monolith deploys as one unified codebase (simpler debugging and ACID transactions)', keywords: ['monolith', 'single', 'simpler', 'transaction', 'debug'] },
          { label: 'Microservices split domains into independent services with own DBs', keywords: ['microservice', 'independent', 'own database', 'deploy', 'scale'] },
          { label: 'Microservices add network latency, distributed tracing, and DevOps complexity', keywords: ['latency', 'complexity', 'devops', 'distributed', 'failure'] },
          { label: 'Early startups should start with a modular monolith before splitting', keywords: ['startup', 'modular monolith', 'small team', 'premature'] },
        ]
      ),
      makeQuestion(
        'sys-12',
        'sysdesign',
        'System Design Basics',
        'How do you design Idempotent APIs for payments so network retries never double-charge a user?',
        'Explain generating a client idempotency key per payment intent, storing key + result in DB/Redis with unique constraint, and returning cached result on duplicate retries.',
        [
          { label: 'Idempotency guarantees repeated identical requests produce the same effect once', keywords: ['same effect', 'once', 'retry', 'double charge'] },
          { label: 'Client sends a unique Idempotency-Key (UUID) header per payment attempt', keywords: ['idempotency key', 'uuid', 'unique key', 'header'] },
          { label: 'Server enforces a DB unique constraint / lock and stores the response', keywords: ['unique constraint', 'database', 'lock', 'store response'] },
          { label: 'Duplicate retry returns the stored outcome without re-executing debit', keywords: ['cached response', 'return stored', 'skip', 'no duplicate'] },
        ]
      ),
    ],
  },
]
