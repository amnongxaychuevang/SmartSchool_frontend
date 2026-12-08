<template>
  <div class="min-h-screen flex bg-canvas text-ink">
    <!-- ══ Brand panel (desktop) ══ -->
    <aside class="brand-panel on-solid relative isolate hidden lg:flex lg:w-[44%] xl:w-1/2 flex-col justify-between overflow-hidden text-white p-10 xl:p-16">
      <!-- Decoration only: light from the top corner, a fading dot grid, and orbit lines -->
      <div aria-hidden="true" class="brand-dots absolute inset-0 -z-10" />
      <svg aria-hidden="true" class="absolute -right-40 -bottom-40 -z-10 w-[36rem] h-[36rem] text-white/[0.09]" viewBox="0 0 400 400" fill="none" stroke="currentColor">
        <circle cx="200" cy="200" r="198" />
        <circle cx="200" cy="200" r="150" />
        <circle cx="200" cy="200" r="102" />
        <circle cx="200" cy="200" r="54" />
      </svg>

      <svg aria-hidden="true" class="absolute -left-32 -top-32 -z-10 w-[24rem] h-[24rem] text-white/[0.07]" viewBox="0 0 400 400" fill="none" stroke="currentColor">
        <circle cx="200" cy="200" r="198" />
        <circle cx="200" cy="200" r="130" />
      </svg>

      <span class="hero-enter relative w-fit">
        <span aria-hidden="true" class="absolute -inset-2.5 rounded-[1.4rem] bg-white/15 blur-md" />
        <img src="/logo.png" :alt="t('auth.title')" class="relative w-16 h-16 rounded-2xl object-contain bg-white p-1.5 shadow-xl shadow-black/25">
      </span>

      <div class="hero-enter max-w-md">
        <h1 class="text-3xl xl:text-[2.75rem] font-bold leading-[1.15] tracking-tight text-balance">{{ t('auth.subtitle') }}</h1>
        <p class="mt-4 text-lg text-white/80">{{ t('auth.tagline') }}</p>

        <ul class="mt-8 xl:mt-10 space-y-3">
          <li v-for="feature in features" :key="feature" class="flex items-center gap-4 rounded-2xl bg-white/[0.07] ring-1 ring-inset ring-white/[0.12] backdrop-blur-sm p-3.5 xl:p-4 transition-colors hover:bg-white/[0.11]">
            <span class="w-11 h-11 shrink-0 rounded-xl bg-white/10 ring-1 ring-inset ring-white/20 flex items-center justify-center shadow-[0_8px_20px_-8px_rgb(0_0_0/0.35)]">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" :d="featureIcons[feature]" />
              </svg>
            </span>
            <span class="min-w-0">
              <span class="block font-semibold">{{ t(`auth.features.${feature}.title`) }}</span>
              <span class="block mt-0.5 text-sm leading-relaxed text-white/75 [@media(max-height:760px)]:hidden">{{ t(`auth.features.${feature}.desc`) }}</span>
            </span>
          </li>
        </ul>
      </div>

      <p class="text-xs text-white/60">© {{ year }} {{ t('auth.title') }} · {{ t('auth.footer') }}</p>
    </aside>

    <!-- ══ Sign-in form ══ -->
    <main class="form-side relative flex-1 flex flex-col min-w-0 min-h-[100dvh] lg:min-h-0">
      <!-- ══ Phones/tablets: the brand fills the screen, the form slides up as a sheet ══ -->
      <!-- Forgotten password: a plain app screen instead (top bar below) -->
      <section v-if="mode === 'login'" class="brand-panel on-solid lg:hidden flex-1 flex flex-col relative isolate overflow-hidden text-white px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-12">
        <div aria-hidden="true" class="brand-dots absolute inset-0 -z-10" />
        <svg aria-hidden="true" class="absolute -right-28 -top-24 -z-10 w-[22rem] h-[22rem] text-white/[0.10]" viewBox="0 0 400 400" fill="none" stroke="currentColor">
          <circle cx="200" cy="200" r="198" />
          <circle cx="200" cy="200" r="150" />
          <circle cx="200" cy="200" r="102" />
        </svg>
        <svg aria-hidden="true" class="absolute -left-24 -bottom-32 -z-10 w-[16rem] h-[16rem] text-white/[0.07]" viewBox="0 0 400 400" fill="none" stroke="currentColor">
          <circle cx="200" cy="200" r="198" />
          <circle cx="200" cy="200" r="130" />
        </svg>

        <div class="flex justify-end gap-2">
          <LangSwitch />
          <ThemeSwitch class="!bg-surface" />
        </div>

        <div class="hero-enter my-auto py-2 flex flex-col items-center text-center">
          <span class="relative">
            <span aria-hidden="true" class="absolute -inset-3 rounded-[1.75rem] bg-white/15 blur-md" />
            <img src="/logo.png" :alt="t('auth.title')" class="relative w-20 h-20 rounded-3xl object-contain bg-white p-2 shadow-xl shadow-black/25">
          </span>
          <p class="mt-3 text-xl font-bold tracking-tight leading-snug">{{ t('auth.subtitle') }}</p>
          <p class="mt-1 text-sm text-white/75 [@media(max-height:600px)]:hidden">{{ t('auth.tagline') }}</p>

          <!-- What the app does, as three small icons -->
          <ul class="mt-5 [@media(max-height:700px)]:hidden grid grid-cols-3 gap-3 w-full max-w-sm">
            <li v-for="feature in features" :key="feature" class="flex flex-col items-center gap-1.5">
              <span class="w-11 h-11 rounded-2xl bg-white/[0.12] ring-1 ring-inset ring-white/25 backdrop-blur-sm flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" :d="featureIcons[feature]" />
                </svg>
              </span>
              <span class="text-[11px] leading-tight text-white/85 line-clamp-2">{{ t(`auth.features.${feature}.title`) }}</span>
            </li>
          </ul>
        </div>
      </section>

      <!-- Phones/tablets, forgotten password: its own screen with the app's top bar -->
      <header v-if="mode !== 'login'" class="lg:hidden sticky top-0 z-10 flex items-center gap-2 h-14 px-2 pt-[env(safe-area-inset-top)] box-content bg-surface border-b border-line">
        <button type="button" class="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-ink hover:bg-line/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40" :aria-label="t('password.back_to_login')" @click="backToLogin">
          <svg aria-hidden="true" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" /></svg>
        </button>
        <h1 class="flex-1 text-center text-base font-bold truncate">{{ t('password.forgot_title') }}</h1>
        <span class="w-10 h-10 shrink-0" aria-hidden="true" />
      </header>

      <!-- Computers: language and theme top right -->
      <div class="hidden lg:flex justify-end gap-2 p-6">
        <LangSwitch />
        <ThemeSwitch />
      </div>

      <div :class="mode === 'login' ? '-mt-8' : 'flex-1'" class="lg:mt-0 lg:flex-1 flex items-stretch lg:items-center justify-center lg:px-4 lg:pb-12">
        <!-- Phones: a bottom sheet over the brand; computers: a card on the page -->
        <div :class="{ 'is-flat': mode !== 'login' }" class="login-enter sheet relative w-full min-h-[60dvh] flex flex-col rounded-t-[2rem] bg-surface px-6 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] lg:min-h-0 lg:block lg:max-w-[26rem] lg:rounded-3xl lg:p-10 lg:ring-1 lg:ring-line">
          <span v-if="mode === 'login'" aria-hidden="true" class="lg:hidden mx-auto mb-6 [@media(max-height:700px)]:mb-4 block h-1 w-10 shrink-0 rounded-full bg-line-strong" />
          <div class="mx-auto w-full max-w-sm flex-1 flex flex-col lg:block lg:max-w-none">

          <!-- ══ Forgotten password: ask for a code, then set a new password ══ -->
          <template v-if="mode !== 'login'">
            <!-- Computers: back arrow + title in the card (phones have them in the top bar) -->
            <div class="hidden lg:flex items-center gap-2 -ml-2">
              <button type="button" class="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-line/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40" :aria-label="t('password.back_to_login')" :title="t('password.back_to_login')" @click="backToLogin">
                <svg aria-hidden="true" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>
              </button>
              <h2 class="text-2xl lg:text-[1.75rem] font-bold tracking-tight">{{ t('password.forgot_title') }}</h2>
            </div>
            <p class="lg:mt-2 text-sm leading-relaxed text-ink-muted">
              {{ mode === 'forgot' ? t('password.forgot_desc') : t('password.reset_desc', { identifier: reset.identifier }) }}
            </p>

            <!-- Two steps: get a code, then the new password -->
            <ol class="mt-5 grid grid-cols-2 gap-2 text-xs font-semibold">
              <li v-for="(stepKey, i) in resetSteps" :key="stepKey" class="flex flex-col gap-1.5">
                <span class="h-1 rounded-full" :class="i === 0 || mode === 'reset' ? 'bg-primary' : 'bg-line'" />
                <span :class="(i === 0 && mode === 'forgot') || (i === 1 && mode === 'reset') ? 'text-primary' : 'text-ink-subtle'">{{ i + 1 }}. {{ t(`password.${stepKey}`) }}</span>
              </li>
            </ol>

            <p v-if="reset.error" role="alert" class="mt-5 rounded-xl border border-danger-line bg-danger-soft px-3 py-2.5 text-sm text-danger">{{ reset.error }}</p>

            <form v-if="mode === 'forgot'" class="mt-5 space-y-4" novalidate @submit.prevent="sendCode">
              <FormField :label="t('auth.email_label')" required for="reset-identifier">
                <div class="relative">
                  <svg aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.1a7.5 7.5 0 0115 0A17.9 17.9 0 0112 21.75c-2.68 0-5.22-.59-7.5-1.65z" /></svg>
                  <input id="reset-identifier" v-model.trim="reset.identifier" type="text" required autocomplete="username" class="input-field h-[38px] pl-10" :placeholder="t('auth.email_placeholder')">
                </div>
              </FormField>
              <button type="submit" class="btn-primary w-full h-[38px] shadow-[0_10px_24px_-12px_rgb(var(--primary)/0.65)]" :disabled="reset.busy || reset.identifier.length < 3">
                <svg v-if="reset.busy" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" stroke-opacity="0.25" /><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                {{ reset.busy ? t('password.sending') : t('password.send_code') }}
              </button>
            </form>

            <form v-else class="mt-5 space-y-4" novalidate @submit.prevent="submitReset">
              <div>
                <div class="flex items-baseline justify-between gap-3 mb-1.5">
                  <label for="reset-code" class="block text-sm font-semibold">{{ t('password.code') }}<span class="ml-0.5 text-danger" aria-hidden="true">*</span></label>
                  <button type="button" class="shrink-0 text-xs text-primary hover:underline disabled:opacity-50" :disabled="reset.busy" @click="sendCode">{{ t('password.resend') }}</button>
                </div>
                <input id="reset-code" v-model.trim="reset.code" type="text" inputmode="numeric" maxlength="6" required autocomplete="one-time-code" placeholder="••••••" class="input-field h-[38px] text-center text-base font-semibold tnum tracking-[0.5em] placeholder:tracking-[0.5em]">
              </div>
              <div>
                <div class="flex items-baseline justify-between gap-3 mb-1.5">
                  <label for="reset-new" class="block text-sm font-semibold">{{ t('password.new') }}<span class="ml-0.5 text-danger" aria-hidden="true">*</span></label>
                  <span class="text-xs text-ink-subtle">{{ t('password.min_length') }}</span>
                </div>
                <div class="relative">
                  <svg aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                  <input id="reset-new" v-model="reset.password" :type="showPassword ? 'text' : 'password'" required minlength="6" autocomplete="new-password" class="input-field h-[38px] pl-10 pr-11">
                  <button
                    type="button"
                    class="absolute inset-y-0 right-0 w-11 flex items-center justify-center rounded-r text-ink-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    :aria-label="showPassword ? t('auth.hide_password') : t('auth.show_password')"
                    @click="showPassword = !showPassword"
                  >
                    <svg aria-hidden="true" class="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
                      <path v-if="!showPassword" stroke-linecap="round" stroke-linejoin="round" d="M2.04 12.32a1 1 0 010-.64C3.42 7.51 7.36 4.5 12 4.5c4.64 0 8.57 3.01 9.96 7.18.07.2.07.43 0 .64C20.58 16.49 16.64 19.5 12 19.5c-4.64 0-8.57-3.01-9.96-7.18zM15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path v-else stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.22A10.48 10.48 0 001.93 12C3.23 16.34 7.24 19.5 12 19.5c.99 0 1.95-.14 2.86-.39M6.23 6.23A10.45 10.45 0 0112 4.5c4.76 0 8.77 3.16 10.07 7.5a10.52 10.52 0 01-4.29 5.77M6.23 6.23L3 3m3.23 3.23l3.65 3.65m7.89 7.89L21 21m-3.23-3.23l-3.65-3.65m0 0a3 3 0 10-4.24-4.24m4.24 4.24L9.88 9.88" />
                    </svg>
                  </button>
                </div>
              </div>
              <FormField :label="t('password.confirm')" required for="reset-confirm">
                <div class="relative">
                  <svg aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                  <input id="reset-confirm" v-model="reset.confirm" :type="showPassword ? 'text' : 'password'" required autocomplete="new-password" class="input-field h-[38px] pl-10">
                </div>
              </FormField>
              <button type="submit" class="btn-primary w-full h-[38px] shadow-[0_10px_24px_-12px_rgb(var(--primary)/0.65)]" :disabled="reset.busy || reset.code.length !== 6 || !reset.password">
                <svg v-if="reset.busy" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" stroke-opacity="0.25" /><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                <svg v-else aria-hidden="true" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
                {{ reset.busy ? t('common.saving') : t('password.reset_btn') }}
              </button>
            </form>

          </template>

          <template v-else>
          <h2 class="text-2xl lg:text-[1.75rem] font-bold tracking-tight">{{ t('auth.welcome') }}</h2>

          <p v-if="resetDone" role="status" class="mt-4 lg:mt-6 rounded-xl border border-success-line bg-success-soft px-3 py-2.5 text-sm text-success">{{ t('password.reset_done') }}</p>

          <div
            v-if="authStore.error"
            role="alert"
            class="mt-4 lg:mt-6 flex items-start gap-2 rounded-xl border border-danger-line bg-danger-soft px-3 py-2.5 text-sm text-danger"
          >
            <svg class="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
            </svg>
            {{ authStore.error }}
          </div>

          <form class="mt-6 space-y-5 lg:space-y-4" novalidate @submit.prevent="handleLogin">
            <FormField :label="t('auth.email_label')" required for="identifier">
              <div class="relative">
                <svg aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.1a7.5 7.5 0 0115 0A17.9 17.9 0 0112 21.75c-2.68 0-5.22-.59-7.5-1.65z" /></svg>
                <input
                  id="identifier"
                  v-model="loginIdentifier"
                  type="text"
                  required
                  autocomplete="username"
                  class="input-field h-[38px] pl-10"
                  :placeholder="t('auth.email_placeholder')"
                >
              </div>
            </FormField>

            <div>
              <div class="flex items-baseline justify-between mb-1.5">
                <label for="password" class="block text-sm font-semibold">{{ t('auth.password_label') }}</label>
                <button type="button" class="text-xs text-primary hover:underline" @click="openForgot">{{ t('password.forgot_link') }}</button>
              </div>
              <div class="relative">
                <svg aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                <input
                  id="password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  autocomplete="current-password"
                  class="input-field h-[38px] pl-10 pr-11"
                >
                <button
                  type="button"
                  class="absolute inset-y-0 right-0 w-11 flex items-center justify-center rounded-r text-ink-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  :aria-label="showPassword ? t('auth.hide_password') : t('auth.show_password')"
                  @click="showPassword = !showPassword"
                >
                  <svg v-if="!showPassword" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                    <path fill-rule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clip-rule="evenodd" />
                  </svg>
                  <svg v-else class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clip-rule="evenodd" />
                    <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.064 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                  </svg>
                </button>
              </div>
            </div>

            <label class="flex items-center gap-2.5 w-fit cursor-pointer select-none text-sm text-ink-muted hover:text-ink">
              <input v-model="rememberMe" type="checkbox" class="h-4 w-4 rounded border-line accent-[rgb(var(--primary))] cursor-pointer">
              {{ t('auth.remember_me') }}
            </label>

            <button type="submit" class="btn-primary group w-full h-[38px] mt-2 shadow-[0_10px_24px_-12px_rgb(var(--primary)/0.65)]" :disabled="authStore.loading">
              <svg v-if="authStore.loading" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" stroke-opacity="0.25" />
                <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              {{ authStore.loading ? t('auth.signing_in') : t('auth.sign_in_btn') }}
              <svg v-if="!authStore.loading" aria-hidden="true" class="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
            </button>
          </form>
          </template>

            <p class="lg:hidden mt-auto pt-6 [@media(max-height:700px)]:pt-4 text-center text-xs text-ink-subtle">© {{ year }} {{ t('auth.title') }} · {{ t('auth.footer') }}</p>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../application/stores/auth';
