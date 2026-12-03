const EXTRAS = {
  "Grato sou": "03/10",
  "Tão profundo": "18/07",
  "Na contramão do mundo": "23/05",
  "Tua alegria": "18/04",
};

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov"];
const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro"];
const SATURDAYS = [5, 3, 4, 3, 4, 3, 2, 4, 1, 5, 3];
const HALF_SONGS = [
  { name: "Redenção", label: "Redenção" },
  { name: "Tua alegria", label: "Tua alegria" },
  { name: "Grato sou", label: "Grato sou" },
  { name: "Meu alvo é Cristo", label: "Meu alvo é Cristo" },
  { name: "Medley Morada: Alegria + Vem com Josué + Eu quero é Deus", label: "Medley Morada" },
  { name: "Senhor, Te quero", label: "Senhor, Te quero" },
];

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escAttr(value) {
  return esc(value).replace(/"/g, "&quot;");
}

function monthOf(date) {
  return Number(date.slice(3));
}

function dateValue(date) {
  const [day, month] = date.split("/").map(Number);
  return month * 100 + day;
}

function insertDate(when, extra) {
  const dates = [...when.split(", "), extra];
  dates.sort((a, b) => {
    const [dayA, monthA] = a.split("/").map(Number);
    const [dayB, monthB] = b.split("/").map(Number);
    return monthA - monthB || dayA - dayB;
  });
  return dates.join(", ");
}

function extremeDate(song, pick) {
  return pick(...song.when.split(", ").map(dateValue));
}

function compareSongs(a, b) {
  return (
    b.count - a.count ||
    extremeDate(b, Math.max) - extremeDate(a, Math.max) ||
    extremeDate(a, Math.min) - extremeDate(b, Math.min) ||
    a.name.localeCompare(b.name, "pt")
  );
}

function withExtras(songs, on) {
  const next = songs.map((song) => {
    const extra = on ? EXTRAS[song.name] : null;
    if (!extra) return song;
    return { ...song, count: song.count + 1, when: insertDate(song.when, extra) };
  });
  return [...next].sort(compareSongs);
}

function takeTop(songs, n) {
  return songs.slice(0, n);
}

function br1(value) {
  return (Math.round(value * 10) / 10).toFixed(1).replace(".", ",");
}

function monthBreakdown(songs) {
  const counts = Array.from({ length: 12 }, () => new Map());
  for (const song of songs) {
    for (const date of song.when.split(", ")) {
      const month = monthOf(date) - 1;
      counts[month].set(song.name, (counts[month].get(song.name) || 0) + 1);
    }
  }
  const repeated = counts.map((map) =>
    [...map.entries()]
      .filter(([, times]) => times >= 2)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt")),
  );
  const first = counts.map((map) => map.size);
  const repeat = counts.map((map) => [...map.values()].reduce((sum, times) => sum + Math.max(0, times - 1), 0));
  return { first, repeat, repeated };
}

function monthTip(months, index) {
  const different = months.first[index];
  const repeat = months.repeat[index];
  return {
    title: MONTH_NAMES[index],
    lines: [
      `${different} ${different === 1 ? "música diferente" : "músicas diferentes"}`,
      repeat === 0
        ? "Nenhuma repetida no mês"
        : `${repeat} ${repeat === 1 ? "repetição no mês" : "repetições no mês"}`,
    ],
    songs: months.repeated[index].map(([name, times]) => `${name} · ${times} sábados`),
  };
}

function halfCounts(songs, name) {
  const song = songs.find((item) => item.name === name);
  if (!song) return [0, 0];
  let early = 0;
  let late = 0;
  for (const date of song.when.split(", ")) {
    if (monthOf(date) <= 7) early += 1;
    else late += 1;
  }
  return [early, late];
}

function streaks(songs) {
  const dates = new Set();
  for (const song of songs) {
    for (const date of song.when.split(", ")) dates.add(date);
  }
  const order = [...dates].sort((a, b) => dateValue(a) - dateValue(b));
  const index = new Map(order.map((date, position) => [date, position]));
  const found = [];
  for (const song of songs) {
    const positions = song.when
      .split(", ")
      .map((date) => index.get(date) ?? 0)
      .sort((a, b) => a - b);
    let start = 0;
    let best = { length: 1, from: positions[0] ?? 0, to: positions[0] ?? 0 };
    for (let i = 1; i <= positions.length; i++) {
      const broken = i === positions.length || positions[i] !== positions[i - 1] + 1;
      if (!broken) continue;
      const length = i - start;
      if (length > best.length) best = { length, from: positions[start], to: positions[i - 1] };
      start = i;
    }
    if (best.length >= 3) {
      found.push({ name: song.name, length: best.length, from: order[best.from], to: order[best.to] });
    }
  }
  return found.sort((a, b) => b.length - a.length);
}

function shortName(name) {
  if (name.startsWith("Medley Morada")) return "Medley Morada";
  return name;
}

function listPt(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

function songPairs(songs) {
  const dates = new Set();
  for (const song of songs) {
    for (const date of song.when.split(", ")) dates.add(date);
  }
  const total = dates.size || 1;
  const sets = songs.map((song) => ({ song, dates: new Set(song.when.split(", ")) }));
  const pairs = [];
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) {
      const shared = [...sets[i].dates]
        .filter((date) => sets[j].dates.has(date))
        .sort((aDate, bDate) => dateValue(aDate) - dateValue(bDate));
      if (shared.length < 3) continue;
      const lift = (shared.length * total) / (sets[i].song.count * sets[j].song.count);
      if (lift < 3) continue;
      const [left, right] = [sets[i].song, sets[j].song].sort(compareSongs);
      pairs.push({
        a: left.name,
        b: right.name,
        ca: left.count,
        cb: right.count,
        shared,
        lift,
      });
    }
  }
  return pairs.sort((a, b) => b.shared.length - a.shared.length || b.lift - a.lift || a.a.localeCompare(b.a, "pt"));
}

