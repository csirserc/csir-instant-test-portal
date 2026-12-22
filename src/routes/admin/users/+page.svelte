<script>
  import { onMount } from 'svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Select from '$lib/components/m3/M3Select.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';
  let { data } = $props();
  let users = $state([]); let error = $state('');
  let username = $state(''); let fullName = $state(''); let password = $state(''); let role = $state('staff');
  async function load() { const res = await fetch('/api/users'); if (res.ok) users = (await res.json()).users; }
  onMount(load);
  async function create(event) {
    event.preventDefault(); error = '';
    const res = await fetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, full_name: fullName, password, role }) });
    const p = await res.json(); if (!res.ok) { error = p.error; return; }
    username = ''; fullName = ''; password = ''; role = 'staff'; load();
  }
  async function toggleRole(u) {
    const res = await fetch(`/api/users/${u.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ full_name: u.full_name, role: u.role === 'admin' ? 'staff' : 'admin' }) });
    if (res.ok) load(); else error = (await res.json()).error;
  }
  async function remove(u) { if (!confirm(`Delete user "${u.username}"?`)) return; const res = await fetch(`/api/users/${u.id}`, { method: 'DELETE' }); if (res.ok) load(); else error = (await res.json()).error; }
</script>
<svelte:head><title>Staff Users &middot; Admin</title></svelte:head>
{#if data.user.role !== 'admin'}<p class="rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 text-sm">Only administrators can manage users.</p>
{:else}
<div class="space-y-6">
  <h1 class="text-2xl font-bold">Staff Users</h1>
  {#if error}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-4 py-3 text-sm">{error}</p>{/if}
  <M3Card>
    <form class="grid grid-cols-1 md:grid-cols-2 gap-4 items-start" onsubmit={create}>
      <M3Input label="Username" bind:value={username} required />
      <M3Input label="Full Name" bind:value={fullName} required />
      <M3Input label="Password (12+ chars)" type="password" bind:value={password} required />
      <M3Select label="Role" bind:value={role} options={[{ value: 'staff', label: 'staff' }, { value: 'admin', label: 'admin' }]} />
      <div class="md:col-span-2 flex justify-end pt-4 border-t border-slate-200"><M3Button type="submit">Add User</M3Button></div>
    </form>
  </M3Card>
  <M3Card class="p-0 overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead><tr class="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
          <th class="px-5 py-3 font-medium">Username</th><th class="px-4 py-3 font-medium">Name</th><th class="px-4 py-3 font-medium">Role</th><th class="px-4 py-3 font-medium">Created</th><th class="px-4 py-3 font-medium text-right">Actions</th>
        </tr></thead>
        <tbody>
          {#each users as u (u.id)}
            <tr class="border-b border-slate-100 last:border-0">
              <td class="px-5 py-3 font-mono">{u.username}</td><td class="px-4 py-3">{u.full_name}</td>
              <td class="px-4 py-3"><span class="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize">{u.role}</span></td>
              <td class="px-4 py-3 text-slate-500">{u.created_at}</td>
              <td class="px-4 py-3"><div class="flex justify-end gap-2">
                <M3Button size="sm" variant="outlined" onclick={() => toggleRole(u)}>Make {u.role === 'admin' ? 'staff' : 'admin'}</M3Button>
                <M3Button size="sm" variant="danger" onclick={() => remove(u)}>Delete</M3Button>
              </div></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </M3Card>
</div>
{/if}
