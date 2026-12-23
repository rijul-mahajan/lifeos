/**
 * Copies a headline onto a canvas, letter by letter, so the water can reflect exactly what the page shows, including
 * its spacing and line breaks. Positions are in pixels from the top left of the page.
 */
export function trace(headline: HTMLElement) {
  const text = headline.firstChild as Text, style = getComputedStyle(headline), size = parseFloat(style.fontSize);
  const range = document.createRange();
  const boxes = [...text.data].map((letter, i) => {
    range.setStart(text, i);
    range.setEnd(text, i + 1);
    return { letter, rect: range.getBoundingClientRect() };
  });
  const pad = size * 0.1;
  const left = Math.min(...boxes.map(({ rect }) => rect.left)) - pad;
  const top = Math.min(...boxes.map(({ rect }) => rect.top)) - pad;
  const width = Math.max(...boxes.map(({ rect }) => rect.right)) + pad - left;
  const height = Math.max(...boxes.map(({ rect }) => rect.bottom)) + pad - top;

  const canvas = Object.assign(document.createElement("canvas"), { width: Math.ceil(width), height: Math.ceil(height) });
  const pen = canvas.getContext("2d");
  let baseline = 0;
  if (pen) {
    pen.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    pen.fillStyle = "#fff";
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText("x");
    for (const { letter, rect } of boxes) {
      baseline = rect.top + (rect.height * up) / (up + down);
      pen.fillText(letter, rect.left - left, baseline - top);
    }
  }
  return { canvas, left, top: top + scrollY, width, height, baseline: baseline + scrollY };
}
