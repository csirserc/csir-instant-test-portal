<script>
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { LayoutDashboard, PlusCircle, List, Tags, Users, Settings, Menu, X } from 'lucide-svelte';
  import M3Button from '$lib/components/m3/M3Button.svelte';

  let { children, data } = $props();
  let user = $derived(data.user);
  let path = $derived(page.url.pathname);
  let drawerOpen = $state(false);

  const links = $derived([
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, adminOnly: false },
    { href: '/admin/tests/new', label: 'Create Test', icon: PlusCircle, adminOnly: false },
    { href: '/admin/tests', label: 'All Tests', icon: List, adminOnly: false },
    { href: '/admin/categories', label: 'Categories', icon: Tags, adminOnly: true },
    { href: '/admin/users', label: 'Staff Users', icon: Users, adminOnly: true },
    { href: '/admin/settings', label: 'Settings & Backup', icon: Settings, adminOnly: true }
  ].filter((l) => !l.adminOnly || user?.role === 'admin'));

  function isActive(href) { return href === '/admin' ? path === '/admin' : path.startsWith(href); }
  let pageTitle = $derived(links.find((l) => isActive(l.href))?.label ?? 'Admin');

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    goto('/');
  }
</script>

<div class="flex min-h-[calc(100vh-3.5rem)]">
  <!-- Mobile backdrop -->
  {#if drawerOpen}
    <button class="fixed inset-0 z-40 bg-black/40 lg:hidden" aria-label="Close menu" onclick={() => { drawerOpen = false; }}></button>
  {/if}

  <!-- M3 Navigation Drawer -->
  <aside class="fixed lg:sticky top-16 lg:top-auto z-50 lg:z-auto left-0 lg:left-auto h-[calc(100vh-3.5rem)] lg:h-auto w-52 shrink-0 bg-white border-r border-slate-200 flex flex-col p-4 gap-1 transition-transform {drawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}">
    <div class="flex items-center justify-between lg:hidden mb-2">
      <span class="font-bold">Menu</span>
      <button class="w-10 h-10 rounded-full flex items-center justify-center hover:bg-slate-100" onclick={() => { drawerOpen = false; }} aria-label="Close menu"><X class="w-5 h-5" /></button>
    </div>
    {#each links as link (link.href)}
      <a href={link.href} onclick={() => { drawerOpen = false; }}
        class="flex items-center gap-3 h-11 px-4 rounded-full text-sm font-medium transition {isActive(link.href) ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]' : 'text-slate-600 hover:bg-slate-100'}">
        <link.icon class="w-5 h-5 shrink-0" />
        {link.label}
      </a>
    {/each}
    {#if user}
      <div class="mt-auto pt-4 border-t border-slate-200">
        <p class="px-4 text-sm font-medium truncate">{user.full_name}</p>
        <p class="px-4 text-xs text-slate-500 capitalize">{user.role}</p>
      </div>
    {/if}
  </aside>

  <!-- Content column -->
  <div class="flex-1 min-w-0 flex flex-col">
    <!-- Top App Bar -->
    <div class="h-12 shrink-0 bg-white/80 backdrop-blur border-b border-slate-200 flex items-center gap-3 px-4 sm:px-6 sticky top-16 z-30">
      <button class="w-10 h-10 rounded-full flex items-center justify-center hover:bg-slate-100 lg:hidden" onclick={() => { drawerOpen = true; }} aria-label="Open menu"><Menu class="w-5 h-5" /></button>
      <h1 class="font-bold text-lg truncate">{pageTitle}</h1>
      <span class="hidden sm:inline-flex rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] px-3 py-1 text-xs font-medium capitalize">{user?.role ?? ''}</span>
      <span class="flex-1"></span>
      <M3Button variant="outlined" size="sm" onclick={logout}>Logout</M3Button>
    </div>
    <div class="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4">
      {@render children()}
    </div>
  </div>
</div>