import { authRepository } from '../infrastructure/api/AuthRepository';
import LangSwitch from '../components/LangSwitch.vue';
import ThemeSwitch from '../components/ThemeSwitch.vue';
import { staffHome } from '../components/layout/adminNav';
import { isNetworkError } from '../utils/errors';

definePageMeta({ layout: 'default' });

const { t } = useI18n();
useHead({ title: () => t('auth.title') });

const loginIdentifier = ref('');
const password = ref('');
// Off by default: on a shared school computer the session ends with the browser.
const rememberMe = ref(false);
const showPassword = ref(false);
const authStore = useAuthStore();
const router = useRouter();
const year = new Date().getFullYear();

// Server down / unreachable: the API client already shows the popup (useDialog's
// notifyNetworkError), so these handlers only skip the inline error text.

const features = ['attendance', 'wallet', 'academics'] as const;
const featureIcons: Record<(typeof features)[number], string> = {
  attendance: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  wallet: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
  academics: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
};

// ── Forgotten password ──
const mode = ref<'login' | 'forgot' | 'reset'>('login');
const resetSteps = ['step_request', 'step_reset'] as const;
const resetDone = ref(false);
const reset = reactive({ identifier: '', code: '', password: '', confirm: '', busy: false, error: '' });

const openForgot = () => {
  Object.assign(reset, { identifier: loginIdentifier.value.trim(), code: '', password: '', confirm: '', busy: false, error: '' });
  resetDone.value = false;
  showPassword.value = false;
  mode.value = 'forgot';
};
const backToLogin = () => { mode.value = 'login'; };

