const tooltip = d3.select("#tooltip");

let width = 470;
let height = 310;
let margin = { top: 22, right: 24, bottom: 95, left: 110 };

let allData = [];
let modalMode = false;

const chartTitles = {
    bar: "Top 10 strijelaca",
    scatter: "Golovi vs učinkovitost šuta",
    box: "Učinkovitost po pozicijama",
    line: "Trend odabrane statistike",
    heatmap: "Heatmap klubova",
    assist: "Najviše asistencija",
    discipline: "Disciplina igrača",
    pie: "Udio golova po pozicijama"
};

const columnAliases = {
    "Penalty Goals": ["Penalty Goals", "PenaltyGoals", "Penalty goals"],
    "2 Min Exclusion": ["2 Min Exclusion", "2 Min Exclusions", "2MinExclusion"],
    "Shooting Accuracy": ["Shooting Accuracy", "ShootingAccuracy"]
};

function getValue(d, key) {
    if (d[key] !== undefined) return +d[key] || 0;
    if (columnAliases[key]) {
        for (const alt of columnAliases[key]) {
            if (d[alt] !== undefined) return +d[alt] || 0;
        }
    }
    return 0;
}

d3.csv("bundeshandball.csv").then(data => {
    data.forEach(d => {
        d.Player = `${d.Name || ""} ${d.Lastname || ""}`.trim();
        d.Goals = +d.Goals || 0;
        d.Missed = +d.Missed || 0;
        d["Penalty Goals"] = getValue(d, "Penalty Goals");
        d["Games Played"] = +d["Games Played"] || 0;
        d["Shooting Accuracy"] = getValue(d, "Shooting Accuracy");
        d.Assists = +d.Assists || 0;
        d["Technical Faults"] = +d["Technical Faults"] || 0;
        d.Steals = +d.Steals || 0;
        d.Blocks = +d.Blocks || 0;
        d["Yellow Cards"] = +d["Yellow Cards"] || 0;
        d["2 Min Exclusion"] = getValue(d, "2 Min Exclusion");
        d["Red Cards"] = +d["Red Cards"] || 0;
    });

    allData = data;
    setupFilters();
    setupModal();
    updateDashboard();
});

function uniqueValues(column) {
    return ["Sve", ...Array.from(new Set(allData.map(d => d[column]))).filter(Boolean).sort()];
}

function setupFilters() {
    fillSelect("#seasonFilter", uniqueValues("Season"));
    fillSelect("#teamFilter", uniqueValues("Team"));
    fillSelect("#positionFilter", uniqueValues("Position"));

    d3.selectAll("select").on("change", updateDashboard);

    d3.select("#gamesFilter").on("input", function () {
        d3.select("#gamesValue").text(this.value);
        updateDashboard();
    });
}

function setupModal() {
    d3.selectAll(".card").on("click", function () {
        const chart = d3.select(this).attr("data-chart");
        openModal(chart);
    });

    d3.select("#closeModal").on("click", closeModal);

    d3.select("#modal").on("click", function (event) {
        if (event.target.id === "modal") closeModal();
    });
}

function openModal(chart) {
    modalMode = true;
    width = 1000;
    height = 620;
    margin = { top: 35, right: 45, bottom: 140, left: 180 };

    d3.select("#modal").classed("hidden", false);
    d3.select("#modalTitle").text(chartTitles[chart]);
    d3.select("#modalChart").html("");

    const data = getFilteredData();

    if (chart === "bar") drawTopScorers(data, "#modalChart");
    if (chart === "scatter") drawScatter(data, "#modalChart");
    if (chart === "box") drawBoxPlot(data, "#modalChart");
    if (chart === "line") drawLineChart(data, "#modalChart");
    if (chart === "heatmap") drawHeatmap(data, "#modalChart");
    if (chart === "assist") drawAssists(data, "#modalChart");
    if (chart === "discipline") drawDiscipline(data, "#modalChart");
    if (chart === "pie") drawPie(data, "#modalChart");

    modalMode = false;
    width = 470;
    height = 310;
    margin = { top: 22, right: 24, bottom: 95, left: 110 };
}

function closeModal() {
    d3.select("#modal").classed("hidden", true);
    d3.select("#modalChart").html("");
}

function fillSelect(id, values) {
    d3.select(id)
        .selectAll("option")
        .data(values)
        .enter()
        .append("option")
        .text(d => d)
        .attr("value", d => d);
}

function getFilteredData() {
    const season = d3.select("#seasonFilter").property("value");
    const team = d3.select("#teamFilter").property("value");
    const position = d3.select("#positionFilter").property("value");
    const minGames = +d3.select("#gamesFilter").property("value");

    return allData.filter(d =>
        (season === "Sve" || d.Season === season) &&
        (team === "Sve" || d.Team === team) &&
        (position === "Sve" || d.Position === position) &&
        d["Games Played"] >= minGames
    );
}

