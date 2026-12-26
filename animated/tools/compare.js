for (const [name, src] of [["live", "../../index.html"], ["preview", "../dist/index.html"], ["private page", "../dist-page/index.html"]]) {
  const box = document.createElement("div"), f = document.createElement("iframe"), p = document.createElement("p");
  f.src = src;
  box.append(f, p);
  document.body.append(box);
  setTimeout(() => {
    const d = f.contentDocument, w = f.contentWindow, m = d.getElementById("map").getBoundingClientRect();
    /* Only this host's files and those that allow it report a size. */
    const own = w.performance.getEntriesByType("resource").filter((r) => r.encodedBodySize);
    p.textContent = `${name}: ${d.documentElement.scrollHeight} px tall, map from ${Math.round(m.top)} to ${Math.round(m.bottom)}, ${Math.round(own.reduce((s, r) => s + r.encodedBodySize, 0) / 1000)} KB seen`;
    p.title = own.map((r) => r.name.split("/").pop() + " " + r.encodedBodySize).join("\n");
  }, 5000);
}
