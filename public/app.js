const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function renderReport(data) {
  const r = data.report;
  const rows = r.checks.map((c) => `<tr>
    <td>${esc(c.label)}</td>
    <td><span class="badge ${c.status.toLowerCase()}">${c.status}</span></td>
    <td>${esc(c.evidence)}</td><td class="muted">${esc(c.threshold)}</td></tr>`).join('');
  const actions = r.nextActions.length
    ? `<h3>Agent recommendations</h3><ul>${r.nextActions.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>`
    : '<h3>Agent recommendations</h3><p>No blocking issues found by this checklist. Still do your own research.</p>';
  $('#report').hidden = false;
  $('#report').innerHTML = `
    <h2>${esc(data.name || 'Token')} ${data.symbol ? `(${esc(data.symbol)})` : ''}
      ${data.isSample ? '<span class="badge sample">SAMPLE DATA</span>' : '<span class="badge live">LIVE · Data by CoinGecko API</span>'}
    </h2>
    ${data.isSample ? `<p class="warn-box">${esc(data.disclaimer)}</p>` : ''}
    ${data.mint ? `<p class="muted">Mint: <code>${esc(data.mint)}</code></p>` : ''}
    <p class="verdict ${r.overall.toLowerCase()}">Overall: ${r.overall} · Score ${r.score}/100</p>
    <table><thead><tr><th>Check</th><th>Verdict</th><th>Evidence</th><th>Threshold</th></tr></thead>
    <tbody>${rows}</tbody></table>
    ${actions}
    <p class="muted">${esc(r.scoreNote)}</p>`;
  $('#report').scrollIntoView({ behavior: 'smooth' });
}

async function loadSamples() {
  const samples = await (await fetch('/api/samples')).json();
  $('#samples').innerHTML = samples.map((s) =>
    `<button class="sample-btn" data-id="${esc(s.id)}">${esc(s.name)} (${esc(s.symbol)})</button>`).join(' ');
  document.querySelectorAll('.sample-btn').forEach((b) => b.addEventListener('click', async () => {
    renderReport(await (await fetch(`/api/sample/${b.dataset.id}`)).json());
  }));
}

async function loadHealth() {
  const h = await (await fetch('/api/health')).json();
  $('#live-status').textContent = h.liveDataConfigured
    ? 'Live mode configured: mint lookups use CoinGecko Solana onchain data.'
    : 'Live mode not configured yet (no server API key) — sample reports only for now.';
}

$('#check-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const mint = $('#mint').value.trim();
  const res = await fetch(`/api/check?mint=${encodeURIComponent(mint)}`);
  const data = await res.json();
  if (!res.ok) { alert(data.error || 'Lookup failed'); return; }
  renderReport(data);
});

loadSamples();
loadHealth();
