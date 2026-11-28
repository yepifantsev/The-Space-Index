import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

describe('Vue test environment', () => {
  test('mounts Vue components with Vue Test Utils', () => {
    const TestComponent = defineComponent({
      setup() {
        return () => h('p', { class: 'smoke-test' }, 'Vue tests ready')
      },
    })

    const wrapper = mount(TestComponent)

    expect(wrapper.get('.smoke-test').text()).toBe('Vue tests ready')
  })
})
