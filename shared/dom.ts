/** Small helpers for building the page by hand. */

type Attrs = Record<string, string | number | boolean | undefined>;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  attrs: Attrs = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    node.setAttribute(name, value === true ? '' : String(value));
  }
  node.append(...children);
  return node;
}

/** A button that never submits anything and is easy to find from tests (`data-act`). */
export function button(className: string, act: string, attrs: Attrs = {}): HTMLButtonElement {
  return el('button', className, { type: 'button', 'data-act': act, ...attrs });
}

/**
 * Turns markup into nodes. Only ever called with the game's own drawings and
 * icons, never with anything typed or loaded.
 */
export function fragment(markup: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = markup;
  return template.content;
}

export function setArt(host: Element, markup: string): void {
  host.replaceChildren(fragment(markup));
}

export function place(node: HTMLElement, x: number, y: number): void {
  node.style.transform = `translate(${round(x)}px, ${round(y)}px)`;
}

export function size(node: HTMLElement, width: number, height = width): void {
  node.style.width = `${round(width)}px`;
  node.style.height = `${round(height)}px`;
}

export function round(value: number): number {
  return Math.round(value * 100) / 100;
}
