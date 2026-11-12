import { shallowMount } from '@vue/test-utils'
import StatusTag from '@/components/StatusTag.vue'

const ElTag = {
  name: 'ElTag',
  props: ['type', 'size', 'effect'],
  template: '<span class="el-tag" :data-type="type"><slot /></span>'
}

describe('StatusTag.vue', () => {
  it.each([
    ['Approved', 'success'],
    ['Rejected', 'danger'],
    ['Submitted', 'warning'],
    ['Draft', 'info']
  ])('renders %s with type %s', (status, type) => {
    const wrapper = shallowMount(StatusTag, { propsData: { status }, stubs: { ElTag } })
    expect(wrapper.text()).toBe(status)
    expect(wrapper.find('.el-tag').attributes('data-type')).toBe(type)
  })

  it('falls back to info for unknown statuses', () => {
    const wrapper = shallowMount(StatusTag, { propsData: { status: 'Archived' }, stubs: { ElTag } })
    expect(wrapper.find('.el-tag').attributes('data-type')).toBe('info')
  })
})
