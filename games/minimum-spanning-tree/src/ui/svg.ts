const SVG = 'http://www.w3.org/2000/svg';

/**
 * Puts drawing markup inside an SVG element. Markup parsed on its own comes
 * out as HTML elements, which draw nothing; wrapped in an <svg> first, the
 * parser gives them the SVG namespace. Only ever called with the game's own
 * drawings, never with anything typed or loaded.
 */
export function setSvg(host: Element, markup: string): void {
  host.replaceChildren(...parseSvg(markup));
}

/** Adds drawing markup after what is already in `host`. */
export function addSvg(host: Element, markup: string): Element[] {
  const nodes = parseSvg(markup);
  host.append(...nodes);
  return nodes.filter((n): n is Element => n.nodeType === 1);
}

function parseSvg(markup: string): ChildNode[] {
  const template = document.createElement('template');
  template.innerHTML = `<svg xmlns="${SVG}">${markup}</svg>`;
  const wrapper = template.content.firstElementChild;
  return wrapper ? Array.from(wrapper.childNodes) : [];
}

export function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

/** A small stand-alone picture for cards, panels and buttons. */
export function svgPicture(className: string, viewBox: string, markup: string): SVGSVGElement {
  const node = svgEl('svg', { viewBox, 'aria-hidden': 'true', focusable: 'false' });
  if (className) node.setAttribute('class', className);
  setSvg(node, markup);
  return node;
}
