<script>
  import M3Card from '$lib/components/m3/M3Card.svelte';
  let { data } = $props();
  let branding = $derived(data.branding);
  const sections = [
    { title: '1. Sole Ownership', body: 'CSIR-SERC (CSIR-Structural Engineering Research Centre), CSIR Campus, Taramani, Chennai, Tamil Nadu, India, is the sole and exclusive owner of this software — including all source code, binaries, database schemas, user interface designs and documentation — developed by the Information & Communication Technology Division (ICTD) of CSIR-SERC. All rights, title and intellectual property belong exclusively to CSIR-SERC.' },
    { title: '2. Authorized Use', body: 'Authorized CSIR-SERC personnel and designated institutional partners may use this portal solely for conducting MCQ assessments, evaluating candidates, and viewing results, subject to the roles granted by an Administrator (admin / staff).' },
    { title: '3. Restrictions', body: 'Unauthorized copying, reproduction, modification, distribution, sublicensing, reverse engineering, or commercial exploitation — in whole or in part, via any medium — is strictly prohibited without prior written authorization from the Director, CSIR-SERC.' },
    { title: '4. Data Governance', body: 'Candidate names, mobile numbers, answers and scores are collected only to conduct and grade the assessment. Data is stored locally in the portal database, retained as directed by the Administrator, and may be exported as CSV or A4 reports. No data leaves the installation except when an Administrator downloads a backup or export.' },
    { title: '5. Authentication & Security', body: 'Access is controlled by Administrator and Staff accounts with hashed passwords. Test authors are responsible for publishing only active tests, safeguarding share links and QR codes, and deleting old tests and forms.' },
    { title: '6. Warranty Disclaimer', body: 'THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED. IN NO EVENT SHALL CSIR-SERC BE LIABLE FOR ANY CLAIM, DAMAGES, OR OTHER LIABILITY ARISING FROM THE USE OF THIS SOFTWARE.' }
  ];
</script>

<svelte:head><title>CSIR-SERC EULA &middot; {branding.portal_name}</title></svelte:head>

<div class="max-w-3xl mx-auto space-y-4">
  <M3Card variant="tonal">
    <h1 class="text-2xl font-bold">CSIR-SERC Proprietary End-User License Agreement</h1>
    <p class="text-sm mt-1 opacity-80">{branding.portal_name} &middot; {branding.org_name} &middot; Version 1.0</p>
  </M3Card>
  <M3Card class="space-y-5">
    {#each sections as s (s.title)}
      <section>
        <h2 class="font-bold">{s.title}</h2>
        <p class="text-sm leading-relaxed text-slate-600 mt-1">{s.body}</p>
      </section>
    {/each}
    <section id="license">
      <h2 class="font-bold">7. License</h2>
      <p class="text-sm leading-relaxed text-slate-600 mt-1">The full proprietary license text is recorded in the root <code>LICENSE</code> file of this installation and states: <strong>“UNLICENSED — All Rights Reserved by CSIR-SERC.”</strong></p>
    </section>
    <p class="text-xs text-slate-500">Made by ICTD of CSIR-SERC, Made with ❤️ for CSIR. © CSIR-SERC. All Rights Reserved.</p>
  </M3Card>
</div>
