interface HaState {
  entity_id: string
  state: string
  attributes?: Record<string, unknown>
}

export default defineCachedEventHandler(
  async (event) => {
    const config = useRuntimeConfig(event)
    if (!config.ha.url || !config.ha.token) {
      return null
    }

    const headers = { Authorization: `Bearer ${config.ha.token}` }
    const base = config.ha.url

    const [
      totalLights,
      weather,
      holidays,
      immichPhotos,
      immichVideos,
      lxcContainers,
      virtualMachines,
      proxmoxNodes,
      dnsRequests,
      dnsBlocked,
      adguardRules,
      sun
    ] = await Promise.allSettled([
      $fetch<HaState>(`${base}/api/states/sensor.total_lumieres`, { headers }).catch(() => null),
      $fetch<HaState>(`${base}/api/states/weather.palaiseau`, { headers }).catch(() => null),
      $fetch<HaState>(`${base}/api/states/todo.vacances_scolaires_france_zone_c`, {
        headers
      }).catch(() => null),
      $fetch<HaState>(`${base}/api/states/sensor.immich_nombre_de_photos`, { headers }).catch(
        () => null
      ),
      $fetch<HaState>(`${base}/api/states/sensor.immich_nombre_de_videos`, { headers }).catch(
        () => null
      ),
      $fetch<HaState>(`${base}/api/states/sensor.proxmox_lxc_actifs`, { headers }).catch(
        () => null
      ),
      $fetch<HaState>(`${base}/api/states/sensor.proxmox_vm_actives`, { headers }).catch(
        () => null
      ),
      $fetch<HaState>(`${base}/api/states/sensor.proxmox_nodes_en_ligne`, { headers }).catch(
        () => null
      ),
      $fetch<HaState>(`${base}/api/states/sensor.adguard_home_requetes_dns`, { headers }).catch(
        () => null
      ),
      $fetch<HaState>(`${base}/api/states/sensor.adguard_home_requetes_dns_bloquees`, {
        headers
      }).catch(() => null),
      $fetch<HaState>(`${base}/api/states/sensor.adguard_home_nombre_de_regles`, { headers }).catch(
        () => null
      ),
      $fetch<HaState>(`${base}/api/states/sun.sun`, { headers }).catch(() => null)
    ])

    let domains: Record<string, number> | null = null
    let totalMediaPlayers: number | null = null
    let activeMediaPlayers: number | null = null
    let dockhandContainers: number | null = null
    let nodeUptimeSeconds: number | null = null
    let backupsRecent: number | null = null
    let validCertificates: number | null = null
    try {
      const states = await $fetch<HaState[]>(`${base}/api/states`, { headers, timeout: 5000 })
      domains = {}
      totalMediaPlayers = 0
      activeMediaPlayers = 0
      dockhandContainers = 0
      backupsRecent = 0
      validCertificates = 0
      const dockhandContainerIds = new Set([
        'sensor.docker_conteneurs',
        'sensor.gitea_conteneurs',
        'sensor.immich_conteneurs',
        'sensor.media_conteneurs',
        'sensor.storage_conteneurs'
      ])
      for (const s of states) {
        const domain = s.entity_id.split('.')[0] ?? ''
        domains[domain] = (domains[domain] || 0) + 1
        if (domain === 'media_player') {
          totalMediaPlayers++
          if (s.state === 'playing') activeMediaPlayers++
        }
        if (dockhandContainerIds.has(s.entity_id)) {
          dockhandContainers += Number.parseInt(s.state, 10) || 0
        }
        if (s.entity_id === 'sensor.homelab_beelink00_uptime') {
          nodeUptimeSeconds = Number.parseFloat(s.state) || null
        }
        if (
          domain === 'binary_sensor' &&
          s.entity_id.endsWith('_backups_backup_recent') &&
          s.state === 'on'
        ) {
          backupsRecent++
        }
        if (domain === 'sensor' && s.entity_id.endsWith('_expiration_du_certificat')) {
          const days = Number.parseFloat(s.state)
          if (Number.isFinite(days) && days > 0) validCertificates++
        }
      }
    } catch {
      // fallback — counts unavailable
    }

    const weatherData =
      weather.status === 'fulfilled' && weather.value
        ? {
            condition: weather.value.state,
            temperature: (weather.value.attributes?.temperature as number | undefined) ?? null
          }
        : null

    const today = new Date().toISOString().slice(0, 10)
    const isHoliday =
      holidays.status === 'fulfilled' && holidays.value
        ? (
            (holidays.value.attributes?.items as Array<Record<string, string>> | undefined) ?? []
          ).some((item) => item.due && item.due.slice(0, 10) === today)
        : null

    const photos =
      immichPhotos.status === 'fulfilled' && immichPhotos.value
        ? Number.parseInt(immichPhotos.value.state, 10) || null
        : null

    const videos =
      immichVideos.status === 'fulfilled' && immichVideos.value
        ? Number.parseInt(immichVideos.value.state, 10) || null
        : null

    const lxc =
      lxcContainers.status === 'fulfilled' && lxcContainers.value
        ? Number.parseInt(lxcContainers.value.state, 10) || null
        : null

    const vm =
      virtualMachines.status === 'fulfilled' && virtualMachines.value
        ? Number.parseInt(virtualMachines.value.state, 10) || null
        : null

    const nodes =
      proxmoxNodes.status === 'fulfilled' && proxmoxNodes.value
        ? Number.parseInt(proxmoxNodes.value.state, 10) || null
        : null

    const dnsTotal =
      dnsRequests.status === 'fulfilled' && dnsRequests.value
        ? Number.parseInt(dnsRequests.value.state, 10) || null
        : null

    const dnsBlockedCount =
      dnsBlocked.status === 'fulfilled' && dnsBlocked.value
        ? Number.parseInt(dnsBlocked.value.state, 10) || null
        : null

    const rules =
      adguardRules.status === 'fulfilled' && adguardRules.value
        ? Number.parseInt(adguardRules.value.state, 10) || null
        : null

    const sunAttributes = sun.status === 'fulfilled' && sun.value ? sun.value.attributes : undefined
    const sunrise =
      typeof sunAttributes?.next_rising === 'string' ? sunAttributes.next_rising : null
    const sunset =
      typeof sunAttributes?.next_setting === 'string' ? sunAttributes.next_setting : null

    return {
      updatedAt: new Date().toISOString(),
      weather: weatherData,
      isHoliday,
      totalLights:
        totalLights.status === 'fulfilled' && totalLights.value
          ? Number.parseInt(totalLights.value.state, 10) || null
          : (domains?.light ?? null),
      validCertificates,
      totalAutomations: domains?.automation ?? null,
      totalScenes: domains?.scene ?? null,
      totalEntities: domains ? Object.values(domains).reduce((a, b) => a + b, 0) : null,
      immichPhotos: photos,
      immichVideos: videos,
      lxcContainers: lxc,
      virtualMachines: vm,
      proxmoxNodes: nodes,
      dnsRequests: dnsTotal,
      dnsBlocked: dnsBlockedCount,
      adguardRules: rules,
      dockhandContainers,
      nodeUptimeSeconds,
      backupsRecent,
      sunrise,
      sunset,
      totalMediaPlayers,
      activeMediaPlayers
    }
  },
  {
    maxAge: 120,
    name: 'ha-status'
  }
)
