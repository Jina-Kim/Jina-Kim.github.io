(function () {
    "use strict";

    const root = document.getElementById("publications");
    if (!root || root.closest(".news-page")) return;

    const explorer = root.querySelector(".publication-explorer");
    const map = root.querySelector(".topic-map");
    const network = map.querySelector(".topic-connections");
    const topics = Array.from(map.querySelectorAll("button[data-topic]"));
    const topicById = new Map(topics.map(topic => [topic.dataset.topic, topic]));
    const selection = root.querySelector(".publication-selection");
    const reset = root.querySelector(".publication-reset");
    const papers = Array.from(root.querySelectorAll(".publication-list > li"));
    let selected = null;

    // Use the same topic names and colors in the map and beside each citation.
    papers.forEach(paper => {
        const markers = document.createElement("span");
        markers.className = "publication-topics";
        // Keep the primary area first, regardless of the layout of the map.
        paper.dataset.topics.split(" ").forEach(id => {
            const topic = topicById.get(id);
            const marker = document.createElement("span");
            marker.dataset.topic = id;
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
            const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
            network.append(line);
            edges.push({ source, target, line });
        });
    });

    function drawNetwork() {
        const center = topicById.get("spatial");
        const cx = center.offsetLeft;
        const cy = center.offsetTop;
        const narrow = window.matchMedia("(max-width: 540px)").matches;
        edges.forEach(({ source, target, line }) => {
            const [left, right] = source.offsetLeft < target.offsetLeft ? [source, target] : [target, source];
            const x1 = left.offsetLeft, y1 = left.offsetTop;
            const x2 = right.offsetLeft, y2 = right.offsetTop;
            let route = "L";
            if (y1 === y2) {
                // Bow the outer connections away from the central label and icon.
                const bend = narrow ? 44 : 62;
                route = `Q ${cx} ${y1 < cy ? y1 - bend : y1 + bend}`;
            } else if (x1 === x2 && narrow) {
                route = `Q ${x1 < cx ? x1 - 50 : x1 + 50} ${cy}`;
            } else if (x1 < cx && x2 > cx) {
                // Keep the diagonal between the outer areas below the center.
                route = `Q ${narrow ? x2 + 55 : x2} ${y1}`;
            } else if ((left === center || right === center) && narrow) {
                // On narrow screens, approach the center from the sides of its label.
                route = `Q ${left === center ? x2 + 12 : x1 - 12} ${cy}`;
            }
            line.setAttribute("d", `M ${x1} ${y1} ${route} ${x2} ${y2}`);
        });
    }

    function update() {
        papers.forEach(paper => {
            paper.hidden = !!selected && !belongsTo(paper, selected);
        });

        topics.forEach(topic => topic.setAttribute("aria-pressed", String(selected === topic)));
        map.classList.toggle("is-filtered", !!selected);
        edges.forEach(({ source, target, line }) => {
            const connected = selected === source || selected === target;
            line.classList.toggle("is-connected", connected);
            if (connected) line.dataset.topic = selected.dataset.topic;
        });

        selection.textContent = "";
        if (selected) {
            const area = document.createElement("strong");
            area.textContent = selected.textContent.trim();
            selection.append("Selected publications in ", area);
        }
        reset.setAttribute("aria-pressed", String(!selected));
    }

    topics.forEach(topic => {
        topic.addEventListener("click", () => {
            selected = selected === topic ? null : topic;
            update();
        });
    });
    reset.addEventListener("click", () => {
        const returnFocus = selected;
        selected = null;
        update();
        returnFocus?.focus({ preventScroll: true });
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
