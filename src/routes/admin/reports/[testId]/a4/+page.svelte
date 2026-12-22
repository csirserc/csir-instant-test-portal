<script>
  import M3Button from '$lib/components/m3/M3Button.svelte';
  let { data } = $props();
  let branding = $derived(data.branding);
  let maxBucket = $derived(Math.max(1, ...data.buckets));
</script>

<svelte:head><title>A4 Report &middot; {data.test.title}</title></svelte:head>

<div class="no-print flex flex-wrap gap-2 mb-4">
  <M3Button variant="outlined" size="sm" href={`/admin/results/${data.test.id}`}>&larr; Results</M3Button>
  <M3Button size="sm" onclick={() => window.print()}>🖨 Download / Print A4 PDF</M3Button>
</div>

<div class="bg-white text-slate-900 border border-slate-200 rounded-2xl p-6 space-y-5 print:border-0 print:rounded-none print:p-0 print:shadow-none">
  <header class="flex items-center gap-4 border-b-2 pb-4" style="border-color:var(--md-primary)">
    {#if branding.logo_path}<img src={branding.logo_path} alt="" class="h-12 object-contain" />{/if}
    <div>
      <h1 class="text-xl font-bold">{data.test.title}</h1>
      <p class="text-sm text-slate-600">{branding.portal_name} &middot; {branding.org_name}</p>
    </div>
    <span class="flex-1"></span>
    <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">A4 REPORT</span>
  </header>

  <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm border border-slate-200 rounded-xl p-4">
    <p><strong>Category:</strong> {data.test.category_name ?? '—'}</p>
    <p><strong>Frequency:</strong> {data.test.frequency}</p>
    <p><strong>Total Questions:</strong> {data.test.totalQuestions}</p>
    <p><strong>Duration:</strong> {data.test.duration_minutes} min</p>
    <p><strong>Pass &ge;:</strong> {data.test.pass_percentage}%</p>
    <p><strong>Generated:</strong> {data.generatedAt}</p>
    <p><strong>Public ID:</strong> {data.test.public_id}</p>
    <p><strong>Negative Marking:</strong> {data.test.negative_marking}</p>
  </div>

  <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
    {#each [{ label: 'Total Attended', value: data.summary.totalAttended }, { label: 'Submitted', value: data.summary.submittedCount }, { label: 'Average Score', value: data.summary.averageScore }, { label: 'Pass Rate', value: `${data.summary.passRate}%` }] as kpi (kpi.label)}
      <div class="rounded-xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] p-4 text-center">
        <p class="text-xs font-medium uppercase tracking-wide opacity-70">{kpi.label}</p>
        <p class="text-2xl font-bold tabular-nums mt-1">{kpi.value}</p>
      </div>
    {/each}
  </div>

  <section>
    <h2 class="font-bold mb-3">Score Distribution</h2>
    <div class="space-y-2">
      {#each data.buckets as count, i (i)}
        <div class="flex items-center gap-3 text-xs">
          <span class="w-20 shrink-0">{data.bucketLabels[i]}</span>
          <div class="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full rounded-full" style="width:{Math.round((count / maxBucket) * 100)}%; background:var(--md-primary)"></div>
          </div>
          <span class="w-8 text-right tabular-nums">{count}</span>
        </div>
      {/each}
    </div>
  </section>

  <section>
    <h2 class="font-bold mb-3">Candidate Marks</h2>
    <div class="border border-slate-200 rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead>
          <tr class="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
            <th class="px-4 py-2.5 font-medium">#</th><th class="px-4 py-2.5 font-medium">Name</th><th class="px-4 py-2.5 font-medium">Phone</th>
            <th class="px-4 py-2.5 font-medium">Status</th><th class="px-4 py-2.5 font-medium">Right</th><th class="px-4 py-2.5 font-medium">Wrong</th>
            <th class="px-4 py-2.5 font-medium">Unanswered</th><th class="px-4 py-2.5 font-medium">Score</th><th class="px-4 py-2.5 font-medium">%</th><th class="px-4 py-2.5 font-medium">Submitted</th>
          </tr>
        </thead>
        <tbody>
          {#each data.candidates as c, i (c.id)}
            <tr class="border-b border-slate-100 last:border-0">
              <td class="px-4 py-2.5">{i + 1}</td><td class="px-4 py-2.5 font-medium">{c.candidate_name}</td>
              <td class="px-4 py-2.5 font-mono">{c.phone_number}</td><td class="px-4 py-2.5">{c.status}</td>
              <td class="px-4 py-2.5 tabular-nums">{c.correct_count}</td><td class="px-4 py-2.5 tabular-nums">{c.wrong_count}</td>
              <td class="px-4 py-2.5 tabular-nums">{c.unanswered_count}</td><td class="px-4 py-2.5 font-bold tabular-nums">{c.score}</td>
              <td class="px-4 py-2.5 tabular-nums">{c.percentage}%</td><td class="px-4 py-2.5 text-xs text-slate-500">{c.submitted_at ?? '—'}</td>
            </tr>
          {:else}
            <tr><td colspan="10" class="text-center py-6 text-slate-500">No candidates yet.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <footer class="grid grid-cols-2 gap-8 pt-8 text-sm">
    <p class="border-t-2 border-slate-300 pt-2">Prepared by (Signature)</p>
    <p class="border-t-2 border-slate-300 pt-2 text-right">Verified by (Signature)</p>
    <p class="col-span-2 text-center text-xs text-slate-500">Made by ICTD of CSIR-SERC, Made with ❤️ for CSIR. © CSIR-SERC. All Rights Reserved.</p>
  </footer>
</div>
