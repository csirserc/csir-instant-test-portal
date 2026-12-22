<script>
  import { cn } from '$lib/utils.js';
  let { label, value, icon: Icon, tone = 'primary', subtext = '' } = $props();
  const tones = {
    primary: 'bg-[#dbeafe] text-[#1a56db]',
    success: 'bg-[#dcfce7] text-[#15803d]',
    warning: 'bg-[#fef3c7] text-[#b45309]',
    tertiary: 'bg-[#ccfbf1] text-[#0d9488]',
    secondary: 'bg-[#e2e8f0] text-[#475569]'
  };
</script>

<div class="min-h-[88px] rounded-xl bg-white border border-slate-200/80 shadow-sm p-3 flex flex-col gap-3">
  <div class="flex items-center justify-between gap-3">
    <p class="text-xs font-medium tracking-wide uppercase text-slate-500">{label}</p>
    {#if Icon}
      <span class={cn('w-9 h-9 shrink-0 rounded-lg flex items-center justify-center', tones[tone] ?? tones.primary)}>
        <Icon class="w-5 h-5" />
      </span>
    {/if}
  </div>
  <div>
    <p class="text-xl font-bold tabular-nums leading-none">{value}</p>
    {#if subtext}<p class="text-xs text-slate-500 mt-1.5">{subtext}</p>{/if}
  </div>
</div>
