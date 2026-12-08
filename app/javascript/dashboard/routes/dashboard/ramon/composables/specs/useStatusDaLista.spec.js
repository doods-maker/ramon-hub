import { useStatusDaLista } from '../useStatusDaLista';

const dispatch = vi.fn();
const updateUISettings = vi.fn();
const ordem = { value: null };

vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch }),
  useMapGetter: () => ordem,
}));
vi.mock('dashboard/composables/useUISettings', () => ({
  useUISettings: () => ({ updateUISettings }),
}));

beforeEach(() => {
  dispatch.mockClear();
  updateUISettings.mockClear();
});

describe('useStatusDaLista', () => {
  it('troca o status na store e salva com a ordem atual', () => {
    ordem.value = 'created_at_desc';
    useStatusDaLista().trocarStatus('pending');
    expect(dispatch).toHaveBeenCalledWith('setChatStatusFilter', 'pending');
    expect(updateUISettings).toHaveBeenCalledWith({
      conversations_filter_by: {
        status: 'pending',
        order_by: 'created_at_desc',
      },
    });
  });

  it('sem ordem escolhida salva a última atividade', () => {
    ordem.value = null;
    useStatusDaLista().trocarStatus('resolved');
    expect(updateUISettings).toHaveBeenCalledWith({
      conversations_filter_by: {
        status: 'resolved',
        order_by: 'last_activity_at_desc',
      },
    });
  });
});