const sendCode = async () => {
  reset.busy = true;
  reset.error = '';
  try {
    await authRepository.forgotPassword(reset.identifier);
    reset.code = '';
    mode.value = 'reset';
  } catch (err) {
    if (isNetworkError(err)) return;
    reset.error = passwordErrorMessage(err, t);
  } finally {
    reset.busy = false;
  }
};

const submitReset = async () => {
  if (reset.password.length < 6) { reset.error = t('password.min_length'); return; }
  if (reset.password !== reset.confirm) { reset.error = t('password.mismatch'); return; }
  reset.busy = true;
  reset.error = '';
  try {
    await authRepository.resetPassword(reset.identifier, reset.code, reset.password);
    loginIdentifier.value = reset.identifier;
    password.value = '';
    resetDone.value = true;
    mode.value = 'login';
  } catch (err) {
    if (isNetworkError(err)) return;
    reset.error = passwordErrorMessage(err, t);
  } finally {
    reset.busy = false;
  }
};

const handleLogin = async () => {
  try {
    const user = await authStore.login(loginIdentifier.value, password.value, rememberMe.value);
    // Each portal has its own home; staff roles land on their first allowed admin page.
    const home = user?.portal === 'admin'
      ? staffHome(user.permissions ?? [])
      : user?.portal ? `/${user.portal}` : null;
    if (home) await router.push(home);
  } catch {
    // Wrong password etc. is shown inline from authStore.error; no response is a popup
    // from the API client.
  }
};
</script>

