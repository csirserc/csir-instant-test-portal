<script>
  import { Users, Clock, CheckCircle2, Star, Trophy, Percent } from 'lucide-svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3StatCard from '$lib/components/m3/M3StatCard.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Select from '$lib/components/m3/M3Select.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';
  let { data } = $props();
  let resultData = $state(data);
  let search = $state(''); let statusFilter = $state('all'); let sortKey = $state('id'); let sortDir = $state('desc');
  let summary = $derived(resultData.summary); let test = $derived(resultData.test);
  let filtered = $derived(
    resultData.candidates
      .filter((c) => (statusFilter === 'all' || c.status === statusFilter) && (!search.trim() || c.candidate_name.toLowerCase().includes(search.trim().toLowerCase()) || c.phone_number.includes(search.trim())))
      .sort((a, b) => { const av = a[sortKey]; const bv = b[sortKey]; const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv)); return sortDir === 'asc' ? cmp : -cmp; })
  );
  function toggleSort(key) { if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc'; else { sortKey = key; sortDir = 'desc'; } }
  async function refresh() { const res = await fetch(`/api/admin/tests/${test.id}/results`); if (res.ok) resultData = await res.json(); }
</script>

<svelte:head><title>Results &middot; {test.title}</title></svelte:head>

<div class="space-y-6">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <a href="/admin/tests" class="text-sm text-[var(--md-primary)] font-medium hover:underline">&larr; All Tests</a>
      <h1 class="text-2xl font-bold mt-1">{test.title}</h1>
      <p class="text-sm text-slate-500">/t/{test.public_id} &middot; {test.totalQuestions} questions &middot; Pass &ge; {test.pass_percentage}%</p>
    </div>
    <div class="flex gap-2">
      <M3Button variant="outlined" size="sm" onclick={refresh}>Refresh</M3Button>
      <M3Button variant="tonal" size="sm" href={`/api/admin/tests/${test.id}/export`}>⬇ CSV</M3Button>
      <M3Button size="sm" href={`/admin/reports/${test.id}/a4`}>A4 Report</M3Button>
    </div>
  </div>

  <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4">
    <M3StatCard label="Total Attended" value={summary.totalAttended} icon={Users} tone="primary" />
    <M3StatCard label="In Progress" value={summary.inProgressCount} icon={Clock} tone="warning" />
    <M3StatCard label="Submitted" value={summary.submittedCount} icon={CheckCircle2} tone="success" />
    <M3StatCard label="Average Score" value={summary.averageScore} icon={Star} tone="tertiary" />
    <M3StatCard label="Highest / Lowest" value={`${summary.highestScore} / ${summary.lowestScore}`} icon={Trophy} tone="primary" />
    <M3StatCard label="Pass Rate" value={`${summary.passRate}%`} icon={Percent} tone="success" />
    <M3StatCard label="Avg Correct" value={summary.averageCorrect} icon={CheckCircle2} tone="tertiary" />
  </div>

  <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
    <M3Input bind:value={search} placeholder="Search name or phone…" />
    <M3Select bind:value={statusFilter} options={[{ value: 'all', label: 'All statuses' }, { value: 'submitted', label: 'Submitted' }, { value: 'in_progress', label: 'In Progress' }]} />
  </div>

  <M3Card class="p-0 overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead><tr class="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
          <th class="px-5 py-3 font-medium"><button onclick={() => toggleSort('candidate_name')}>Candidate</button></th>
          <th class="px-4 py-3 font-medium">Phone</th><th class="px-4 py-3 font-medium">Status</th>
          <th class="px-4 py-3 font-medium"><button onclick={() => toggleSort('correct_count')}>Right</button></th>
          <th class="px-4 py-3 font-medium"><button onclick={() => toggleSort('wrong_count')}>Wrong</button></th>
          <th class="px-4 py-3 font-medium">Unanswered</th>
          <th class="px-4 py-3 font-medium"><button onclick={() => toggleSort('score')}>Score</button></th>
          <th class="px-4 py-3 font-medium">%</th>
          <th class="px-4 py-3 font-medium"><button onclick={() => toggleSort('tab_switches')}>Tab Alerts</button></th>
          <th class="px-4 py-3 font-medium">Submitted</th>
        </tr></thead>
        <tbody>
          {#each filtered as c (c.id)}
            <tr class="border-b border-slate-100 last:border-0 hover:bg-slate-50">
              <td class="px-5 py-3 font-medium">{c.candidate_name}</td>
              <td class="px-4 py-3 font-mono">{c.phone_number}</td>
              <td class="px-4 py-3"><span class="inline-flex rounded-full px-3 py-1 text-xs font-medium {c.status === 'submitted' ? 'bg-[var(--md-success-container)] text-[var(--md-success)]' : 'bg-amber-100 text-amber-800'}">{c.status.replace('_', ' ')}</span></td>
              <td class="px-4 py-3 text-[var(--md-success)] font-bold tabular-nums">{c.correct_count}</td>
              <td class="px-4 py-3 text-[var(--md-error)] font-bold tabular-nums">{c.wrong_count}</td>
              <td class="px-4 py-3 tabular-nums">{c.unanswered_count}</td>
              <td class="px-4 py-3 font-bold tabular-nums">{c.score} / {summary.totalQuestions}</td>
              <td class="px-4 py-3 tabular-nums">{c.percentage}%</td>
              <td class="px-4 py-3 tabular-nums">{c.tab_switches}</td>
              <td class="px-4 py-3 text-xs text-slate-500">{c.submitted_at ?? '—'}</td>
            </tr>
          {:else}
            <tr><td colspan="10" class="text-center py-8 text-slate-500">No candidates found.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  </M3Card>
</div>
