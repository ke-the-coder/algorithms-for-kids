/**
 * Puts drawing markup inside an SVG element. Markup parsed on its own comes
 * out as HTML elements, which draw nothing; wrapped in an <svg> first, the
 * parser gives them the SVG namespace. Only ever called with the game's own
 * drawings, never with anything typed or loaded.
 */
export function setSvg(host: Element, markup: string): void {
  const template = document.createElement('template');
  template.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`;
  const wrapper = template.content.firstElementChild;
  host.replaceChildren(...(wrapper ? Array.from(wrapper.childNodes) : []));
}