function hbars(rows, max, colorClass) {
  return rows
    .map((row) => {
      const width = max === 0 ? 0 : Math.round((row.value / max) * 100);
      const color = row.color || colorClass || "";
      return `<div class="hbar">
        <div class="hbar-name">${esc(row.label)}</div>
        <div class="track"><div class="fill ${color}" style="width:${width}%"></div></div>
        <div class="hbar-value">${esc(row.value)}</div>
      </div>`;
    })
    .join("");
}

function vcolumns(labels, series, max, tips) {
  return `<div class="vchart">${labels
    .map((label, index) => {
      const parts = series
        .map((item) => {
          const height = !max ? 0 : Math.round((item.data[index] / max) * 180);
          const title = tips ? "" : ` title="${escAttr(`${item.name}: ${item.data[index]}`)}"`;
          return `<div class="vfill ${item.className}" style="height:${height}px"${title}></div>`;
        })
        .join("");
      const total = series.reduce((sum, item) => sum + item.data[index], 0);
      const totalLabel = Number.isInteger(total) ? String(total) : br1(total);
      const tip = tips && tips[index];
      const open = tip
        ? `<button type="button" class="vcol" data-tip="${encodeURIComponent(JSON.stringify(tip))}" aria-label="${escAttr([tip.title, ...tip.lines, ...tip.songs].join(". "))}">`
        : `<div class="vcol">`;
      const close = tip ? "</button>" : "</div>";
      return `${open}
        <div class="vval">${esc(totalLabel)}</div>
        <div class="vstack">${parts}</div>
        <div class="vlab">${esc(label)}</div>
      ${close}`;
    })
    .join("")}</div>`;
}

