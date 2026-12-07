import { mount } from '@vue/test-utils';
import ChannelLeaf from '../ChannelLeaf.vue';

const mountChannelLeaf = props =>
  mount(ChannelLeaf, {
    props: {
      label: 'Website',
      inbox: { reauthorization_required: false },
      ...props,
    },
    global: {
      mocks: {
        $t: key => key,
      },
      stubs: {
        ChannelIcon: true,
        Icon: true,
      },
    },
  });

describe('ChannelLeaf', () => {
  it('renders unread badge when count is present', () => {
    const wrapper = mountChannelLeaf({ badgeCount: 3 });
    const badge = wrapper.find('[data-test-id="sidebar-unread-badge"]');

    expect(badge.exists()).toBe(true);
    expect(badge.text()).toBe('3');
  });

  it('mostra o zero quando o canal é contado', () => {
    expect(
      mountChannelLeaf({ badgeCount: 0 })
        .find('[data-test-id="sidebar-unread-badge"]')
        .text()
    ).toBe('0');
  });

  it('canal sem contagem não mostra número', () => {
    expect(
      mountChannelLeaf({})
        .find('[data-test-id="sidebar-unread-badge"]')
        .exists()
    ).toBe(false);
  });

  it('ícone do canal pela regra do hub (Instagram)', () => {
    const wrapper = mountChannelLeaf({
      inbox: {
        reauthorization_required: false,
        channel_type: 'Channel::Instagram',
      },
    });
    expect(wrapper.find('icon-stub').attributes('icon')).toBe(
      'i-lucide-instagram'
    );
  });
});
