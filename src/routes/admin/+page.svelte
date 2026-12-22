<script>
  import { onMount } from 'svelte';
  import { ClipboardList, Activity, Users, CheckCircle2, Share2, BarChart3, FileText, Pencil, Trash2 } from 'lucide-svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3StatCard from '$lib/components/m3/M3StatCard.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';
  import QRCode from 'qrcode';

  let { data } = $props();
  let tests = $state([]); let loading = $state(true); let error = $state('');
  let selectedTest = $state(null); let qrDataUrl = $state('');

  let totalCandidates = $derived(tests.reduce((s, t) => s + (t.candidateCount || 0), 0));
  let totalSubmitted = $derived(tests.reduce((s, t) => s + (t.submittedCount || 0), 0));
  let activeCount = $derived(tests.filter((t) => t.status === 'active').length);

  $effect(() => {
    if (!selectedTest) return;
    QRCode.toDataURL(`${window.location.origin}/t/${selectedTest.public_id}`, { width: 280, margin: 2 }).then((d) => { qrDataUrl = d; }).catch(() => {});
  });

  onMount(async () => {
    try { const res = await fetch('/api/tests'); const p = await res.json(); if (!res.ok) throw new Error(p.error); tests = p.tests; }
    catch (e) { error = e.message; } finally { loading = false; }
  });

  async function remove(t) {
    if (!confirm(`Permanently delete "${t.title}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/tests/${t.id}`, { method: 'DELETE' });
    if (res.ok) tests = tests.filter((x) => x.id !== t.id); else error = (await res.json()).error;
  }
  function statusBadge(status) {
    return { active: 'bg-[var(--md-success-container)] text-[var(--md-success)]', draft: 'bg-slate-100 text-slate-600', upcoming: 'bg-amber-100 text-amber-800', closed: 'bg-red-100 text-red-700' }[status] || 'bg-slate-100 text-slate-600';
  }
</script>

<svelte:head><title>Dashboard &middot; {data.branding.portal_name}</title></svelte:head>

<div class="space-y-6">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 class="text-2xl font-bold">Dashboard</h1>
      <p class="text-sm text-slate-500 mt-1">Welcome, {data.user.full_name} ({data.user.role})</p>
    </div>
    <M3Button href="/admin/tests/new">+ Create Test</M3Button>
  </div>

  {#if error}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-3.5 py-2.5 text-sm">{error}</p>{/if}

  <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
    <M3StatCard label="Total Tests" value={tests.length} icon={ClipboardList} tone="primary" />
    <M3StatCard label="Active Tests" value={activeCount} icon={Activity} tone="success" />
    <M3StatCard label="Total Candidates" value={totalCandidates} icon={Users} tone="tertiary" />
    <M3StatCard label="Submitted" value={totalSubmitted} icon={CheckCircle2} tone="warning" />
  </div>

  <M3Card class="p-0 overflow-hidden">
    <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200">
      <h2 class="font-bold">Recent Tests</h2>
      <M3Button variant="text" size="sm" href="/admin/tests">All Tests &rarr;</M3Button>
    </div>
    {#if loading}
      <div class="flex justify-center py-8"><span class="w-8 h-8 border-2 border-[var(--md-primary)] border-t-transparent rounded-full animate-spin"></span></div>
    {:else if tests.length === 0}
      <p class="px-5 py-6 text-sm text-slate-500">No tests yet. Create your first test.</p>
    {:else}
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
              <th class="px-5 py-3 font-medium">Title</th><th class="px-4 py-3 font-medium">Status</th>
              <th class="px-4 py-3 font-medium">Questions</th><th class="px-4 py-3 font-medium">Candidates</th><th class="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each tests.slice(0, 8) as t (t.id)}
              <tr class="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                <td class="px-5 py-3 font-medium">{t.title}</td>
                <td class="px-4 py-3"><span class="inline-flex rounded-full px-3 py-1 text-xs font-medium {statusBadge(t.status)}">{t.status}</span></td>
                <td class="px-4 py-3 tabular-nums">{t.questionCount}</td>
                <td class="px-4 py-3 tabular-nums">{t.candidateCount}</td>
                <td class="px-4 py-3">
                  <div class="flex justify-end gap-1">
                    <button class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100" title="Share / QR" onclick={() => { selectedTest = t; qrDataUrl = ''; }}><Share2 class="w-4 h-4" /></button>
                    <a class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100" title="Results" href={`/admin/results/${t.id}`}><BarChart3 class="w-4 h-4" /></a>
                    <a class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100" title="A4 Report" href={`/admin/reports/${t.id}/a4`}><FileText class="w-4 h-4" /></a>
                    <a class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100" title="Edit" href={`/admin/tests/${t.id}/edit`}><Pencil class="w-4 h-4" /></a>
                    {#if data.user.role === 'admin'}
                      <button class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-red-50 text-[var(--md-error)]" title="Delete" onclick={() => remove(t)}><Trash2 class="w-4 h-4" /></button>
                    {/if}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </M3Card>
</div>

{#if selectedTest}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
    <div class="w-full max-w-sm rounded-2xl bg-white shadow-xl p-6 text-center space-y-4">
      <h3 class="font-bold text-lg">{selectedTest.title}</h3>
      <p class="text-sm font-mono text-slate-500">/t/{selectedTest.public_id}</p>
      {#if qrDataUrl}<img src={qrDataUrl} alt="QR code" class="mx-auto rounded-xl border border-slate-200 bg-white p-2 w-52 h-52" />
      {:else}<div class="flex justify-center py-6"><span class="w-8 h-8 border-2 border-[var(--md-primary)] border-t-transparent rounded-full animate-spin"></span></div>{/if}
      <M3Button variant="text" size="sm" onclick={() => { selectedTest = null; }}>Close</M3Button>
    </div>
  </div>
{/if}
