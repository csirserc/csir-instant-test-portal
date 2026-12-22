<script>
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import TestBuilder from '$lib/components/TestBuilder.svelte';
  let initial = $state(null); let error = $state('');
  onMount(async () => {
    const res = await fetch(`/api/admin/tests/${page.params.id}`);
    const p = await res.json();
    if (!res.ok) error = p.error || 'Failed to load test'; else initial = p;
  });
</script>
<svelte:head><title>Edit Test &middot; Admin</title></svelte:head>
<h1 class="text-2xl font-bold mb-6">Edit Test</h1>
{#if error}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-4 py-3 text-sm">{error}</p>
{:else if initial}<TestBuilder {initial} />
{:else}<div class="flex justify-center py-12"><span class="w-8 h-8 border-2 border-[var(--md-primary)] border-t-transparent rounded-full animate-spin"></span></div>{/if}
