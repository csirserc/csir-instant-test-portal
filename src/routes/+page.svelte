<script>
  import { goto } from '$app/navigation';
  import QRCode from 'qrcode';
  import { ClipboardList, Activity, CalendarClock, Users, QrCode, Play } from 'lucide-svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3StatCard from '$lib/components/m3/M3StatCard.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';

  let { data } = $props();
  let branding = $derived(data.branding);
  let stats = $derived(data.stats);
  let allTests = $derived(data.tests);
  let categories = $derived(data.categories);

  let username = $state(''); let password = $state('');
  let loginError = $state(''); let loggingIn = $state(false);
  let code = $state('');
  let categoryFilter = $state('all');

  let slides = $derived(branding.hero_slides?.length
    ? branding.hero_slides
    : [{ title: branding.portal_name, subtitle: branding.tagline || branding.org_name, image: '' }]);
  let currentSlide = $state(0);
  $effect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => { currentSlide = (currentSlide + 1) % slides.length; }, 6000);
    return () => clearInterval(timer);
  });
  $effect(() => { if (currentSlide >= slides.length) currentSlide = 0; });

  let filteredTests = $derived(categoryFilter === 'all' ? allTests : allTests.filter((t) => t.category_slug === categoryFilter));
  let selectedTest = $state(null); let qrDataUrl = $state(''); let qrCopied = $state(false);

  $effect(() => {
    if (!selectedTest) return;
    QRCode.toDataURL(`${window.location.origin}/t/${selectedTest.public_id}`, { width: 320, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } })
      .then((d) => { qrDataUrl = d; }).catch(() => { qrDataUrl = ''; });
  });

  async function handleLogin(event) {
    event.preventDefault(); loginError = ''; loggingIn = true;
    try {
      const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username.trim().toLowerCase(), password }) });
      const payload = await res.json(); if (!res.ok) throw new Error(payload.error || 'Login failed');
      goto('/admin');
    } catch (err) { loginError = err.message; } finally { loggingIn = false; }
  }
  function jumpToTest() { const v = code.trim(); if (v) goto(`/t/${encodeURIComponent(v)}`); }
  function downloadQR() {
    if (!qrDataUrl || !selectedTest) return;
    const a = document.createElement('a'); a.href = qrDataUrl; a.download = `qr-${selectedTest.public_id}.png`; a.click();
  }
  async function copyLink() {
    if (!selectedTest) return;
    await navigator.clipboard.writeText(`${window.location.origin}/t/${selectedTest.public_id}`).catch(() => {});
    qrCopied = true; setTimeout(() => { qrCopied = false; }, 2000);
  }
  function printFlyer() {
    if (!selectedTest || !qrDataUrl) return;
    const win = window.open('', '_blank');
    win.document.write(`<html><head><title>${selectedTest.title}</title></head><body style="font-family:sans-serif;text-align:center;padding:32px"><h1>${selectedTest.title}</h1><p>${branding.org_name}</p><img src="${qrDataUrl}" width="320" alt="QR code" /><p>Scan to take the test</p><p>${window.location.origin}/t/${selectedTest.public_id}</p><script>window.onload = () => window.print()<\/script></body></html>`);
    win.document.close();
  }
</script>

<svelte:head><title>{branding.portal_name} &middot; {branding.org_name}</title></svelte:head>

