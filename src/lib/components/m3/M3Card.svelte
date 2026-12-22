<script>
  import { cn } from '$lib/utils.js';
  let { children, variant = 'elevated', class: className = '' } = $props();
  const variants = {
    elevated: 'bg-white border border-slate-200/80 shadow-sm',
    tonal: 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border border-transparent',
    outlined: 'bg-white border border-[var(--md-outline-variant)] shadow-none'
  };
</script>

<section class={cn('rounded-xl p-4', variants[variant] ?? variants.elevated, className)}>
  {@render children()}
</section>
