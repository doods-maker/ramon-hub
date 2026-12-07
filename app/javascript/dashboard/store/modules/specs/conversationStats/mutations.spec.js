import types from '../../../mutation-types';
import { mutations } from '../../conversationStats';

describe('#mutations', () => {
  describe('#SET_CONV_TAB_META', () => {
    it('set conversation stats correctly', () => {
      const state = {};
      mutations[types.SET_CONV_TAB_META](state, {
        mine_count: 1,
        unassigned_count: 1,
        all_count: 2,
      });
      expect(state).toEqual({
        mineCount: 1,
        unAssignedCount: 1,
        allCount: 2,
        statusCounts: null,
        updatedOn: expect.any(Date),
      });
    });

    it('guarda a contagem por status quando o meta traz status_counts', () => {
      const state = {};
      mutations[types.SET_CONV_TAB_META](state, {
        mine_count: 0,
        unassigned_count: 8,
        all_count: 9,
        status_counts: { open: 24, pending: 9, snoozed: 3, resolved: 31 },
      });
      expect(state.statusCounts).toEqual({
        open: 24,
        pending: 9,
        snoozed: 3,
        resolved: 31,
      });
      expect(state.allCount).toBe(9);
    });

    it('volta a null quando o meta chega sem status_counts (filtro avançado)', () => {
      const state = {
        statusCounts: { open: 24, pending: 9, snoozed: 3, resolved: 31 },
      };
      mutations[types.SET_CONV_TAB_META](state, {
        mine_count: 1,
        unassigned_count: 0,
        all_count: 1,
      });
      expect(state.statusCounts).toBeNull();
    });
  });
});
