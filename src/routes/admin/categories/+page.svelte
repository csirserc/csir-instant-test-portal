<script>
  import { onMount } from 'svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';
  let { data } = $props();
  let categories = $state([]); let name = $state(''); let color = $state('#6366f1'); let error = $state(''); let editing = $state(null);
  async function load() { const res = await fetch('/api/categories'); if (res.ok) categories = (await res.json()).categories; }
  onMount(load);
  async function save(event) {
    event.preventDefault(); error = '';
    const res = await fetch(editing ? `/api/categories/${editing.id}` : '/api/categories', { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, color }) });
    const p = await res.json(); if (!res.ok) { error = p.error; return; }
    name = ''; color = '#6366f1'; editing = null; load();
  }
  async function remove(c) { if (!confirm(`Delete category "${c.name}"?`)) return; await fetch(`/api/categories/${c.id}`, { method: 'DELETE' }); load(); }
  function edit(c) { editing = c; name = c.name; color = c.color; }
</script>
<svelte:head><title>Categories &middot; Admin</title></svelte:head>
{#if data.user.role !== 'admin'}<p class="rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 text-sm">Only administrators can manage categories.</p>
{:else}
<div class="space-y-6 max-w-2xl">
  <h1 class="text-2xl font-bold">Categories</h1>
  {#if error}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-4 py-3 text-sm">{error}</p>{/if}
  <M3Card>
    <form class="flex flex-wrap items-end gap-4" onsubmit={save}>
      <div class="flex-1 min-w-48"><M3Input label="Name" bind:value={name} required /></div>
      <label class="block"><span class="block text-xs font-semibold text-slate-700 mb-1.5">Color</span>
        <input type="color" class="h-11 w-16 rounded-xl border border-slate-300 bg-white px-2" bind:value={color} /></label>
      <M3Button type="submit" size="sm">{editing ? 'Save' : 'Add'}</M3Button>
      {#if editing}<M3Button type="button" variant="text" size="sm" onclick={() => { editing = null; name = ''; }}>Cancel</M3Button>{/if}
    </form>
  </M3Card>
  <div class="space-y-3">
    {#each categories as c (c.id)}
      <M3Card class="flex items-center gap-3 !p-4">
        <span class="inline-flex rounded-full px-3 py-1 text-xs font-medium" style="background:{c.color}22;color:{c.color};border:1px solid {c.color}55">{c.name}</span>
        <span class="text-xs font-mono text-slate-500">{c.slug}</span>
        <span class="flex-1"></span>
        <M3Button size="sm" variant="outlined" onclick={() => edit(c)}>Edit</M3Button>
        <M3Button size="sm" variant="danger" onclick={() => remove(c)}>Delete</M3Button>
      </M3Card>
    {:else}<p class="text-sm text-slate-500">No categories yet.</p>{/each}
  </div>
</div>
{/if}
