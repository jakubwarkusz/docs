/** `localStorage` key holding the `id` of the banner the reader closed. */
export const BANNER_KEY = "wrksz-docs:banner";

/**
 * Runs before the page paints: when the reader already closed the current banner, marks
 * `<html data-banner-closed>`, which hides the bar and gives its height back to the page.
 */
export function bannerScript(id: string): string {
	return `(function(){try{if(localStorage.getItem(${JSON.stringify(BANNER_KEY)})===${JSON.stringify(id)})document.documentElement.dataset.bannerClosed=""}catch(e){}})()`;
}
