(function () {
    "use strict";

    const root = document.getElementById("publications");
    if (!root || root.closest(".news-page")) return;

    const explorer = root.querySelector(".publication-explorer");
    const map = root.querySelector(".topic-map");
    const network = map.querySelector(".topic-connections");
    const topics = Array.from(map.querySelectorAll("button[data-topic]"));
    const type = root.querySelector("#publication-type");
    const selection = root.querySelector(".publication-selection");
    const reset = root.querySelector(".publication-reset");
    const papers = Array.from(root.querySelectorAll(".publication-list > li"));
    let selected = null;

    // Use the same topic names and colors in the map and beside each citation.
    papers.forEach(paper => {
        const markers = document.createElement("span");
        markers.className = "publication-topics";
        topics.filter(topic => belongsTo(paper, topic)).forEach(topic => {
            const marker = document.createElement("span");
            marker.dataset.topic = topic.dataset.topic;
            marker.title = topic.textContent.trim();
            marker.className = "topic-marker";
            const label = document.createElement("span");
            label.className = "sr-only";
            label.textContent = marker.title + ". ";
            marker.append(label);
            markers.append(marker);
        });
        paper.append(markers);
    });

    function belongsTo(paper, topic) {
        return paper.dataset.topics.split(" ").includes(topic.dataset.topic);
    }

    // Connect areas that share a publication. The buttons remain usable without SVG.
    const edges = [];
    topics.forEach((source, index) => {
        topics.slice(index + 1).forEach(target => {
            if (!papers.some(paper => belongsTo(paper, source) && belongsTo(paper, target))) return;
            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            network.append(line);
            edges.push({ source, target, line });
        });
    });

    function drawNetwork() {
        edges.forEach(({ source, target, line }) => {
            line.setAttribute("x1", source.offsetLeft);
            line.setAttribute("y1", source.offsetTop);
            line.setAttribute("x2", target.offsetLeft);
            line.setAttribute("y2", target.offsetTop);
        });
    }

    function update() {
        // Let a new area take precedence if the previous type has no matches.
        const available = new Set(papers
            .filter(paper => !selected || belongsTo(paper, selected))
            .map(paper => paper.dataset.type));
        if (!available.has(type.value)) type.value = "all";
        for (const option of type.options) {
            option.disabled = option.value !== "all" && !available.has(option.value);
        }

        papers.forEach(paper => {
            const match = (!selected || belongsTo(paper, selected)) &&
                (type.value === "all" || type.value === paper.dataset.type);
            paper.hidden = !match;
        });

        topics.forEach(topic => topic.setAttribute("aria-pressed", String(selected === topic)));
        map.classList.toggle("is-filtered", !!selected);
        edges.forEach(({ source, target, line }) => {
            const connected = (selected === source || selected === target) &&
                papers.some(paper => !paper.hidden && belongsTo(paper, source) && belongsTo(paper, target));
            line.classList.toggle("is-connected", connected);
            if (connected) line.dataset.topic = selected.dataset.topic;
        });

        selection.textContent = "";
        if (selected) {
            const area = document.createElement("strong");
            area.textContent = selected.textContent.trim();
            selection.append("Selected publications in ", area);
        }
        reset.hidden = !selected && type.value === "all";
    }

    topics.forEach(topic => {
        topic.addEventListener("click", () => {
            selected = selected === topic ? null : topic;
            update();
        });
    });
    type.addEventListener("change", update);
    reset.addEventListener("click", () => {
        const returnFocus = selected || type;
        selected = null;
        type.value = "all";
        update();
        returnFocus.focus({ preventScroll: true });
    });

    explorer.hidden = false;
    update();
    drawNetwork();
    if ("ResizeObserver" in window) {
        new ResizeObserver(drawNetwork).observe(map);
    } else {
        window.addEventListener("resize", drawNetwork);
    }
}());