<div class="space-y-6">
  <!-- Hero: 12-column grid, 8 + 4 -->
  <section class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
    <div class="lg:col-span-8 flex flex-col gap-5">
      <!-- Hero banner / slider: enterprise, autoplay with progress -->
      <div class="relative overflow-hidden rounded-3xl border border-slate-200/80 shadow-sm text-white"
        style="background: linear-gradient(120deg, {['#1a56db', '#7c3aed', '#0d9488'][slides[currentSlide].accent ?? 0]}, {['#0d9488', '#1a56db', '#2563eb'][slides[currentSlide].accent ?? 0]})">
        {#if slides[currentSlide].image}
          <img src={slides[currentSlide].image} alt="" class="absolute inset-0 w-full h-full object-cover opacity-25" />
        {/if}
        <div class="absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-transparent"></div>
        <div class="relative p-6 md:p-8 min-h-[220px] flex flex-col justify-between gap-6">
          <div class="max-w-xl space-y-3">
            {#if slides[currentSlide].kicker}
              <span class="inline-flex rounded-full bg-white/20 backdrop-blur px-3 py-1 text-xs font-semibold tracking-wide uppercase">{slides[currentSlide].kicker}</span>
            {/if}
            <h1 class="text-3xl md:text-4xl font-bold leading-tight">{slides[currentSlide].title}</h1>
            {#if slides[currentSlide].subtitle}<p class="text-sm md:text-base text-white/85 leading-relaxed">{slides[currentSlide].subtitle}</p>{/if}
            {#if slides[currentSlide].cta_label}
              <a href={slides[currentSlide].cta_href || '#active-tests'} class="inline-flex h-10 items-center gap-2 rounded-full bg-white text-slate-900 px-5 text-sm font-semibold hover:bg-slate-100 transition">
                {slides[currentSlide].cta_label} <span aria-hidden="true">→</span>
              </a>
            {/if}
          </div>
          <div class="flex items-center gap-3">
            <button class="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center" onclick={() => { currentSlide = (currentSlide - 1 + slides.length) % slides.length; }} aria-label="Previous slide">‹</button>
            <div class="flex items-center gap-1.5">
              {#each slides as _, i (i)}
                <button class="h-1.5 rounded-full transition-all {i === currentSlide ? 'w-8 bg-white' : 'w-3 bg-white/50 hover:bg-white/70'}" onclick={() => { currentSlide = i; }} aria-label="Go to slide {i + 1}"></button>
              {/each}
            </div>
            <button class="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center" onclick={() => { currentSlide = (currentSlide + 1) % slides.length; }} aria-label="Next slide">›</button>
            <span class="text-xs font-medium text-white/80 tabular-nums ml-1">{currentSlide + 1} / {slides.length}</span>
          </div>
        </div>
        {#if slides.length > 1}
          <div class="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            {#key currentSlide}<div class="h-full bg-white hero-progress"></div>{/key}
          </div>
        {/if}
      </div>
      <style>
        .hero-progress { animation: hero-progress 6s linear forwards; }
        @keyframes hero-progress { from { width: 0%; } to { width: 100%; } }
      </style>

      <!-- Stat cards -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <M3StatCard label="Tests Conducted" value={stats.testsConducted} icon={ClipboardList} tone="primary" />
        <M3StatCard label="Active Tests Now" value={stats.activeNow} icon={Activity} tone="success" />
        <M3StatCard label="Upcoming Tests" value={stats.upcoming} icon={CalendarClock} tone="warning" />
        <M3StatCard label="Candidates Evaluated" value={stats.totalCandidates} icon={Users} tone="tertiary" />
      </div>
    </div>

    <!-- Sign-in + quick join -->
    <div class="lg:col-span-4">
      <M3Card class="h-full flex flex-col justify-between gap-5">
        <form class="space-y-4" onsubmit={handleLogin}>
          <h2 class="text-lg font-bold">Admin / Staff Sign-In</h2>
          {#if loginError}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-3.5 py-2.5 text-sm">{loginError}</p>{/if}
          <M3Input label="Username" bind:value={username} autocomplete="username" required />
          <M3Input label="Password" type="password" bind:value={password} autocomplete="current-password" required />
          <M3Button type="submit" class="w-full" loading={loggingIn}>Sign In</M3Button>
        </form>
        <div>
          <div class="flex items-center gap-3 my-4">
            <span class="flex-1 border-t border-slate-200"></span>
            <span class="text-xs font-medium text-slate-500">Have a Test Code?</span>
            <span class="flex-1 border-t border-slate-200"></span>
          </div>
          <div class="flex gap-2">
            <M3Input bind:value={code} placeholder="e.g. k9x2m7p4q1" />
            <M3Button variant="tonal" class="shrink-0" onclick={jumpToTest}>Go</M3Button>
          </div>
          <p class="text-xs text-slate-500 mt-3">No account yet? First-time setup is automatic on a fresh install.</p>
        </div>
      </M3Card>
    </div>
  </section>

  <!-- Active tests -->
  <section id="active-tests" class="space-y-4 scroll-mt-24">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-xl font-bold">Active Tests</h2>
      <div class="flex flex-wrap gap-2">
        <button class="h-9 px-4 rounded-full text-sm font-medium border transition {categoryFilter === 'all' ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border-transparent' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}" onclick={() => { categoryFilter = 'all'; }}>All</button>
        {#each categories as c (c.id)}
          <button class="h-9 px-4 rounded-full text-sm font-medium border transition {categoryFilter === c.slug ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border-transparent' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}" onclick={() => { categoryFilter = c.slug; }}>{c.name}</button>
        {/each}
      </div>
    </div>

    {#if filteredTests.length === 0}
      <M3Card class="text-center text-slate-500">No active assessments available at this time.</M3Card>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each filteredTests as t (t.id)}
          <M3Card class="flex flex-col justify-between gap-4">
            <div class="flex items-center justify-between gap-2">
              {#if t.category_name}
                <span class="inline-flex rounded-full px-3 py-1 text-xs font-medium" style="background:{t.category_color}22;color:{t.category_color};border:1px solid {t.category_color}55">{t.category_name}</span>
              {:else}<span></span>{/if}
              <span class="inline-flex rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-medium">{t.frequency}</span>
            </div>
            <div class="space-y-1.5">
              <h3 class="font-bold leading-snug">{t.title}</h3>
              {#if t.description}<p class="text-sm text-slate-500 line-clamp-2">{t.description}</p>{/if}
            </div>
            <div class="flex flex-wrap gap-1.5 text-xs text-slate-600">
              <span class="rounded-full bg-slate-100 px-2.5 py-1">{t.questionCount} questions</span>
              <span class="rounded-full bg-slate-100 px-2.5 py-1">{t.duration_minutes} min</span>
              <span class="rounded-full bg-slate-100 px-2.5 py-1">Pass &ge; {t.pass_percentage}%</span>
              {#if t.negative_marking > 0}<span class="rounded-full bg-amber-100 text-amber-800 px-2.5 py-1">&minus;{t.negative_marking} / wrong</span>{/if}
            </div>
            <div class="flex gap-2 pt-1">
              <M3Button href={`/t/${t.public_id}`} class="flex-1"><Play class="w-4 h-4" /> Start Test</M3Button>
              <M3Button variant="tonal" onclick={() => { selectedTest = t; qrDataUrl = ''; qrCopied = false; }} aria-label="QR code"><QrCode class="w-4 h-4" /></M3Button>
            </div>
          </M3Card>
        {/each}
      </div>
    {/if}
  </section>
</div>

{#if selectedTest}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
    <div class="w-full max-w-sm rounded-2xl bg-white shadow-xl p-6 text-center space-y-4">
      <h3 class="font-bold text-lg">{selectedTest.title}</h3>
      <p class="text-sm font-mono text-slate-500">/t/{selectedTest.public_id}</p>
      {#if qrDataUrl}
        <img src={qrDataUrl} alt="QR code" class="mx-auto rounded-xl border border-slate-200 bg-white p-2 w-56 h-56" />
      {:else}
        <div class="flex justify-center py-8"><span class="w-8 h-8 border-2 border-[var(--md-primary)] border-t-transparent rounded-full animate-spin"></span></div>
      {/if}
      <div class="grid grid-cols-2 gap-2">
        <M3Button size="sm" disabled={!qrDataUrl} onclick={downloadQR}>Download PNG</M3Button>
        <M3Button size="sm" variant="outlined" disabled={!qrDataUrl} onclick={printFlyer}>Print Flyer</M3Button>
      </div>
      <div class="flex gap-2">
        <M3Button size="sm" variant="tonal" class="flex-1" onclick={copyLink}>{qrCopied ? 'Copied!' : 'Copy Link'}</M3Button>
        <M3Button size="sm" class="flex-1" href={`/t/${selectedTest.public_id}`}>Take Test</M3Button>
        <M3Button size="sm" variant="text" onclick={() => { selectedTest = null; }}>Close</M3Button>
      </div>
    </div>
  </div>
{/if}
