<script>
  import { onMount } from 'svelte';
  import QRCode from 'qrcode';
  import { Plus, Trash2, Upload, ChevronDown } from 'lucide-svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Select from '$lib/components/m3/M3Select.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';

  let { initial = null } = $props();
  const OPTION_FIELDS = [{ letter: 'A', field: 'option_a' }, { letter: 'B', field: 'option_b' }, { letter: 'C', field: 'option_c' }, { letter: 'D', field: 'option_d' }];
  function emptyQuestion() {
    return { uid: `${Date.now()}-${Math.random().toString(36).slice(2)}`, question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'A', explanation: '' };
  }
  let categories = $state([]);
  let title = $state(initial?.title ?? '');
  let description = $state(initial?.description ?? '');
  let categoryId = $state(initial?.category_id ?? '');
  let frequency = $state(initial?.frequency ?? 'One-Time');
  let status = $state(initial?.status ?? 'draft');
  let durationMinutes = $state(initial?.duration_minutes ?? 30);
  let passPercentage = $state(initial?.pass_percentage ?? 40);
  let negativeMarking = $state(initial?.negative_marking ?? 0);
  let shuffleQuestions = $state(Boolean(initial?.shuffle_questions));
  let shuffleOptions = $state(Boolean(initial?.shuffle_options));
  let showReview = $state(initial?.show_review !== 0);
  let startsAt = $state(initial?.starts_at ? initial.starts_at.slice(0, 16) : '');
  let endsAt = $state(initial?.ends_at ? initial.ends_at.slice(0, 16) : '');
  let questions = $state(initial?.questions?.length ? initial.questions.map((q) => ({ ...emptyQuestion(), ...q })) : [emptyQuestion()]);
  let bulkText = $state(''); let showBulk = $state(false);
  let currentQIndex = $state(0);
  let currentQ = $derived(questions[currentQIndex] ?? questions[0]);
  let saving = $state(false); let error = $state(''); let saved = $state(null); let qrDataUrl = $state('');

  let isValid = $derived(title.trim().length > 0 && questions.length > 0 && questions.every((q) => q.question_text.trim() && q.option_a.trim() && q.option_b.trim() && q.option_c.trim() && q.option_d.trim()));

  $effect(() => {
    if (!saved) return;
    QRCode.toDataURL(`${window.location.origin}/t/${saved.public_id}`, { width: 280, margin: 2 }).then((d) => { qrDataUrl = d; }).catch(() => {});
  });
  onMount(async () => { const res = await fetch('/api/categories'); if (res.ok) categories = (await res.json()).categories; });

  function addQuestion() { questions = [...questions, emptyQuestion()]; currentQIndex = questions.length; }
  function removeQuestion(i) { if (questions.length <= 1) return; questions = questions.filter((_, idx) => idx !== i); if (currentQIndex >= questions.length) currentQIndex = questions.length - 1; }

  function parseCSVLine(line) {
    const out = []; let cur = ''; let inQuotes = false;
    for (const ch of line) {
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === ',' && !inQuotes) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim()); return out;
  }
  function importBulk() {
    error = '';
    try {
      const trimmed = bulkText.trim(); if (!trimmed) { error = 'Paste CSV or JSON first.'; return; }
      let parsed = [];
      if (trimmed.startsWith('[')) {
        parsed = JSON.parse(trimmed).map((q) => ({ question_text: q.question_text || q.question || '', option_a: q.option_a || q.options?.[0] || '', option_b: q.option_b || q.options?.[1] || '', option_c: q.option_c || q.options?.[2] || '', option_d: q.option_d || q.options?.[3] || '', correct_option: q.correct_option || q.correct || 'A', explanation: q.explanation || '' }));
      } else {
        parsed = trimmed.split(/\r?\n/).filter(Boolean).map((line) => {
          const c = parseCSVLine(line);
          return { question_text: c[0] || '', option_a: c[1] || '', option_b: c[2] || '', option_c: c[3] || '', option_d: c[4] || '', correct_option: (c[5] || 'A').toUpperCase(), explanation: c[6] || '' };
        });
      }
      const added = parsed.filter((q) => q.question_text && q.option_a && q.option_b && q.option_c && q.option_d).map((q) => ({ ...emptyQuestion(), ...q }));
      if (!added.length) { error = 'No valid questions found. CSV: question,option_a,option_b,option_c,option_d,correct,explanation'; return; }
      questions = [...questions.filter((q) => q.question_text.trim()), ...added];
      bulkText = ''; showBulk = false;
    } catch (e) { error = 'Bulk import failed: ' + e.message; }
  }
  async function onFile(event) {
    const file = event.target.files?.[0]; if (!file) return;
    bulkText = await file.text(); importBulk();
  }
  function payload() {
    return { title: title.trim(), description: description.trim() || null, category_id: categoryId ? Number(categoryId) : null, frequency, status,
      duration_minutes: Number(durationMinutes), pass_percentage: Number(passPercentage), negative_marking: Number(negativeMarking),
      shuffle_questions: shuffleQuestions, shuffle_options: shuffleOptions, show_review: showReview,
      starts_at: startsAt ? new Date(startsAt).toISOString() : null, ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      questions: questions.map((q) => ({ question_text: q.question_text.trim(), option_a: q.option_a.trim(), option_b: q.option_b.trim(), option_c: q.option_c.trim(), option_d: q.option_d.trim(), correct_option: q.correct_option, explanation: q.explanation.trim() || null })) };
  }
  async function save() {
    if (!isValid || saving) return; saving = true; error = '';
    try {
      const isEdit = Boolean(initial?.id);
      const res = await fetch(isEdit ? `/api/admin/tests/${initial.id}` : '/api/tests', { method: isEdit ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload()) });
      const p = await res.json(); if (!res.ok) throw new Error(p.error || 'Save failed');
      saved = isEdit ? { id: initial.id, public_id: initial.public_id } : p;
    } catch (e) { error = e.message; } finally { saving = false; }
  }
