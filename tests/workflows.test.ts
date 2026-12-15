import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { parse } from 'yaml'
import sources from '../scripts/fetchers/index.ts'
import { requireDefined } from './helpers/required.ts'

interface WorkflowStep {
  name?: string
  with?: Record<string, string>
}

interface WorkflowJob {
  uses?: string
  needs?: string
  with?: Record<string, string>
  environment?: { name?: string }
  steps?: WorkflowStep[]
}

interface ParsedWorkflow {
  on: Record<string, unknown>
  concurrency?: {
    group?: string
    'cancel-in-progress'?: boolean
  }
  jobs: Record<string, WorkflowJob>
}

const workflowDir = path.resolve('.github/workflows')

async function readWorkflow(name: string): Promise<ParsedWorkflow> {
  return parse(await readFile(path.join(workflowDir, name), 'utf8')) as ParsedWorkflow
}

const dispatchFiles: Array<[string, string, string]> = [
  ['hourly.yml', 'night-forecast dew-point wind upper-air-wind', 'Hourly weather'],
  ['three-hour.yml', 'space-weather transparency', '3-hour weather'],
  ['six-hour.yml', 'jupiter saturn launches satellites news', '6-hour jupiter saturn launches and satellites'],
  ['twelve-hour.yml', 'moon-live celestial-events', '12-hour moon and meteors'],
  ['daily.yml', 'eclipses visible-planets neo', 'Daily eclipses, planets and NEOs'],
]

test('each externally scheduled workflow uses manual dispatch and one source group', async () => {
  for (const [file, groupSources, label] of dispatchFiles) {
    const workflow = await readWorkflow(file)
    assert.ok(!Object.hasOwn(workflow.on, 'schedule'))
    assert.ok(Object.hasOwn(workflow.on, 'workflow_dispatch'))

    const refresh = requireDefined(workflow.jobs.refresh)
    assert.equal(refresh.uses, './.github/workflows/reusable-deploy.yml')
    assert.equal(refresh.with?.source_names, groupSources)
    assert.equal(refresh.with?.run_label, label)
  }
})

test('push and manual deploy fetch all sources', async () => {
  const workflow = await readWorkflow('deploy-on-push.yml')
  assert.ok(Object.hasOwn(workflow.on, 'push'))
  assert.ok(Object.hasOwn(workflow.on, 'workflow_dispatch'))
  const refresh = requireDefined(workflow.jobs.refresh)
  assert.equal(refresh.with?.source_names, '')
  assert.equal(refresh.with?.run_label, 'All sources')
})

test('reusable deploy workflow fetches and deploys Pages', async () => {
  const workflow = await readWorkflow('reusable-deploy.yml')
  assert.ok(workflow.on.workflow_call)
  assert.equal(workflow.concurrency?.group, 'pages')
  assert.equal(workflow.concurrency?.['cancel-in-progress'], true)
  const build = requireDefined(workflow.jobs.build)
  const deploy = requireDefined(workflow.jobs.deploy)
  assert.equal(deploy.needs, 'build')
  assert.equal(deploy.environment?.name, 'github-pages')

  const restoreStep = build.steps?.find((step) => step.name === 'Restore previous data')
  assert.equal(restoreStep?.with?.['restore-keys'], 'space-data-')
  assert.ok(build.steps?.some((step) => step.name === 'Remove stale generated data'))
})

test('old combined deploy workflow is removed', async () => {
  await assert.rejects(
    readWorkflow('deploy.yml'),
  )
})

test('scheduled workflow groups contain every fetcher exactly once', async () => {
  const groupedNames: string[] = []

  for (const [file] of dispatchFiles) {
    const workflow = await readWorkflow(file)
    const refresh = requireDefined(workflow.jobs.refresh)
    groupedNames.push(...(refresh.with?.source_names ?? '').split(/\s+/).filter(Boolean))
  }

  const fetcherNames = sources.map((source) => source.name).sort()
  assert.deepEqual(groupedNames.sort(), fetcherNames)
  assert.equal(new Set(groupedNames).size, groupedNames.length)
})