function clearCharts() {
    d3.selectAll("#barChart, #scatterPlot, #boxPlot, #lineChart, #heatmap, #assistChart, #disciplineChart, #pieChart").html("");
}

function updateDashboard() {
    const data = getFilteredData();
    clearCharts();

    updateKpis(data);
    drawTopScorers(data, "#barChart");
    drawScatter(data, "#scatterPlot");
    drawBoxPlot(data, "#boxPlot");
    drawLineChart(data, "#lineChart");
    drawHeatmap(data, "#heatmap");
    drawAssists(data, "#assistChart");
    drawDiscipline(data, "#disciplineChart");
    drawPie(data, "#pieChart");
    drawTable(data);
}

function updateKpis(data) {
    d3.select("#kpiPlayers").text(data.length);
    d3.select("#kpiGoals").text(d3.sum(data, d => d.Goals));
    d3.select("#kpiPenalties").text(d3.sum(data, d => d["Penalty Goals"]));
    d3.select("#kpiAssists").text(d3.sum(data, d => d.Assists));

    const avgAccuracy = d3.mean(data, d => d["Shooting Accuracy"]) || 0;
    d3.select("#kpiAccuracy").text((avgAccuracy * 100).toFixed(1) + "%");
}

function createSvg(selector) {
    return d3.select(selector)
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);
}

function showTooltip(event, html) {
    tooltip
        .style("opacity", 1)
        .html(html)
        .style("left", event.pageX + 12 + "px")
        .style("top", event.pageY - 18 + "px");
}

function hideTooltip() {
    tooltip.style("opacity", 0);
}

function drawTopScorers(data, selector) {
    const svg = createSvg(selector);
    const limit = modalMode ? 15 : 8;
    const fontSize = modalMode ? "13px" : "8px";

    const top = [...data].sort((a, b) => b.Goals - a.Goals).slice(0, limit);

    const x = d3.scaleBand()
        .domain(top.map(d => d.Player))
        .range([margin.left, width - margin.right])
        .padding(0.25);

    const y = d3.scaleLinear()
        .domain([0, d3.max(top, d => d.Goals) || 1])
        .nice()
        .range([height - margin.bottom, margin.top]);

    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .selectAll("text")
        .attr("transform", "rotate(-35)")
        .style("text-anchor", "end")
        .style("font-size", fontSize);

    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(6))
        .selectAll("text")
        .style("font-size", fontSize);

    svg.selectAll("rect")
        .data(top)
        .enter()
        .append("rect")
        .attr("x", d => x(d.Player))
        .attr("y", d => y(d.Goals))
        .attr("width", x.bandwidth())
        .attr("height", d => height - margin.bottom - y(d.Goals))
        .attr("fill", "#38bdf8")
        .on("mousemove", (event, d) => showTooltip(event, `<b>${d.Player}</b><br>Klub: ${d.Team}<br>Golovi: ${d.Goals}`))
        .on("mouseout", hideTooltip);
}

function drawScatter(data, selector) {
    const svg = createSvg(selector);

    const x = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.Goals) || 1])
        .nice()
        .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
        .domain([0, 1])
        .range([height - margin.bottom, margin.top]);

    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(6));

    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(6).tickFormat(d3.format(".0%")));

    svg.selectAll("circle")
        .data(data)
        .enter()
        .append("circle")
        .attr("cx", d => x(d.Goals))
        .attr("cy", d => y(d["Shooting Accuracy"]))
        .attr("r", d => modalMode ? 4 + Math.sqrt(d.Assists) : 2.5 + Math.sqrt(d.Assists))
        .attr("fill", "#f97316")
        .attr("opacity", 0.6)
        .on("mousemove", (event, d) => showTooltip(event,
            `<b>${d.Player}</b><br>Golovi: ${d.Goals}<br>Penali: ${d["Penalty Goals"]}<br>Asistencije: ${d.Assists}<br>Učinkovitost: ${(d["Shooting Accuracy"] * 100).toFixed(1)}%`
        ))
        .on("mouseout", hideTooltip);
}

