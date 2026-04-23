import type { TreeAlgorithm } from './types';
import inorder from './inorder';
import preorder from './preorder';
import postorder from './postorder';
import levelOrder from './levelOrder';
import bstSearch from './bstSearch';
import bstInsert from './bstInsert';
import bstDelete from './bstDelete';
import avlInsert from './avlInsert';
import heapInsert from './heapInsert';
import heapExtract from './heapExtract';

export const ALGORITHMS: TreeAlgorithm[] = [
  inorder,
  preorder,
  postorder,
  levelOrder,
  bstSearch,
  bstInsert,
  bstDelete,
  avlInsert,
  heapInsert,
  heapExtract,
];

export const ALGORITHMS_BY_ID = Object.fromEntries(
  ALGORITHMS.map(a => [a.meta.id, a]),
) as Record<string, TreeAlgorithm>;

export type AlgorithmId = typeof ALGORITHMS[number]['meta']['id'];