function table(headers, rows, align, leaderName) {
  const head = headers
    .map((header, index) => `<th class="${align[index] === "right" ? "num" : ""}">${esc(header)}</th>`)
    .join("");
  const body = rows
    .map((row) => {
      const cells = row
        .map((cell, index) => `<td class="${align[index] === "right" ? "num" : ""}">${esc(cell)}</td>`)
        .join("");
      const mark = row[0] === leaderName || row[1] === leaderName ? " class=\"leader\"" : "";
      return `<tr${mark}>${cells}</tr>`;
    })
    .join("");
  return `<div class="wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function hideTip(force) {
  const bubble = document.getElementById("tip");
  if (!bubble) return;
  if (!force && pinned) return;
  pinned = null;
  bubble.hidden = true;
}

function placeTip(col) {
  const bubble = document.getElementById("tip");
  const data = JSON.parse(decodeURIComponent(col.dataset.tip));
  const lines = data.lines.map((line) => `<span>${esc(line)}</span>`).join("");
  const songs = data.songs.map((song) => `<span class="tip-song">${esc(song)}</span>`).join("");
  bubble.innerHTML = `<strong>${esc(data.title)}</strong>${lines}${songs}`;
  bubble.hidden = false;
  const rect = col.querySelector(".vstack").getBoundingClientRect();
  const box = bubble.getBoundingClientRect();
  const left = Math.max(8, Math.min(rect.left + rect.width / 2 - box.width / 2, window.innerWidth - box.width - 8));
  const above = rect.top - box.height - 8;
  const top = above >= 8 ? above : Math.min(rect.bottom + 8, window.innerHeight - box.height - 8);
  bubble.style.left = `${Math.round(left)}px`;
  bubble.style.top = `${Math.round(top)}px`;
}

function render() {
  hideTip(true);
  const mode = document.getElementById("modo").value;
  const topN = document.getElementById("top-n").value;
  const standby = document.getElementById("standby").checked;
  const songs = withExtras(mode === "aberta" ? ABERTA : POR_LINHA, standby);
  const linha = withExtras(POR_LINHA, standby);
  const n = topN === "todas" ? songs.length : Number(topN);
  const top = takeTop(songs, n);
  const leader = songs[0];
  const months = monthBreakdown(linha);
  const early = HALF_SONGS.map((song) => halfCounts(linha, song.name)[0]);
  const late = HALF_SONGS.map((song) => halfCounts(linha, song.name)[1]);
  const slots = linha.reduce((sum, song) => sum + song.count, 0);
  const onceTitles = linha.filter((song) => song.count === 1).length;
  const repeatedTitles = linha.length - onceTitles;
  const sameMonth = linha.filter((song) => {
    const seen = new Map();
    for (const date of song.when.split(", ")) {
      const month = monthOf(date);
      seen.set(month, (seen.get(month) || 0) + 1);
    }
    return [...seen.values()].some((times) => times >= 2);
  }).length;
  const bandLabels = ["1 vez", "2 vezes", "3 vezes", "4 vezes", "5 vezes", "6 vezes", "7 ou mais"];
  const bandData = [1, 2, 3, 4, 5, 6].map((times) => linha.filter((song) => song.count === times).length);
  bandData.push(linha.filter((song) => song.count >= 7).length);
  let bothHalves = 0;
  let onlyEarly = 0;
  let onlyLate = 0;
  for (const song of linha) {
    let before = 0;
    let after = 0;
    for (const date of song.when.split(", ")) {
      if (monthOf(date) <= 7) before += 1;
      else after += 1;
    }
    if (before > 0 && after > 0) bothHalves += 1;
    else if (before > 0) onlyEarly += 1;
    else onlyLate += 1;
  }
  const bornLate = linha.filter(
    (song) => song.count >= 3 && song.when.split(", ").every((date) => monthOf(date) >= 8),
  );
  const grato = linha.find((song) => song.name === "Grato sou");
  const runs = streaks(linha);
  const left = linha
    .filter((song) => song.count >= 3)
    .map((song) => ({
      name: song.name,
      count: song.count,
      last: song.when.split(", ").reduce((latest, date) => (dateValue(date) > dateValue(latest) ? date : latest)),
    }))
    .filter((song) => dateValue(song.last) < 900)
    .sort((a, b) => dateValue(b.last) - dateValue(a.last));
  const perSaturday = MONTHS.map((_, index) => {
    const lines = months.first[index] + months.repeat[index];
    return Math.round((lines / SATURDAYS[index]) * 10) / 10;
  });
  const monthMax = Math.max(...months.first.map((count, index) => count + months.repeat[index]));
  const bandMax = Math.max(...bandData);
  const avgMax = Math.max(...perSaturday);
  const rankTitle = topN === "todas" ? "Ranking completo" : `Top ${topN}`;

  document.getElementById("stats").innerHTML = [
    ["37", "Sábados contados"],
    [songs.length, "Músicas distintas neste modo"],
    [leader.count, `${leader.name} lidera`, "info"],
    [onceTitles, "Executadas uma vez"],
    [`${grato ? grato.count : 0} de 25`, "Grato sou desde 11/04"],
    [br1(slots / 37), "Média de músicas por sábado"],
    [repeatedTitles, "Músicas com retorno", "info"],
    [runs[0] ? runs[0].length : 0, `Maior sequência: ${runs[0] ? runs[0].name : ""}`],
    [sameMonth, "Repetidas no mesmo mês"],
  ]
    .map(
      ([value, label, tone]) =>
        `<div class="stat ${tone || ""}"><b>${esc(value)}</b><span>${esc(label)}</span></div>`,
    )
    .join("");

  const halfMax = Math.max(...early, ...late, 1);
  const halfCell = (value, color) => {
    const width = Math.round((value / halfMax) * 100);
    return `<div class="compare-cell">
      <div class="track"><div class="fill ${color}" style="width:${width}%"></div></div>
      <b>${value}</b>
    </div>`;
  };
  const halfChart = `<div class="compare">
    <div class="compare-head">
      <span></span>
      <span><i class="swatch blue"></i>Até julho</span>
      <span><i class="swatch teal"></i>De agosto</span>
    </div>
    ${HALF_SONGS.map(
      (song, index) =>
        `<div class="compare-row"><div class="compare-name">${esc(song.label)}</div>${halfCell(early[index], "")}${halfCell(late[index], "teal")}</div>`,
    ).join("")}
  </div>`;

  document.getElementById("content").innerHTML = `
    <section class="block">
      <h2>${esc(rankTitle)}</h2>
      <p class="note">Número de sábados em que cada música entrou no repertório${standby ? ", incluindo standby e backup" : ""}.</p>
      <div class="ranked">${hbars(top.map((song) => ({ label: song.name, value: song.count })), Math.max(...top.map((song) => song.count), 1))}</div>
    </section>
    <section class="block">
      <h2>Duas metades do ano</h2>
      <p>Sábados de janeiro a julho comparados com os de agosto a novembro, nas músicas que caracterizam cada período. Até julho, Meu alvo é Cristo acompanha Grato sou. A partir de 01/08, Redenção e Tua alegria passam a sustentar o repertório. O medley do Morada e Senhor, Te quero encerram na primeira metade.</p>
      ${halfChart}
    </section>
    <section class="block">
      <h2>Quem entrou no mesmo sábado</h2>
      <p class="note">Pares que tocaram no mesmo culto pelo menos três vezes. A barra é o número de sábados em comum, e as datas ficam embaixo.</p>
      <div class="pairs">${(() => {
        const pairs = songPairs(linha);
        const pairMax = Math.max(1, ...pairs.map((pair) => pair.shared.length));
        return pairs
          .map((pair) => {
            const width = Math.round((pair.shared.length / pairMax) * 100);
            return `<div class="pair">
              <div class="hbar">
                <div class="hbar-name">${esc(shortName(pair.a))} <span class="pair-and">e</span> ${esc(shortName(pair.b))}</div>
                <div class="track"><div class="fill" style="width:${width}%"></div></div>
                <div class="hbar-value">${pair.shared.length}</div>
              </div>
              <p class="pair-when">${esc(listPt(pair.shared))}</p>
            </div>`;
          })
          .join("");
      })()}</div>
    </section>
    <section class="block">
      <h2>Quando o mês repetiu música</h2>
      <p>Músicas executadas em cada mês, separadas entre títulos diferentes e repetições em outro sábado do mesmo mês. Janeiro não repete nenhuma música. Abril inaugura a recorrência, com Grato sou nos três sábados. Agosto concentra a maior repetição: Redenção em todos os cultos e Tua alegria em três. Setembro tem um único sábado. Outubro volta a estrear repertório.</p>
      <div class="legend"><span><i class="swatch blue"></i>Músicas diferentes no mês</span><span><i class="swatch amber"></i>Repetida no mesmo mês</span></div>
      <p class="note">Toque ou passe o mouse num mês para ver quais músicas repetiram.</p>
      ${vcolumns(
        MONTHS,
        [
          { name: "Repetida no mesmo mês", className: "repeat", data: months.repeat },
          { name: "Músicas diferentes no mês", className: "base", data: months.first },
        ],
        monthMax,
        MONTHS.map((_, index) => monthTip(months, index)),
      )}
    </section>
    <section class="block">
      <h2>Quantas músicas se repetiram</h2>
      <p>Quantidade de músicas em cada faixa de frequência, de uma execução a sete ou mais. De ${linha.length} músicas, ${onceTitles} foram executadas uma única vez e ${repeatedTitles} retornaram em outro sábado. ${sameMonth} retornaram dentro do mesmo mês.</p>
      ${vcolumns(bandLabels, [{ name: "Músicas", className: "base", data: bandData }], bandMax)}
    </section>
    <section class="block">
      <h2>Quem atravessou agosto</h2>
      <p>Presença das músicas antes e depois de agosto. ${onlyLate} músicas só constam a partir de agosto; entre as que alcançaram três ou mais execuções estão ${esc(bornLate.map((song) => song.name).join(", "))}. ${bothHalves} aparecem nos dois períodos. ${onlyEarly} encerram até julho.</p>
      ${hbars(
        [
          { label: "Encerram até julho", value: onlyEarly, color: "" },
          { label: "Atravessam agosto", value: bothHalves, color: "amber" },
          { label: "Só a partir de agosto", value: onlyLate, color: "teal" },
        ],
        Math.max(onlyEarly, bothHalves, onlyLate, 1),
      )}
    </section>
    <section class="block">
      <h2>Sequências e quem não voltou</h2>
      <p>Sábados consecutivos de ministério em que a mesma música permaneceu no repertório. Semanas sem culto não entram na sequência. Grato sou permanece nos três sábados de abril. Redenção permanece de 01/08 a 19/09, a maior sequência do ano. Tua alegria acompanha o início de agosto e não entra em 29/08.</p>
      ${table(["Música", "Sábados seguidos", "De", "Até"], runs.map((run) => [run.name, String(run.length), run.from, run.to]), ["left", "right", "left", "left"])}
      <p>Músicas com três ou mais execuções cujo último sábado ocorreu até agosto. Meu alvo é Cristo encerra em 29/08. O medley do Morada encerra em 02/05.</p>
      ${table(["Música", "Vezes", "Último sábado"], left.map((song) => [song.name, String(song.count), song.last]), ["left", "right", "left"])}
    </section>
    <section class="block">
      <h2>Tamanho da lista</h2>
      <p>Média de músicas por sábado em cada mês. Janeiro e outubro têm cinco sábados, e a média de outubro é menor. Julho tem dois sábados. Setembro tem um.</p>
      ${vcolumns(MONTHS, [{ name: "Músicas por sábado", className: "base", data: perSaturday }], avgMax)}
    </section>
    <details>
      <summary>Lista completa (${songs.length})</summary>
      <p class="note">A ordem segue o número de sábados. No empate, vem antes quem tocou por último. Se esse sábado for o mesmo, vem antes quem começou antes. O que restar fica em ordem alfabética, e a posição corre em sequência.</p>
      ${table(
        ["#", "Música", "Vezes", "Sábados"],
        songs.map((song, index) => [String(index + 1), song.name, String(song.count), song.when]),
        ["right", "left", "right", "left"],
        leader.name,
      )}
    </details>
  `;
}

let pinned = null;

document.getElementById("content").addEventListener("pointerover", (event) => {
  const col = event.target.closest("[data-tip]");
  if (!col || pinned === col) return;
  pinned = null;
  placeTip(col);
});

document.getElementById("content").addEventListener("pointerout", (event) => {
  const col = event.target.closest("[data-tip]");
  if (!col) return;
  const next = event.relatedTarget && event.relatedTarget.closest ? event.relatedTarget.closest("[data-tip]") : null;
  if (next === col) return;
  hideTip(false);
});

document.getElementById("content").addEventListener("focusin", (event) => {
  const col = event.target.closest("[data-tip]");
  if (col) placeTip(col);
});

document.getElementById("content").addEventListener("focusout", () => hideTip(false));

document.getElementById("content").addEventListener("pointerdown", (event) => {
  const col = event.target.closest("[data-tip]");
  if (!col) {
    hideTip(true);
    return;
  }
  if (event.pointerType !== "touch") return;
  if (pinned === col) {
    hideTip(true);
    event.preventDefault();
    return;
  }
  pinned = col;
  placeTip(col);
});

window.addEventListener("scroll", () => hideTip(true), true);
window.addEventListener("resize", () => hideTip(true));

document.getElementById("controls").addEventListener("change", render);
render();
