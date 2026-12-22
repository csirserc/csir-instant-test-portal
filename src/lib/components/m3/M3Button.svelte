<script>
  import { cn } from '$lib/utils.js';
  let {
    children,
    variant = 'filled',
    size = 'md',
    type = 'button',
    href = '',
    disabled = false,
    loading = false,
    onclick = undefined,
    class: className = ''
  } = $props();

  const variants = {
    filled: 'bg-[var(--md-primary)] text-[var(--md-on-primary)] hover:opacity-90 disabled:opacity-50',
    tonal: 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] hover:opacity-90 disabled:opacity-50',
    outlined: 'bg-white border border-[var(--md-outline)] text-[var(--md-primary)] hover:bg-slate-50 disabled:opacity-50',
    text: 'text-[var(--md-primary)] hover:bg-slate-100 disabled:opacity-50',
    danger: 'bg-[var(--md-error)] text-white hover:opacity-90 disabled:opacity-50'
  };
  const sizes = { md: 'h-9 px-4', sm: 'h-8 px-3' };
  const base = cn('inline-flex items-center justify-center gap-2 rounded-full font-medium text-sm transition disabled:pointer-events-none', variants[variant] ?? variants.filled, sizes[size] ?? sizes.md, className);
</script>

{#if href}
  <a {href} class={base} aria-disabled={disabled || loading}>
    {#if loading}<span class="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>{/if}
    {@render children()}
  </a>
{:else}
  <button {type} {onclick} disabled={disabled || loading} class={base}>
    {#if loading}<span class="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>{/if}
    {@render children()}
  </button>
{/if}