function drawBoxPlot(data, selector) {
    const svg = createSvg(selector);

    const groups = d3.groups(data, d => d.Position)
        .map(([key, values]) => {
            const sorted = values.map(d => d["Shooting Accuracy"]).filter(v => !isNaN(v)).sort(d3.ascending);
            return {
                key,
                q1: d3.quantile(sorted, 0.25) || 0,
                median: d3.quantile(sorted, 0.5) || 0,
                q3: d3.quantile(sorted, 0.75) || 0,
                min: d3.min(sorted) || 0,
                max: d3.max(sorted) || 0
            };
        });

    const x = d3.scaleBand()
        .domain(groups.map(d => d.key))
        .range([margin.left, width - margin.right])
        .padding(0.45);

    const y = d3.scaleLinear()
        .domain([0, 1])
        .range([height - margin.bottom, margin.top]);

    svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`).call(d3.axisBottom(x));
    svg.append("g").attr("transform", `translate(${margin.left},0)`).call(d3.axisLeft(y).ticks(6).tickFormat(d3.format(".0%")));

    groups.forEach(d => {
        const cx = x(d.key) + x.bandwidth() / 2;

        svg.append("line").attr("x1", cx).attr("x2", cx).attr("y1", y(d.min)).attr("y2", y(d.max)).attr("stroke", "#94a3b8");
        svg.append("rect").attr("x", x(d.key)).attr("y", y(d.q3)).attr("width", x.bandwidth()).attr("height", Math.max(1, y(d.q1) - y(d.q3))).attr("fill", "#2563eb").attr("stroke", "#93c5fd");
        svg.append("line").attr("x1", x(d.key)).attr("x2", x(d.key) + x.bandwidth()).attr("y1", y(d.median)).attr("y2", y(d.median)).attr("stroke", "#facc15").attr("stroke-width", 2);
    });
}

function drawLineChart(data, selector) {
    const svg = createSvg(selector);
    const metric = d3.select("#metricFilter").property("value");

    const seasonData = Array.from(
        d3.rollup(data, v => d3.sum(v, d => d[metric] || 0), d => d.Season),
        ([Season, Value]) => ({ Season, Value })
    ).sort((a, b) => d3.ascending(a.Season, b.Season));

    const x = d3.scalePoint()
        .domain(seasonData.map(d => d.Season))
        .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
        .domain([0, d3.max(seasonData, d => d.Value) || 1])
        .nice()
        .range([height - margin.bottom, margin.top]);

    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .selectAll("text")
        .attr("transform", "rotate(-25)")
        .style("text-anchor", "end")
        .style("font-size", modalMode ? "14px" : "9px");

    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(6));

    const line = d3.line().x(d => x(d.Season)).y(d => y(d.Value));

    svg.append("path")
        .datum(seasonData)
        .attr("fill", "none")
        .attr("stroke", "#22c55e")
        .attr("stroke-width", 3)
        .attr("d", line);

    svg.selectAll("circle")
        .data(seasonData)
        .enter()
        .append("circle")
        .attr("cx", d => x(d.Season))
        .attr("cy", d => y(d.Value))
        .attr("r", modalMode ? 7 : 4)
        .attr("fill", "#bbf7d0")
        .on("mousemove", (event, d) => showTooltip(event, `<b>${d.Season}</b><br>${metric}: ${d.Value}`))
        .on("mouseout", hideTooltip);
}

function drawHeatmap(data, selector) {
    const svg = createSvg(selector);

    const teams = Array.from(new Set(data.map(d => d.Team))).slice(0, modalMode ? 12 : 6);
    const stats = ["Goals", "Penalty Goals", "Assists", "Steals", "Blocks"];

    const matrix = [];

    teams.forEach(team => {
        stats.forEach(stat => {
            const filtered = data.filter(d => d.Team === team);
            matrix.push({ team, stat, value: d3.mean(filtered, d => d[stat]) || 0 });
        });
    });

    const x = d3.scaleBand().domain(stats).range([margin.left, width - margin.right]).padding(0.05);
    const y = d3.scaleBand().domain(teams).range([margin.top, height - margin.bottom]).padding(0.05);

    const color = d3.scaleSequential().interpolator(d3.interpolateTurbo).domain([0, d3.max(matrix, d => d.value) || 1]);

    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .selectAll("text")
        .attr("transform", "rotate(-25)")
        .style("text-anchor", "end")
        .style("font-size", modalMode ? "13px" : "8px");

    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .selectAll("text")
        .style("font-size", modalMode ? "13px" : "8px");

    svg.selectAll("rect")
        .data(matrix)
        .enter()
        .append("rect")
        .attr("x", d => x(d.stat))
        .attr("y", d => y(d.team))
        .attr("width", x.bandwidth())
        .attr("height", y.bandwidth())
        .attr("fill", d => color(d.value))
        .on("mousemove", (event, d) => showTooltip(event, `<b>${d.team}</b><br>${d.stat}: ${d.value.toFixed(2)}`))
        .on("mouseout", hideTooltip);
}

function drawAssists(data, selector) {
    const svg = createSvg(selector);
    const limit = modalMode ? 15 : 8;

    const top = [...data].sort((a, b) => b.Assists - a.Assists).slice(0, limit);

    const x = d3.scaleLinear().domain([0, d3.max(top, d => d.Assists) || 1]).range([margin.left, width - margin.right]);
    const y = d3.scaleBand().domain(top.map(d => d.Player)).range([margin.top, height - margin.bottom]).padding(0.25);

    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .selectAll("text")
        .style("font-size", modalMode ? "13px" : "8px");

    svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`).call(d3.axisBottom(x).ticks(6));

    svg.selectAll("rect")
        .data(top)
        .enter()
        .append("rect")
        .attr("x", margin.left)
        .attr("y", d => y(d.Player))
        .attr("width", d => x(d.Assists) - margin.left)
        .attr("height", y.bandwidth())
        .attr("fill", "#22c55e")
        .on("mousemove", (event, d) => showTooltip(event, `<b>${d.Player}</b><br>Asistencije: ${d.Assists}`))
        .on("mouseout", hideTooltip);
}

