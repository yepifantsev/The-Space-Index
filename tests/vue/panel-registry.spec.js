import { describe, expect, test } from 'vitest'
import fetchers from '../../scripts/fetchers/index.js'
import { getVuePanel, vuePanels } from '../../src/components/panels/index.js'
import UnknownSourcePanel from '../../src/components/panels/UnknownSourcePanel.vue'

describe('Vue panel registry', () => {
  test('every fetcher name has a registered panel', () => {
    for (const fetcher of fetchers) {
      expect(vuePanels).toHaveProperty(fetcher.name)
      expect(getVuePanel(fetcher.name)).not.toBe(UnknownSourcePanel)
    }
  })

  test('unknown source names use the fallback panel', () => {
    expect(getVuePanel('not-a-real-source')).toBe(UnknownSourcePanel)
  })
})
