<script>
  import { onMount } from 'svelte';
  import QRCode from 'qrcode';
  import { Share2, BarChart3, FileText, Pencil, Trash2, Plus } from 'lucide-svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Select from '$lib/components/m3/M3Select.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';
  let { data } = $props();
  let tests = $state([]); let loading = $state(true); let error = $state('');
  let search = $state(''); let statusFilter = $state('all');
  let selectedTest = $state(null); let qrDataUrl = $state(''); let qrCopied = $state(false);
  let filtered = $derived(tests.filter((t) => (statusFilter === 'all' || t.status === statusFilter) && (!search.trim() || t.title.toLowerCase().includes(search.trim().toLowerCase()))));
  $effect(() => {
    if (!selectedTest) return;
    QRCode.toDataURL(`${window.location.origin}/t/${selectedTest.public_id}`, { width: 280, margin: 2 }).then((d) => { qrDataUrl = d; }).catch(() => {});
  });
  async function load() {
    loading = true; error = '';
    try { const res = await fetch('/api/tests'); const p = await res.json(); if (!res.ok) throw new Error(p.error); tests = p.tests; }
    catch (e) { error = e.message; } finally { loading = false; }
  }
  onMount(load);
  async function setStatus(t, status) {
    const res = await fetch(`/api/admin/tests/${t.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    if (res.ok) load(); else error = (await res.json()).error;
  }
  async function remove(t) {
    if (!confirm(`Permanently delete "${t.title}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/tests/${t.id}`, { method: 'DELETE' });
    if (res.ok) load(); else error = (await res.json()).error;
  }
  async function copyLink() {
    if (!selectedTest) return;
    await navigator.clipboard.writeText(`${window.location.origin}/t/${selectedTest.public_id}`).catch(() => {});
    qrCopied = true; setTimeout(() => { qrCopied = false; }, 2000);
  }
  function statusBadge(status) {
    return { active: 'bg-[var(--md-success-container)] text-[var(--md-success)]', draft: 'bg-slate-100 text-slate-600', upcoming: 'bg-amber-100 text-amber-800', closed: 'bg-red-100 text-red-700' }[status] || 'bg-slate-100 text-slate-600';
  }
</script>

<svelte:head><title>All Tests &middot; Admin</title></svelte:head>

<div class="space-y-6">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <h1 class="text-2xl font-bold">All Tests</h1>
    <M3Button href="/admin/tests/new"><Plus class="w-4 h-4" /> Create Test</M3Button>
  </div>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
    <M3Input bind:value={search} placeholder="Search tests…" />
    <M3Select bind:value={statusFilter} options={[{ value: 'all', label: 'All statuses' }, ...['draft', 'active', 'upcoming', 'closed'].map((s) => ({ value: s, label: s }))]} />
  </div>
  {#if error}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-4 py-3 text-sm">{error}</p>{/if}
  {#if loading}
    <div class="flex justify-center py-12"><span class="w-8 h-8 border-2 border-[var(--md-primary)] border-t-transparent rounded-full animate-spin"></span></div>
  {:else if filtered.length === 0}
    <M3Card class="text-center text-slate-500">No tests found.</M3Card>
  {:else}
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {#each filtered as t (t.id)}
        <M3Card class="flex flex-col justify-between gap-4">
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-bold leading-snug">{t.title}</h3>
            <span class="shrink-0 rounded-full px-3 py-1 text-xs font-medium {statusBadge(t.status)}">{t.status}</span>
          </div>
          <p class="text-xs font-mono text-slate-500">/t/{t.public_id} &middot; {t.frequency} &middot; {t.questionCount} Qs &middot; {t.duration_minutes} min</p>
          <div class="flex gap-1.5 text-xs">
            <span class="rounded-full bg-slate-100 px-2.5 py-1">{t.candidateCount} candidates</span>
            <span class="rounded-full bg-[var(--md-success-container)] text-[var(--md-success)] px-2.5 py-1">{t.submittedCount} submitted</span>
          </div>
          <div class="flex flex-wrap gap-1 pt-1">
            <a class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100" title="Results" href={`/admin/results/${t.id}`}><BarChart3 class="w-4 h-4" /></a>
            <a class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100" title="A4 Report" href={`/admin/reports/${t.id}/a4`}><FileText class="w-4 h-4" /></a>
            <button class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100" title="Share / QR" onclick={() => { selectedTest = t; qrDataUrl = ''; qrCopied = false; }}><Share2 class="w-4 h-4" /></button>
            <a class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100" title="Edit" href={`/admin/tests/${t.id}/edit`}><Pencil class="w-4 h-4" /></a>
            {#if t.status !== 'active'}<M3Button size="sm" variant="tonal" onclick={() => setStatus(t, 'active')}>Activate</M3Button>{/if}
            {#if t.status !== 'closed'}<M3Button size="sm" variant="outlined" onclick={() => setStatus(t, 'closed')}>Close</M3Button>{/if}
            {#if data.user.role === 'admin'}
              <button class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-red-50 text-[var(--md-error)]" title="Delete" onclick={() => remove(t)}><Trash2 class="w-4 h-4" /></button>
            {/if}
          </div>
        </M3Card>
      {/each}
    </div>
  {/if}
</div>

{#if selectedTest}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
    <div class="w-full max-w-sm rounded-2xl bg-white shadow-xl p-6 text-center space-y-4">
      <h3 class="font-bold text-lg">{selectedTest.title}</h3>
      {#if qrDataUrl}<img src={qrDataUrl} alt="QR code" class="mx-auto rounded-xl border border-slate-200 bg-white p-2 w-52 h-52" />
      {:else}<div class="flex justify-center py-6"><span class="w-8 h-8 border-2 border-[var(--md-primary)] border-t-transparent rounded-full animate-spin"></span></div>{/if}
      <p class="text-xs font-mono break-all text-slate-500">{window.location.origin}/t/{selectedTest.public_id}</p>
      <div class="flex gap-2">
        <M3Button size="sm" variant="tonal" class="flex-1" onclick={copyLink}>{qrCopied ? 'Copied!' : 'Copy Link'}</M3Button>
        <M3Button size="sm" variant="text" onclick={() => { selectedTest = null; }}>Close</M3Button>
      </div>
    </div>
  </div>
{/if}
