import {expect,test} from 'vitest';
import {dijkstra} from './Lab';
import {parseNotes,priority} from '../features/recall/study';
test('weighted paths relax through intermediate vertices',()=>{expect(dijkstra([2,5,1,6,2]).at(-1).dist).toEqual([0,2,3,5])});
test('local decks retain their recall ordering',()=>{expect(parseNotes('Term: Definition')).toEqual([['Term','Definition']]);expect(priority(0,{0:'again'})).toBe(0)});
