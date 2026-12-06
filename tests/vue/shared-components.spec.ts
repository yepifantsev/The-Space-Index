import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import PanelCard from '../../src/components/panels/PanelCard.vue'
import UnknownSourcePanel from '../../src/components/panels/UnknownSourcePanel.vue'

describe('PanelCard', () => {
  test('renders its ID, title, slot, and valid attribution links', () => {
    const wrapper = mount(PanelCard, {
      props: {
        id: 'test-source',
        title: 'Test Source',
        updatedAt: '2026-01-01T12:00:00Z',
        titleInfo: 'About this metric',
        attribution: [
          { label: 'Example', url: 'https://example.com/source' },
          { label: 'Unsafe', url: 'javascript:alert(1)' },
        ],
      },
      slots: {
        default: '<p class="test-content">Panel content</p>',
      },
    })

    expect(wrapper.attributes('id')).toBe('test-source')
    expect(wrapper.get('h2').text()).toContain('Test Source')
    expect(wrapper.get('.test-content').text()).toBe('Panel content')
    expect(wrapper.findAll('a')).toHaveLength(1)
    expect(wrapper.get('a').attributes('href')).toBe('https://example.com/source')
    expect(wrapper.get('a').attributes('target')).toBe('_blank')
    expect(wrapper.get('a').attributes('rel')).toBe('noopener noreferrer')
    expect(wrapper.get('[title="Last updated"]').text()).toBe('🕒')
    expect(wrapper.get('[title="Data source(s)"]').text()).toBe('🌐')
    const infoButton = wrapper.get('.panel-title-info')
    const descriptionId = infoButton.attributes('aria-describedby')
    expect(infoButton.text()).toBe('ⓘ')
    expect(infoButton.attributes('title')).toBeUndefined()
    expect(infoButton.attributes('aria-label')).toBe('Information about Test Source')
    expect(wrapper.get(`#${descriptionId}`).text()).toBe('About this metric')
    wrapper.unmount()
  })

  test('renders a missing updated timestamp as unavailable', () => {
    const wrapper = mount(PanelCard, {
      props: {
        id: 'test-source',
        title: 'Test Source',
        updatedAt: null,
      },
    })

    expect(wrapper.get('.meta').text()).toContain('🕒 —')
  })
})

describe('UnknownSourcePanel', () => {
  test('renders fallback content and source metadata', () => {
    const wrapper = mount(UnknownSourcePanel, {
      props: {
        source: {
          name: 'unknown-source',
          title: 'Unknown Source',
          updatedAt: '2026-01-01T12:00:00Z',
          attribution: null,
          data: null,
        },
      },
    })

    expect(wrapper.attributes('id')).toBe('unknown-source')
    expect(wrapper.get('h2').text()).toBe('Unknown Source')
    expect(wrapper.get('.muted').text()).toBe('No panel exists for this source.')
  })

  test('falls back to the source name as the title', () => {
    const wrapper = mount(UnknownSourcePanel, {
      props: {
        source: {
          name: 'future-source',
          updatedAt: null,
        },
      },
    })

    expect(wrapper.attributes('id')).toBe('future-source')
    expect(wrapper.get('h2').text()).toBe('future-source')
  })
})
