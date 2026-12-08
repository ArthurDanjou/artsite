<script lang="ts" setup>
import type { HAStatus, StatsCard } from '~~/types'

const {
  data: ha,
  pending,
  error
} = useLiveFetch<HAStatus>('/api/ha/status', {
  server: false,
  lazy: true,
  pollInterval: 120_000
})

const weatherIcons: Record<string, { icon: string; color: string }> = {
  sunny: { icon: 'i-ph-sun-duotone', color: 'text-yellow-500' },
  'clear-night': { icon: 'i-ph-moon-stars-duotone', color: 'text-indigo-400' },
  partlycloudy: { icon: 'i-ph-cloud-sun-duotone', color: 'text-gray-400' },
  cloudy: { icon: 'i-ph-cloud-duotone', color: 'text-gray-400' },
  rainy: { icon: 'i-ph-cloud-rain-duotone', color: 'text-blue-500' },
  pouring: { icon: 'i-ph-cloud-rain-duotone', color: 'text-blue-600' },
  lightning: { icon: 'i-ph-cloud-lightning-duotone', color: 'text-purple-500' },
  snowy: { icon: 'i-ph-snowflake-duotone', color: 'text-sky-300' },
  'snowy-rainy': { icon: 'i-ph-cloud-snow-duotone', color: 'text-sky-400' },
  fog: { icon: 'i-ph-cloud-fog-duotone', color: 'text-slate-400' },
  windy: { icon: 'i-ph-wind-duotone', color: 'text-teal-500' }
}

const formatSunTime = (value?: string | null) => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris'
  }).format(date)
}

const formatUptime = (seconds?: number | null) => {
  if (seconds == null || !Number.isFinite(seconds)) return null
  const totalMinutes = Math.floor(seconds / 60)
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60
  if (days) return `${days}j ${hours}h`
  if (hours) return `${hours}h ${String(minutes).padStart(2, '0')}`
  return `${minutes}m`
}

// Tailwind scans source text, so background classes must be written out in full.
const iconBackground: Record<string, string> = {
  'text-yellow-500': 'bg-yellow-100/50 dark:bg-yellow-900/50',
  'text-yellow-600': 'bg-yellow-100/50 dark:bg-yellow-900/50',
  'text-indigo-400': 'bg-indigo-100/50 dark:bg-indigo-900/50',
  'text-indigo-300': 'bg-indigo-100/50 dark:bg-indigo-900/50',
  'text-indigo-500': 'bg-indigo-100/50 dark:bg-indigo-900/50',
  'text-gray-400': 'bg-gray-100/50 dark:bg-gray-800/50',
  'text-gray-500': 'bg-gray-100/50 dark:bg-gray-800/50',
  'text-blue-500': 'bg-blue-100/50 dark:bg-blue-900/50',
  'text-blue-600': 'bg-blue-100/50 dark:bg-blue-900/50',
  'text-purple-500': 'bg-purple-100/50 dark:bg-purple-900/50',
  'text-sky-300': 'bg-sky-100/50 dark:bg-sky-900/50',
  'text-sky-400': 'bg-sky-100/50 dark:bg-sky-900/50',
  'text-slate-400': 'bg-slate-100/50 dark:bg-slate-900/50',
  'text-teal-500': 'bg-teal-100/50 dark:bg-teal-900/50',
  'text-teal-600': 'bg-teal-100/50 dark:bg-teal-900/50',
  'text-amber-400': 'bg-amber-100/50 dark:bg-amber-900/50',
  'text-amber-500': 'bg-amber-100/50 dark:bg-amber-900/50',
  'text-pink-500': 'bg-pink-100/50 dark:bg-pink-900/50',
  'text-emerald-500': 'bg-emerald-100/50 dark:bg-emerald-900/50',
  'text-emerald-700': 'bg-emerald-100/50 dark:bg-emerald-900/50',
  'text-lime-500': 'bg-lime-100/50 dark:bg-lime-900/50',
  'text-orange-400': 'bg-orange-100/50 dark:bg-orange-900/50',
  'text-orange-500': 'bg-orange-100/50 dark:bg-orange-900/50',
  'text-orange-600': 'bg-orange-100/50 dark:bg-orange-900/50',
  'text-violet-500': 'bg-violet-100/50 dark:bg-violet-900/50',
  'text-rose-500': 'bg-rose-100/50 dark:bg-rose-900/50',
  'text-fuchsia-500': 'bg-fuchsia-100/50 dark:bg-fuchsia-900/50',
  'text-cyan-500': 'bg-cyan-100/50 dark:bg-cyan-900/50'
}

