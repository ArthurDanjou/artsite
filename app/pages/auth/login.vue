<script setup lang="ts">
definePageMeta({ layout: false })

useSeoMeta({
  title: 'Sign in',
  robots: 'noindex, nofollow',
})

const route = useRoute()
const config = useRuntimeConfig()

const slug = config.public.authentik.flowSlug || 'default-authentication-flow'
const oauthQuery = computed(() => route.fullPath.split('?')[1] ?? '')
const fallbackUrl = computed(() => {
  const query = oauthQuery.value ? `?${oauthQuery.value}` : ''
  return `https://auth.arthurdanjou.fr/if/flow/${encodeURIComponent(slug)}/${query}`
})

interface FlowChallenge {
  component: string
  pending_user_identifier?: string
  password_fields?: boolean
  to?: string
}

const challenge = ref<FlowChallenge | null>(null)
const fields = ref<Record<string, string>>({})
const error = ref('')
const busy = ref(false)

function resetFields() {
  const next: Record<string, string> = {}
  const current = challenge.value
  if (current?.component === 'ak-stage-identification') {
    next.uid_field = current.pending_user_identifier ?? ''
    if (current.password_fields) next.password = ''
  }
  if (current?.component === 'ak-stage-password') next.password = ''
  if (current?.component === 'ak-stage-authenticator-validate') next.code = ''
  if (current?.component === 'ak-stage-authenticator-totp') next.code = ''
  fields.value = next
}

async function call(method: 'GET' | 'POST', payload?: Record<string, unknown>) {
  busy.value = true
  error.value = ''

  try {
    const response = await $fetch<FlowChallenge>('/api/auth/flow', {
      method,
      ...(method === 'GET'
        ? { query: { slug, query: oauthQuery.value } }
        : { body: { slug, query: oauthQuery.value, ...payload } }),
    })

    challenge.value = response
    resetFields()

    if (response.component === 'xak-flow-redirect' && response.to) {
      window.location.assign(new URL(String(response.to), window.location.origin).toString())
    }
  } catch (cause) {
    const failure = cause as { statusMessage?: string, message?: string }
    error.value = failure.statusMessage || failure.message || 'Authentication is unavailable.'
  } finally {
    busy.value = false
  }
}

function submit() {
  const component = challenge.value?.component
  if (!component) return
  return call('POST', { component, ...fields.value })
}

onMounted(() => call('GET'))
</script>

<template>
  <div class="min-h-screen flex items-center justify-center px-4 py-16">
    <UCard class="w-full max-w-md" :ui="{ body: 'p-6 sm:p-8' }">
      <div class="mb-6 flex flex-col items-center text-center gap-2">
        <img src="/favicon.ico" alt="" class="h-10 w-10 rounded-lg">
        <h1 class="text-xl font-semibold tracking-tight">arthurdanjou.fr</h1>
        <p class="text-sm text-muted">Sign in with your Authentik account</p>
      </div>

      <UAlert
        v-if="error"
        color="red"
        variant="soft"
        icon="i-ph-warning-circle-duotone"
        title="Sign-in failed"
        :description="error"
        class="mb-5"
      />

      <div v-if="!challenge" class="flex items-center justify-center gap-2 py-8 text-sm text-muted">
        <UIcon name="i-ph-circle-notch-duotone" class="animate-spin size-5" />
        Connecting to Authentik…
      </div>

      <form v-else-if="challenge.component !== 'xak-flow-redirect'" class="space-y-4" @submit.prevent="submit">
        <div v-if="challenge.component === 'ak-stage-identification'">
          <label class="block text-sm font-medium mb-1.5" for="uid_field">Username or email</label>
          <UInput
            id="uid_field"
            v-model="fields.uid_field"
            size="lg"
            autocomplete="username"
            placeholder="you@example.com"
            required
          />
          <div v-if="challenge.password_fields" class="mt-4">
            <label class="block text-sm font-medium mb-1.5" for="password">Password</label>
            <UInput
              id="password"
              v-model="fields.password"
              type="password"
              size="lg"
              autocomplete="current-password"
              required
            />
          </div>
        </div>

        <div v-else-if="challenge.component === 'ak-stage-password'">
          <label class="block text-sm font-medium mb-1.5" for="password">Password</label>
          <UInput
            id="password"
            v-model="fields.password"
            type="password"
            size="lg"
            autocomplete="current-password"
            required
          />
        </div>

        <div v-else-if="challenge.component === 'ak-stage-authenticator-validate'">
          <label class="block text-sm font-medium mb-1.5" for="code">Authentication code</label>
          <UInput
            id="code"
            v-model="fields.code"
            size="lg"
            inputmode="numeric"
            autocomplete="one-time-code"
            placeholder="123456"
            required
          />
        </div>

        <div v-else-if="challenge.component === 'ak-stage-authenticator-totp'">
          <p class="text-sm text-muted mb-3">
            Scan the QR code in your authenticator app, then enter a code to finish enrollment.
          </p>
          <label class="block text-sm font-medium mb-1.5" for="code">Code</label>
          <UInput
            id="code"
            v-model="fields.code"
            size="lg"
            inputmode="numeric"
            autocomplete="one-time-code"
            placeholder="123456"
            required
          />
        </div>

        <div v-else-if="challenge.component === 'ak-stage-access-denied'">
          <UAlert
            color="red"
            variant="soft"
            icon="i-ph-prohibit-duotone"
            title="Access denied"
            description="Authentik refused this sign-in."
          />
        </div>

        <div v-else>
          <UAlert
            color="amber"
            variant="soft"
            icon="i-ph-warning-duotone"
            title="Unsupported stage"
            :description="`This prototype does not render ${challenge.component}.`"
          />
          <UButton :to="fallbackUrl" external color="neutral" variant="subtle" label="Finish in Authentik" block class="mt-4" />
        </div>

        <UButton
          v-if="!['ak-stage-access-denied'].includes(challenge.component)"
          type="submit"
          color="primary"
          size="lg"
          label="Continue"
          block
          :loading="busy"
        />
      </form>
    </UCard>
  </div>
</template>