<style scoped>
/* Brand panel: the primary blue with light falling from the top corner into a deeper base. */
.brand-panel {
  background:
    radial-gradient(120% 80% at 100% 0%, rgb(255 255 255 / 0.16), transparent 55%),
    radial-gradient(90% 70% at 0% 100%, rgb(0 0 0 / 0.28), transparent 60%),
    linear-gradient(160deg, rgb(var(--primary)), rgb(var(--primary-hover)) 55%, rgb(23 37 84));
}
/* Phones: the sheet casts its shadow up onto the brand; computers: a floating card. */
.sheet { box-shadow: 0 -16px 40px -20px rgb(15 23 42 / 0.45); }
/* Forgotten password on phones: a plain screen under the top bar, not a sheet. */
@media (max-width: 1023.98px) {
  .sheet.is-flat { box-shadow: none; border-radius: 0; min-height: 0; padding-top: 1.25rem; }
}
@media (min-width: 1024px) {
  .sheet { box-shadow: 0 24px 48px -20px rgb(15 23 42 / 0.35); }
}
/* Computers: a faint primary glow behind the sign-in card. */
@media (min-width: 1024px) {
  .form-side {
    background:
      radial-gradient(60% 50% at 50% 45%, rgb(var(--primary) / 0.08), transparent 70%),
      radial-gradient(rgb(var(--line)) 1px, transparent 1px) 0 0 / 24px 24px;
  }
}
.brand-dots {
  background-image: radial-gradient(rgb(255 255 255 / 0.16) 1px, transparent 1px);
  background-size: 22px 22px;
  -webkit-mask-image: linear-gradient(160deg, #000 10%, transparent 60%);
  mask-image: linear-gradient(160deg, #000 10%, transparent 60%);
}

/* The brand settles in first, then the form from a soft blur. */
.hero-enter {
  animation: login-in 520ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.login-enter {
  animation: login-in 640ms cubic-bezier(0.16, 1, 0.3, 1) 80ms both;
}
@keyframes login-in {
  from { opacity: 0; transform: translateY(10px); filter: blur(6px); }
  to { opacity: 1; transform: none; filter: none; }
}
@media (prefers-reduced-motion: reduce) {
  .login-enter, .hero-enter { animation: none; }
}
</style>
