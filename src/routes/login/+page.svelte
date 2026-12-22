<script>
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';
  let { data } = $props();
  let branding = $derived(data.branding);
  let username = $state(''); let password = $state(''); let error = $state(''); let loading = $state(false);
  let next = $derived(page.url.searchParams.get('next') || '/admin');
  async function handleLogin(event) {
    event.preventDefault(); error = ''; loading = true;
    try {
      const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username.trim().toLowerCase(), password }) });
      const payload = await res.json(); if (!res.ok) throw new Error(payload.error || 'Login failed');
      goto(next);
    } catch (err) { error = err.message; } finally { loading = false; }
  }
</script>

<svelte:head><title>Sign In &middot; {branding.portal_name}</title></svelte:head>

<div class="max-w-md mx-auto">
  <M3Card>
    <form class="space-y-4" onsubmit={handleLogin}>
      <div>
        <h1 class="text-xl font-bold">Sign In</h1>
        <p class="text-sm text-slate-500 mt-1">{branding.portal_name} &middot; {branding.org_name}</p>
      </div>
      {#if error}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-3.5 py-2.5 text-sm">{error}</p>{/if}
      <M3Input label="Username" bind:value={username} autocomplete="username" name="username" required />
      <M3Input label="Password" type="password" bind:value={password} autocomplete="current-password" name="password" required />
      <M3Button type="submit" class="w-full" loading={loading}>Sign In</M3Button>
      {#if !data.setupComplete}
        <p class="text-xs text-center text-slate-500">First time? <a class="text-[var(--md-primary)] font-medium hover:underline" href="/setup">Create the initial Administrator</a>.</p>
      {/if}
    </form>
  </M3Card>
</div>
