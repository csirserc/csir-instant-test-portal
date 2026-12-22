<script>
  import '../app.css';
  import { goto } from '$app/navigation';
  import M3Button from '$lib/components/m3/M3Button.svelte';

  let { children, data } = $props();
  let branding = $derived(data.branding);
  let user = $derived(data.user);

  // White-label accent override: Admin Settings -> --md-primary (runtime)
  $effect(() => {
    if (branding.accent_color) document.documentElement.style.setProperty('--md-primary', branding.accent_color);
    if (branding.accent_color_2) document.documentElement.style.setProperty('--md-tertiary', branding.accent_color_2);
  });

  let initial = $derived((branding.portal_name || 'M').trim().charAt(0).toUpperCase());

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    goto('/');
  }
</script>

<div class="min-h-screen flex flex-col bg-[var(--md-surface)]">
  <!-- M3 Top App Bar -->
  <header class="h-14 shrink-0 bg-white border-b border-slate-200 sticky top-0 z-40">
    <div class="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center gap-4">
      <a href="/" class="flex items-center gap-3 min-w-0">
        {#if branding.logo_path}
          <img src={branding.logo_path} alt={branding.org_name} class="h-9 w-auto max-w-36 object-contain" />
        {:else}
          <span class="w-9 h-9 rounded-xl bg-[var(--md-primary)] text-white flex items-center justify-center font-bold shrink-0">{initial}</span>
        {/if}
        <span class="min-w-0">
          <span class="block font-bold leading-tight truncate">{branding.portal_name}</span>
          <span class="block text-xs text-slate-500 leading-tight truncate">{branding.org_name}</span>
        </span>
      </a>
      <span class="hidden sm:inline-flex items-center gap-1.5 ml-2 rounded-full bg-[var(--md-success-container)] text-[var(--md-success)] px-3 py-1 text-xs font-medium">
        <span class="w-2 h-2 rounded-full bg-[var(--md-success)]"></span> Portal Online
      </span>
      <nav class="ml-auto flex items-center gap-2">
        <a href="/" class="px-3 h-10 inline-flex items-center rounded-full text-sm font-medium text-slate-600 hover:bg-slate-100">Home</a>
        <a href="/eula" class="px-3 h-10 inline-flex items-center rounded-full text-sm font-medium text-slate-600 hover:bg-slate-100">EULA</a>
        {#if user}
          <a href="/admin" class="px-3 h-10 inline-flex items-center rounded-full text-sm font-medium text-slate-600 hover:bg-slate-100">Dashboard</a>
          <span class="hidden md:inline-flex rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] px-3 py-1 text-xs font-medium">{user.full_name} &middot; {user.role}</span>
          <M3Button variant="outlined" size="sm" onclick={logout}>Logout</M3Button>
        {/if}
      </nav>
    </div>
  </header>

  <main class="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4">
    {@render children()}
  </main>

  <!-- MANDATORY GLOBAL FOOTER -->
  <footer class="bg-white border-t border-slate-200">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-slate-500">
      <p class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Made by ICTD of CSIR-SERC, Made with &#10084;&#65039; for CSIR.</span>
        <span>&copy; CSIR-SERC. All Rights Reserved.</span>
        {#if branding.custom_org_note}<span>{branding.custom_org_note}</span>{/if}
      </p>
      <p class="flex items-center gap-4">
        <a href="/eula" class="text-[var(--md-primary)] font-medium hover:underline">CSIR-SERC EULA</a>
        <a href="/eula#license" class="text-[var(--md-primary)] font-medium hover:underline">License</a>
      </p>
    </div>
  </footer>
</div>
