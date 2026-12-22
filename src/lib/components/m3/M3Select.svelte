<script>
  import { ChevronDown } from 'lucide-svelte';
  let {
    label = '',
    value = $bindable(''),
    options = [],
    placeholder = 'Select…',
    error = '',
    id = '',
    name = '',
    required = false,
    disabled = false,
    ...rest
  } = $props();
  let fieldId = $derived(id || `m3-${name || label.replace(/\s+/g, '-').toLowerCase()}`);
</script>

<div>
  {#if label}<label class="block text-xs font-semibold text-slate-700 mb-1.5" for={fieldId}>{label}{#if required}<span class="text-[var(--md-error)]"> *</span>{/if}</label>{/if}
  <div class="relative">
    <select id={fieldId} {name} {required} {disabled} {...rest} bind:value
      class="w-full h-11 appearance-none rounded-xl border border-slate-300 bg-white px-3.5 pr-10 text-sm text-slate-900 focus:border-[var(--md-primary)] focus:ring-2 focus:ring-[var(--md-primary)]/20 outline-none transition disabled:bg-slate-50 disabled:text-slate-400">
      {#if placeholder}<option value="" disabled>{placeholder}</option>{/if}
      {#each options as opt (opt.value)}
        <option value={opt.value}>{opt.label}</option>
      {/each}
    </select>
    <ChevronDown class="w-4 h-4 text-slate-500 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
  </div>
  <p class="mt-1.5 h-4 text-xs text-[var(--md-error)]">{error || ''}</p>
</div>
