import { describe, expect, test } from 'vitest'
import fetchers from '../../scripts/fetchers/index.ts'
import { getVuePanel, vuePanels } from '../../src/components/panels'
import UnknownSourcePanel from '../../src/components/panels/UnknownSourcePanel.vue'

const derivedPanelsByFetcher: Record<string, string[]> = {
  eclipses: ['solar-eclipses', 'moon-eclipses'],
}

describe('Vue panel registry', () => {
  test('every fetcher name has a registered panel', () => {
    for (const fetcher of fetchers) {
      const panelNames = derivedPanelsByFetcher[fetcher.name] ?? [fetcher.name]
      for (const panelName of panelNames) {
        expect(vuePanels).toHaveProperty(panelName)
        expect(getVuePanel(panelName)).not.toBe(UnknownSourcePanel)
      }
    }
  })

  test('unknown source names use the fallback panel', () => {
    expect(getVuePanel('not-a-real-source')).toBe(UnknownSourcePanel)
  })
})
