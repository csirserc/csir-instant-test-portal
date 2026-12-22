<script>
  import { Eye, EyeOff } from 'lucide-svelte';
  let {
    label = '',
    type = 'text',
    value = $bindable(''),
    placeholder = '',
    error = '',
    id = '',
    name = '',
    required = false,
    disabled = false,
    autocomplete = '',
    maxlength = undefined,
    inputmode = undefined,
    pattern = undefined,
    rows = 3,
    multiline = false,
    ...rest
  } = $props();

  let showPassword = $state(false);
  let effectiveType = $derived(type === 'password' ? (showPassword ? 'text' : 'password') : type);
  let fieldId = $derived(id || `m3-${name || label.replace(/\s+/g, '-').toLowerCase()}`);
  const controlClasses = 'w-full h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--md-primary)] focus:ring-2 focus:ring-[var(--md-primary)]/20 outline-none transition disabled:bg-slate-50 disabled:text-slate-400';
</script>

<div>
  {#if label}<label class="block text-xs font-semibold text-slate-700 mb-1.5" for={fieldId}>{label}{#if required}<span class="text-[var(--md-error)]"> *</span>{/if}</label>{/if}
  <div class="relative">
    {#if multiline}
      <textarea id={fieldId} {name} {required} {disabled} {placeholder} {rows} {maxlength} {...rest}
        class="{controlClasses} h-auto min-h-[72px] py-2 resize-y" bind:value></textarea>
    {:else}
      <input id={fieldId} {name} type={effectiveType} {required} {disabled} {placeholder} {autocomplete} {maxlength} {inputmode} {pattern} {...rest}
        class="{controlClasses} {type === 'password' ? 'pr-11' : ''}" bind:value />
      {#if type === 'password'}
        <button type="button" tabindex="-1" aria-label={showPassword ? 'Hide password' : 'Show password'}
          class="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          onclick={() => { showPassword = !showPassword; }}>
          {#if showPassword}<EyeOff class="w-4 h-4" />{:else}<Eye class="w-4 h-4" />{/if}
        </button>
      {/if}
    {/if}
  </div>
  <!-- Fixed-height error slot: forms never jump -->
  <p class="mt-1 h-3.5 text-xs text-[var(--md-error)]">{error || ''}</p>
</div>