function drawDiscipline(data, selector) {
    const svg = createSvg(selector);
    const limit = modalMode ? 15 : 8;

    data.forEach(d => {
        d.Discipline = d["Yellow Cards"] + d["2 Min Exclusion"] * 2 + d["Red Cards"] * 3;
    });

    const top = [...data].sort((a, b) => b.Discipline - a.Discipline).slice(0, limit);

    const x = d3.scaleLinear().domain([0, d3.max(top, d => d.Discipline) || 1]).range([margin.left, width - margin.right]);
    const y = d3.scaleBand().domain(top.map(d => d.Player)).range([margin.top, height - margin.bottom]).padding(0.25);

    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .selectAll("text")
        .style("font-size", modalMode ? "13px" : "8px");

    svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`).call(d3.axisBottom(x).ticks(6));

    svg.selectAll("rect")
        .data(top)
        .enter()
        .append("rect")
        .attr("x", margin.left)
        .attr("y", d => y(d.Player))
        .attr("width", d => x(d.Discipline) - margin.left)
        .attr("height", y.bandwidth())
        .attr("fill", "#ef4444")
        .on("mousemove", (event, d) => showTooltip(event,
            `<b>${d.Player}</b><br>Žuti: ${d["Yellow Cards"]}<br>2 min: ${d["2 Min Exclusion"]}<br>Crveni: ${d["Red Cards"]}`
        ))
        .on("mouseout", hideTooltip);
}

function drawPie(data, selector) {
    const svg = createSvg(selector);

    const radius = modalMode ? 210 : 92;
    const g = svg.append("g").attr("transform", `translate(${width / 2},${height / 2})`);

    const pieData = Array.from(
        d3.rollup(data, v => d3.sum(v, d => d.Goals), d => d.Position),
        ([Position, Goals]) => ({ Position, Goals })
    );

    const color = d3.scaleOrdinal()
        .domain(pieData.map(d => d.Position))
        .range(["#38bdf8", "#22c55e", "#facc15", "#f97316", "#ef4444", "#a78bfa"]);

    const pie = d3.pie().value(d => d.Goals);
    const arc = d3.arc().innerRadius(radius * 0.45).outerRadius(radius);

    g.selectAll("path")
        .data(pie(pieData))
        .enter()
        .append("path")
        .attr("d", arc)
        .attr("fill", d => color(d.data.Position))
        .attr("stroke", "#111827")
        .attr("stroke-width", 2)
        .on("mousemove", (event, d) => showTooltip(event, `<b>${d.data.Position}</b><br>Golovi: ${d.data.Goals}`))
        .on("mouseout", hideTooltip);

    svg.append("text")
        .attr("x", width / 2)
        .attr("y", height / 2)
        .attr("text-anchor", "middle")
        .attr("font-size", modalMode ? 34 : 16)
        .attr("fill", "#e5e7eb")
        .attr("font-weight", "bold")
        .text("Golovi");
}

function drawTable(data) {
    const tbody = d3.select("#dataTable");
    tbody.html("");

    const rows = [...data].sort((a, b) => b.Goals - a.Goals).slice(0, 18);

    rows.forEach(d => {
        tbody.append("tr").html(`
            <td>${d.Player}</td>
            <td>${d.Team}</td>
            <td>${d.Position}</td>
            <td>${d.Season}</td>
            <td>${d["Games Played"]}</td>
            <td>${d.Goals}</td>
            <td>${d["Penalty Goals"]}</td>
            <td>${d.Assists}</td>
            <td>${(d["Shooting Accuracy"] * 100).toFixed(1)}%</td>
        `);
    });
}