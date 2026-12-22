<script>
  import { onMount } from 'svelte';
  import { invalidateAll } from '$app/navigation';
  import { Palette, Images, Tags, DatabaseBackup, Trash2 } from 'lucide-svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';

  let { data } = $props();
  let activeTab = $state('branding');
  let branding = $state(null); let error = $state(''); let saving = $state(false);
  let portalName = $state(''); let orgName = $state(''); let tagline = $state('');
  let accent = $state('#1a56db'); let accent2 = $state('#0d9488'); let customNote = $state('');
  let slides = $state([]); let logoUploading = $state(false); let logoStatus = $state('');
  // Categories tab
  let categories = $state([]); let catName = $state(''); let catColor = $state('#6366f1'); let editingCat = $state(null);
  // Backup / delete
  let days = $state(30); let oldTests = $state([]); let selected = $state([]); let confirmDelete = $state(false);

  const tabs = [
    { id: 'branding', label: 'Branding & Logo', icon: Palette },
    { id: 'slider', label: 'Hero Slider', icon: Images },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'backup', label: 'Backup & Delete Old Forms', icon: DatabaseBackup }
  ];

  async function loadBranding() {
    const res = await fetch('/api/settings'); if (!res.ok) return;
    branding = await res.json();
    portalName = branding.portal_name; orgName = branding.org_name; tagline = branding.tagline;
    accent = branding.accent_color; accent2 = branding.accent_color_2; customNote = branding.custom_org_note;
    slides = branding.hero_slides || [];
  }
  async function loadCategories() { const res = await fetch('/api/categories'); if (res.ok) categories = (await res.json()).categories; }
  async function loadOld() {
    const res = await fetch('/api/tests'); if (!res.ok) return;
    const cutoff = new Date(Date.now() - Number(days) * 86400000);
    oldTests = (await res.json()).tests.filter((t) => new Date(t.created_at) < cutoff);
    selected = [];
  }
  onMount(() => { loadBranding(); loadCategories(); loadOld(); });

  async function saveBranding(event) {
    event.preventDefault(); saving = true; error = '';
    const res = await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ portal_name: portalName, org_name: orgName, tagline, accent_color: accent, accent_color_2: accent2, custom_org_note: customNote, hero_slides: slides }) });
    const p = await res.json(); saving = false;
    if (!res.ok) { error = p.error; return; } branding = p;
  }
  async function onLogo(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    logoUploading = true; logoStatus = ''; error = '';
    try {
      const form = new FormData(); form.append('logo', file);
      const res = await fetch('/api/settings/logo', { method: 'POST', body: form });
      const p = await res.json();
      if (!res.ok) throw new Error(p.error || 'Upload failed');
      branding = { ...branding, logo_path: p.logo_path };
      logoStatus = `Logo uploaded: ${file.name} (${Math.round(file.size / 1024)} KB) — now visible in the header.`;
      await invalidateAll();
    } catch (e) { error = e.message; }
    finally { logoUploading = false; }
  }
  function addSlide() { slides = [...slides, { kicker: '', title: '', subtitle: '', image: '', cta_label: '', cta_href: '' }]; }
  function removeSlide(i) { slides = slides.filter((_, idx) => idx !== i); }
  function moveSlide(i, dir) { const j = i + dir; if (j < 0 || j >= slides.length) return; const copy = [...slides]; [copy[i], copy[j]] = [copy[j], copy[i]]; slides = copy; }

  async function saveCategory(event) {
    event.preventDefault(); error = '';
    const res = await fetch(editingCat ? `/api/categories/${editingCat.id}` : '/api/categories', { method: editingCat ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: catName, color: catColor }) });
    const p = await res.json(); if (!res.ok) { error = p.error; return; }
    catName = ''; catColor = '#6366f1'; editingCat = null; loadCategories();
  }
  async function removeCategory(c) { if (!confirm(`Delete category "${c.name}"?`)) return; await fetch(`/api/categories/${c.id}`, { method: 'DELETE' }); loadCategories(); }

  async function deleteSelected() {
    for (const id of selected) await fetch(`/api/admin/tests/${id}`, { method: 'DELETE' });
    confirmDelete = false; loadOld();
  }
</script>

<svelte:head><title>Settings &middot; Admin</title></svelte:head>

