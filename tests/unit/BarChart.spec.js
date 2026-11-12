import { mount, createLocalVue } from '@vue/test-utils'
import BarChart from '@/components/BarChart.vue'
import filters from '@/filters'

const localVue = createLocalVue()
Object.keys(filters).forEach(name => localVue.filter(name, filters[name]))

describe('BarChart.vue', () => {
  it('scales bars relative to the largest value', () => {
    const wrapper = mount(BarChart, {
      localVue,
      propsData: { items: [{ label: 'Engineering', value: 2000 }, { label: 'Sales', value: 500 }] }
    })
    const fills = wrapper.findAll('.bar-fill')
    expect(fills.at(0).attributes('style')).toContain('width: 100%')
    expect(fills.at(1).attributes('style')).toContain('width: 25%')
    expect(wrapper.text()).toContain('$2,000.00')
  })

  it('shows an empty state', () => {
    const wrapper = mount(BarChart, { localVue, propsData: { items: [] } })
    expect(wrapper.text()).toContain('No data')
  })
})
