<script>
  import { onMount } from 'svelte';
  import { Timer, WifiOff, CheckCircle2, Star, ChevronLeft, ChevronRight, Send } from 'lucide-svelte';
  import M3Card from '$lib/components/m3/M3Card.svelte';
  import M3StatCard from '$lib/components/m3/M3StatCard.svelte';
  import M3Input from '$lib/components/m3/M3Input.svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';

  let { params, data } = $props();
  let publicId = $derived(params.publicId);
  let branding = $derived(data.branding);

  let stage = $state('loading');
  let test = $state(null);
  let name = $state(''); let phone = $state(''); let gateError = $state(''); let starting = $state(false);
  let sessionId = $state(null); let currentIndex = $state(0); let answers = $state({}); let pending = $state({});
  let flushing = $state(false); let isOnline = $state(true); let syncStatus = $state('saved');
  let questionOrder = $state([]); let optionMaps = $state({}); let marked = $state([]); let tabSwitches = $state(0);
  let remainingSeconds = $state(null); let showSubmitModal = $state(false); let submitting = $state(false);
  let submitError = $state(''); let result = $state(null); let flushTimer; let timerId;

  let displayQuestions = $derived(test && questionOrder.length ? questionOrder.map((id) => test.questions.find((q) => q.id === id)).filter(Boolean) : test?.questions ?? []);
  let currentQuestion = $derived(displayQuestions[currentIndex] ?? null);
  let answeredCount = $derived(Object.keys(answers).length);
  let unansweredCount = $derived(displayQuestions.length - answeredCount);
  let progressPercent = $derived(displayQuestions.length ? Math.round((answeredCount / displayQuestions.length) * 100) : 0);
  let reviewFilter = $state('wrong');
  let filteredReview = $derived(result?.review?.filter((r) => reviewFilter === 'all' || !r.isCorrect) ?? []);

  function answersKey() { return `mcq:${publicId}:answers`; }
  function sessionKey() { return `mcq:${publicId}:session`; }
  function loadLocalAnswers() { try { const p = JSON.parse(localStorage.getItem(answersKey()) || '{}'); return p && typeof p === 'object' ? p : {}; } catch { return {}; } }
  function saveLocal() { try { localStorage.setItem(answersKey(), JSON.stringify(answers)); } catch {} }
  function optionText(question, displayedLetter) { const original = optionMaps[question.id]?.[displayedLetter] ?? displayedLetter; return question[`option_${original.toLowerCase()}`]; }
  function isMarked(qid) { return marked.includes(qid); }
  function formatTime(seconds) { if (seconds === null || seconds === undefined) return '--:--'; const s = Math.max(0, seconds); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }

  async function flushPending() {
    if (!sessionId || flushing || Object.keys(pending).length === 0) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) { syncStatus = 'offline'; return; }
    flushing = true; const snapshot = { ...pending };
    try {
      const res = await fetch(`/api/sessions/${sessionId}/answer`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: snapshot }) });
      if (!res.ok) throw new Error('Sync failed');
      for (const [k, v] of Object.entries(snapshot)) if (pending[k] === v) delete pending[k];
      syncStatus = Object.keys(pending).length ? 'syncing' : 'saved';
    } catch { syncStatus = 'offline'; }
    finally { flushing = false; if (Object.keys(pending).length && navigator.onLine) flushPending(); }
  }
  function queueSave(questionId, option) {
    pending[questionId] = option; saveLocal();
    if (typeof navigator !== 'undefined' && !navigator.onLine) { isOnline = false; syncStatus = 'offline'; return; }
    syncStatus = 'syncing'; clearTimeout(flushTimer); flushTimer = setTimeout(flushPending, 250);
  }
  function selectOption(option) { if (!currentQuestion) return; answers[currentQuestion.id] = option; queueSave(currentQuestion.id, option); }
  function toggleMark() { if (!currentQuestion) return; marked = isMarked(currentQuestion.id) ? marked.filter((id) => id !== currentQuestion.id) : [...marked, currentQuestion.id]; }
  function goTo(index) { if (index >= 0 && index < displayQuestions.length) currentIndex = index; }
  function startTimer() {
    clearInterval(timerId); if (remainingSeconds === null) return;
    timerId = setInterval(() => { if (remainingSeconds > 0) remainingSeconds--; else { clearInterval(timerId); handleSubmit(true); } }, 1000);
  }
  function stopTimer() { clearInterval(timerId); }
  async function recordTabSwitch() {
    if (stage !== 'test' || !sessionId) return;
    tabSwitches++;
    await fetch(`/api/sessions/${sessionId}/tab`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ increment: 1 }) }).catch(() => {});
  }
  function handleOnline() { isOnline = true; syncStatus = 'syncing'; flushPending(); }
  function handleOffline() { isOnline = false; syncStatus = 'offline'; }
  function sanitizePhone(event) { phone = event.currentTarget.value.replace(/\D/g, '').slice(0, 10); }
  async function loadTest() { const res = await fetch(`/api/tests/${publicId}`); if (!res.ok) throw new Error('Test not found'); test = await res.json(); }
  async function handleSubmit(auto = false) {
    if (!sessionId || submitting) return;
    submitting = true; submitError = ''; showSubmitModal = false; stopTimer();
    try {
      await flushPending();
      const res = await fetch(`/api/sessions/${sessionId}/submit`, { method: 'POST' });
      const payload = await res.json(); if (!res.ok) throw new Error(payload.error || 'Failed to submit');
      result = payload; stage = 'result'; pending = {};
      try { localStorage.removeItem(answersKey()); } catch {}
    } catch (err) { submitError = err.message; if (!auto) showSubmitModal = true; }
    finally { submitting = false; }
  }
  async function handleStart(event) {
    event.preventDefault(); gateError = '';
    if (name.trim().length < 2) { gateError = 'Please enter your full name.'; return; }
    if (!/^\d{10}$/.test(phone)) { gateError = 'Mobile number must be exactly 10 digits.'; return; }
    starting = true;
    try {
      if (!test) await loadTest();
      const res = await fetch('/api/sessions/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ publicId, name: name.trim(), phone }) });
      const payload = await res.json(); if (!res.ok) throw new Error(payload.error || 'Failed to start test');
      sessionId = payload.sessionId; questionOrder = payload.questionOrder || []; optionMaps = payload.optionMaps || {}; tabSwitches = payload.tab_switches || 0;
      const local = loadLocalAnswers(); const merged = { ...local, ...(payload.savedAnswers || {}) };
      answers = merged; saveLocal();
      try { localStorage.setItem(sessionKey(), JSON.stringify({ sessionId, name: name.trim(), phone })); } catch {}
      if (payload.status === 'submitted') {
        const sub = await fetch(`/api/sessions/${sessionId}/submit`, { method: 'POST' });
        result = await sub.json(); stage = 'result';
      } else {
        stage = 'test'; remainingSeconds = payload.remainingSeconds ?? null;
        const firstUnanswered = displayQuestions.findIndex((q) => !merged[q.id]);
        currentIndex = firstUnanswered === -1 ? 0 : firstUnanswered;
        const extra = Object.fromEntries(Object.entries(local).filter(([k]) => !(k in (payload.savedAnswers || {}))));
        if (Object.keys(extra).length) { pending = { ...pending, ...extra }; flushPending(); }
        startTimer();
      }
    } catch (err) { gateError = err.message; } finally { starting = false; }
  }
  function navigatorClass(question, index) {
    if (index === currentIndex) return 'bg-[var(--md-primary)] text-white border-transparent font-semibold';
    if (isMarked(question.id)) return 'bg-amber-100 text-amber-900 border-amber-300';
    if (answers[question.id]) return 'bg-[var(--md-success-container)] text-[var(--md-success)] border-transparent';
    return 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50';
  }
  onMount(async () => {
    isOnline = navigator.onLine;
    try { const meta = JSON.parse(localStorage.getItem(sessionKey()) || 'null'); if (meta?.name) name = meta.name; if (meta?.phone) phone = meta.phone; } catch {}
    try { await loadTest(); stage = 'gate'; } catch { stage = 'error'; }
    window.addEventListener('online', handleOnline); window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', () => { if (document.hidden) recordTabSwitch(); });
    return () => { window.removeEventListener('online', handleOnline); window.removeEventListener('offline', handleOffline); clearTimeout(flushTimer); stopTimer(); };
  });
</script>

<svelte:head><title>{test?.title ?? 'Test'} &middot; {branding.portal_name}</title></svelte:head>

{#if stage === 'loading'}
  <div class="flex flex-col items-center gap-4 py-24">
    <span class="w-10 h-10 border-2 border-[var(--md-primary)] border-t-transparent rounded-full animate-spin"></span>
    <p class="text-sm text-slate-500">Loading test&hellip;</p>
  </div>

{:else if stage === 'error'}
  <div class="max-w-md mx-auto"><M3Card class="text-center space-y-4">
    <p class="text-4xl">🔍</p>
    <h1 class="text-xl font-bold">Test not found</h1>
    <p class="text-sm text-slate-500">Check the link or QR code and try again.</p>
    <M3Button href="/" class="w-full">Home</M3Button>
  </M3Card></div>

{:else if stage === 'gate'}
  <div class="max-w-md mx-auto">
    <M3Card>
      <form class="space-y-4" onsubmit={handleStart}>
        <div class="text-center space-y-2">
          {#if branding.logo_path}<img src={branding.logo_path} alt={branding.org_name} class="h-12 mx-auto object-contain" />{/if}
          <h1 class="text-xl font-bold">{test.title}</h1>
          {#if test.description}<p class="text-sm text-slate-500">{test.description}</p>{/if}
          <div class="flex justify-center gap-2 pt-1">
            <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{test.questions.length} questions</span>
            <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{test.duration_minutes} min</span>
            <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Pass &ge; {test.pass_percentage}%</span>
          </div>
        </div>
        {#if gateError}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-3.5 py-2.5 text-sm">{gateError}</p>{/if}
        <M3Input label="Full Name" bind:value={name} autocomplete="name" required />
        <M3Input label="Mobile Number (10 digits)" bind:value={phone} maxlength={10} inputmode="numeric" pattern="[0-9]{10}" required oninput={sanitizePhone} />
        <M3Button type="submit" class="w-full" loading={starting}>Start Test</M3Button>
        <p class="text-xs text-center text-slate-500">Same mobile number resumes your saved answers. A submitted test cannot be retaken.</p>
      </form>
    </M3Card>
  </div>

{:else if stage === 'test' && currentQuestion}
  {#if !isOnline}
    <div class="mb-4 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 text-sm">
      <WifiOff class="w-4 h-4 shrink-0" /> Connection lost — saving locally. Answers will sync automatically.
    </div>
  {:else if syncStatus === 'syncing'}
    <div class="mb-4 flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 px-4 py-3 text-sm">
      <span class="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span> Syncing answers&hellip;
    </div>
  {/if}

  <!-- Sticky M3 top app bar -->
  <div class="sticky top-16 z-30 mb-3 rounded-xl bg-white border border-slate-200 shadow-sm px-3 py-2 flex flex-wrap items-center gap-3">
    {#if branding.logo_path}<img src={branding.logo_path} alt="" class="h-7 object-contain" />{/if}
    <h1 class="font-bold truncate">{test.title}</h1>
    <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Q {currentIndex + 1} / {displayQuestions.length}</span>
    {#if remainingSeconds !== null}
      <span class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tabular-nums {remainingSeconds < 300 ? 'bg-[var(--md-error-container)] text-[var(--md-error)]' : 'bg-slate-100 text-slate-700'}">
        <Timer class="w-3.5 h-3.5" /> {formatTime(remainingSeconds)}
      </span>
    {/if}
    {#if tabSwitches > 0}<span class="rounded-full bg-amber-100 text-amber-900 px-3 py-1 text-xs font-medium">Tab switches: {tabSwitches}</span>{/if}
    <span class="flex-1"></span>
    {#if isOnline && syncStatus === 'saved'}<span class="inline-flex items-center gap-1 text-xs font-medium text-[var(--md-success)]"><CheckCircle2 class="w-4 h-4" /> Saved</span>{/if}
    <M3Button size="sm" onclick={() => { showSubmitModal = true; }}>Submit Test</M3Button>
  </div>

  <div class="h-2 rounded-full bg-slate-200 overflow-hidden mb-4">
    <div class="h-full bg-[var(--md-primary)] transition-all" style="width:{progressPercent}%"></div>
  </div>

  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    <div class="lg:col-span-8">
      <M3Card class="space-y-4">
        <span class="inline-flex rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] px-3 py-1 text-xs font-semibold">Question {currentIndex + 1} of {displayQuestions.length}</span>
        <h2 class="text-lg font-bold leading-snug">{currentQuestion.question_text}</h2>
        <div class="space-y-3">
          {#each ['A', 'B', 'C', 'D'] as letter (letter)}
            {@const selected = answers[currentQuestion.id] === letter}
            <button type="button" onclick={() => selectOption(letter)}
              class="w-full min-h-[48px] flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm transition {selected ? 'border-[var(--md-primary)] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-medium' : 'border-slate-200 bg-white hover:border-slate-300'}">
              <span class="w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-bold text-sm {selected ? 'bg-[var(--md-primary)] text-white' : 'bg-slate-100 text-slate-600'}">{letter}</span>
              <span class="flex-1">{optionText(currentQuestion, letter)}</span>
              {#if selected}<CheckCircle2 class="w-5 h-5 shrink-0" />{/if}
            </button>
          {/each}
        </div>
        <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
          <M3Button variant="outlined" size="sm" disabled={currentIndex === 0} onclick={() => goTo(currentIndex - 1)}><ChevronLeft class="w-4 h-4" /> Previous</M3Button>
          <M3Button variant={isMarked(currentQuestion.id) ? 'tonal' : 'text'} size="sm" onclick={toggleMark}>
            <Star class="w-4 h-4" /> {isMarked(currentQuestion.id) ? 'Marked for Review' : 'Mark for Review'}
          </M3Button>
          {#if currentIndex === displayQuestions.length - 1}
            <M3Button size="sm" onclick={() => { showSubmitModal = true; }}>Submit Test</M3Button>
          {:else}
            <M3Button size="sm" onclick={() => goTo(currentIndex + 1)}>Next <ChevronRight class="w-4 h-4" /></M3Button>
          {/if}
        </div>
      </M3Card>
    </div>

    <aside class="lg:col-span-4 lg:sticky lg:top-28">
      <M3Card class="space-y-4">
        <h3 class="font-bold text-sm">Question Navigator</h3>
        <div class="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-4 gap-2">
          {#each displayQuestions as q, i (q.id)}
            <button class="h-10 rounded-lg border text-sm transition {navigatorClass(q, i)}" onclick={() => goTo(i)}>{i + 1}</button>
          {/each}
        </div>
        <div class="space-y-1.5 text-xs text-slate-500">
          <p><span class="inline-block w-3 h-3 rounded bg-[var(--md-success-container)] border border-[var(--md-success)] align-middle mr-1"></span> Answered</p>
          <p><span class="inline-block w-3 h-3 rounded bg-amber-100 border border-amber-300 align-middle mr-1"></span> Marked for Review</p>
          <p><span class="inline-block w-3 h-3 rounded bg-white border border-slate-300 align-middle mr-1"></span> Unanswered</p>
        </div>
        <div class="pt-3 border-t border-slate-200">
          <p class="text-sm font-medium">{answeredCount} / {displayQuestions.length} answered</p>
          <div class="h-2 rounded-full bg-slate-200 overflow-hidden mt-2"><div class="h-full bg-[var(--md-primary)] transition-all" style="width:{progressPercent}%"></div></div>
        </div>
      </M3Card>
    </aside>
  </div>

  {#if showSubmitModal}
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div class="w-full max-w-sm rounded-2xl bg-white shadow-xl p-6 space-y-4">
        <h3 class="font-bold text-lg">Submit this test?</h3>
        <p class="text-sm text-slate-600">Answered <strong>{answeredCount}</strong> of {displayQuestions.length}.{#if unansweredCount > 0} <span class="text-amber-700 font-medium">{unansweredCount} unanswered</span> will be marked wrong.{/if}</p>
        {#if submitError}<p class="rounded-xl bg-[var(--md-error-container)] text-[var(--md-error)] px-3.5 py-2.5 text-sm">{submitError}</p>{/if}
        <div class="flex justify-end gap-2 pt-4 border-t border-slate-200">
          <M3Button variant="text" size="sm" disabled={submitting} onclick={() => { showSubmitModal = false; }}>Keep Going</M3Button>
          <M3Button size="sm" disabled={submitting} loading={submitting} onclick={() => handleSubmit()}><Send class="w-4 h-4" /> Yes, Submit</M3Button>
        </div>
      </div>
    </div>
  {/if}

{:else if stage === 'result' && result}
  <div class="max-w-3xl mx-auto space-y-4">
    <M3Card variant="tonal" class="text-center space-y-3">
      <span class="inline-flex rounded-full bg-white/70 px-3 py-1 text-xs font-semibold">✓ Submitted</span>
      <h1 class="text-2xl font-bold">{test?.title ?? 'Your Result'}</h1>
      <p class="text-4xl font-bold tabular-nums">{result.percentage}%</p>
      <p>Final Score: <strong class="text-lg">{result.score} / {result.totalQuestions}</strong></p>
      <span class="inline-flex rounded-full px-4 py-1.5 text-sm font-bold {result.passed ? 'bg-[var(--md-success-container)] text-[var(--md-success)]' : 'bg-[var(--md-error-container)] text-[var(--md-error)]'}">
        {result.passed ? 'PASS' : 'FAIL'} &middot; Pass &ge; {result.pass_percentage}%
      </span>
    </M3Card>

    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <M3StatCard label="Total Questions" value={result.totalQuestions} tone="primary" />
      <M3StatCard label="Right Answers" value={result.correct_count} tone="success" />
      <M3StatCard label="Wrong Answers" value={result.wrong_count} tone="warning" />
      <M3StatCard label="Unanswered" value={result.unanswered_count} tone="tertiary" />
    </div>

    {#if result.review?.length}
      <M3Card class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-bold">Detailed Review</h2>
          <div class="flex rounded-full bg-slate-100 p-1">
            <button class="h-9 px-4 rounded-full text-sm font-medium {reviewFilter === 'wrong' ? 'bg-white shadow-sm' : 'text-slate-500'}" onclick={() => { reviewFilter = 'wrong'; }}>Wrong Only ({result.review.filter((r) => !r.isCorrect).length})</button>
            <button class="h-9 px-4 rounded-full text-sm font-medium {reviewFilter === 'all' ? 'bg-white shadow-sm' : 'text-slate-500'}" onclick={() => { reviewFilter = 'all'; }}>All Questions</button>
          </div>
        </div>
        {#each filteredReview as r (r.questionId)}
          <div class="rounded-xl border p-4 space-y-3 {r.isCorrect ? 'border-[var(--md-success)]/30 bg-[var(--md-success-container)]/40' : 'border-[var(--md-error)]/30 bg-[var(--md-error-container)]/40'}">
            <p class="font-semibold">{r.question_text}</p>
            <ul class="space-y-1.5 text-sm">
              {#each ['A', 'B', 'C', 'D'] as letter (letter)}
                <li class="rounded-lg px-3 py-2 {letter === r.selected_original && !r.isCorrect ? 'bg-[var(--md-error-container)] font-semibold' : ''} {letter === r.correct_option ? 'bg-[var(--md-success-container)] font-semibold' : 'bg-white/60'}">
                  <strong>{letter}.</strong> {r[`option_${letter.toLowerCase()}`]}
                  {#if letter === r.selected_original && !r.isCorrect}<span class="ml-2 rounded-full bg-[var(--md-error)] text-white px-2 py-0.5 text-xs">Your answer</span>{/if}
                  {#if letter === r.correct_option}<span class="ml-2 rounded-full bg-[var(--md-success)] text-white px-2 py-0.5 text-xs">Correct answer</span>{/if}
                </li>
              {/each}
            </ul>
            {#if !r.isCorrect && r.selected_original}<p class="text-xs text-slate-600">You selected: <strong>{r.selected_original}</strong> ({r[`option_${r.selected_original.toLowerCase()}`]})</p>{/if}
            {#if r.explanation}<p class="text-sm text-slate-600"><strong>Explanation:</strong> {r.explanation}</p>{/if}
          </div>
        {:else}
          <p class="text-sm text-slate-500">Nothing to show for this filter.</p>
        {/each}
      </M3Card>
    {/if}

    <div class="flex gap-2 justify-center">
      <M3Button variant="outlined" href="/">Home</M3Button>
      <M3Button onclick={() => { stage = 'gate'; }}>Check Another Test</M3Button>
    </div>
  </div>
{/if}