</script>

<div class="space-y-6">
  {#if error}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-4 py-3 text-sm">{error}</p>{/if}

  <!-- 1. Test Configuration -->
  <M3Card>
    <h2 class="font-bold text-lg mb-4">Test Configuration</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
      <M3Input label="Title" bind:value={title} required />
      <M3Select label="Category" bind:value={categoryId} placeholder="No category" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
      <div class="md:col-span-2"><M3Input label="Description" bind:value={description} multiline rows={2} /></div>
      <M3Select label="Frequency" bind:value={frequency} options={['One-Time', 'Daily', 'Weekly', 'Monthly', 'Quarterly'].map((f) => ({ value: f, label: f }))} />
      <M3Select label="Status" bind:value={status} options={['draft', 'active', 'upcoming', 'closed'].map((s) => ({ value: s, label: s }))} />
      <M3Input label="Duration (minutes)" type="number" bind:value={durationMinutes} />
      <M3Input label="Passing Score %" type="number" bind:value={passPercentage} />
      <M3Input label="Negative Marking / wrong" type="number" bind:value={negativeMarking} />
      <M3Input label="Starts At (optional)" type="datetime-local" bind:value={startsAt} />
      <M3Input label="Ends At (optional)" type="datetime-local" bind:value={endsAt} />
      <div class="md:col-span-2 grid sm:grid-cols-3 gap-3">
        <label class="flex items-center gap-3 h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm cursor-pointer">
          <input type="checkbox" class="w-4 h-4 accent-[var(--md-primary)]" bind:checked={shuffleQuestions} /> Shuffle Questions
        </label>
        <label class="flex items-center gap-3 h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm cursor-pointer">
          <input type="checkbox" class="w-4 h-4 accent-[var(--md-primary)]" bind:checked={shuffleOptions} /> Shuffle Options
        </label>
        <label class="flex items-center gap-3 h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm cursor-pointer">
          <input type="checkbox" class="w-4 h-4 accent-[var(--md-primary)]" bind:checked={showReview} /> Show Detailed Review
        </label>
      </div>
    </div>
  </M3Card>

  <!-- 2. Bulk import -->
  <M3Card>
    <button class="flex items-center gap-2 font-bold" onclick={() => { showBulk = !showBulk; }}>
      <Upload class="w-5 h-5" /> Bulk Import (CSV / JSON)
      <ChevronDown class="w-4 h-4 transition-transform {showBulk ? 'rotate-180' : ''}" />
    </button>
    {#if showBulk}
      <div class="space-y-4 mt-4">
        <p class="text-xs text-slate-500">CSV columns: question, option_a, option_b, option_c, option_d, correct (A–D), explanation</p>
        <M3Input bind:value={bulkText} multiline rows={4} placeholder="Paste CSV or JSON array here…" />
        <div class="flex flex-wrap gap-2">
          <M3Button size="sm" onclick={importBulk}>Import Pasted Questions</M3Button>
          <label class="inline-flex h-10 px-4 items-center rounded-full border border-[var(--md-outline)] text-[var(--md-primary)] text-sm font-medium cursor-pointer">
            Upload File<input type="file" accept=".csv,.json,.txt" class="hidden" onchange={onFile} />
          </label>
        </div>
      </div>
    {/if}
  </M3Card>

  <!-- 3. Question Builder: one question per page, block swaps without leaving the page -->
  <div class="flex items-center justify-between gap-3">
    <h2 class="font-bold text-lg">Questions</h2>
    <M3Button variant="tonal" size="sm" onclick={addQuestion}><Plus class="w-4 h-4" /> Add Question</M3Button>
  </div>

  <div class="flex items-center justify-between gap-2">
    <button class="h-8 px-3 rounded-full border border-slate-300 text-sm font-medium disabled:opacity-40" disabled={currentQIndex === 0} onclick={() => { currentQIndex--; }}>← Prev</button>
    <span class="text-sm font-medium text-slate-600">Question <strong class="text-slate-900">{currentQIndex + 1}</strong> of {questions.length}</span>
    <button class="h-8 px-3 rounded-full border border-slate-300 text-sm font-medium disabled:opacity-40" disabled={currentQIndex >= questions.length - 1} onclick={() => { currentQIndex++; }}>Next →</button>
  </div>

  <div class="flex flex-wrap gap-1.5">
    {#each questions as q, i (q.uid)}
      <button class="h-8 min-w-8 px-2 rounded-lg border text-xs font-medium transition {i === currentQIndex ? 'bg-[var(--md-primary)] text-white border-transparent' : q.question_text.trim() ? 'bg-[var(--md-success-container)] text-[var(--md-success)] border-transparent' : 'bg-white text-slate-500 border-slate-300'}" onclick={() => { currentQIndex = i; }}>{i + 1}</button>
    {/each}
  </div>

  {#if currentQ}
    <M3Card class="space-y-4">
      <div class="flex items-center justify-between">
        <span class="inline-flex rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] px-3 py-1 text-xs font-semibold">Q{currentQIndex + 1} / {questions.length}</span>
        <button class="w-8 h-8 rounded-full flex items-center justify-center hover:bg-red-50 text-[var(--md-error)] disabled:opacity-40" disabled={questions.length <= 1} onclick={() => removeQuestion(currentQIndex)} aria-label="Remove question"><Trash2 class="w-4 h-4" /></button>
      </div>
      <M3Input label="Question text" bind:value={currentQ.question_text} multiline rows={2} required />
      <div class="grid md:grid-cols-2 gap-3">
        {#each OPTION_FIELDS as opt (opt.letter)}
          <div class="flex items-start gap-2">
            <input type="radio" name={`correct-${currentQ.uid}`} class="mt-3 w-4 h-4 shrink-0 accent-[var(--md-primary)]" bind:group={currentQ.correct_option} value={opt.letter} aria-label="Correct option {opt.letter}" />
            <M3Input label="Option {opt.letter}" bind:value={currentQ[opt.field]} required />
          </div>
        {/each}
      </div>
      <M3Input label="Explanation (optional)" bind:value={currentQ.explanation} />
    </M3Card>
  {/if}

  <!-- Sticky save bar -->
  <div class="sticky bottom-4 z-20 flex items-center justify-end gap-3 rounded-2xl bg-white/90 backdrop-blur border border-slate-200 shadow-lg px-4 py-3">
    <span class="text-sm text-slate-500 mr-auto">{questions.length} question(s)</span>
    <M3Button variant="text" size="sm" onclick={() => { saved = null; }}>Cancel</M3Button>
    <M3Button size="sm" disabled={!isValid} loading={saving} onclick={save}>{initial?.id ? 'Save Changes' : 'Publish Test'}</M3Button>
  </div>
</div>

{#if saved}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
    <div class="w-full max-w-sm rounded-2xl bg-white shadow-xl p-6 text-center space-y-4">
      <h3 class="font-bold text-lg">Test Saved!</h3>
      <p class="text-sm font-mono text-slate-500">/t/{saved.public_id}</p>
      {#if qrDataUrl}<img src={qrDataUrl} alt="QR code" class="mx-auto rounded-xl border border-slate-200 bg-white p-2 w-52 h-52" />
      {:else}<div class="flex justify-center py-6"><span class="w-8 h-8 border-2 border-[var(--md-primary)] border-t-transparent rounded-full animate-spin"></span></div>{/if}
      <div class="flex gap-2">
        <M3Button size="sm" variant="tonal" class="flex-1" href={`/admin/results/${saved.id}`}>View Results</M3Button>
        <M3Button size="sm" variant="text" onclick={() => { saved = null; }}>Close</M3Button>
      </div>
    </div>
  </div>
{/if}