{#if data.user.role !== 'admin'}
  <p class="rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 text-sm">Only administrators can access Settings &amp; Backup.</p>
{:else}
<div class="space-y-6">
  <h1 class="text-2xl font-bold">Settings, White-Label &amp; Backup</h1>
  {#if error}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-4 py-3 text-sm">{error}</p>{/if}

  <!-- M3 segmented tabs -->
  <div class="flex flex-wrap gap-1 rounded-full bg-slate-100 p-1 w-fit max-w-full">
    {#each tabs as tab (tab.id)}
      <button class="inline-flex items-center gap-2 h-10 px-4 rounded-full text-sm font-medium transition {activeTab === tab.id ? 'bg-white shadow-sm text-[var(--md-primary)]' : 'text-slate-500 hover:text-slate-700'}" onclick={() => { activeTab = tab.id; }}>
        <tab.icon class="w-4 h-4" /> {tab.label}
      </button>
    {/each}
  </div>

  {#if activeTab === 'branding'}
    <M3Card>
      <form class="space-y-4" onsubmit={saveBranding}>
        <div class="flex flex-wrap items-center gap-4">
          {#if branding?.logo_path}
            <img src={branding.logo_path} alt="Current logo" class="h-12 max-w-40 object-contain rounded-lg border border-slate-200 bg-white px-2" />
          {:else}
            <span class="h-12 px-4 rounded-lg border border-dashed border-slate-300 flex items-center text-xs text-slate-500">No logo uploaded — text branding is shown</span>
          {/if}
          <label class="inline-flex h-9 px-4 items-center rounded-full border border-[var(--md-outline)] text-[var(--md-primary)] text-sm font-medium cursor-pointer {logoUploading ? 'opacity-60 pointer-events-none' : ''}">
            {#if logoUploading}<span class="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></span> Uploading…{:else}Upload Logo (PNG/SVG/WebP, ≤ 2 MB){/if}
            <input type="file" accept=".png,.svg,.webp" class="hidden" onchange={onLogo} />
          </label>
          {#if logoStatus}<span class="text-sm text-[var(--md-success)] font-medium">{logoStatus}</span>{/if}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <M3Input label="Portal Name" bind:value={portalName} />
          <M3Input label="Organization Name" bind:value={orgName} />
          <div class="md:col-span-2"><M3Input label="Tagline" bind:value={tagline} /></div>
          <label class="block"><span class="block text-xs font-semibold text-slate-700 mb-1.5">Accent Color</span>
            <input type="color" class="h-11 w-24 rounded-xl border border-slate-300 bg-white px-2" bind:value={accent} /></label>
          <label class="block"><span class="block text-xs font-semibold text-slate-700 mb-1.5">Accent Color 2</span>
            <input type="color" class="h-11 w-24 rounded-xl border border-slate-300 bg-white px-2" bind:value={accent2} /></label>
          <div class="md:col-span-2"><M3Input label="Custom Organization Footer Note (optional)" bind:value={customNote} /></div>
        </div>
        <div class="flex justify-end pt-4 border-t border-slate-200">
          <M3Button type="submit" loading={saving}>Save Branding</M3Button>
        </div>
      </form>
    </M3Card>

  {:else if activeTab === 'slider'}
    <M3Card class="space-y-4">
      <div class="flex items-center justify-between">
        <h2 class="font-bold">Hero Slider Manager</h2>
        <M3Button variant="tonal" size="sm" onclick={addSlide}>+ Add Slide</M3Button>
      </div>
      {#each slides as slide, i (i)}
        <div class="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto] gap-4 items-start border border-slate-200 rounded-xl p-4">
          <M3Input label="Kicker (eyebrow)" bind:value={slide.kicker} />
          <M3Input label="Title" bind:value={slide.title} />
          <M3Input label="Subtitle" bind:value={slide.subtitle} />
          <M3Input label="Image URL (optional)" bind:value={slide.image} />
          <M3Input label="CTA Label (optional)" bind:value={slide.cta_label} />
          <M3Input label="CTA Link (optional)" bind:value={slide.cta_href} />
          <div class="flex gap-1 pt-7">
            <button class="w-10 h-10 rounded-full flex items-center justify-center hover:bg-slate-100 disabled:opacity-40" disabled={i === 0} onclick={() => moveSlide(i, -1)} aria-label="Move up">↑</button>
            <button class="w-10 h-10 rounded-full flex items-center justify-center hover:bg-slate-100 disabled:opacity-40" disabled={i === slides.length - 1} onclick={() => moveSlide(i, 1)} aria-label="Move down">↓</button>
            <button class="w-10 h-10 rounded-full flex items-center justify-center hover:bg-red-50 text-[var(--md-error)]" onclick={() => removeSlide(i)} aria-label="Remove slide">✕</button>
          </div>
        </div>
      {:else}
        <p class="text-sm text-slate-500">No slides. The landing page shows the portal name and tagline instead.</p>
      {/each}
      <div class="flex justify-end pt-4 border-t border-slate-200">
        <M3Button onclick={() => { saveBranding(new Event('submit')); }}>Save Slides</M3Button>
      </div>
    </M3Card>

  {:else if activeTab === 'categories'}
    <div class="space-y-4 max-w-2xl">
      <M3Card>
        <form class="flex flex-wrap items-end gap-4" onsubmit={saveCategory}>
          <div class="flex-1 min-w-48"><M3Input label="Name" bind:value={catName} required /></div>
          <label class="block"><span class="block text-xs font-semibold text-slate-700 mb-1.5">Color</span>
            <input type="color" class="h-11 w-16 rounded-xl border border-slate-300 bg-white px-2" bind:value={catColor} /></label>
          <M3Button type="submit" size="sm">{editingCat ? 'Save' : 'Add'}</M3Button>
          {#if editingCat}<M3Button type="button" variant="text" size="sm" onclick={() => { editingCat = null; catName = ''; }}>Cancel</M3Button>{/if}
        </form>
      </M3Card>
      <div class="space-y-3">
        {#each categories as c (c.id)}
          <M3Card class="flex items-center gap-3 !p-4">
            <span class="inline-flex rounded-full px-3 py-1 text-xs font-medium" style="background:{c.color}22;color:{c.color};border:1px solid {c.color}55">{c.name}</span>
            <span class="text-xs font-mono text-slate-500">{c.slug}</span>
            <span class="flex-1"></span>
            <M3Button size="sm" variant="outlined" onclick={() => { editingCat = c; catName = c.name; catColor = c.color; }}>Edit</M3Button>
            <M3Button size="sm" variant="danger" onclick={() => removeCategory(c)}>Delete</M3Button>
          </M3Card>
        {:else}<p class="text-sm text-slate-500">No categories yet.</p>{/each}
      </div>
    </div>

  {:else if activeTab === 'backup'}
    <div class="space-y-4">
      <M3Card class="space-y-4">
        <h2 class="font-bold">Database Backup</h2>
        <p class="text-sm text-slate-500">Download a consistent snapshot of the portal database.</p>
        <M3Button href="/api/backup">⬇ Download Database Backup</M3Button>
      </M3Card>
      <M3Card class="space-y-4">
        <h2 class="font-bold">Delete Old Tests / Forms <span class="text-xs font-medium text-slate-500">(admin only)</span></h2>
        <div class="flex flex-wrap items-end gap-3">
          <div class="w-32"><M3Input label="Older than (days)" type="number" bind:value={days} /></div>
          <M3Button variant="outlined" size="sm" onclick={loadOld}>Find Old Tests</M3Button>
          <M3Button variant="danger" size="sm" disabled={!selected.length} onclick={() => { confirmDelete = true; }}>
            <Trash2 class="w-4 h-4" /> Delete Selected ({selected.length})
          </M3Button>
        </div>
        <div class="space-y-2">
          {#each oldTests as t (t.id)}
            <label class="flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm cursor-pointer">
              <input type="checkbox" class="w-4 h-4 accent-[var(--md-primary)]" bind:group={selected} value={t.id} />
              {t.title} <span class="text-xs text-slate-500">{t.created_at} &middot; {t.status}</span>
            </label>
          {:else}<p class="text-sm text-slate-500">No tests older than {days} days.</p>{/each}
        </div>
      </M3Card>
    </div>
  {/if}
</div>

{#if confirmDelete}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
    <div class="w-full max-w-sm rounded-2xl bg-white shadow-xl p-6 text-center space-y-4">
      <h3 class="font-bold text-lg">Permanently delete {selected.length} test(s)?</h3>
      <p class="text-sm text-slate-600">All questions and candidate sessions will be removed. This cannot be undone.</p>
      <div class="flex justify-center gap-2 pt-4 border-t border-slate-200">
        <M3Button variant="text" size="sm" onclick={() => { confirmDelete = false; }}>Cancel</M3Button>
        <M3Button variant="danger" size="sm" onclick={deleteSelected}>Yes, Delete Forever</M3Button>
      </div>
    </div>
  </div>
{/if}
{/if}
