import {expect, it} from 'vitest'
import {simulate, type Edge, type Algorithm} from '../simulations/graph'

const edges: Edge[] = [['A','B',4],['A','C',1],['B','C',2],['B','D',1],['C','D',5]]
function run(mode:Algorithm) {return simulate(mode,['A','B','C','D'],edges,'A').at(-1)!}
it('settles shortest distances',()=>expect(run('Dijkstra').values).toEqual({A:0,B:3,C:1,D:4}))
it('finds a spanning tree',()=>expect(run('Prim').message).toContain('cost: 4'))
it('handles disconnected inputs and rejects negative Dijkstra edges',()=>{
  expect(simulate('Prim',['A','B'],[],'A').at(-1)?.message).toMatch(/No spanning tree/)
  expect(()=>simulate('Dijkstra',['A','B'],[['A','B',-1]],'A')).toThrow(/nonnegative/)
})
it('visits each vertex once using the queue or stack',()=>{
  const links:Edge[]=[['A','B',1],['A','C',1],['B','D',1]]
  expect(simulate('BFS',['A','B','C','D'],links,'A').at(-1)?.visited.join('')).toBe('ABCD')
  expect(simulate('DFS',['A','B','C','D'],links,'A').at(-1)?.visited.join('')).toBe('ABDC')
})
