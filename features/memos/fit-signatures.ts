// Both the measurement copy and the visible sheets inherit the same sizes.
// Read all fields before writing each step so layout runs once per font size.
export function fitSignatures(measure: HTMLElement) {
  const root = measure.closest<HTMLElement>(".memo-live-pages, .memo-pages");
  if (!root) return;

  let fields = Array.from(
    measure.querySelectorAll<HTMLElement>("[data-signature-size]"),
  );
  for (const field of fields) {
    root.style.removeProperty(field.dataset.signatureSize!);
  }

  for (const size of [11, 10, 9]) {
    fields = fields.filter((field) => {
      const lines = Number(field.dataset.signatureLines);
      const lineHeight = parseFloat(getComputedStyle(field).lineHeight);
      return (
        field.scrollWidth > field.clientWidth ||
        field.getBoundingClientRect().height > lines * lineHeight + 0.5
      );
    });
    if (!fields.length) break;
    for (const field of fields) {
      root.style.setProperty(field.dataset.signatureSize!, `${size}px`);
    }
  }
}
