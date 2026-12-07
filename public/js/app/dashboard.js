const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Barras agrupadas en SVG: una sola escala, valores visibles solo donde hay movimiento.
function graficoMeses(meses) {
  const ancho = 720, alto = 220, abajo = 28, arriba = 18;
  const tope = Math.max(1, ...meses.flatMap((m) => [m.altas, m.bajas]));
  const paso = ancho / meses.length, barra = Math.min(18, paso / 3);
  const y = (v) => alto - abajo - (v / tope) * (alto - abajo - arriba);
  const barras = meses.map((m, i) => {
    const [anio, mes] = m.mes.split('-');
    const etiqueta = `${MESES[mes - 1]} ${anio}`;
    const x = i * paso + paso / 2;
    const una = (v, dx, clase, nombre) => (v === 0 ? '' : `
      <rect class="${clase}" x="${x + dx}" y="${y(v)}" width="${barra}" height="${alto - abajo - y(v)}" rx="3"></rect>
      <text class="valor" x="${x + dx + barra / 2}" y="${y(v) - 5}">${v}</text>`);
    return `<g><title>${etiqueta}: ${m.altas} altas, ${m.bajas} bajas</title>
      <rect class="zona" x="${i * paso}" y="0" width="${paso}" height="${alto - abajo}"></rect>
      ${una(m.altas, -barra - 1, 'altas')}${una(m.bajas, 1, 'bajas')}
      <text class="mes" x="${x}" y="${alto - 8}">${MESES[mes - 1]}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="Altas y bajas por mes">
    <line class="base" x1="0" x2="${ancho}" y1="${alto - abajo}" y2="${alto - abajo}"></line>${barras}</svg>
    <div class="visually-hidden"><table><caption>Altas y bajas por mes</caption>
      <tr><th>Mes</th><th>Altas</th><th>Bajas</th></tr>
      ${meses.map((m) => `<tr><td>${m.mes}</td><td>${m.altas}</td><td>${m.bajas}</td></tr>`).join('')}</table></div>`;
}

async function cargarDashboard() {
  $('fechaHoy').textContent = new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  try {
    const r = await api.get('/resumen');
    $('rActivos').textContent = formatearNumero(r.activos);
    $('rInactivos').textContent = formatearNumero(r.inactivos);
    const total = r.ahorros + r.corriente || 1;
    $('rCuentas').innerHTML = `
      <div class="barra-reparto" aria-hidden="true"><span class="altas" style="flex:${r.ahorros}"></span><span class="bajas" style="flex:${r.corriente}"></span></div>
      <dl><div><dt class="serie-altas">Ahorros</dt><dd>${formatearNumero(r.ahorros)} <small>${porcentaje(r.ahorros / total)}</small></dd></div>
      <div><dt class="serie-bajas">Corriente</dt><dd>${formatearNumero(r.corriente)} <small>${porcentaje(r.corriente / total)}</small></dd></div></dl>`;
    $('rGrafico').innerHTML = graficoMeses(r.meses);
    $('rRecientes').innerHTML = r.recientes.length
      ? r.recientes.map((t) => `<li>${persona(t.id, [t.nombres, t.apellidos], `${esc(t.apellidos)} ${esc(t.nombres)}`, `Ingresó el <span class="cifra">${esc(fmtFecha(t.fecha_ingreso))}</span>`)}</li>`).join('')
      : '<li><div class="vacio-ilustrado"><img src="img/vacio.webp" alt="" width="144" height="144">Aún no hay trabajadores registrados.</div></li>';
  } catch (err) {
    avisar(err.message);
  }
}