const statCardConfigs: {
  label: string
  icon: string
  color: string
  value: (s: HAStatus) => string | null
}[] = [
  {
    label: 'Sunrise',
    icon: 'i-ph-sun-horizon-duotone',
    color: 'text-amber-400',
    value: (s) => formatSunTime(s.sunrise)
  },
  {
    label: 'Sunset',
    icon: 'i-ph-cloud-moon-duotone',
    color: 'text-indigo-300',
    value: (s) => formatSunTime(s.sunset)
  },
  {
    label: 'Status',
    icon: 'i-ph-palms-duotone',
    color: 'text-amber-500',
    value: (s) => (s.isHoliday ? 'Holiday' : null)
  },
  {
    label: 'Lighting',
    icon: 'i-ph-lightbulb-duotone',
    color: 'text-yellow-500',
    value: (s) => s.totalLights?.toString() ?? null
  },
  {
    label: 'Automations',
    icon: 'i-ph-magic-wand-duotone',
    color: 'text-indigo-500',
    value: (s) => s.totalAutomations?.toString() ?? null
  },
  {
    label: 'Scenes',
    icon: 'i-ph-palette-duotone',
    color: 'text-pink-500',
    value: (s) => s.totalScenes?.toString() ?? null
  },
  {
    label: 'Certificates',
    icon: 'i-ph-certificate-duotone',
    color: 'text-teal-500',
    value: (s) => s.validCertificates?.toString() ?? null
  },
  {
    label: 'Entities',
    icon: 'i-ph-database-duotone',
    color: 'text-emerald-500',
    value: (s) => s.totalEntities?.toString() ?? null
  },
  {
    label: 'LXC',
    icon: 'i-ph-hard-drives-duotone',
    color: 'text-orange-500',
    value: (s) => s.lxcContainers?.toString() ?? null
  },
  {
    label: 'VMs',
    icon: 'i-ph-desktop-tower-duotone',
    color: 'text-orange-600',
    value: (s) => s.virtualMachines?.toString() ?? null
  },
  {
    label: 'Nodes',
    icon: 'i-ph-tree-structure-duotone',
    color: 'text-orange-400',
    value: (s) => s.proxmoxNodes?.toString() ?? null
  },
  {
    label: 'Docker',
    icon: 'i-ph-cube-duotone',
    color: 'text-teal-600',
    value: (s) => s.dockhandContainers?.toString() ?? null
  },
  {
    label: 'Uptime',
    icon: 'i-ph-clock-counter-clockwise-duotone',
    color: 'text-yellow-600',
    value: (s) => formatUptime(s.nodeUptimeSeconds)
  },
  {
    label: 'Backups',
    icon: 'i-ph-archive-duotone',
    color: 'text-emerald-700',
    value: (s) => s.backupsRecent?.toString() ?? null
  },
  {
    label: 'Players',
    icon: 'i-ph-speaker-high-duotone',
    color: 'text-violet-500',
    value: (s) => s.totalMediaPlayers?.toString() ?? null
  },
  {
    label: 'Photos',
    icon: 'i-ph-image-duotone',
    color: 'text-rose-500',
    value: (s) => s.immichPhotos?.toLocaleString('en-US') ?? null
  },
  {
    label: 'Videos',
    icon: 'i-ph-video-camera-duotone',
    color: 'text-fuchsia-500',
    value: (s) => s.immichVideos?.toLocaleString('en-US') ?? null
  },
  {
    label: 'DNS Queries',
    icon: 'i-ph-globe-duotone',
    color: 'text-blue-500',
    value: (s) => s.dnsRequests?.toLocaleString('en-US') ?? null
  },
  {
    label: 'DNS Blocked',
    icon: 'i-ph-shield-warning-duotone',
    color: 'text-cyan-500',
    value: (s) => s.dnsBlocked?.toLocaleString('en-US') ?? null
  },
  {
    label: 'AdGuard Rules',
    icon: 'i-ph-list-duotone',
    color: 'text-lime-500',
    value: (s) => s.adguardRules?.toLocaleString('en-US') ?? null
  }
]

const statsCards = computed<StatsCard[]>(() => {
  if (!ha.value) return []

  const cards: StatsCard[] = []

  if (ha.value.weather) {
    const weather = weatherIcons[ha.value.weather.condition]
    const color = weather?.color ?? 'text-gray-500'
    cards.push({
      label: 'Weather',
      value: `${Math.round(ha.value.weather.temperature)}°C`,
      icon: weather?.icon ?? 'i-ph-question-duotone',
      color
    })
  }

  for (const config of statCardConfigs) {
    const value = config.value(ha.value)
    if (value !== null) {
      cards.push({
        label: config.label,
        value,
        icon: config.icon,
        color: config.color
      })
    }
  }

  return cards
})
</script>

<template>
  <ClientOnly>
    <div
      v-if="statsCards.length"
      class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-4 mb-2 transition-opacity"
      :class="{ 'opacity-50 pointer-events-none': pending }"
    >
      <UCard
        v-for="card in statsCards"
        :key="card.label"
        :class="card.color"
        class="transition-all duration-200 hover:ring-1 hover:ring-current/50"
        :ui="{ body: 'p-4' }"
      >
        <div class="flex items-center gap-4">
          <div
            class="flex size-11 shrink-0 items-center justify-center rounded-lg"
            :class="iconBackground[card.color]"
          >
            <UIcon :name="card.icon" class="size-6" />
          </div>
          <div class="min-w-0 text-neutral-900 dark:text-white">
            <p
              class="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-bold truncate"
            >
              {{ card.label }}
            </p>
            <p class="text-lg font-semibold truncate">
              {{ card.value }}
            </p>
          </div>
        </div>
      </UCard>
    </div>

    <UAlert
      v-else-if="error"
      color="red"
      variant="soft"
      icon="i-ph-warning-circle-duotone"
      title="Home Assistant unreachable"
      description="The telemetry API returned an error. Check the worker logs for details."
      class="mt-4 mb-2"
    />

    <UAlert
      v-else-if="!pending"
      color="neutral"
      variant="soft"
      icon="i-ph-info-duotone"
      title="No telemetry data"
      description="Home Assistant responded but returned no metrics."
      class="mt-4 mb-2"
    />

    <template #fallback>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 my-4">
        <UCard v-for="i in 8" :key="i" :ui="{ root: 'rounded-xl', body: 'p-4' }">
          <div class="flex items-center gap-4 animate-pulse">
            <div class="size-11 shrink-0 bg-gray-200 dark:bg-gray-800 rounded-full" />
            <div class="min-w-0 flex-1 space-y-2">
              <div class="h-2 w-16 bg-gray-200 dark:bg-gray-800 rounded" />
              <div class="h-4 w-20 bg-gray-200 dark:bg-gray-800 rounded" />
            </div>
          </div>
        </UCard>
      </div>
    </template>
  </ClientOnly>
</template>
