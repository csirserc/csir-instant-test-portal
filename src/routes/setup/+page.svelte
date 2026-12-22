<script>
  import { goto } from '$app/navigation';
  import { ShieldCheck, Palette, ClipboardList, Check } from 'lucide-svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';

  let { data } = $props();
  let branding = $derived(data.branding);

  let username = $state(''); let fullName = $state(''); let password = $state(''); let confirm = $state('');
  let error = $state(''); let saving = $state(false);

  let checks = $derived([
    { label: 'At least 12 characters', ok: password.length >= 12 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'One lowercase letter', ok: /[a-z]/.test(password) },
    { label: 'One number', ok: /[0-9]/.test(password) },
    { label: 'One special character', ok: /[^A-Za-z0-9]/.test(password) },
    { label: 'Passwords match', ok: password.length > 0 && password === confirm }
  ]);
  let allValid = $derived(checks.every((c) => c.ok) && username.trim().length >= 3 && fullName.trim().length >= 2);

  async function handleSetup(event) {
    event.preventDefault(); error = '';
    if (!allValid) { error = 'Please fix the highlighted fields and password checklist.'; return; }
    saving = true;
    try {
      const res = await fetch('/api/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username.trim().toLowerCase(), full_name: fullName.trim(), password }) });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Setup failed');
      // Setup option is permanently removed server-side from this moment on.
      goto('/admin');
    } catch (err) { error = err.message; } finally { saving = false; }
  }
</script>

<svelte:head><title>First-Run Setup &middot; {branding.portal_name}</title></svelte:head>

<div class="max-w-4xl mx-auto">
  <div class="grid grid-cols-1 md:grid-cols-[1fr_1.2fr] gap-6 items-stretch">
    <!-- Left: welcome panel -->
    <div class="rounded-3xl p-6 flex flex-col justify-between gap-6 text-white shadow-sm"
      style="background: linear-gradient(150deg, var(--md-primary), var(--md-tertiary))">
      <div class="space-y-4">
        {#if branding.logo_path}
          <img src={branding.logo_path} alt={branding.org_name} class="h-12 object-contain bg-white/90 rounded-xl px-3 py-1.5" />
        {/if}
        <div>
          <p class="text-xs font-medium uppercase tracking-widest text-white/75">First-Run Setup</p>
          <h1 class="text-3xl font-bold leading-tight mt-1">{branding.portal_name}</h1>
          <p class="text-sm text-white/85 mt-1">{branding.tagline || branding.org_name}</p>
        </div>
        <ul class="space-y-3 text-sm">
          <li class="flex gap-3"><span class="w-9 h-9 shrink-0 rounded-full bg-white/20 flex items-center justify-center font-bold">1</span><span><strong>Create the Administrator</strong><br /><span class="text-white/80">One secure account — the setup page then removes itself.</span></span></li>
          <li class="flex gap-3"><span class="w-9 h-9 shrink-0 rounded-full bg-white/20 flex items-center justify-center font-bold">2</span><span><strong>Brand the portal</strong><br /><span class="text-white/80">Logo, colors and hero slides from Settings.</span></span></li>
          <li class="flex gap-3"><span class="w-9 h-9 shrink-0 rounded-full bg-white/20 flex items-center justify-center font-bold">3</span><span><strong>Publish your first test</strong><br /><span class="text-white/80">Share the link or QR code with candidates.</span></span></li>
        </ul>
      </div>
      <div class="flex flex-wrap gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium"><ShieldCheck class="w-3.5 h-3.5" /> Passwords hashed &amp; salted</span>
        <span class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium"><Palette class="w-3.5 h-3.5" /> White-label ready</span>
        <span class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium"><ClipboardList class="w-3.5 h-3.5" /> No sample data</span>
      </div>
    </div>

    <!-- Right: form -->
    <M3Card>
      <form class="space-y-4" onsubmit={handleSetup} novalidate>
        <div>
          <h2 class="text-xl font-bold">Create the Administrator</h2>
          <p class="text-sm text-slate-500 mt-1">This is a one-time step. After setup, this page is permanently disabled.</p>
        </div>
        {#if error}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-3.5 py-2.5 text-sm">{error}</p>{/if}
        <M3Input label="Username" bind:value={username} autocomplete="username" placeholder="e.g. admin" required
          error={username.trim() && username.trim().length < 3 ? 'At least 3 characters' : ''} />
        <M3Input label="Full Name" bind:value={fullName} autocomplete="name" placeholder="e.g. A. Sharma" required />
        <M3Input label="Password" type="password" bind:value={password} autocomplete="new-password" required />
        <M3Input label="Confirm Password" type="password" bind:value={confirm} autocomplete="new-password" required
          error={confirm && password !== confirm ? 'Passwords do not match' : ''} />
        <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
          <p class="text-xs font-semibold text-slate-700 mb-2">Password requirements</p>
          <ul class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {#each checks as check (check.label)}
              <li class="flex items-center gap-2 {check.ok ? 'text-[var(--md-success)] font-medium' : 'text-slate-500'}">
                <span class="w-4 h-4 shrink-0 rounded-full border flex items-center justify-center {check.ok ? 'bg-[var(--md-success-container)] border-transparent' : 'border-slate-300'}">
                  {#if check.ok}<Check class="w-3 h-3" />{/if}
                </span>{check.label}
              </li>
            {/each}
          </ul>
        </div>
        <M3Button type="submit" class="w-full" loading={saving} disabled={!allValid}>Create Administrator &amp; Enter Portal</M3Button>
        <p class="text-xs text-center text-slate-500">Protected by a 12+ character password policy, salted hashing, and login rate-limiting.</p>
      </form>
    </M3Card>
  </div>
</div>
