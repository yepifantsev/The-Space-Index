import type { AttributionLink } from './transparency.formatter'


/**
 * Interface and formatter for upcoming launches data.
 */

export interface RawLaunchItem {
  id: string
  name: string
  net: string
  status?: {
    abbrev?: string | null
    name?: string | null
  } | null
  launch_service_provider?: {
    name?: string | null
  } | null
  pad?: {
    name?: string | null
    location?: {
      name?: string | null
    } | null
  } | null
}

export interface LaunchesRawPayload {
  results?: RawLaunchItem[]
}

export interface FormattedLaunch {
  id: string
  name: string
  net: string
  status: string | null
  provider: string | null
  pad: string | null
  location: string | null
}

export interface FormattedLaunchesData {
  launches: FormattedLaunch[]
}

export const title = 'Upcoming Launches'
export const attribution: AttributionLink = {
  label: 'The Space Devs',
  url: 'https://thespacedevs.com',
}

export function formatRaw(raw: LaunchesRawPayload): FormattedLaunchesData {
  return {
    launches: (raw.results ?? []).map((launch) => ({
      id: launch.id,
      name: launch.name,
      net: launch.net,
      status: launch.status?.abbrev ?? launch.status?.name ?? null,
      provider: launch.launch_service_provider?.name ?? null,
      pad: launch.pad?.name ?? null,
      location: launch.pad?.location?.name ?? null,
    })),
  }
}
